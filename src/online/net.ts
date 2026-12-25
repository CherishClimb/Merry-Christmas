import { initializeApp, type FirebaseApp } from 'firebase/app';
import { browserLocalPersistence, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth, onAuthStateChanged, signInAnonymously, type Auth } from 'firebase/auth';
import { connectDatabaseEmulator, get, getDatabase, onDisconnect, onValue, ref, remove, runTransaction, serverTimestamp, set, update, type Database } from 'firebase/database';
import { audio } from '../audio/engine';
import { CONFIG, EMULATOR, played, remember, rememberPlayed, saved } from './config';
import { advance, at, checkSettings, correct, due, endRound, finish, heard, linger, list, lobby, norm, pause, plan, resume, spend, start, strip, toggle, DUEL_SETTINGS, DEFAULTS, VILLAGES, PATIENCE, REPLAYS, TEAMS, audioOf, label, other, type Game, type Marks, type Planned, type Presence, type Screen, type Settings, type Team, type Unit, type Units } from './logic';
import type { PartyGame } from '../data/types';

export type Fail = 'offline' | 'none' | 'full' | 'setup' | 'unknown';
export class NetError extends Error { constructor(readonly kind: Fail) { super(kind); } }
interface Secret { plan?: Record<string, Planned[]>; used?: Record<string, boolean> }
interface Meta { host: string; owner: string; created: number; expires: number; day: string }

let app: FirebaseApp, auth: Auth, db: Database;
function boot() {
  if (db) return;
  app = initializeApp({ ...CONFIG! });
  // Several test phones share one browser in development, so each tab may keep its own identity there.
  auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] }); db = getDatabase(app);
  if (EMULATOR) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectDatabaseEmulator(db, '127.0.0.1', 9000); }
}
const within = <X,>(p: Promise<X>, ms = 12_000): Promise<X> => new Promise((ok, no) => { const t = setTimeout(() => no(new NetError('offline')), ms); p.then(x => { clearTimeout(t); ok(x); }, (e: unknown) => { clearTimeout(t); no(e as Error); }); });
async function signIn(): Promise<string> {
  boot();
  const user = await within(new Promise<{ uid: string } | null>(res => { const off = onAuthStateChanged(auth, u => { off(); res(u); }); }));
  if (user) return user.uid;
  try { return (await within(signInAnonymously(auth))).user.uid; } catch (e) { throw e instanceof NetError ? e : new NetError(/network/.test(String((e as { code?: string }).code)) ? 'offline' : 'setup'); }
}
/** Old rooms disappear when anybody opens or joins a new one. */
async function sweep() { const today = dayOf(Date.now()); for (let d = 1; d <= 14; d++) try { const old = await get(ref(db, `expiry/${+today - d}`)); for (const code of Object.keys((old.val() ?? {}) as object)) { await remove(ref(db, `rooms/${code}`)); await remove(ref(db, `expiry/${+today - d}/${code}`)); } } catch { /* housekeeping only */ } }
/** Where this big screen stood last time. It is silent until somebody taps it, because browsers insist. */
const tvSpot = (): Screen => ({ ...saved().screen, sound: false });
const dayOf = (t: number) => String(Math.floor(t / 86_400_000));

