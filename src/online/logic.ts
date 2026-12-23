import type { AgeGroup, Bi, GameId } from '../data/types';
import { SOUNDS } from '../data/sounds';
import { LIKELY } from '../data/likely';
import { CLASSIC, HUNT, PERFORM, QUIZ, type Opt } from './content';

export type Team = 'snow' | 'star';
export const TEAMS: Team[] = ['snow', 'star'];
export const other = (t: Team): Team => t === 'snow' ? 'star' : 'snow';
export interface Child { name: string; avatar: string; age?: AgeGroup }
/** One smartphone: an adult, alone or paired with a child. Shares one answer and one score. */
export interface Unit { id: string; uid: string; name: string; avatar: string; team: Team; ready?: boolean; n: number; child?: Child; speaker?: number; captain?: number }
export type Units = Record<string, Unit>;
export interface Person { id: string; unit: string; name: string; avatar: string; team: Team; child: boolean }

export type Phase = 'lobby' | 'intro' | 'ask' | 'vote' | 'reveal' | 'board' | 'ceremony';
export interface Settings { n: Record<GameId, number>; t: Record<GameId, number>; order: GameId[]; auto: boolean; music: boolean; sfx: boolean; creative: boolean; double: boolean }
export interface Question {
  game: GameId; points: number; secs: number;
  text?: Bi; note?: Bi; show?: string[]; fx?: 'sil' | 'zoom' | 'mem' | 'sum'; tier?: number;
  /** Index into SOUNDS: never shown, so nothing on screen gives the answer away. */
  clip?: number;
  opts?: (Opt & { k: string })[];
  /** Unicorn Says: did the unicorn really say it, and is it a whole-family challenge? */
  valid?: boolean; family?: boolean;
}
export type Planned = Question & { answer?: string };
export interface Result { answer?: string; picks?: Record<string, string>; counts?: Record<string, number>; win?: string[]; pts?: Record<string, number>; fam?: Partial<Record<Team, number>>; cre?: Record<string, number> }
/** One row per question. Keyed by question, so settling twice can never pay twice. */
export interface Led { g: GameId | 'fix'; gi: number; p?: Record<string, number>; f?: Partial<Record<Team, number>>; c?: Record<string, number> }
export interface Game {
  phase: Phase; run: number; settings: Settings; order: GameId[]; gi: number; qi: number; qn: number; seq: string;
  starts: number; ends: number | null; paused: number | null; q: Question | null; res: Result | null; led: Record<string, Led>; stars: Record<string, number>;
}
export type Marks = Record<string, string>;

export const DEFAULTS: Settings = {
  n: { sound: 8, riddle: 10, says: 6, hunt: 5, likely: 8 }, t: { sound: 20, riddle: 30, says: 20, hunt: 45, likely: 20 },
  order: ['sound', 'riddle', 'says', 'hunt', 'likely'], auto: true, music: true, sfx: true, creative: true, double: false,
};
/** Names used online, where riddles become a picture quiz and the hunt spans two homes. */
export const NAMES: Record<GameId, Bi> = { sound: ['魔法声音猜猜猜', 'Guess the Sound'], riddle: ['圣诞脑洞大挑战', 'Christmas Quiz'], says: ['独角兽说', 'Unicorn Says'], hunt: ['跨城圣诞寻宝', 'Christmas Treasure Hunt'], likely: ['谁最有可能', "Who's Most Likely To"] };
export const LEAD = 4000, GRACE = 2000, VOTE = 45, FAMILY_BONUS = 50, CREATIVE_BONUS = 50;
const HOLD: Record<GameId, number> = { sound: 11, riddle: 12, says: 10, hunt: 11, likely: 15 }, INTRO = 12, BOARD = 24;

export const lobby = (settings: Settings = DEFAULTS, run = 1): Game => ({ phase: 'lobby', run, settings, order: settings.order, gi: 0, qi: -1, qn: 0, seq: 'lobby', starts: 0, ends: null, paused: null, q: null, res: null, led: {}, stars: {} });
/** The database drops empty objects and nulls; put them back. */
export const norm = (g: Partial<Game> | null | undefined): Game | null => g?.phase && g.settings ? { ...lobby(), ...g, settings: { ...DEFAULTS, ...g.settings }, order: g.order ?? DEFAULTS.order, ends: g.ends ?? null, paused: g.paused ?? null, q: g.q ?? null, res: g.res ?? null, led: g.led ?? {}, stars: g.stars ?? {} } as Game : null;
export const strip = <X,>(x: X): X => JSON.parse(JSON.stringify(x)) as X;

