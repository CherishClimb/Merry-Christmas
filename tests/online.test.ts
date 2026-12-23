import { describe, expect, it } from 'vitest';
import { CLASSIC, HUNT, PERFORM, QUIZ, TITLES, VOTES } from '../src/online/content';
import { parseConfig } from '../src/online/config';
import { SOUNDS } from '../src/data/sounds';
import { LIKELY } from '../src/data/likely';
import { hasPicture } from '../src/art/Pictures';
import { DEFAULTS, advance, candidates, cats, captainOf, checkSettings, correct, due, endRound, glow, lobby, norm, pause, people, places, plan, resume, score, start, strip, tally, voters, tick, treasures, type Ctx, type Game, type Planned, type Units } from '../src/online/logic';

const rng = (seed = 7) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const kid = (name: string) => ({ name, avatar: 'babyunicorn', age: 'little' as const });
const U: Units = Object.fromEntries([['a', 'Papa', 'snow', 'Baby'], ['b', 'Mama', 'snow', 'Lucy'], ['c', 'Grandma', 'snow'], ['d', 'Vater', 'star', 'Tim'], ['e', 'Mutter', 'star', 'Mia'], ['f', 'Godmother', 'star']].map(([id, name, team, child], n) => [id, { id, uid: id, name, avatar: 'fox', team, n, ...(child ? { child: kid(child) } : {}) }])) as Units;
const ctx = (o: Partial<Ctx> = {}): Ctx => ({ now: 1000, units: U, online: new Set(Object.keys(U)), plan: [], answers: {}, votes: {}, done: {}, ...o });
const asking = (q: Partial<Planned>, o: Partial<Game> = {}): [Game, Planned[]] => { const p = { game: 'sound', points: 100, secs: 20, ...q } as Planned, g = advance({ ...start(lobby(), 0), ...o }, ctx({ plan: [p] })); return [g, [p]]; };

describe('content', () => {
  const both = (v: readonly string[]) => /[\u4e00-\u9fff]/.test(v[0]!) && /[A-Za-z0-9]/.test(v[1]!) && !/[\u4e00-\u9fff]/.test(v[1]!);
  it('has enough of everything', () => { expect(SOUNDS.length).toBeGreaterThanOrEqual(30); expect(QUIZ.length).toBeGreaterThanOrEqual(60); expect(CLASSIC.length + PERFORM.length).toBeGreaterThanOrEqual(40); expect(HUNT.length).toBeGreaterThanOrEqual(40); expect(LIKELY.length).toBeGreaterThanOrEqual(50); });
  it('uses unique ids, four different bilingual choices and real pictures', () => {
    for (const xs of [QUIZ, HUNT, PERFORM, CLASSIC, LIKELY, SOUNDS]) expect(new Set(xs.map(x => x.id)).size).toBe(xs.length);
    for (const q of QUIZ) { expect(both(q.q), q.id).toBe(true); expect(q.opts.length, q.id).toBe(4); expect(new Set(q.opts.map(o => o.t[1])).size, q.id).toBe(4); for (const o of q.opts) { expect(both(o.t), `${q.id} ${o.t}`).toBe(true); if (o.art) expect(hasPicture(o.art), `${q.id} ${o.art}`).toBe(true); } for (const s of q.show ?? []) expect(hasPicture(s), `${q.id} ${s}`).toBe(true); }
    for (const x of [...HUNT, ...PERFORM, ...CLASSIC]) expect(both(x.text), x.id).toBe(true); for (const t of TITLES) expect(both(t)).toBe(true); for (const x of VOTES) expect(both(x.q), x.id).toBe(true); expect(new Set([...LIKELY, ...VOTES].map(x => x.id)).size).toBe(LIKELY.length + VOTES.length);
  });
  it('memory questions are answerable', () => { for (const q of QUIZ.filter(q => q.fx === 'mem')) { const seen = q.opts.map(o => q.show!.includes(o.art!)); expect(seen, q.id).toEqual(/not/.test(q.q[1]) ? [false, true, true, true] : [true, false, false, false]); } });
});

describe('configuration', () => {
  it('reads the snippet exactly as Firebase shows it', () => { const s = `const firebaseConfig = {\n  apiKey: "AIza-x",\n  authDomain: "p.firebaseapp.com",\n  databaseURL: "https://p-default-rtdb.europe-west1.firebasedatabase.app",\n  projectId: "p",\n  appId: "1:2:web:3"\n};`; expect(parseConfig(s)).toMatchObject({ apiKey: 'AIza-x', projectId: 'p', databaseURL: 'https://p-default-rtdb.europe-west1.firebasedatabase.app' }); expect(parseConfig('{"apiKey":"k","databaseURL":"https://d"}')).toEqual({ apiKey: 'k', databaseURL: 'https://d' }); for (const x of [undefined, '', '{ apiKey: "YOUR_API_KEY", databaseURL: "https://x" }', '{ apiKey: "k" }']) expect(parseConfig(x)).toBeNull(); });
});