export type NewUnit = Pick<Unit, 'name' | 'avatar' | 'photo' | 'deco' | 'team' | 'child'>;
type Photos = Record<string, { a?: string; c?: string }>;
export type VillageNames = Record<Team, string>;
/** Who gave the name is kept with it, so the server can check that they live there. */
type Villages = Partial<Record<Team, { name: string; by: string }>>;
const named = (v: Villages | null): VillageNames => ({ snow: v?.snow?.name || VILLAGES.snow, star: v?.star?.name || VILLAGES.star });
/** What the join screen needs before somebody has a place in the room. */
export async function peek(code: string): Promise<{ uid: string; units: Units; away: Set<string>; villages: VillageNames; duel: boolean }> {
  const uid = await signIn(); const meta = (await within(get(ref(db, `rooms/${code}/meta`)))).val() as Meta | null;
  if (!meta || meta.expires < Date.now() - 60_000) throw new NetError('none');
  try { const [u, p] = await within(Promise.all([get(ref(db, `rooms/${code}/units`)), get(ref(db, `rooms/${code}/presence`))])); const villages = named((await within(get(ref(db, `rooms/${code}/villages`)))).val() as Villages | null); const duel = !!(await within(get(ref(db, `rooms/${code}/game/settings/duel`)))).val(), units = ids(u.val() as Units | null), pres = (p.val() ?? {}) as Presence; return { uid, units, villages, duel, away: new Set(Object.keys(units).filter(id => !pres[id]?.on || (pres[id]?.at ?? 0) < Date.now() - 12_000)) }; } catch (e) { throw e instanceof NetError ? e : new NetError('none'); }
}
const ids = (u: Units | null): Units => Object.fromEntries(Object.entries(u ?? {}).filter(([, x]) => x?.name).map(([id, x]) => [id, { ...x, id }]));
const clean = (u: NewUnit) => strip({ name: u.name.trim().slice(0, 14), avatar: u.avatar, team: u.team, ...(u.deco ? { deco: u.deco } : {}), ...(u.child ? { child: { name: u.child.name.trim().slice(0, 14), avatar: u.child.avatar, ...(u.child.age ? { age: u.child.age } : {}), ...(u.child.deco ? { deco: u.child.deco } : {}) } } : {}) });
/** Photos are stored beside the player, so the frequent player updates stay tiny. Without one the cartoon is shown. */
async function putPhotos(code: string, unit: string, u: NewUnit, had: { a?: string; c?: string } = {}) {
  for (const [who, now] of [['a', u.photo], ['c', u.child?.photo]] as const) if (now !== had[who]) await set(ref(db, `rooms/${code}/photos/${unit}/${who}`), now ?? null).catch(e => console.warn('photo not saved, using the cartoon', e));
}

export async function createRoom(u: NewUnit, duel = false): Promise<Room> {
  const uid = await signIn(); void sweep();
  for (let i = 0; i < 8; i++) {
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0]! % 900_000 + 100_000), base = `rooms/${code}`;
    if ((await within(get(ref(db, `${base}/meta`)))).exists()) continue;
    try {
      const expires = Date.now() + 86_400_000 - 60_000;
      await within(set(ref(db, `${base}/meta`), { host: uid, owner: uid, created: serverTimestamp(), expires, day: dayOf(expires) }));
      await within(set(ref(db, `${base}/units/${uid}`), { uid, ...clean(u), ready: false, n: Date.now() }));
      await within(set(ref(db, `${base}/game`), strip(lobby(duel ? DUEL_SETTINGS : DEFAULTS)))); await set(ref(db, `expiry/${dayOf(expires)}/${code}`), true); await putPhotos(code, uid, u);
      return new Room(code, uid);
    } catch (e) { if (e instanceof NetError) throw e; if (i > 1) throw new NetError('setup'); }
  }
  throw new NetError('unknown');
}
export async function joinRoom(code: string, how: { unit: NewUnit } | { claim: string }): Promise<Room> {
  const { uid, units, duel } = await peek(code);
  if ('claim' in how) { if (units[how.claim]?.uid !== uid) await within(set(ref(db, `rooms/${code}/units/${how.claim}/uid`), uid)); return new Room(code, uid); }
  const mine = Object.values(units).find(x => x.uid === uid); if (!mine && Object.keys(units).length >= (duel ? 2 : 12)) throw new NetError('full');
  if (duel) { const rival = Object.values(units).find(x => x.uid !== uid); if (rival) how = { unit: { ...how.unit, team: other(rival.team) } }; } // the two always face each other
  if (mine) await within(update(ref(db, `rooms/${code}/units/${mine.id}`), { ...clean(how.unit), child: clean(how.unit).child ?? null, deco: how.unit.deco ?? null })); else await within(set(ref(db, `rooms/${code}/units/${uid}`), { uid, ...clean(how.unit), ready: false, n: Date.now() }));
  await putPhotos(code, mine?.id ?? uid, how.unit); return new Room(code, uid);
}
/** Returns to a room after a refresh. */
export async function reopen(code: string): Promise<Room> { const { uid, units } = await peek(code); if (!Object.values(units).some(u => u.uid === uid)) throw new NetError('none'); return new Room(code, uid); }
/** Opens a room as a big screen: it only watches, and takes no place among the players. */
export async function watch(code: string): Promise<Room> { const { uid } = await peek(code); return new Room(code, uid, true); }

