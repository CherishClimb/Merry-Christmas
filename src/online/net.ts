import { initializeApp, type FirebaseApp } from 'firebase/app';
import { browserLocalPersistence, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth, onAuthStateChanged, signInAnonymously, type Auth } from 'firebase/auth';
import { connectDatabaseEmulator, get, getDatabase, onDisconnect, onValue, ref, remove, runTransaction, serverTimestamp, set, update, type Database } from 'firebase/database';
import type { GameId } from '../data/types';
import { CONFIG, EMULATOR, remember } from './config';
import { advance, at, checkSettings, correct, due, endRound, finish, list, lobby, norm, pause, plan, resume, start, strip, DEFAULTS, type Game, type Marks, type Planned, type Settings, type Team, type Unit, type Units } from './logic';

export type Fail = 'offline' | 'none' | 'full' | 'setup' | 'unknown';
export class NetError extends Error { constructor(readonly kind: Fail) { super(kind); } }
type Pres = Record<string, { on?: boolean; at?: number }>;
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
const dayOf = (t: number) => String(Math.floor(t / 86_400_000));

export type NewUnit = Pick<Unit, 'name' | 'avatar' | 'team' | 'child'>;
/** What the join screen needs before somebody has a place in the room. */
export async function peek(code: string): Promise<{ uid: string; units: Units; away: Set<string> }> {
  const uid = await signIn(); const meta = (await within(get(ref(db, `rooms/${code}/meta`)))).val() as Meta | null;
  if (!meta || meta.expires < Date.now() - 60_000) throw new NetError('none');
  try { const [u, p] = await within(Promise.all([get(ref(db, `rooms/${code}/units`)), get(ref(db, `rooms/${code}/presence`))])); const units = ids(u.val() as Units | null), pres = (p.val() ?? {}) as Pres; return { uid, units, away: new Set(Object.keys(units).filter(id => !pres[id]?.on || (pres[id]?.at ?? 0) < Date.now() - 12_000)) }; } catch (e) { throw e instanceof NetError ? e : new NetError('none'); }
}
const ids = (u: Units | null): Units => Object.fromEntries(Object.entries(u ?? {}).filter(([, x]) => x?.name).map(([id, x]) => [id, { ...x, id }]));
const clean = (u: NewUnit) => strip({ name: u.name.trim().slice(0, 14), avatar: u.avatar, team: u.team, ...(u.child ? { child: { ...u.child, name: u.child.name.trim().slice(0, 14) } } : {}) });

export async function createRoom(u: NewUnit): Promise<Room> {
  const uid = await signIn(); void sweep();
  for (let i = 0; i < 8; i++) {
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0]! % 900_000 + 100_000), base = `rooms/${code}`;
    if ((await within(get(ref(db, `${base}/meta`)))).exists()) continue;
    try {
      const expires = Date.now() + 86_400_000 - 60_000;
      await within(set(ref(db, `${base}/meta`), { host: uid, owner: uid, created: serverTimestamp(), expires, day: dayOf(expires) }));
      await within(set(ref(db, `${base}/units/${uid}`), { uid, ...clean(u), ready: false, n: Date.now() }));
      await within(set(ref(db, `${base}/game`), strip(lobby()))); await set(ref(db, `expiry/${dayOf(expires)}/${code}`), true);
      return new Room(code, uid);
    } catch (e) { if (e instanceof NetError) throw e; if (i > 1) throw new NetError('setup'); }
  }
  throw new NetError('unknown');
}
export async function joinRoom(code: string, how: { unit: NewUnit } | { claim: string }): Promise<Room> {
  const { uid, units } = await peek(code);
  if ('claim' in how) { if (units[how.claim]?.uid !== uid) await within(set(ref(db, `rooms/${code}/units/${how.claim}/uid`), uid)); return new Room(code, uid); }
  const mine = Object.values(units).find(x => x.uid === uid); if (!mine && Object.keys(units).length >= 12) throw new NetError('full');
  if (mine) await within(update(ref(db, `rooms/${code}/units/${mine.id}`), { ...clean(how.unit), child: clean(how.unit).child ?? null })); else await within(set(ref(db, `rooms/${code}/units/${uid}`), { uid, ...clean(how.unit), ready: false, n: Date.now() }));
  return new Room(code, uid);
}
/** Returns to a room after a refresh. */
export async function reopen(code: string): Promise<Room> { const { uid, units } = await peek(code); if (!Object.values(units).some(u => u.uid === uid)) throw new NetError('none'); return new Room(code, uid); }