export const list = (units: Units) => Object.values(units).filter(u => u?.name).sort((a, b) => a.n - b.n || (a.id < b.id ? -1 : 1));
export const people = (units: Units): Person[] => list(units).flatMap(u => [
  ...(u.child ? [{ id: `${u.id}_c`, unit: u.id, name: u.child.name, avatar: u.child.avatar, team: u.team, child: true }] : []),
  { id: `${u.id}_a`, unit: u.id, name: u.name, avatar: u.avatar, team: u.team, child: false }]);
export const label = (u: Unit) => u.child ? `${u.child.name} & ${u.name}` : u.name;
const role = (key: 'speaker' | 'captain') => (units: Units, online: Set<string>, team: Team): Unit | undefined => { const t = list(units).filter(u => u.team === team), on = t.filter(u => online.has(u.id)); return (on.length ? on : t).reduce<Unit | undefined>((best, u) => !best || (u[key] ?? 0) > (best[key] ?? 0) ? u : best, undefined); };
/** The chosen phone, or the family's first connected phone when it is away. */
export const speakerOf = role('speaker'), captainOf = role('captain');

// ---- planning a round ------------------------------------------------------
type Rng = () => number;
export const shuffle = <X,>(xs: readonly X[], rng: Rng): X[] => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a; };
/** Unused items first; repeats only once everything has been played. */
const draw = <X extends { id: string }>(game: string, xs: readonly X[], n: number, used: Record<string, boolean>, rng: Rng) => shuffle(xs, rng).sort((a, b) => Number(!!used[`${game}_${a.id}`]) - Number(!!used[`${game}_${b.id}`])).slice(0, n);
const letters = (opts: Opt[], rng: Rng) => { const o = shuffle(opts.map((x, i) => ({ ...x, right: i === 0 })), rng); return { opts: o.map(({ t, art }, i) => ({ k: 'ABCD'[i]!, t, art })), answer: 'ABCD'[o.findIndex(x => x.right)]! }; };
/** Sounds that are easily mixed up never appear as choices for each other. */
const ALIKE = [['sleighbells', 'churchbells', 'doorbell', 'alarm', 'clock'], ['thunder', 'fireworks', 'applause', 'rain', 'fire', 'crunch'], ['rain', 'waves', 'toilet'], ['paper', 'present', 'crunch', 'fire'], ['snore', 'pig', 'lion'], ['fart', 'elephant', 'carhorn', 'duck'], ['airplane', 'thunder', 'waves'], ['knock', 'clock', 'horse'], ['cow', 'sheep']];
const alike = (a: string, b: string) => ALIKE.some(g => g.includes(a) && g.includes(b));

