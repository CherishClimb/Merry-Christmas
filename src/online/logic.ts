import type { AgeGroup, Bi, PartyGame } from '../data/types';
import { SOUNDS } from '../data/sounds';
import { LIKELY } from '../data/likely';
import { FACT, FACTS, PANDAS, type Fact, type Land } from './china-questions';
import { SOUND_BANK, type SoundQuestion } from './soundbank';
import { CLASSIC, HUNT, PERFORM, QUIZ, VOTES, type Opt } from './content';

export type Team = 'snow' | 'star';
export const TEAMS: Team[] = ['snow', 'star'];
export const other = (t: Team): Team => t === 'snow' ? 'star' : 'snow';
export type Deco = 'santa' | 'antlers' | 'elf';
/** How somebody looks: their own small photo if there is one, otherwise a cartoon, with an optional Christmas hat. */
export interface Look { avatar: string; photo?: string; deco?: Deco }
export const VILLAGES: Record<Team, string> = { snow: 'Schneeflockendorf', star: 'Lebkuchendorf' };
export interface Child extends Look { name: string; age?: AgeGroup }
/** One smartphone: an adult, alone or paired with a child. They answer together; each of them earns the points. */
export interface Unit extends Look { id: string; uid: string; name: string; team: Team; ready?: boolean; n: number; child?: Child }
export type Units = Record<string, Unit>;
export interface Person extends Look { id: string; unit: string; name: string; team: Team; child: boolean }

/** Most Likely To: who can be chosen, and who decides. */
export type Cat = 'all' | 'adults' | 'kids' | 'decide';
export type Phase = 'lobby' | 'intro' | 'ask' | 'vote' | 'reveal' | 'board' | 'ceremony';
export interface Settings { n: Record<PartyGame, number>; t: Record<PartyGame, number>; order: PartyGame[]; auto: boolean; music: boolean; sfx: boolean; creative: boolean;
  /** Two people, one phone each, against each other instead of two villages. */
  duel?: boolean }
export interface Question {
  game: PartyGame; points: number; secs: number;
  text?: Bi; note?: Bi; show?: string[]; fx?: 'sil' | 'zoom' | 'mem' | 'sum'; tier?: number;
  /** Index into SOUNDS: never shown, so nothing on screen gives the answer away. */
  clip?: number;
  opts?: (Opt & { k: string })[];
  /** Unicorn Says: did the unicorn really say it, and is it a whole-family challenge? */
  valid?: boolean; family?: boolean; cat?: Cat;
  /** China oder Deutschland: a neutral picture for the question. */
  emoji?: string;
}
/** What only the host's phone knows until the reveal: the answer, and which entry of the question bank this is. */
export type Planned = Question & { answer?: string; fact?: string };
export interface Result { answer?: string; fact?: string; picks?: Record<string, string>; counts?: Record<string, number>; win?: string[]; pts?: Record<string, number>; cre?: Record<string, number>;
  /** Most Likely To: every phone chose the same person. Unicorn Says: villages where everybody did it. Both are only celebrated; points stay equal. */
  same?: boolean; all?: Team[] }
/** One row per question, points per person. Keyed by question, so settling twice can never pay twice. */
export interface Led { g: PartyGame | 'fix'; gi: number; p?: Record<string, number>; c?: Record<string, number> }
export interface Game {
  phase: Phase; run: number; settings: Settings; order: PartyGame[]; gi: number; qi: number; qn: number; seq: string;
  starts: number; ends: number | null; paused: number | null; q: Question | null; res: Result | null; led: Record<string, Led>; stars: Record<string, number>;
}
export type Marks = Record<string, string>;