describe('planning', () => {
  it('quiz mixes 40/40/20, opens easy, spreads the right answer', () => { const { qs } = plan('riddle', DEFAULTS, {}, rng()); expect([1, 2, 3].map(t => qs.filter(q => q.tier === t).length)).toEqual([4, 4, 2]); expect(qs[0]!.tier).toBe(1); for (const q of qs) { expect(q.points).toBe(q.tier === 3 ? 150 : 100); expect('ABCD').toContain(q.answer); } const all = Array.from({ length: 30 }, (_, i) => plan('sound', DEFAULTS, {}, rng(i + 1)).qs.map(q => q.answer)).flat(); expect(new Set(all).size).toBe(4); });
  it('sound answers match the clip', () => { for (const q of plan('sound', { ...DEFAULTS, n: { ...DEFAULTS.n, sound: 20 } }, {}, rng(3)).qs) expect(q.opts!.find(o => o.k === q.answer)!.t).toEqual(SOUNDS[q.clip!]!.answer); });
  it('does not repeat until everything was used', () => { const used: Record<string, boolean> = {}, r = rng(5), s = { ...DEFAULTS, n: { ...DEFAULTS.n, hunt: 20 } }, seen: string[] = []; for (let i = 0; i < 2; i++) { const { ids } = plan('hunt', s, used, r); ids.forEach(x => { used[x] = true; }); seen.push(...ids); } expect(new Set(seen).size).toBe(40); });
  it('Unicorn Says alternates and always has a trick', () => { for (let i = 1; i < 20; i++) { const { qs } = plan('says', DEFAULTS, {}, rng(i)); expect(qs.map(q => q.family)).toEqual([false, true, false, true, false, true]); expect(qs.some(q => !q.valid)).toBe(true); expect(qs[0]!.valid).toBe(true); expect(qs[1]!.secs).toBe(60); } });
});