/**
 * One phone's live view of a room. Every phone only listens; the host's phone also runs the game:
 * it decides when a question ends, scores it once in a transaction and publishes the next state.
 * If the host's phone goes away another connected phone takes over within seconds.
 */
export class Room {
  meta: Meta | null = null; units: Units = {}; online = new Set<string>(); game: Game | null = null; me = '';
  done: Marks = {}; voted: Marks = {}; mine: string | null = null; myVote: string | null = null;
  villages: VillageNames = named(null); private raw: Units = {}; private photos: Photos = {}; private screens: Record<string, Screen> = {}; private chosen: Partial<Record<Team, string>> = {}; private speakers = '';
  /** Extra replays asked for in this question, per village. */
  replays: Partial<Record<Team, number>> = {}; private spot: Screen = tvSpot();
  connected = false; closed = false; loaded = false; version = 0;
  private pres: Presence = {}; private offset = 0; private offs: (() => void)[] = []; private seqOffs: (() => void)[] = []; private seq = ''; private secret: Secret | null = null; private secretOff: (() => void) | null = null;
  private subs = new Set<() => void>(); private busy = false; private timers: number[] = []; private hostGone = 0; private hadUnit = false; private wait = 0; private said = false;

  constructor(readonly code: string, readonly uid: string, readonly tv = false) {
    remember({ code, active: true, tv });
    const on = (path: string, f: (v: never) => void) => this.offs.push(onValue(this.ref(path), s => { f(s.val() as never); this.emit(); }, () => { if (path === 'meta' || path === 'units') { this.closed = true; this.emit(); } }));
    this.offs.push(onValue(ref(db, '.info/serverTimeOffset'), s => { this.offset = (s.val() as number) || 0; }));
    this.offs.push(onValue(ref(db, '.info/connected'), s => { this.connected = !!s.val(); if (this.connected) void this.here(true); this.emit(); }));
    on('meta', (m: Meta | null) => { if (!m && this.meta) this.closed = true; this.meta = m; this.hosting(); });
    on('units', (u: Units | null) => {
      this.raw = ids(u); this.build(); const mine = tv ? undefined : Object.values(this.units).find(x => x.uid === uid), was = this.me; this.me = mine?.id ?? '';
      if (mine) { this.hadUnit = true; this.loaded = true; if (was !== this.me) { void this.here(true); this.follow(true); } } else if (this.hadUnit) this.closed = true;
      this.hosting();
    });
    on('villages', (v: Villages | null) => { this.villages = named(v); }); on('photos', (p: Photos | null) => { this.photos = p ?? {}; this.build(); });
    on('screens', (s: Record<string, Screen> | null) => { this.screens = s ?? {}; }); on('audio', (a: Partial<Record<Team, string>> | null) => { this.chosen = a ?? {}; });
    on('presence', (p: Presence | null) => { this.pres = p ?? {}; this.seen(); });
    on('game', (g: Game | null) => { this.game = norm(g); this.follow(); });
    this.timers.push(window.setInterval(() => { if (!document.hidden) void this.here(); }, 4000), window.setInterval(() => this.tick(), 250));
    document.addEventListener('visibilitychange', this.wake);
  }
  private ref = (path: string) => ref(db, `rooms/${this.code}/${path}`);
  /** One picture of every phone: who they are and how they look. */
  private build() { this.units = Object.fromEntries(Object.entries(this.raw).map(([id, u]) => [id, { ...u, photo: this.photos[id]?.a, ...(u.child ? { child: { ...u.child, photo: this.photos[id]?.c } } : {}) }])); }
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  snapshot = () => this.version;
  private emit() { this.version++; this.subs.forEach(f => f()); }
  /** The same clock on every phone. */
  now = () => Date.now() + this.offset;
  get duel() { return !!this.game?.settings.duel; }
  /** What the two sides are called: the villages, or in a duel the two players. */
  get names(): VillageNames { const of = (t: Team) => { const u = list(this.units).find(x => x.team === t); return u ? label(u) : '？'; }; return this.duel ? { snow: of('snow'), star: of('star') } : this.villages; }
  get isHost() { return !!this.me && this.meta?.host === this.me; }
  get unit(): Unit | undefined { return this.units[this.me]; }
  // ---- one sound device per village ----
  get team(): Team | undefined { return this.tv ? this.spot.team : this.unit?.team; }
  get device() { return this.tv ? `s_${this.uid}` : `u_${this.me}`; }
  audioOf = (team: Team) => audioOf(team, this.chosen[team], this.units, this.online, this.screens, s => !!s.on && (s.at ?? 0) > this.now() - PATIENCE);
  /** Has the device that plays for this village been allowed to make sound? Browsers want one tap first. */
  soundReady = (team: Team) => { const id = this.audioOf(team); return !!id && (id.startsWith('s_') || (id === this.device ? audio.ready : !!this.pres[id.slice(2)]?.sound)); };
  /** Is this the one device that plays sound for its village? */
  get audible() { return !!this.team && (!this.tv || !!this.spot.sound) && this.audioOf(this.team) === this.device; }
  claimAudio = () => set(this.ref(`audio/${this.team!}`), this.device).catch(() => undefined);
  /** A big screen says where it stands and whether it may play sound. */
  screen = async (team: Team | undefined, sound: boolean) => { const was = this.spot.team; this.spot = { team, sound }; remember({ screen: { team } }); await this.here(true); if (was && (was !== team || !sound) && this.chosen[was] === this.device) await remove(this.ref(`audio/${was}`)).catch(() => undefined); if (team && sound) await this.claimAudio(); this.emit(); };
  /** Asks the village's sound device to play the sound again. The server allows two per village and question. */
  replay = async () => { const t = this.team, n = t ? (this.replays[t] ?? 0) + 1 : 9; if (!t || !this.me || n > REPLAYS) return; await set(this.ref(`replay/${this.game!.seq}/${t}/${n}`), this.me).catch(() => undefined); };