export const DEFAULTS: Settings = {
  n: { sound: 8, riddle: 10, says: 6, hunt: 5, likely: 8, china: 8 }, t: { sound: 20, riddle: 30, says: 30, hunt: 60, likely: 30, china: 20 },
  order: ['sound', 'says', 'china', 'hunt', 'likely'], auto: true, music: true, sfx: true, creative: true,
};
/** Taken out of the party for now: too easy with four answers to choose from. The questions stay in content.ts. */
export const HIDDEN: PartyGame[] = ['riddle'];
/** A duel has no secret vote: with two voters somebody always ties, so everybody would win. */
export const DUEL: PartyGame[] = ['sound', 'china', 'says', 'hunt'];
export const DUEL_SETTINGS: Settings = { ...DEFAULTS, order: DUEL, creative: false, duel: true };
/** The games the host can choose from. */
export const choices = (duel?: boolean) => duel ? DUEL : DEFAULTS.order;
const shown = (order: PartyGame[], duel?: boolean) => { const o = order.filter(x => !HIDDEN.includes(x) && choices(duel).includes(x)); return o.length ? o : choices(duel); };
/** Puts a game in or takes it out; at least one always stays. A game that comes back returns to its usual place. */
export const toggle = (s: Settings, id: PartyGame): Settings => {
  const all = choices(s.duel); if (s.order.includes(id)) return s.order.length > 1 ? { ...s, order: s.order.filter(x => x !== id) } : s;
  const i = s.order.findIndex(x => all.indexOf(x) > all.indexOf(id)); return { ...s, order: i < 0 ? [...s.order, id] : [...s.order.slice(0, i), id, ...s.order.slice(i)] };
};
/** Names used online, where riddles become a picture quiz and the hunt spans two homes. */
export const NAMES: Record<PartyGame, Bi> = { sound: ['魔法声音猜猜猜', 'Was hörst du?'], riddle: ['圣诞脑洞大挑战', 'Christmas Quiz'], says: ['独角兽说', 'Unicorn Says'], hunt: ['跨城圣诞寻宝', 'Christmas Treasure Hunt'], likely: ['谁最有可能', "Who's Most Likely To"], china: ['中国还是德国？', 'China oder Deutschland?'] };
/** China oder Deutschland: first everybody's choices, then the answer. */
export const SUSPENSE = 3000, MORE = 10_000;
/** Every game begins with the map, then its rules. */
export const MAP = 4500;
export const LEAD = 4000, GRACE = 2000, VOTE = 45, CREATIVE_BONUS = 50;
const HOLD: Record<PartyGame, number> = { sound: 11, riddle: 12, says: 10, hunt: 11, likely: 15, china: 13 }, INTRO = 16, RULES_SECS = 120, BOARD = 24;

export const lobby = (settings: Settings = DEFAULTS, run = 1): Game => ({ phase: 'lobby', run, settings, order: settings.order, gi: 0, qi: -1, qn: 0, seq: 'lobby', starts: 0, ends: null, paused: null, q: null, res: null, led: {}, stars: {} });
/** The database drops empty objects and nulls; put them back. */
export const norm = (g: Partial<Game> | null | undefined): Game | null => g?.phase && g.settings ? { ...lobby(), ...g, settings: { ...DEFAULTS, ...g.settings, order: shown(g.settings.order ?? DEFAULTS.order, g.settings.duel), n: { ...DEFAULTS.n, ...g.settings.n }, t: { ...DEFAULTS.t, ...g.settings.t } }, order: g.order ?? DEFAULTS.order, ends: g.ends ?? null, paused: g.paused ?? null, q: g.q ?? null, res: g.res ?? null, led: g.led ?? {}, stars: g.stars ?? {} } as Game : null;
export const strip = <X,>(x: X): X => JSON.parse(JSON.stringify(x)) as X;

export const list = (units: Units) => Object.values(units).filter(u => u?.name).sort((a, b) => a.n - b.n || (a.id < b.id ? -1 : 1));
export const people = (units: Units): Person[] => list(units).flatMap(u => [
  ...(u.child ? [{ id: `${u.id}_c`, unit: u.id, name: u.child.name, avatar: u.child.avatar, photo: u.child.photo, deco: u.child.deco, team: u.team, child: true }] : []),
  { id: `${u.id}_a`, unit: u.id, name: u.name, avatar: u.avatar, photo: u.photo, deco: u.deco, team: u.team, child: false }]);