export function plan(game: GameId, s: Settings, used: Record<string, boolean>, rng: Rng = Math.random): { qs: Planned[]; ids: string[] } {
  const n = s.n[game], secs = s.t[game], key = (id: string) => `${game}_${id}`;
  switch (game) {
    case 'sound': { const xs = draw(game, SOUNDS, n, used, rng); return { ids: xs.map(x => key(x.id)), qs: xs.map(x => {
      const wrong: typeof SOUNDS = []; for (const y of shuffle(SOUNDS, rng)) if (wrong.length < 3 && y.id !== x.id && ![x, ...wrong].some(z => alike(y.id, z.id))) wrong.push(y);
      return { game, points: 100, secs, clip: SOUNDS.indexOf(x), ...letters([x, ...wrong].map(y => ({ t: y.answer, art: y.art })), rng) }; }) }; }
    case 'riddle': { // 40 % easy pictures, 40 % family, 20 % tricky; opens with an easy one
      const easy = Math.round(n * .4), fam = Math.min(n - easy, Math.round(n * .4)), pick = (tier: number, k: number) => draw(game, QUIZ.filter(q => q.tier === tier), k, used, rng);
      const e = pick(1, easy), xs = [...e.slice(0, 1), ...shuffle([...e.slice(1), ...pick(2, fam), ...pick(3, n - easy - fam)], rng)];
      return { ids: xs.map(x => key(x.id)), qs: xs.map(x => ({ game, points: x.tier === 3 ? 150 : 100, secs, tier: x.tier, text: x.q, show: x.show, fx: x.fx, ...letters(x.opts, rng) })) }; }
    case 'says': { // classic and whole-family challenges take turns
      const fam = Math.floor(n / 2), cl = n - fam, a = draw(game, CLASSIC, cl, used, rng), b = draw('perform', PERFORM, fam, used, rng), trick = cl > 1 ? 1 + Math.floor(rng() * (cl - 1)) : -1, qs: Planned[] = [];
      for (let i = 0; i < n; i++) { const j = i >> 1; qs.push(i % 2 ? { game, points: 100, secs: Math.min(60, secs * 2), text: b[j]!.text, note: b[j]!.seated, valid: true, family: true } : { game, points: 100, secs, text: a[j]!.text, note: a[j]!.seated, valid: j !== trick && (j === 0 || rng() > .25), family: false }); }
      return { ids: [...a.map(x => key(x.id)), ...b.map(x => `perform_${x.id}`)], qs }; }
    case 'hunt': { const xs = draw(game, HUNT, n, used, rng); return { ids: xs.map(x => key(x.id)), qs: xs.map(x => ({ game, points: 100, secs, text: x.text, note: x.tip })) }; }
    case 'likely': { const xs = draw(game, LIKELY, n, used, rng); return { ids: xs.map(x => key(x.id)), qs: xs.map(x => ({ game, points: 100, secs, text: x.q })) }; }
  }
}

// ---- moving through the party ---------------------------------------------
export interface Ctx { now: number; units: Units; online: Set<string>; plan: Planned[]; answers: Marks; votes: Marks; done: Marks }
export const at = (g: Game) => `${g.phase}:${g.seq}:${g.gi}`;
export const doubled = (g: Game) => g.settings.double && g.gi === g.order.length - 1;
const secs = (n: number) => n * 1000;
/** With automatic pace the reveal and leaderboard continue by themselves, otherwise they wait for the host. */
const hold = (g: Game, now: number, s: number) => ({ starts: now + 500, ends: g.settings.auto ? now + 500 + secs(s) : null });

export function start(g: Game, now: number): Game { return { ...lobby(g.settings, g.run), phase: 'intro', seq: `r${g.run}g0`, starts: now + 500, ends: now + 500 + secs(INTRO) }; }
function open(g: Game, qi: number, ctx: Ctx): Game {
  const p = ctx.plan[qi]; if (!p) return board(g, ctx.now); const { answer: _, ...q } = p; void _;
  return { ...g, phase: 'ask', qi, qn: ctx.plan.length, seq: `r${g.run}g${g.gi}q${qi}`, starts: ctx.now + LEAD, ends: ctx.now + LEAD + secs(q.secs), q, res: null, paused: null };
}
const board = (g: Game, now: number): Game => ({ ...g, phase: 'board', ...hold(g, now, BOARD), q: null, res: null, paused: null });
export const finish = (g: Game, now: number): Game => ({ ...g, phase: 'ceremony', starts: now + 500, ends: null, q: null, res: null, paused: null });

/** Who may take part in the creativity vote: anyone whose opposing family found something. */
export const voters = (units: Units, found: Marks) => list(units).filter(u => list(units).some(x => x.team !== u.team && found[x.id] === 'yes'));