  private wake = () => { if (!document.hidden) void this.here(true); };
  private async here(first = false) {
    if (!this.connected || this.closed) return;
    if (this.tv) { try { const r = this.ref(`screens/${this.uid}`), v = { ...(this.spot.team ? { team: this.spot.team } : {}), sound: !!this.spot.sound, at: serverTimestamp() }; if (first) await onDisconnect(r).set({ ...v, on: false }); await set(r, { ...v, on: true }); } catch { /* an old database without screens */ } return; }
    if (!this.me) return;
    try { const r = this.ref(`presence/${this.me}`); if (first) await onDisconnect(r).set({ on: false, at: serverTimestamp() }); this.said = audio.ready; await set(r, { on: true, at: serverTimestamp(), sound: this.said }); } catch { /* removed from the room */ }
  }
  /** Sleeping phones often keep their connection open, so a heartbeat is needed as well. */
  private seen() { const on = heard(this.units, this.pres, this.now(), true); if (on.size !== this.online.size || [...on].some(x => !this.online.has(x))) { this.online = on; return true; } return false; }

  /** Listens to this question's progress and to this phone's own answer; the host also sees the hidden answers. */
  private follow(force = false) {
    const seq = this.game?.seq ?? ''; if ((!this.me && !this.tv) || (seq === this.seq && !force)) return; this.seqOffs.forEach(f => f()); this.seqOffs = []; this.seq = seq; this.done = {}; this.voted = {}; this.mine = null; this.myVote = null; this.replays = {};
    const on = (path: string, f: (v: never) => void) => this.seqOffs.push(onValue(this.ref(path), s => { f(s.val() as never); this.emit(); }, () => undefined));
    if (!/q\d+$/.test(seq)) return;
    on(`done/${seq}`, (v: Marks | null) => { this.done = v ?? {}; }); on(`voted/${seq}`, (v: Marks | null) => { this.voted = v ?? {}; });
    on(`replay/${seq}`, (v: Partial<Record<Team, Record<string, string> | string[]>> | null) => { this.replays = Object.fromEntries(TEAMS.map(t => [t, Object.values(v?.[t] ?? {}).filter(Boolean).length])); });
    if (this.tv) return; // a big screen never sees anybody's answer or vote
    on(`answers/${seq}/${this.me}`, (v: string | null) => { this.mine = v; }); on(`votes/${seq}/${this.me}`, (v: string | null) => { this.myVote = v; });
  }
  private hosting() {
    if (this.isHost && !this.secretOff) this.secretOff = onValue(this.ref('secret'), s => { this.secret = (s.val() as Secret | null) ?? {}; }, () => { this.secretOff = null; this.secret = null; });
    if (!this.isHost && this.secretOff) { this.secretOff(); this.secretOff = null; this.secret = null; }
  }