/**
 * One phone's live view of a room. Every phone only listens; the host's phone also runs the game:
 * it decides when a question ends, scores it once in a transaction and publishes the next state.
 * If the host's phone goes away another connected phone takes over within seconds.
 */
export class Room {
  meta: Meta | null = null; units: Units = {}; online = new Set<string>(); game: Game | null = null; me = '';
  done: Marks = {}; voted: Marks = {}; mine: string | null = null; myVote: string | null = null;
  connected = false; closed = false; loaded = false; version = 0;
  private pres: Pres = {}; private offset = 0; private offs: (() => void)[] = []; private seqOffs: (() => void)[] = []; private seq = ''; private secret: Secret | null = null; private secretOff: (() => void) | null = null;
  private subs = new Set<() => void>(); private busy = false; private timers: number[] = []; private hostGone = 0; private hadUnit = false; private wait = 0;

  constructor(readonly code: string, readonly uid: string) {
    remember({ code, active: true });
    const on = (path: string, f: (v: never) => void) => this.offs.push(onValue(this.ref(path), s => { f(s.val() as never); this.emit(); }, () => { if (path === 'meta' || path === 'units') { this.closed = true; this.emit(); } }));
    this.offs.push(onValue(ref(db, '.info/serverTimeOffset'), s => { this.offset = (s.val() as number) || 0; }));
    this.offs.push(onValue(ref(db, '.info/connected'), s => { this.connected = !!s.val(); if (this.connected) void this.here(true); this.emit(); }));
    on('meta', (m: Meta | null) => { if (!m && this.meta) this.closed = true; this.meta = m; this.hosting(); });
    on('units', (u: Units | null) => {
      this.units = ids(u); const mine = Object.values(this.units).find(x => x.uid === uid), was = this.me; this.me = mine?.id ?? '';
      if (mine) { this.hadUnit = true; this.loaded = true; if (was !== this.me) { void this.here(true); this.follow(true); } } else if (this.hadUnit) this.closed = true;
      this.hosting();
    });
    on('presence', (p: Pres | null) => { this.pres = p ?? {}; this.seen(); });
    on('game', (g: Game | null) => { this.game = norm(g); this.follow(); });
    this.timers.push(window.setInterval(() => { if (!document.hidden) void this.here(); }, 4000), window.setInterval(() => this.tick(), 250));
    document.addEventListener('visibilitychange', this.wake);
  }
  private ref = (path: string) => ref(db, `rooms/${this.code}/${path}`);
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  snapshot = () => this.version;
  private emit() { this.version++; this.subs.forEach(f => f()); }
  /** The same clock on every phone. */
  now = () => Date.now() + this.offset;
  get isHost() { return !!this.me && this.meta?.host === this.me; }
  get unit(): Unit | undefined { return this.units[this.me]; }

  private wake = () => { if (!document.hidden) void this.here(true); };
  private async here(first = false) {
    if (!this.me || !this.connected || this.closed) return;
    try { const r = this.ref(`presence/${this.me}`); if (first) await onDisconnect(r).set({ on: false, at: serverTimestamp() }); await set(r, { on: true, at: serverTimestamp() }); } catch { /* removed from the room */ }
  }
  /** Sleeping phones often keep their connection open, so a heartbeat is needed as well. */
  private seen() { const t = this.now(), on = new Set(Object.keys(this.units).filter(id => this.pres[id]?.on && (this.pres[id]!.at ?? 0) > t - 13_000)); if (on.size !== this.online.size || [...on].some(x => !this.online.has(x))) { this.online = on; return true; } return false; }