/** Works out one question. Pure: same answers in, same points out. */
export function score(g: Game, ctx: Ctx): { res: Result; led: Led; stars: Record<string, number> } {
  const q = g.q!, us = list(ctx.units), m = doubled(g) ? 2 : 1, ans = Object.fromEntries(us.filter(u => ctx.answers[u.id] !== undefined).map(u => [u.id, ctx.answers[u.id]!]));
  const pts: Record<string, number> = {}, fam: Partial<Record<Team, number>> = {}, cre: Record<string, number> = {}, res: Result = {}, stars = { ...g.stars };
  const give = (ok: (u: Unit) => boolean) => { for (const u of us) if (ok(u)) pts[u.id] = q.points * m; };
  const most = (marks: string[]) => { const counts: Record<string, number> = {}; for (const v of marks) counts[v] = (counts[v] ?? 0) + 1; const top = Math.max(0, ...Object.values(counts)); return { counts, win: Object.keys(counts).filter(k => counts[k] === top) }; };
  if (q.game === 'sound' || q.game === 'riddle') { res.answer = ctx.plan[g.qi]?.answer; res.picks = ans; give(u => !!res.answer && ans[u.id] === res.answer); }
  else if (q.game === 'says') {
    res.picks = ans; const all = (t: Team) => { const xs = us.filter(u => u.team === t); return xs.some(u => ans[u.id] === 'family') || (xs.length > 0 && xs.every(u => ans[u.id] === 'yes')); };
    // The captain speaks for the family; anyone who said "not this time" keeps that answer.
    give(u => ans[u.id] === 'yes' || ans[u.id] === 'family' || (!!q.family && all(u.team) && ans[u.id] !== 'no'));
    if (q.family) for (const t of TEAMS) if (all(t)) fam[t] = FAMILY_BONUS * m;
  } else if (q.game === 'hunt') {
    res.picks = ans; give(u => ans[u.id] === 'yes');
    const ok = us.filter(u => ctx.votes[u.id] && ctx.units[ctx.votes[u.id]!] && ctx.units[ctx.votes[u.id]!]!.team !== u.team && ans[ctx.votes[u.id]!] === 'yes').map(u => ctx.votes[u.id]!);
    if (ok.length) { const { counts, win } = most(ok); res.counts = counts; res.win = win; for (const w of win) cre[w] = CREATIVE_BONUS * m; }
  } else { // secret vote: only totals leave the host, never who chose whom
    const ids = new Set(people(ctx.units).map(p => p.id)), { counts, win } = most(Object.values(ans).filter(v => ids.has(v)));
    res.counts = counts; res.win = win; for (const w of win) stars[w] = (stars[w] ?? 0) + 1; give(u => win.includes(ans[u.id] ?? ''));
  }
  return { res: { ...res, pts, fam, cre }, led: { g: q.game, gi: g.gi, p: pts, f: fam, c: cre }, stars };
}

/** The next state after the current phase ends, or is skipped by the host. */
export function advance(g: Game, ctx: Ctx, skip = false): Game {
  const { now } = ctx;
  const next = () => g.qi + 1 < g.qn ? open(g, g.qi + 1, ctx) : board(g, now);
  const settle = (): Game => { const s = score(g, ctx); return { ...g, phase: 'reveal', ...hold(g, now, HOLD[g.q!.game]), res: s.res, stars: s.stars, led: { ...g.led, [g.seq]: s.led }, paused: null }; };
  switch (g.phase) {
    case 'intro': return open(g, 0, ctx);
    case 'ask': if (skip) return next(); return g.q!.game === 'hunt' && g.settings.creative && voters(ctx.units, ctx.answers).length > 0 ? { ...g, phase: 'vote', starts: now + 500, ends: now + 500 + secs(VOTE), res: { picks: ctx.answers }, paused: null } : settle();
    case 'vote': return settle(); // skipping the vote keeps the points for finding something
    case 'reveal': return next();
    case 'board': return g.gi + 1 < g.order.length ? { ...g, phase: 'intro', gi: g.gi + 1, qi: -1, qn: 0, seq: `r${g.run}g${g.gi + 1}`, starts: now + 500, ends: now + 500 + secs(INTRO), q: null, res: null, paused: null } : finish(g, now);
    default: return g;
  }
}
export const endRound = (g: Game, now: number) => ['intro', 'ask', 'vote', 'reveal'].includes(g.phase) ? board(g, now) : g;