export const label = (u: Unit) => u.child ? `${u.child.name} & ${u.name}` : u.name;

/** A phone counts as gone once nothing was heard from it for this long, so a short dropout never costs anybody a question. */
export const PATIENCE = 13_000;
export type Presence = Record<string, { on?: boolean; at?: number; sound?: boolean }>;
export const heard = (units: Units, pres: Presence, now: number, connected = false) => new Set(Object.keys(units).filter(id => (pres[id]?.at ?? 0) > now - PATIENCE && (!connected || pres[id]!.on)));

/** A television or tablet that only shows the party. It can stand in one of the two villages and play the sound there. */
export interface Screen { team?: Team; sound?: boolean; on?: boolean; at?: number }
/** Devices are written "u_<phone>" or "s_<screen>". Exactly one per village plays sound: the chosen one, else a screen with its sound on, else the first connected phone. */
export function audioOf(team: Team, chosen: string | undefined, units: Units, online: Set<string>, screens: Record<string, Screen>, live: (s: Screen) => boolean): string | undefined {
  const tvs = Object.keys(screens).filter(id => screens[id]!.team === team && screens[id]!.sound && live(screens[id]!)).sort().map(id => `s_${id}`), phones = list(units).filter(u => u.team === team && online.has(u.id)).map(u => `u_${u.id}`);
  return chosen && [...tvs, ...phones].includes(chosen) ? chosen : tvs[0] ?? phones[0];
}
/** Extra replays of a mystery sound, per village and question. */
export const REPLAYS = 2;

// ---- secret votes (Most Likely To) ------------------------------------------
export const candidates = (units: Units, cat: Cat = 'all') => people(units).filter(p => cat === 'kids' ? p.child : cat === 'adults' ? !p.child : true);
/** Categories that make sense with the people in the room: at least two to choose from, and a child to decide. */
export const cats = (units: Units): Cat[] => (['all', 'kids', 'adults', 'decide'] as Cat[]).filter(c => c === 'all' || (candidates(units, c).length > 1 && (c !== 'decide' || people(units).some(p => p.child))));

// ---- everybody ticks for their own phone (Unicorn Says, Treasure Hunt) ----
export const byTick = (game: PartyGame) => game === 'says' || game === 'hunt';
/** What a phone sends: "a" the adult did it, "c" the child, "ac" both, "-" nobody. */
export const tick = (ids: string[]) => ['a', 'c'].filter(x => ids.some(id => id.endsWith(`_${x}`))).join('') || '-';
/** Turns the ticks into a yes or no for every person. Phones without a tick stay unanswered. */
export const ticked = (units: Units, answers: Marks): Marks => Object.fromEntries(people(units).filter(p => answers[p.unit] !== undefined).map(p => [p.id, answers[p.unit]!.includes(p.child ? 'c' : 'a') ? 'yes' : 'no']));
/** Phones whose treasure can be voted for: somebody was ticked, and the phone was there (the server checks the latter). */
export const treasures = (found: Marks, done: Marks): Marks => Object.fromEntries(Object.entries(found).filter(([id, v]) => v === 'yes' && done[id.slice(0, -2)] === 'yes').map(([id]) => [id.slice(0, -2), 'yes']));