  /** Listens to this question's progress and to this phone's own answer; the host also sees the hidden answers. */
  private follow(force = false) {
    const seq = this.game?.seq ?? ''; if (!this.me || (seq === this.seq && !force)) return; this.seqOffs.forEach(f => f()); this.seqOffs = []; this.seq = seq; this.done = {}; this.voted = {}; this.mine = null; this.myVote = null;
    const on = (path: string, f: (v: never) => void) => this.seqOffs.push(onValue(this.ref(path), s => { f(s.val() as never); this.emit(); }, () => undefined));
    if (!/q\d+$/.test(seq)) return;
    on(`done/${seq}`, (v: Marks | null) => { this.done = v ?? {}; }); on(`voted/${seq}`, (v: Marks | null) => { this.voted = v ?? {}; });
    on(`answers/${seq}/${this.me}`, (v: string | null) => { this.mine = v; }); on(`votes/${seq}/${this.me}`, (v: string | null) => { this.myVote = v; });
  }
  private hosting() {
    if (this.isHost && !this.secretOff) this.secretOff = onValue(this.ref('secret'), s => { this.secret = (s.val() as Secret | null) ?? {}; }, () => { this.secretOff = null; this.secret = null; });
    if (!this.isHost && this.secretOff) { this.secretOff(); this.secretOff = null; this.secret = null; }
  }

  private tick() {
    if (this.closed || !this.connected || !this.me || !this.meta) return;
    if (this.seen()) this.emit();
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
    const p = plan(g.order[g.gi] as GameId, g.settings, this.secret?.used ?? {}, Math.random, this.units);
    const t = await runTransaction(this.ref(`secret/plan/${key}`), (cur: Planned[] | null) => cur ?? strip(p.qs)); const qs = Object.values(t.snapshot.val() as Planned[]);
    await update(this.ref('secret/used'), Object.fromEntries(p.ids.map(id => [id, true]))); return qs;
  }
  private async run() {
    const g = this.game; if (this.busy || !g || !this.secret) return;
    const now = this.now();
    if (g.phase === 'intro' && !this.secret.plan?.[this.planKey(g)]) { await this.solo(() => this.planned(g)); return; }
    if (due(g, { now, units: this.units, online: this.online, done: this.done, voted: this.voted })) await this.step(g, false);
  }
  private async solo(f: () => Promise<unknown>) { if (this.busy) return; this.busy = true; try { await f(); } catch (e) { console.warn('party step will be retried', e); await new Promise(r => setTimeout(r, 600)); } finally { this.busy = false; } }
  private step(g: Game, skip: boolean) {
    return this.solo(async () => {
      const read = async (what: string) => (g.phase === 'ask' || g.phase === 'vote' ? ((await get(this.ref(`${what}/${g.seq}`))).val() ?? {}) as Marks : {});
      const qs = ['intro', 'ask', 'vote', 'reveal'].includes(g.phase) ? await this.planned(g) : [], answers = await read('answers'), votes = await read('votes'), from = at(g);
      await this.change(cur => at(cur) === from ? advance(cur, { now: this.now(), units: this.units, online: this.online, plan: qs, answers, votes, done: this.done }, skip) : null);
    });
  }
  /** Every change to the shared game is a transaction; the server rejects it unless this phone is the host. */
  private async change(f: (g: Game) => Game | null) { await runTransaction(this.ref('game'), (cur: Game | null) => { const g = norm(cur); if (!g) return cur; const n = f(g); return n ? strip(n) : undefined; }, { applyLocally: false }); }
  private async command(f: (g: Game) => Game | null) { for (let i = 0; i < 40 && this.busy; i++) await new Promise(r => setTimeout(r, 50)); await this.solo(() => this.change(f)); }