/** Time is up, or every connected player has answered. Phones that are away never hold up the party. */
export function due(g: Game, c: { now: number; units: Units; online: Set<string>; done: Marks; voted: Marks }): boolean {
  if (g.paused || g.phase === 'lobby' || g.phase === 'ceremony') return false;
  const early = (xs: Unit[], marks: Marks) => { const on = xs.filter(u => c.online.has(u.id)); return on.length > 0 && on.every(u => marks[u.id]); };
  if (g.phase === 'ask' && c.now > g.starts + 1200 && early(list(c.units), c.done)) return true;
  if (g.phase === 'vote' && c.now > g.starts + 1200 && early(voters(c.units, c.done), c.voted)) return true;
  return g.ends !== null && c.now >= g.ends + (g.phase === 'ask' || g.phase === 'vote' ? GRACE : 0);
}
export const pause = (g: Game, now: number): Game => g.paused || g.phase === 'lobby' || g.phase === 'ceremony' ? g : { ...g, paused: now };
export const resume = (g: Game, now: number): Game => g.paused ? { ...g, starts: g.starts + now - g.paused, ends: g.ends === null ? null : g.ends + now - g.paused, paused: null } : g;

// ---- scores ----------------------------------------------------------------
export interface Tally { total: number; before: number; roundStart: number; round: number; gain: number; g: Record<GameId, number> }
export interface FamTally { total: number; before: number; bonus: number; roundStart: number }
/** Everything is added up from the ledger every time, so no total can drift. A pair counts once. */
export function tally(g: Game, units: Units): { unit: Record<string, Tally>; fam: Record<Team, FamTally> } {
  const unit: Record<string, Tally> = {}, fam = { snow: { total: 0, before: 0, bonus: 0, roundStart: 0 }, star: { total: 0, before: 0, bonus: 0, roundStart: 0 } };
  const cur = g.phase === 'reveal' ? g.seq : '';
  for (const u of list(units)) unit[u.id] = { total: 0, before: 0, roundStart: 0, round: 0, gain: 0, g: { sound: 0, riddle: 0, says: 0, hunt: 0, likely: 0 } };
  for (const [seq, l] of Object.entries(g.led)) {
    for (const part of [l.p, l.c]) for (const [id, v] of Object.entries(part ?? {})) { const t = unit[id]; if (!t) continue; t.total += v; if (seq !== cur) t.before += v; else t.gain += v; if (l.g !== 'fix') { t.g[l.g] += v; } if (l.g !== 'fix' && l.gi === g.gi) t.round += v; else t.roundStart += v; }
    for (const t of TEAMS) { const v = l.f?.[t] ?? 0; fam[t].total += v; fam[t].bonus += v; if (seq !== cur) fam[t].before += v; if (l.gi !== g.gi) fam[t].roundStart += v; }
  }
  for (const u of list(units)) { const t = unit[u.id]!; for (const k of ['total', 'before', 'roundStart'] as const) { t[k] = Math.max(0, t[k]); fam[u.team][k] += t[k]; } }
  return { unit, fam };
}
/** Equal points share a place: 1, 2, 2, 4. */
export const places = (s: Record<string, number>): Record<string, number> => Object.fromEntries(Object.keys(s).map(k => [k, 1 + Object.values(s).filter(v => v > s[k]!).length]));
export const correct = (g: Game, units: Units, unit: string, delta: number, id: string): Game => { const have = tally(g, units).unit[unit]?.total; if (have === undefined || g.led[`fix${id}`]) return g; return { ...g, led: { ...g.led, [`fix${id}`]: { g: 'fix', gi: -1, p: { [unit]: Math.max(-have, delta) } } } }; };
/** 0 to 5: how festively a village is decorated. */
export const glow = (score: number, g: Game, units: Units) => { const n = g.order.reduce((a, x) => a + g.settings.n[x], 0), full = Math.max(400, n * 100 * Math.max(1, list(units).length / 2) * .6); return score <= 0 ? 0 : Math.min(5, 1 + Math.floor(score / full * 5)); };

export function checkSettings(s: Settings): Settings {
  const cl = (v: number, a: number, b: number) => Math.min(b, Math.max(a, Math.round(v) || a)), order = [...new Set(s.order)].filter(g => g in DEFAULTS.n);
  return { ...s, order: order.length ? order : DEFAULTS.order, n: Object.fromEntries(Object.entries(s.n).map(([k, v]) => [k, cl(v, 1, 20)])) as Settings['n'], t: Object.fromEntries(Object.entries(s.t).map(([k, v]) => [k, cl(v, 10, 120)])) as Settings['t'] };
}