// ---- planning a round ------------------------------------------------------
type Rng = () => number;
export const shuffle = <X,>(xs: readonly X[], rng: Rng): X[] => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
/** Unused items first; repeats only once everything has been played. */
const draw = <X extends { id: string }>(game: string, xs: readonly X[], n: number, used: Record<string, boolean>, rng: Rng) => shuffle(xs, rng).sort((a, b) => Number(!!used[`${game}_${a.id}`]) - Number(!!used[`${game}_${b.id}`])).slice(0, n);
const letters = (opts: Opt[], rng: Rng) => { const o = shuffle(opts.map((x, i) => ({ ...x, right: i === 0 })), rng); return { opts: o.map(({ t, art, e }, i) => ({ k: 'ABCD'[i]!, t, art, e })), answer: 'ABCD'[o.findIndex(x => x.right)]! }; };
/** Eight different sounds: every kind of sound gets its turn, and neighbours never sound alike. */
export function pickSounds(n: number, used: Record<string, boolean>, rng: Rng): SoundQuestion[] {
  const fresh = (x: SoundQuestion) => !used[`sound_${x.id}`], cats = [...new Set(SOUND_BANK.map(x => x.cat))]; let best: SoundQuestion[] = [], cost = Infinity;
  for (let i = 0; i < 400 && cost > 0; i++) {
    const piles = shuffle(cats, rng).map(c => shuffle(SOUND_BANK.filter(x => x.cat === c), rng).sort((a, b) => Number(fresh(b)) - Number(fresh(a)))), xs: SoundQuestion[] = [];
    while (xs.length < Math.min(n, SOUND_BANK.length)) { const next = piles.filter(p => p.length).sort((a, b) => Number(fresh(b[0]!)) - Number(fresh(a[0]!)) || xs.filter(x => x.cat === a[0]!.cat).length - xs.filter(x => x.cat === b[0]!.cat).length)[0]!; xs.push(next.shift()!); }
    const ys = shuffle(xs, rng), c = ys.slice(1).filter((x, j) => x.like === ys[j]!.like).length * 10 + ys.slice(1).filter((x, j) => x.cat === ys[j]!.cat).length; if (c < cost) { cost = c; best = ys; }
  }
  return best;
}

/** Eight facts for one round: every answer at least twice, one panda birth at most, neighbours about different things, and nothing twice until all have been played. */
export function pickFacts(n: number, used: Record<string, boolean>, rng: Rng): Fact[] {
  const lands: Land[] = ['CN', 'DE', 'BOTH'], fresh = (f: Fact) => !used[`china_${f.id}`], close = (a: Fact, b: Fact) => a.cat === b.cat || !!a.tags?.some(t => b.tags?.includes(t));
  const pandas = FACTS.filter(f => PANDAS.includes(f.id) && fresh(f)).length, left = FACTS.filter(fresh).length, hurry = pandas > 0 && pandas >= Math.ceil(left / n);
  let best: Fact[] = [], cost = Infinity;
  for (let i = 0; i < 400 && cost > 0; i++) {
    const pile = Object.fromEntries(lands.map(l => [l, shuffle(FACTS.filter(f => f.a === l), rng).sort((a, b) => Number(fresh(b)) - Number(fresh(a)))])) as Record<Land, Fact[]>;
    const take = Object.fromEntries(lands.map(l => [l, Math.min(2, Math.floor(n / 3))])) as Record<Land, number>, spare = (l: Land) => pile[l].filter(fresh).length - take[l];
    while (lands.reduce((a, l) => a + take[l], 0) < n) { const l = shuffle(lands, rng).sort((a, b) => spare(b) - spare(a))[0]!; take[l]++; }
    const xs = shuffle(lands.flatMap(l => pile[l].slice(0, take[l])), rng), many = (c: string) => xs.filter(f => f.cat === c).length, p = xs.filter(f => PANDAS.includes(f.id)).length;
    const c = xs.filter(f => !fresh(f)).length * 1000 + (p > 1 ? 1e6 : 0) + (hurry && !p ? 500 : 0) + xs.slice(1).filter((f, j) => close(f, xs[j]!)).length * 10 + xs.slice(2).filter((f, j) => f.a === xs[j]!.a && f.a === xs[j + 1]!.a).length * 4 + [...new Set(xs.map(f => f.cat))].reduce((a, k) => a + Math.max(0, many(k) - 2), 0);
    if (c < cost) { cost = c; best = xs; }
  }
  return best;
}