  host = {
    start: () => this.command(g => g.phase === 'lobby' ? start(g, this.now()) : null),
    /** Ends the current phase early. During a question that means revealing; `skip` drops the question instead. */
    next: async (skip = false) => { const g = this.game; if (!g || g.paused) return; const from = at(g); for (let i = 0; i < 40 && this.busy; i++) await new Promise(r => setTimeout(r, 50)); if (this.game && at(this.game) === from) await this.step(this.game, skip); },
    pause: () => this.command(g => pause(g, this.now())), resume: () => this.command(g => resume(g, this.now())),
    endRound: () => this.command(g => endRound(g, this.now())), endGame: () => this.command(g => finish(g, this.now())),
    settings: (s: Settings) => this.command(g => { const c = checkSettings(s); return { ...g, settings: c, order: g.phase === 'lobby' ? c.order : g.order }; }),
    fix: (person: string, delta: number) => { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); return this.command(g => correct(g, this.units, person, delta, id)); },
    again: () => this.command(g => ({ ...lobby(g.settings, g.run + 1) })).then(() => Promise.all(Object.keys(this.units).map(id => set(this.ref(`units/${id}/ready`), false).catch(() => undefined)))),
    team: (unit: string, team: Team) => update(this.ref(`units/${unit}`), { team, captain: null, speaker: null }), captain: (unit: string) => update(this.ref(`units/${unit}`), { captain: Date.now() }),
    kick: (unit: string) => remove(this.ref(`units/${unit}`)), transfer: (unit: string) => update(this.ref('meta'), { owner: unit, host: unit }),
    destroy: async () => { const day = this.meta?.day; await remove(ref(db, `rooms/${this.code}`)); await remove(ref(db, `expiry/${day}/${this.code}`)).catch(() => undefined); },
  };

  // ---- every player ----
  ready = (r: boolean) => update(this.ref(`units/${this.me}`), { ready: r });
  speaker = (on: boolean) => update(this.ref(`units/${this.me}`), { speaker: on ? Date.now() : null });
  lead = (on: boolean) => update(this.ref(`units/${this.me}`), { captain: on ? Date.now() : null });
  edit = (u: NewUnit) => { const c = clean(u); return update(this.ref(`units/${this.me}`), { ...c, child: c.child ?? null, ...(c.team !== this.unit?.team ? { captain: null, speaker: null } : {}) }); };
  /** The first answer counts; the server refuses a second one and anything after the bell. */
  answer = (value: string) => this.mark('answers', 'done', value); vote = (value: string) => this.mark('votes', 'voted', value);
  private async mark(what: 'answers' | 'votes', flag: 'done' | 'voted', value: string): Promise<boolean> {
    const g = this.game; if (!g?.q || !this.me) return false; const open = g.q.game === 'hunt' && what === 'answers' ? 'yes' : 'x';
    try { await update(ref(db, `rooms/${this.code}`), { [`${what}/${g.seq}/${this.me}`]: value, [`${flag}/${g.seq}/${this.me}`]: open }); return true; } catch { return false; }
  }
  /** Stops listening. With `leave` the place in the lobby is given up as well. */
  async close(leave = false) {
    this.timers.forEach(clearInterval); document.removeEventListener('visibilitychange', this.wake); [...this.offs, ...this.seqOffs].forEach(f => f()); this.secretOff?.(); this.offs = []; this.seqOffs = []; this.secretOff = null; remember({ active: false });
    if (this.closed || !this.me) return; const r = this.ref(`presence/${this.me}`);
    try { await onDisconnect(r).cancel(); await set(r, { on: false, at: serverTimestamp() }); if (leave && this.game?.phase === 'lobby' && !this.isHost) await remove(this.ref(`units/${this.me}`)); } catch { /* already gone */ }
  }
}
export const FIRST_SETTINGS = DEFAULTS;