describe('scoring', () => {
  it('sound and quiz pay only the right answer', () => { const [g, p] = asking({ answer: 'B', points: 150 }); const s = score(g, ctx({ plan: p, answers: { a: 'B', b: 'A', f: 'B', ghost: 'B' } })); expect(s.led.p).toEqual({ a_a: 150, a_c: 150, f_a: 150 }); expect(s.res.picks).toEqual({ a: 'B', b: 'A', f: 'B' }); });
  it('the answer is not in the public question', () => { const [g] = asking({ answer: 'B' }); expect(JSON.stringify(g)).not.toContain('answer'); });
  it('captains tick for their family, bonus only when everybody did it', () => {
    const [g, p] = asking({ game: 'says', family: true, valid: true });
    const s = score(g, ctx({ plan: p, answers: { a: tick(['a_a', 'a_c', 'b_a', 'b_c', 'c_a']), b: 'here', d: tick(['d_c', 'e_a', 'f_a']) } })); expect(s.led.f).toEqual({ snow: 50 }); expect(s.led.p).toEqual({ a_a: 100, a_c: 100, b_a: 100, b_c: 100, c_a: 100, d_c: 100, e_a: 100, f_a: 100 }); expect(s.res.picks).toMatchObject({ a_c: 'yes', d_a: 'no', d_c: 'yes', e_c: 'no' });
    const t = score(g, ctx({ plan: p, answers: { a: tick(['d_a', 'e_a']), b: 'yes', d: tick([]) } })); expect(t.led.p).toEqual({}); expect(t.led.f).toEqual({}); // no points for the other family, for ticking yourself without being captain, or for nobody
    const [c, cp] = asking({ game: 'says', family: false, valid: false }); expect(score(c, ctx({ plan: cp, answers: { a: tick(people(U).slice(0, 5).map(p => p.id)) } })).led.f).toEqual({});
  });
  it('a tick for twelve phones fits the server limit', () => { const ids = Array.from({ length: 12 }, (_, i) => `${1000 + i}abcdefghijklmnopqrstuvwx`); expect(tick(ids.flatMap(id => [`${id}_a`, `${id}_c`])).length).toBeLessThan(80); });
  it('creativity votes: opposing finders only, ties share', () => {
    const [g, p] = asking({ game: 'hunt' }), answers = { a: tick(['a_a', 'b_c']), d: tick(['d_a', 'd_c']) }, done = { a: 'yes', b: 'yes', c: 'yes', d: 'yes', e: 'yes', f: 'yes' };
    const v = advance(g, ctx({ plan: p, answers, done })); expect(v.phase).toBe('vote'); expect(voters(U, treasures(v.res!.picks!, done)).length).toBe(6);
    const s = score(v, ctx({ plan: p, answers, votes: { a: 'd', b: 'd', c: 'e', d: 'a', e: 'a', f: 'e' } })); expect(s.led.c).toEqual({ d_a: 50, d_c: 50, a_a: 50 }); expect(s.led.p).toEqual({ a_a: 100, b_c: 100, d_a: 100, d_c: 100 });
    expect(advance({ ...g, settings: { ...g.settings, creative: false } }, ctx({ plan: p, answers, done })).phase).toBe('reveal'); expect(advance(g, ctx({ plan: p, answers: { a: tick([]) }, done })).phase).toBe('reveal');
  });
  it('secret vote publishes totals only, ties all count', () => { const [g, p] = asking({ game: 'likely' }), r = advance(g, ctx({ plan: p, answers: { a: 'b_c', b: 'b_c', c: 'a_a', d: 'a_a', e: 'f_a' } })); expect(r.res!.counts).toEqual({ b_c: 2, a_a: 2, f_a: 1 }); expect(r.res!.picks).toBeUndefined(); expect(r.led[r.seq]!.p).toEqual({}); expect(r.led[r.seq]!.u).toEqual({ a: 100, b: 100, c: 100, d: 100 }); const t = tally(r, U); expect(t.one.a_a!.total).toBe(100); expect(t.one.a_c!.total).toBe(100); expect(t.fam.snow.total).toBe(300); expect(t.fam.star.total).toBe(100); expect(t.fam.snow.before).toBe(0); expect(r.stars).toEqual({ b_c: 1, a_a: 1 }); });
  it('all teams agreeing earns 50 more, an empty vote earns nothing', () => { const [g, p] = asking({ game: 'likely', cat: 'all' }), all = (v: string) => Object.fromEntries(Object.keys(U).map(k => [k, v])); const r = advance(g, ctx({ plan: p, answers: all('c_a') })); expect(r.res!.same).toBe(true); expect(Object.values(r.led[r.seq]!.u!)).toEqual([150, 150, 150, 150, 150, 150]); const { f: _, ...five } = all('c_a'); void _; expect(advance(g, ctx({ plan: p, answers: five })).led[g.seq]!.u!.a).toBe(100); const none = advance(g, ctx({ plan: p })); expect(none.led[none.seq]!.u).toEqual({}); expect(none.res!.win).toEqual([]); expect(tally(none, U).fam.snow.total).toBe(0); });
  it('categories limit who can be chosen and need enough people', () => {
    expect(cats(U)).toEqual(['all', 'kids', 'adults', 'decide']); const solo: Units = { c: U.c!, f: U.f! }, one: Units = { a: U.a!, c: U.c! }; expect(cats(solo)).toEqual(['all', 'adults']); expect(cats(one)).toEqual(['all', 'adults', 'decide']); expect(candidates(U, 'kids').length).toBe(4); expect(candidates(U, 'adults').length).toBe(6); expect(candidates(U, 'decide').length).toBe(10);
    const [g, p] = asking({ game: 'likely', cat: 'kids' }); expect(score(g, ctx({ plan: p, answers: { a: 'b_c', b: 'c_a', c: 'c_a' } })).led.u).toEqual({ a: 100 });
    expect(plan('likely', DEFAULTS, {}, rng(), U).qs.map(q => q.cat)).toEqual(['all', 'kids', 'adults', 'decide', 'all', 'kids', 'adults', 'decide']); expect(new Set(plan('likely', DEFAULTS, {}, rng(), solo).qs.map(q => q.cat))).toEqual(new Set(['all', 'adults']));
    const kidsGone = advance({ ...start(lobby(), 0) }, ctx({ units: solo, plan: [{ ...p[0]!, cat: 'kids' }, { ...p[0]!, cat: 'all' }] })); expect(kidsGone.qi).toBe(1); });
  it('voting rules wait for everybody to understand', () => { const g = { ...start({ ...lobby(), settings: { ...DEFAULTS, order: ['likely'] }, order: ['likely'] } as Game, 0), order: ['likely'] } as Game, on = new Set(['a', 'b']), c = (r: boolean) => ({ now: 9000, units: { ...U, a: { ...U.a!, ready: true }, b: { ...U.b!, ready: r } }, online: on, done: {}, voted: {} }); expect(due(g, c(false))).toBe(false); expect(due(g, c(true))).toBe(true); });
  it('double points apply to the last game only', () => { const o = { settings: { ...DEFAULTS, double: true } }; const [g, p] = asking({ answer: 'A' }, o); expect(score(g, ctx({ plan: p, answers: { a: 'A' } })).led.p).toEqual({ a_a: 100, a_c: 100 }); const [h] = asking({ answer: 'A' }, { ...o, gi: 4 }); expect(score(h, ctx({ plan: p, answers: { a: 'A' } })).led.p).toEqual({ a_a: 200, a_c: 200 }); });
  it('settling twice does not pay twice; adult and child each earn the points', () => { const [g, p] = asking({ answer: 'A' }), c = ctx({ plan: p, answers: { a: 'A', b: 'A', d: 'A' } }), once = advance(g, c), twice = { ...once, led: { ...once.led, ...advance(g, c).led } }; for (const x of [once, twice]) { const t = tally(x, U); expect(t.one.a_a!.total).toBe(100); expect(t.one.a_c!.total).toBe(100); expect(t.fam.snow.total).toBe(400); expect(t.fam.star.total).toBe(200); expect(t.fam.snow.before).toBe(0); expect(t.one.a_c!.gain).toBe(100); } });
  it('corrections never go below zero or apply twice', () => { let g = correct(lobby(), U, 'a_c', -50, '1'); expect(tally(g, U).one.a_c!.total).toBe(0); g = correct(g, U, 'a_c', 100, '2'); g = correct(g, U, 'a_c', 100, '2'); expect(tally(g, U).one.a_c!.total).toBe(100); expect(tally(g, U).fam.snow.total).toBe(100); });
  it('ties share a place', () => expect(places({ a: 300, b: 200, c: 200, d: 0 })).toEqual({ a: 1, b: 2, c: 2, d: 4 }));
});