export function plan(game: PartyGame, s: Settings, used: Record<string, boolean>, rng: Rng = Math.random, units: Units = {}): { qs: Planned[]; ids: string[] } {
  const n = s.n[game], secs = s.t[game], key = (id: string) => `${game}_${id}`;
  switch (game) {
    case 'sound': { const xs = pickSounds(n, used, rng); return { ids: xs.map(x => key(x.id)), qs: xs.map(x => ({ game, points: 100, secs, clip: SOUNDS.findIndex(y => y.id === x.clip), ...letters(x.opts, rng) })) }; }
    case 'riddle': { // 40 % easy pictures, 40 % family, 20 % tricky; opens with an easy one
      const easy = Math.round(n * .4), fam = Math.min(n - easy, Math.round(n * .4)), pick = (tier: number, k: number) => draw(game, QUIZ.filter(q => q.tier === tier), k, used, rng);
      const e = pick(1, easy), xs = [...e.slice(0, 1), ...shuffle([...e.slice(1), ...pick(2, fam), ...pick(3, n - easy - fam)], rng)];
      return { ids: xs.map(x => key(x.id)), qs: xs.map(x => ({ game, points: 100, secs, tier: x.tier, text: x.q, show: x.show, fx: x.fx, ...letters(x.opts, rng) })) }; }
    case 'says': { // classic and whole-family challenges take turns; a duel has only classic ones
      const fam = s.duel ? 0 : Math.floor(n / 2), cl = n - fam, a = draw(game, CLASSIC, cl, used, rng), b = draw('perform', PERFORM, fam, used, rng), trick = cl > 1 ? 1 + Math.floor(rng() * (cl - 1)) : -1, qs: Planned[] = [];
      for (let i = 0; i < n; i++) { const j = s.duel ? i : i >> 1; qs.push(!s.duel && i % 2 ? { game, points: 100, secs: Math.min(60, secs * 2), text: b[j]!.text, note: b[j]!.seated, valid: true, family: true } : { game, points: 100, secs, text: a[j]!.text, note: a[j]!.seated, valid: j !== trick && (j === 0 || rng() > .25), family: false }); }
      return { ids: [...a.map(x => key(x.id)), ...b.map(x => `perform_${x.id}`)], qs }; }
    case 'china': { const xs = pickFacts(n, used, rng); return { ids: xs.map(x => key(x.id)), qs: xs.map(x => ({ game, points: 100, secs, text: x.q, emoji: x.emoji, answer: x.a, fact: x.id })) }; }
    case 'hunt': { const xs = draw(game, HUNT, n, used, rng); return { ids: xs.map(x => key(x.id)), qs: xs.map(x => ({ game, points: 100, secs, text: x.text, note: x.tip })) }; }
    case 'likely': { // the categories take turns, starting with everyone
      const open = cats(units), all = [...LIKELY.map(x => ({ ...x, cat: 'all' as Cat })), ...VOTES], piles = Object.fromEntries(open.map(c => [c, draw(game, all.filter(x => x.cat === c), n, used, rng)]));
      const xs = Array.from({ length: n }, (_, i) => { const p = piles[open[i % open.length]!]!; return p[Math.floor(i / open.length) % p.length]!; }); return { ids: xs.map(x => key(x.id)), qs: xs.map(x => ({ game, points: 100, secs, text: x.q, cat: x.cat })) }; }
  }
}

/** Questions that are drawn from together, by the names they are remembered under. */
const PILES: string[][] = [SOUND_BANK.map(x => `sound_${x.id}`), FACTS.map(x => `china_${x.id}`), HUNT.map(x => `hunt_${x.id}`), CLASSIC.map(x => `says_${x.id}`), PERFORM.map(x => `perform_${x.id}`), LIKELY.map(x => `likely_${x.id}`), ...(['adults', 'kids', 'decide'] as Cat[]).map(c => VOTES.filter(x => x.cat === c).map(x => `likely_${x.id}`)), ...[1, 2, 3].map(t => QUIZ.filter(x => x.tier === t).map(x => `riddle_${x.id}`))];
/** What to remember after a draw. Once a pile has been played through (an old question came up), it starts again with only this draw used. */
export function spend(ids: string[], used: Record<string, boolean>): Record<string, true | null> {
  const out: Record<string, true | null> = {};
  for (const pile of PILES) if (ids.some(id => used[id] && pile.includes(id))) for (const id of pile) if (used[id]) out[id] = null;
  for (const id of ids) out[id] = true;
  return out;
}