  private tick() {
    if (this.closed || !this.connected || !this.meta) return;
    const speakers = TEAMS.map(t => this.audioOf(t)).join(); if (speakers !== this.speakers) { this.speakers = speakers; this.emit(); }
    if (this.me && audio.ready !== this.said && !document.hidden) void this.here();
    if (this.seen()) this.emit(); if (!this.me) return;
    if (this.isHost) { this.hostGone = 0; void this.run(); return; }
    // The organiser's phone takes its role back as soon as it returns; otherwise the first connected phone helps out.
    if (this.meta.owner === this.me && !document.hidden) { void this.takeOver(); return; }
    if (this.online.has(this.meta.host)) { this.hostGone = 0; return; }
    this.hostGone ||= Date.now();
    const next = list(this.units).filter(u => this.online.has(u.id)); const turn = next.findIndex(u => u.id === this.me);
    if (turn >= 0 && !document.hidden && Date.now() - this.hostGone > 3000 + turn * 3000) void this.takeOver();
  }
  private async takeOver() { if (this.wait > Date.now()) return; this.wait = Date.now() + 2500; try { await set(this.ref('meta/host'), this.me); } catch { /* the host is back */ } }

  // ---- the host's phone runs the party ----
  private planKey = (g: Game) => `r${g.run}g${g.gi}`;
  /** Plans the round once. A phone that takes over later finds the same questions. */
  private async planned(g: Game): Promise<Planned[]> {
    const key = this.planKey(g), have = this.secret?.plan?.[key]; if (have) return Object.values(have);
    const used = { ...played(), ...this.secret?.used }, p = plan(g.order[g.gi]!, g.settings, used, Math.random, this.units);
    const t = await runTransaction(this.ref(`secret/plan/${key}`), (cur: Planned[] | null) => cur ?? strip(p.qs)); const qs = Object.values(t.snapshot.val() as Planned[]);
    const change = spend(p.ids, used); rememberPlayed({ ...this.secret?.used as Record<string, true>, ...change }); await update(this.ref('secret/used'), change); return qs;
  }
  private async run() {
    const g = this.game; if (this.busy || !g || !this.secret) return;
    const now = this.now();
    if (g.phase === 'intro' && !this.secret.plan?.[this.planKey(g)]) { await this.solo(() => this.planned(g)); return; }
    if (due(g, { now, units: this.units, online: heard(this.units, this.pres, now), done: this.done, voted: this.voted })) await this.step(g);
  }
  private async solo(f: () => Promise<unknown>) { if (this.busy) return; this.busy = true; try { await f(); } catch (e) { console.warn('party step will be retried', e); await new Promise(r => setTimeout(r, 600)); } finally { this.busy = false; } }
  private step(g: Game) {
    return this.solo(async () => {
      const read = async (what: string) => (g.phase === 'ask' || g.phase === 'vote' ? ((await get(this.ref(`${what}/${g.seq}`))).val() ?? {}) as Marks : {});
      const qs = ['intro', 'ask', 'vote', 'reveal'].includes(g.phase) ? await this.planned(g) : [], answers = await read('answers'), votes = await read('votes'), from = at(g);
      await this.change(cur => at(cur) === from ? advance(cur, { now: this.now(), units: this.units, online: this.online, plan: qs, answers, votes, done: this.done }) : null);
    });
  }
  /** Every change to the shared game is a transaction; the server rejects it unless this phone is the host. */
  private async change(f: (g: Game) => Game | null) { await runTransaction(this.ref('game'), (cur: Game | null) => { const g = norm(cur); if (!g) return cur; const n = f(g); return n ? strip(n) : undefined; }, { applyLocally: false }); }
  private async command(f: (g: Game) => Game | null) { for (let i = 0; i < 40 && this.busy; i++) await new Promise(r => setTimeout(r, 50)); await this.solo(() => this.change(f)); }