describe('flow', () => {
  it('waits for connected players only', () => { const [g] = asking({}), base = { units: U, online: new Set(['a', 'b']), voted: {} }; expect(due(g, { ...base, now: g.starts + 5000, done: { a: 'x' } })).toBe(false); expect(due(g, { ...base, now: g.starts + 5000, done: { a: 'x', b: 'x' } })).toBe(true); expect(due(g, { ...base, now: g.ends! + 100, done: {} })).toBe(false); expect(due(g, { ...base, now: g.ends! + 2100, done: {} })).toBe(true); expect(due(g, { ...base, online: new Set(), now: g.starts + 5000, done: {} })).toBe(false); });
  it('pause stops the clock and resume gives the time back', () => { const [g] = asking({}), p = pause(g, g.starts + 3000); expect(due(p, { units: U, online: new Set(), voted: {}, done: {}, now: g.ends! + 99999 })).toBe(false); const r = resume(p, g.starts + 63000); expect(r.ends! - r.starts).toBe(20000); expect(r.ends).toBe(g.ends! + 60000); });
  it('plays a whole party to the ceremony, surviving the database round trip', () => {
    let g = start(lobby(), 0), now = 0; const r = rng(11), plans: Record<number, Planned[]> = {}, seen: string[] = []; let steps = 0;
    while (g.phase !== 'ceremony' && steps++ < 500) { now += 60000; plans[g.gi] ??= plan(g.order[g.gi]!, g.settings, {}, r).qs; const q = g.q, val = q?.opts ? plans[g.gi]![g.qi]!.answer! : q?.game === 'likely' ? 'b_c' : tick(people(U).map(p => p.id)); g = norm(strip(advance(g, ctx({ now, plan: plans[g.gi]!, answers: { a: val, b: val, d: val }, done: { a: 'yes', b: 'yes', d: 'yes' } }))))!; seen.push(g.phase); }
    expect(seen.filter(x => x === 'reveal').length).toBe(37); expect(seen.filter(x => x === 'board').length).toBe(5); expect(Object.keys(g.led).length).toBe(37); const t = tally(g, U); expect(t.one.a_c!.total).toBe(3700 + 100); expect(t.one.a_a!.total).toBe(t.one.a_c!.total); expect(t.fam.snow.total).toBe(people(U).filter(p => p.team === 'snow').reduce((n, p) => n + t.one[p.id]!.total, 0) - 2 * 800 + t.fam.snow.bonus);
  });
  it('skipping gives no points, ending a round keeps them', () => { const [g, p] = asking({ answer: 'A' }); const s = advance(g, ctx({ plan: p, answers: { a: 'A' } }), true); expect(s.phase).toBe('board'); expect(s.led).toEqual({}); expect(endRound({ ...g, led: { x: { g: 'sound', gi: 0, p: { a: 100 } } } }, 5).led.x).toBeTruthy(); });
  it('ten people from six phones, captain falls back when away, decorations grow, settings are clamped', () => { expect(people(U).length).toBe(10); expect(captainOf(U, new Set(['b', 'c']), 'snow')!.id).toBe('b'); expect(captainOf({ ...U, c: { ...U.c!, captain: 5 } }, new Set(['a', 'c']), 'snow')!.id).toBe('c'); expect([0, 100, 99999].map(x => glow(x, lobby(), U))).toEqual([0, 1, 5]); expect(checkSettings({ ...DEFAULTS, n: { ...DEFAULTS.n, sound: 999 }, order: [] }).n.sound).toBe(20); });
});