// ---- moving through the party ---------------------------------------------
export interface Ctx { now: number; units: Units; online: Set<string>; plan: Planned[]; answers: Marks; votes: Marks; done: Marks }
export const at = (g: Game) => `${g.phase}:${g.seq}:${g.gi}`;
const secs = (n: number) => n * 1000;
/** With automatic pace the reveal and leaderboard continue by themselves, otherwise they wait for the host. */
const hold = (g: Game, now: number, s: number) => ({ starts: now + 500, ends: g.settings.auto ? now + 500 + secs(s) : null });

/** The voting rules stay until everyone has understood them. */
const introSecs = (id?: PartyGame) => id === 'likely' ? RULES_SECS : INTRO;
export function start(g: Game, now: number): Game { return { ...lobby(g.settings, g.run), phase: 'intro', seq: `r${g.run}g0`, starts: now + 500, ends: now + 500 + secs(introSecs(g.settings.order[0])) }; }
function open(g: Game, qi: number, ctx: Ctx): Game {
  // somebody may have left since the round was planned: skip a category nobody can answer
  while (ctx.plan[qi]?.cat && !cats(ctx.units).includes(ctx.plan[qi]!.cat!)) qi++;
  const p = ctx.plan[qi]; if (!p) return board(g, ctx.now); const { answer: _, fact: _f, ...q } = p; void _; void _f;
  return { ...g, phase: 'ask', qi, qn: ctx.plan.length, seq: `r${g.run}g${g.gi}q${qi}`, starts: ctx.now + LEAD, ends: ctx.now + LEAD + secs(q.secs), q, res: null, paused: null };
}
const board = (g: Game, now: number): Game => ({ ...g, phase: 'board', ...hold(g, now, BOARD), q: null, res: null, paused: null });
export const finish = (g: Game, now: number): Game => ({ ...g, phase: 'ceremony', starts: now + 500, ends: null, q: null, res: null, paused: null });

/** Who may take part in the creativity vote: anyone whose opposing family found something. */
export const voters = (units: Units, found: Marks) => list(units).filter(u => list(units).some(x => x.team !== u.team && found[x.id] === 'yes'));

/** Works out one question. Pure: same answers in, same points out. */
export function score(g: Game, ctx: Ctx): { res: Result; led: Led; stars: Record<string, number> } {
  const q = g.q!, us = list(ctx.units), ps = people(ctx.units), ans: Marks = byTick(q.game) ? ticked(ctx.units, ctx.answers) : Object.fromEntries(us.filter(u => ctx.answers[u.id] !== undefined).map(u => [u.id, ctx.answers[u.id]!]));
  const pts: Record<string, number> = {}, cre: Record<string, number> = {}, res: Result = {}, stars = { ...g.stars };
  const give = (ok: (p: Person) => boolean) => { for (const p of ps) if (ok(p)) pts[p.id] = q.points; };
  const most = (marks: string[]) => { const counts: Record<string, number> = {}; for (const v of marks) counts[v] = (counts[v] ?? 0) + 1; const top = Math.max(0, ...Object.values(counts)); return { counts, win: Object.keys(counts).filter(k => counts[k] === top) }; };
  if (q.game === 'sound' || q.game === 'riddle' || q.game === 'china') { if (q.game === 'china') res.fact = ctx.plan[g.qi]?.fact; res.answer = ctx.plan[g.qi]?.answer; res.picks = ans; give(p => !!res.answer && ans[p.unit] === res.answer); }
  else if (q.game === 'says') {
    res.picks = ans; const all = (t: Team) => { const xs = ps.filter(p => p.team === t); return xs.length > 0 && xs.every(p => ans[p.id] === 'yes'); };
    give(p => ans[p.id] === 'yes');
    if (q.family) res.all = TEAMS.filter(all);
  } else if (q.game === 'hunt') {
    res.picks = ans; give(p => ans[p.id] === 'yes');
    const has = (id: string) => ps.some(p => p.unit === id && ans[p.id] === 'yes'), ok = us.filter(u => ctx.votes[u.id] && ctx.units[ctx.votes[u.id]!] && ctx.units[ctx.votes[u.id]!]!.team !== u.team && has(ctx.votes[u.id]!)).map(u => ctx.votes[u.id]!);
    if (ok.length) { const { counts, win } = most(ok); res.counts = counts; res.win = win; for (const p of ps) if (win.includes(p.unit) && ans[p.id] === 'yes') cre[p.id] = CREATIVE_BONUS; }
  } else { // secret vote: only totals leave the host, never who chose whom
    const ids = new Set(candidates(ctx.units, q.cat).map(p => p.id)), { counts, win } = most(Object.values(ans).filter(v => ids.has(v)));
    res.counts = counts; res.win = win; for (const w of win) stars[w] = (stars[w] ?? 0) + 1; 
    res.same = us.length > 2 && win.length === 1 && counts[win[0]!] === us.length; give(p => win.includes(ans[p.unit] ?? ''));
  }
  return { res: { ...res, pts, cre }, led: { g: q.game, gi: g.gi, p: pts, c: cre }, stars };
}