  host = {
    start: () => this.command(g => g.phase === 'lobby' ? start(g, this.now()) : null),
    /** Ends the current phase early. During a question that means revealing it, and answers already given count. */
    next: async () => { const g = this.game; if (!g || g.paused) return; const from = at(g); for (let i = 0; i < 40 && this.busy; i++) await new Promise(r => setTimeout(r, 50)); if (this.game && at(this.game) === from) await this.step(this.game); },
    pause: () => this.command(g => pause(g, this.now())), resume: () => this.command(g => resume(g, this.now())),
    endRound: () => this.command(g => endRound(g, this.now())), endGame: () => this.command(g => finish(g, this.now())),
    settings: (s: Settings) => this.command(g => { const c = checkSettings(s); return { ...g, settings: c, order: g.phase === 'lobby' ? c.order : g.order }; }),
    /** One tap in the lobby puts a game in or takes it out. */
    toggle: (id: PartyGame) => this.command(g => { if (g.phase !== 'lobby') return null; const s = checkSettings(toggle(g.settings, id)); return { ...g, settings: s, order: s.order }; }),
    fix: (person: string, delta: number) => { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); return this.command(g => correct(g, this.units, person, delta, id)); },
    again: () => this.command(g => ({ ...lobby(g.settings, g.run + 1) })).then(() => Promise.all(Object.keys(this.units).map(id => set(this.ref(`units/${id}/ready`), false).catch(() => undefined)))),
    team: (unit: string, team: Team) => update(this.ref(`units/${unit}`), { team }),
    kick: async (unit: string) => { await this.forget(unit); await remove(this.ref(`units/${unit}`)); }, transfer: (unit: string) => update(this.ref('meta'), { owner: unit, host: unit }),
    destroy: async () => { const day = this.meta?.day; await remove(ref(db, `rooms/${this.code}`)); await remove(ref(db, `expiry/${day}/${this.code}`)).catch(() => undefined); },
  };

  // ---- every player ----
  ready = (r: boolean) => update(this.ref(`units/${this.me}`), { ready: r });
  /** Anybody may name their own village, but only in the lobby; the server checks both. An empty name brings back the original. */
  rename = (name: string) => { const n = [...name.trim().replace(/\s+/g, ' ')].reduce((a, c) => (a + c).length <= 24 ? a + c : a, ''); return set(this.ref(`villages/${this.unit!.team}`), n ? { name: n, by: this.me } : null); };
  private async forget(unit: string) { for (const who of ['a', 'c'] as const) if (this.photos[unit]?.[who]) await remove(this.ref(`photos/${unit}/${who}`)).catch(() => undefined); }
  edit = async (u: NewUnit) => { const c = clean(u); await update(this.ref(`units/${this.me}`), { ...c, child: c.child ?? null, deco: c.deco ?? null }); await putPhotos(this.code, this.me, u, this.photos[this.me]); };
  /** The host may stay with an answer a little longer. */
  linger = () => this.command(g => linger(g, this.now()));
  /** The first answer counts; the server refuses a second one and anything after the bell. */
  answer = (value: string) => this.mark('answers', 'done', value); vote = (value: string) => this.mark('votes', 'voted', value);
  private async mark(what: 'answers' | 'votes', flag: 'done' | 'voted', value: string): Promise<boolean> {
    const g = this.game; if (!g?.q || !this.me) return false; const open = g.q.game === 'hunt' && what === 'answers' ? 'yes' : 'x';
    try { await update(ref(db, `rooms/${this.code}`), { [`${what}/${g.seq}/${this.me}`]: value, [`${flag}/${g.seq}/${this.me}`]: open }); return true; } catch { return false; }
  }
  /** Stops listening. With `leave` the place in the lobby is given up as well. */
  async close(leave = false) {
    this.timers.forEach(clearInterval); document.removeEventListener('visibilitychange', this.wake); [...this.offs, ...this.seqOffs].forEach(f => f()); this.secretOff?.(); this.offs = []; this.seqOffs = []; this.secretOff = null; remember({ active: false });
    if (this.tv && !this.closed) await remove(this.ref(`screens/${this.uid}`)).catch(() => undefined);
    if (this.closed || !this.me) return; const r = this.ref(`presence/${this.me}`);
    try { await onDisconnect(r).cancel(); await set(r, { on: false, at: serverTimestamp() }); if (leave && this.game?.phase === 'lobby' && !this.isHost) { await this.forget(this.me); await remove(this.ref(`units/${this.me}`)); } } catch { /* already gone */ }
  }
}
export const FIRST_SETTINGS = DEFAULTS;