/** The next state after the current phase ends, by itself or because the host ends it. */
export function advance(g: Game, ctx: Ctx): Game {
  const { now } = ctx;
  const next = () => g.qi + 1 < g.qn ? open(g, g.qi + 1, ctx) : board(g, now);
  const settle = (): Game => { const s = score(g, ctx); return { ...g, phase: 'reveal', ...hold(g, now, HOLD[g.q!.game]), res: s.res, stars: s.stars, led: { ...g.led, [g.seq]: s.led }, paused: null }; };
  switch (g.phase) {
    case 'intro': return open(g, 0, ctx);
    case 'ask': { const picks = g.q!.game === 'hunt' && g.settings.creative ? ticked(ctx.units, ctx.answers) : {}; return voters(ctx.units, treasures(picks, ctx.done)).length > 0 ? { ...g, phase: 'vote', starts: now + 500, ends: now + 500 + secs(VOTE), res: { picks }, paused: null } : settle(); }
    case 'vote': return settle(); // ending the vote keeps the points for finding something
    case 'reveal': return next();
    case 'board': return g.gi + 1 < g.order.length ? { ...g, phase: 'intro', gi: g.gi + 1, qi: -1, qn: 0, seq: `r${g.run}g${g.gi + 1}`, starts: now + 500, ends: now + 500 + secs(introSecs(g.order[g.gi + 1])), q: null, res: null, paused: null } : finish(g, now);
    default: return g;
  }
}
export const endRound = (g: Game, now: number) => ['intro', 'ask', 'vote', 'reveal'].includes(g.phase) ? board(g, now) : g;

/** Time is up, or every connected player has answered. Phones that are away never hold up the party. */
export function due(g: Game, c: { now: number; units: Units; online: Set<string>; done: Marks; voted: Marks }): boolean {
  if (g.paused || g.phase === 'lobby' || g.phase === 'ceremony') return false;
  const early = (xs: Unit[], marks: Marks) => { const on = xs.filter(u => c.online.has(u.id)); return on.length > 0 && on.every(u => marks[u.id]); };
  if (g.phase === 'intro' && g.order[g.gi] === 'likely' && c.now > g.starts + MAP + 1500) { const on = list(c.units).filter(u => c.online.has(u.id)); if (on.length && on.every(u => u.ready)) return true; }
  if (g.phase === 'ask' && c.now > g.starts + 1200 && early(list(c.units), c.done)) return true;
  if (g.phase === 'vote' && c.now > g.starts + 1200 && early(voters(c.units, treasures(g.res?.picks ?? {}, c.done)), c.voted)) return true;
  return g.ends !== null && c.now >= g.ends + (g.phase === 'ask' || g.phase === 'vote' ? GRACE : 0);
}
export const pause = (g: Game, now: number): Game => g.paused || g.phase === 'lobby' || g.phase === 'ceremony' ? g : { ...g, paused: now };
export const resume = (g: Game, now: number): Game => g.paused ? { ...g, starts: g.starts + now - g.paused, ends: g.ends === null ? null : g.ends + now - g.paused, paused: null } : g;

/** Ten seconds more with a surprising answer, up to a minute ahead. The party always goes on by itself. */
export const linger = (g: Game, now: number): Game | null => g.phase !== 'reveal' || g.q?.game !== 'china' || g.paused || g.ends === null ? null : { ...g, ends: Math.min(now + 60_000, Math.max(now, g.ends) + MORE) };

// ---- scores ----------------------------------------------------------------
export interface Tally { total: number; before: number; roundStart: number; round: number; gain: number; g: Record<PartyGame, number> }
export interface FamTally { total: number; before: number; roundStart: number }
/** Everything is added up from the ledger every time, so no total can drift. A family is always exactly the sum of its people. */
export function tally(g: Game, units: Units): { one: Record<string, Tally>; fam: Record<Team, FamTally> } {
  const one: Record<string, Tally> = {}, ps = people(units), fam = { snow: { total: 0, before: 0, roundStart: 0 }, star: { total: 0, before: 0, roundStart: 0 } };
  const cur = g.phase === 'reveal' ? g.seq : '';
  for (const p of ps) one[p.id] = { total: 0, before: 0, roundStart: 0, round: 0, gain: 0, g: { sound: 0, riddle: 0, says: 0, hunt: 0, likely: 0, china: 0 } };
  for (const [seq, l] of Object.entries(g.led)) {
    for (const part of [l.p, l.c]) for (const [id, v] of Object.entries(part ?? {})) { const t = one[id]; if (!t) continue; t.total += v; if (seq !== cur) t.before += v; else t.gain += v; if (l.g !== 'fix') { t.g[l.g] += v; } if (l.g !== 'fix' && l.gi === g.gi) t.round += v; else t.roundStart += v; }
  }
  for (const p of ps) { const t = one[p.id]!; for (const k of ['total', 'before', 'roundStart'] as const) { t[k] = Math.max(0, t[k]); fam[p.team][k] += t[k]; } }
  return { one, fam };
}
/** Equal points share a place: 1, 2, 2, 4. */
export const places = (s: Record<string, number>): Record<string, number> => Object.fromEntries(Object.keys(s).map(k => [k, 1 + Object.values(s).filter(v => v > s[k]!).length]));
export const correct = (g: Game, units: Units, person: string, delta: number, id: string): Game => { const have = tally(g, units).one[person]?.total; if (have === undefined || g.led[`fix${id}`]) return g; return { ...g, led: { ...g.led, [`fix${id}`]: { g: 'fix', gi: -1, p: { [person]: Math.max(-have, delta) } } } }; };
/** 0 to 5: how festively a village is decorated. */
export const glow = (score: number, g: Game, units: Units) => { const n = g.order.reduce((a, x) => a + g.settings.n[x], 0), full = Math.max(400, n * 100 * Math.max(1, people(units).length / 2) * .6); return score <= 0 ? 0 : Math.min(5, 1 + Math.floor(score / full * 5)); };

export function checkSettings(s: Settings): Settings {
  const cl = (v: number, a: number, b: number) => Math.min(b, Math.max(a, Math.round(v) || a)), order = [...new Set(s.order)].filter(g => g in DEFAULTS.n);
  return { ...s, creative: s.creative && !s.duel, order: shown(order, s.duel), n: Object.fromEntries(Object.entries(s.n).map(([k, v]) => [k, cl(v, 1, 20)])) as Settings['n'], t: Object.fromEntries(Object.entries(s.t).map(([k, v]) => [k, cl(v, 10, 120)])) as Settings['t'] };
}
