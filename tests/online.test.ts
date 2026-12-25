import { describe, expect, it } from 'vitest';
import { CLASSIC, HUNT, PERFORM, QUIZ, TITLES, VOTES } from '../src/online/content';
import { parseConfig } from '../src/online/config';
import { SOUNDS } from '../src/data/sounds';
import { LIKELY } from '../src/data/likely';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { FACTS, FACT, PANDAS } from '../src/online/china-questions';
import { PHOTOS } from '../src/online/china-photos';
import { SOUND_BANK } from '../src/online/soundbank';
import { SOUND_FILE, SOUND_GAIN } from '../src/data/sounds';
import { hasPicture } from '../src/art/Pictures';
import { honours } from '../src/online/Finale';
import { toggle, choices, DUEL_SETTINGS, spend, DEFAULTS, PATIENCE, heard, advance, candidates, cats, checkSettings, correct, due, endRound, glow, lobby, norm, pause, people, places, plan, resume, score, start, strip, tally, voters, tick, treasures, audioOf, linger, pickFacts, pickSounds, SUSPENSE, type Ctx, type Game, type Planned, type Units } from '../src/online/logic';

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
  it('quiz mixes 40/40/20, opens easy, spreads the right answer', () => { const { qs } = plan('riddle', DEFAULTS, {}, rng()); expect([1, 2, 3].map(t => qs.filter(q => q.tier === t).length)).toEqual([4, 4, 2]); expect(qs[0]!.tier).toBe(1); for (const q of qs) { expect(q.points).toBe(100); expect('ABCD').toContain(q.answer); } const all = Array.from({ length: 30 }, (_, i) => plan('sound', DEFAULTS, {}, rng(i + 1)).qs.map(q => q.answer)).flat(); expect(new Set(all).size).toBe(4); });
  it('sound answers match the clip', () => { const { qs, ids } = plan('sound', { ...DEFAULTS, n: { ...DEFAULTS.n, sound: 20 } }, {}, rng(3)); qs.forEach((q, i) => { const x = SOUND_BANK.find(x => `sound_${x.id}` === ids[i])!; expect(q.opts!.length).toBe(4); expect(q.opts!.find(o => o.k === q.answer)!.t).toEqual(x.opts[0].t); expect(SOUNDS[q.clip!]!.id).toBe(x.clip); }); });
  it('plays every bank through before repeating, again and again', () => {
    for (const [game, size, prefix] of [['sound', 24, 'sound_'], ['china', 40, 'china_'], ['hunt', 55, 'hunt_'], ['says', 24, 'perform_']] as const) {
      const r = rng(9), used: Record<string, boolean> = {}, counts: Record<string, number> = {};
      for (let round = 0; round < 40; round++) {
        const { ids } = plan(game, DEFAULTS, used, r, U), mine = ids.filter(x => x.startsWith(prefix)); expect(new Set(mine).size).toBe(mine.length);
        const left = size - Object.keys(used).filter(k => k.startsWith(prefix)).length, again = mine.filter(x => used[x]).length; expect(again, `${game} round ${round}`).toBe(Math.max(0, mine.length - left));
        for (const [k, v] of Object.entries(spend(ids, used))) if (v) used[k] = true; else delete used[k]; for (const x of mine) counts[x] = (counts[x] ?? 0) + 1;
      }
      expect(Object.keys(counts).length).toBe(size);
    }
  });
  it('does not repeat until everything was used', () => { const used: Record<string, boolean> = {}, r = rng(5), s = { ...DEFAULTS, n: { ...DEFAULTS.n, hunt: 20 } }, seen: string[] = []; for (let i = 0; i < 2; i++) { const { ids } = plan('hunt', s, used, r); ids.forEach(x => { used[x] = true; }); seen.push(...ids); } expect(new Set(seen).size).toBe(40); });
  it('Unicorn Says alternates and always has a trick', () => { for (let i = 1; i < 20; i++) { const { qs } = plan('says', DEFAULTS, {}, rng(i)); expect(qs.map(q => q.family)).toEqual([false, true, false, true, false, true]); expect(qs.some(q => !q.valid)).toBe(true); expect(qs[0]!.valid).toBe(true); expect(qs[1]!.secs).toBe(60); } });
});

describe('scoring', () => {
  it('sound and quiz pay only the right answer', () => { const [g, p] = asking({ answer: 'B' }); const s = score(g, ctx({ plan: p, answers: { a: 'B', b: 'A', f: 'B', ghost: 'B' } })); expect(s.led.p).toEqual({ a_a: 100, a_c: 100, f_a: 100 }); expect(s.res.picks).toEqual({ a: 'B', b: 'A', f: 'B' }); });
  it('the answer is not in the public question', () => { const [g] = asking({ answer: 'B' }); expect(JSON.stringify(g)).not.toContain('answer'); });
  it('every phone ticks for its own people only; a village where everybody did it is celebrated, not paid extra', () => {
    const [g, p] = asking({ game: 'says', family: true, valid: true });
    const s = score(g, ctx({ plan: p, answers: { a: tick(['a_a', 'a_c']), b: tick(['b_a', 'b_c']), c: tick(['c_a']), d: tick(['d_c']), e: tick(['e_a']), f: tick(['f_a']) } })); expect(s.led.c).toEqual({}); expect(s.res.all).toEqual(['snow']); expect(s.led.p).toEqual({ a_a: 100, a_c: 100, b_a: 100, b_c: 100, c_a: 100, d_c: 100, e_a: 100, f_a: 100 }); expect(s.res.picks).toMatchObject({ a_c: 'yes', d_a: 'no', d_c: 'yes', e_c: 'no' });
    const t = score(g, ctx({ plan: p, answers: { a: tick([]), ghost: 'ac' } })); expect(t.led.p).toEqual({}); expect(t.led.c).toEqual({}); expect(t.res.picks).toEqual({ a_a: 'no', a_c: 'no' });
    const [c, cp] = asking({ game: 'says', family: false, valid: false }); expect(score(c, ctx({ plan: cp, answers: { a: 'ac', b: 'ac', c: 'a' } })).res.all).toBeUndefined();
  });
  it('ticks are short and exact', () => { expect([['x_a'], ['x_c'], ['x_c', 'x_a'], []].map(tick)).toEqual(['a', 'c', 'ac', '-']); });
  it('creativity votes: opposing finders only, ties share', () => {
    const [g, p] = asking({ game: 'hunt' }), answers = { a: tick(['a_a']), b: tick(['b_c']), d: tick(['d_a', 'd_c']) }, done = { a: 'yes', b: 'yes', c: 'yes', d: 'yes', e: 'yes', f: 'yes' };
    const v = advance(g, ctx({ plan: p, answers, done })); expect(v.phase).toBe('vote'); expect(voters(U, treasures(v.res!.picks!, done)).length).toBe(6);
    const s = score(v, ctx({ plan: p, answers, votes: { a: 'd', b: 'd', c: 'e', d: 'a', e: 'a', f: 'e' } })); expect(s.led.c).toEqual({ d_a: 50, d_c: 50, a_a: 50 }); expect(s.led.p).toEqual({ a_a: 100, b_c: 100, d_a: 100, d_c: 100 });
    expect(advance({ ...g, settings: { ...g.settings, creative: false } }, ctx({ plan: p, answers, done })).phase).toBe('reveal'); expect(advance(g, ctx({ plan: p, answers: { a: tick([]) }, done })).phase).toBe('reveal');
  });
  it('secret vote publishes totals only, ties all count', () => { const [g, p] = asking({ game: 'likely' }), r = advance(g, ctx({ plan: p, answers: { a: 'b_c', b: 'b_c', c: 'a_a', d: 'a_a', e: 'f_a' } })); expect(r.res!.counts).toEqual({ b_c: 2, a_a: 2, f_a: 1 }); expect(r.res!.picks).toBeUndefined(); expect(r.led[r.seq]!.p).toEqual({ a_a: 100, a_c: 100, b_a: 100, b_c: 100, c_a: 100, d_a: 100, d_c: 100 }); const t = tally(r, U); expect(t.one.a_a!.total).toBe(100); expect(t.one.a_c!.total).toBe(100); expect(t.fam.snow.total).toBe(500); expect(t.fam.star.total).toBe(200); expect(t.fam.snow.before).toBe(0); expect(r.stars).toEqual({ b_c: 1, a_a: 1 }); });
  it('all teams agreeing is celebrated at the usual points, an empty vote earns nothing', () => { const [g, p] = asking({ game: 'likely', cat: 'all' }), all = (v: string) => Object.fromEntries(Object.keys(U).map(k => [k, v])); const r = advance(g, ctx({ plan: p, answers: all('c_a') })); expect(r.res!.same).toBe(true); const sums = tally(r, U); expect(people(U).every(p => sums.one[p.id]!.total === 100)).toBe(true); expect(sums.fam.snow.total).toBe(500); expect(sums.fam.star.total).toBe(500); const { f: _, ...five } = all('c_a'); void _; expect(advance(g, ctx({ plan: p, answers: five })).led[g.seq]!.p!.a_c).toBe(100); const none = advance(g, ctx({ plan: p })); expect(none.led[none.seq]!.p).toEqual({}); expect(none.led[none.seq]!.c).toEqual({}); expect(none.res!.win).toEqual([]); expect(tally(none, U).fam.snow.total).toBe(0); });
  it('categories limit who can be chosen and need enough people', () => {
    expect(cats(U)).toEqual(['all', 'kids', 'adults', 'decide']); const solo: Units = { c: U.c!, f: U.f! }, one: Units = { a: U.a!, c: U.c! }; expect(cats(solo)).toEqual(['all', 'adults']); expect(cats(one)).toEqual(['all', 'adults', 'decide']); expect(candidates(U, 'kids').length).toBe(4); expect(candidates(U, 'adults').length).toBe(6); expect(candidates(U, 'decide').length).toBe(10);
    const [g, p] = asking({ game: 'likely', cat: 'kids' }); expect(score(g, ctx({ plan: p, answers: { a: 'b_c', b: 'c_a', c: 'c_a' } })).led.p).toEqual({ a_a: 100, a_c: 100 });
    expect(plan('likely', DEFAULTS, {}, rng(), U).qs.map(q => q.cat)).toEqual(['all', 'kids', 'adults', 'decide', 'all', 'kids', 'adults', 'decide']); expect(new Set(plan('likely', DEFAULTS, {}, rng(), solo).qs.map(q => q.cat))).toEqual(new Set(['all', 'adults']));
    const kidsGone = advance({ ...start(lobby(), 0) }, ctx({ units: solo, plan: [{ ...p[0]!, cat: 'kids' }, { ...p[0]!, cat: 'all' }] })); expect(kidsGone.qi).toBe(1); });
  it('voting rules wait for everybody to understand', () => { const g = { ...start({ ...lobby(), settings: { ...DEFAULTS, order: ['likely'] }, order: ['likely'] } as Game, 0), order: ['likely'] } as Game, on = new Set(['a', 'b']), c = (r: boolean) => ({ now: 9000, units: { ...U, a: { ...U.a!, ready: true }, b: { ...U.b!, ready: r } }, online: on, done: {}, voted: {} }); expect(due(g, c(false))).toBe(false); expect(due(g, c(true))).toBe(true); });
  it('settling twice does not pay twice; adult and child each earn the points', () => { const [g, p] = asking({ answer: 'A' }), c = ctx({ plan: p, answers: { a: 'A', b: 'A', d: 'A' } }), once = advance(g, c), twice = { ...once, led: { ...once.led, ...advance(g, c).led } }; for (const x of [once, twice]) { const t = tally(x, U); expect(t.one.a_a!.total).toBe(100); expect(t.one.a_c!.total).toBe(100); expect(t.fam.snow.total).toBe(400); expect(t.fam.star.total).toBe(200); expect(t.fam.snow.before).toBe(0); expect(t.one.a_c!.gain).toBe(100); } });
  it('corrections never go below zero or apply twice', () => { let g = correct(lobby(), U, 'a_c', -50, '1'); expect(tally(g, U).one.a_c!.total).toBe(0); g = correct(g, U, 'a_c', 100, '2'); g = correct(g, U, 'a_c', 100, '2'); expect(tally(g, U).one.a_c!.total).toBe(100); expect(tally(g, U).fam.snow.total).toBe(100); });
  it('ties share a place', () => expect(places({ a: 300, b: 200, c: 200, d: 0 })).toEqual({ a: 1, b: 2, c: 2, d: 4 }));
});

describe('flow', () => {
  it('waits for connected players only', () => { const [g] = asking({}), base = { units: U, online: new Set(['a', 'b']), voted: {} }; expect(due(g, { ...base, now: g.starts + 5000, done: { a: 'x' } })).toBe(false); expect(due(g, { ...base, now: g.starts + 5000, done: { a: 'x', b: 'x' } })).toBe(true); expect(due(g, { ...base, now: g.ends! + 100, done: {} })).toBe(false); expect(due(g, { ...base, now: g.ends! + 2100, done: {} })).toBe(true); expect(due(g, { ...base, online: new Set(), now: g.starts + 5000, done: {} })).toBe(false); });
  it('a short dropout never ends a question for the phone that is coming back', () => {
    const [g] = asking({}), now = g.starts + 5000, pres = Object.fromEntries(Object.keys(U).map(id => [id, { on: id !== 'c', at: now - 1000 }])), done = Object.fromEntries(['a', 'b', 'd', 'e', 'f'].map(id => [id, 'x'])), base = { units: U, voted: {}, done };
    expect(heard(U, pres, now, true).has('c')).toBe(false); expect(due(g, { ...base, now, online: heard(U, pres, now) })).toBe(false); const later = now - 1000 + PATIENCE; for (const id of Object.keys(done)) pres[id]!.at = later; expect(due(g, { ...base, now: later, online: heard(U, pres, later) })).toBe(true);
  });
  it('equal top scorers are all champions, and everybody gets an award', () => { const g = { ...lobby(), led: { q: { g: 'china' as const, gi: 0, p: { a_a: 100, a_c: 100, d_a: 100, b_a: 0 } } } }, xs = honours(g, U); expect(xs.length).toBe(10); expect(xs.filter(x => x.name[1] === 'Christmas Champion').map(x => x.p.id).sort()).toEqual(['a_a', 'a_c', 'd_a']); const h = honours({ ...g, led: { ...g.led, r: { g: 'riddle', gi: 1, p: { a_a: 100, b_a: 50 } }, c: { g: 'china', gi: 2, p: { c_a: 100 } } } }, U); expect(h.find(x => x.p.id === 'c_a')!.name[1]).toBe('World Explorer'); });
  it('pause stops the clock and resume gives the time back', () => { const [g] = asking({}), p = pause(g, g.starts + 3000); expect(due(p, { units: U, online: new Set(), voted: {}, done: {}, now: g.ends! + 99999 })).toBe(false); const r = resume(p, g.starts + 63000); expect(r.ends! - r.starts).toBe(20000); expect(r.ends).toBe(g.ends! + 60000); });
  it('plays a whole party to the ceremony, surviving the database round trip', () => {
    let g = start(lobby(), 0), now = 0; const r = rng(11), plans: Record<number, Planned[]> = {}, seen: string[] = []; let steps = 0;
    while (g.phase !== 'ceremony' && steps++ < 500) { now += 60000; plans[g.gi] ??= plan(g.order[g.gi]!, g.settings, {}, r).qs; const q = g.q, val = q?.opts || q?.game === 'china' ? plans[g.gi]![g.qi]!.answer! : q?.game === 'likely' ? 'b_c' : 'ac'; g = norm(strip(advance(g, ctx({ now, plan: plans[g.gi]!, answers: { a: val, b: val, d: val }, done: { a: 'yes', b: 'yes', d: 'yes' } }))))!; seen.push(g.phase); }
    expect(seen.filter(x => x === 'reveal').length).toBe(35); expect(seen.filter(x => x === 'board').length).toBe(5); expect(Object.keys(g.led).length).toBe(35); const t = tally(g, U); expect(t.one.a_c!.total).toBe(3500); expect(t.one.a_a!.total).toBe(t.one.a_c!.total); expect(t.fam.snow.total).toBe(people(U).filter(p => p.team === 'snow').reduce((n, p) => n + t.one[p.id]!.total, 0));
  });
  it('ending a question counts the answers given, ending a round keeps the points', () => { const [g, p] = asking({ answer: 'A' }); const s = advance(g, ctx({ plan: p, answers: { a: 'A' } })); expect(s.phase).toBe('reveal'); expect(s.led[g.seq]!.p).toEqual({ a_a: 100, a_c: 100 }); expect(endRound({ ...g, led: { x: { g: 'sound', gi: 0, p: { a: 100 } } } }, 5).led.x).toBeTruthy(); });
  it('the quiz is out of the party, even in a room made before', () => { expect(DEFAULTS.order).toEqual(['sound', 'says', 'china', 'hunt', 'likely']); const old = { ...lobby(), settings: { ...DEFAULTS, order: ['riddle', 'sound', 'hunt'] as typeof DEFAULTS.order } }; expect(start(norm(old)!, 0).order).toEqual(['sound', 'hunt']); expect(checkSettings({ ...DEFAULTS, order: ['riddle'] }).order).toEqual(DEFAULTS.order); });
  it('ten people from six phones, decorations grow, settings are clamped', () => { expect(people(U).length).toBe(10); expect([0, 100, 99999].map(x => glow(x, lobby(), U))).toEqual([0, 1, 5]); expect(checkSettings({ ...DEFAULTS, n: { ...DEFAULTS.n, sound: 999 }, order: [] }).n.sound).toBe(20); });
});

describe('China oder Deutschland?', () => {
  const zh = /[\u4e00-\u9fff]/;
  it('holds the forty approved questions, complete in both languages and with sources', () => {
    expect(FACTS.map(f => f.id)).toEqual(Array.from({ length: 40 }, (_, i) => String(i + 1).padStart(2, '0')));
    for (const f of FACTS) { for (const [c, d] of [f.q, f.fact]) { expect(c, f.id).toMatch(zh); expect(d, f.id).toMatch(/[A-Za-zäöüß]{3}/); expect(d, f.id).not.toMatch(zh); } expect(f.src.length, f.id).toBeGreaterThan(0); for (const u of f.src) expect(u).toMatch(/^https?:\/\//); expect(['CN', 'DE', 'BOTH']).toContain(f.a); expect(f.emoji).not.toMatch(/🇨🇳|🇩🇪/u); }
    expect(new Set(FACTS.map(f => f.q[1])).size).toBe(40);
  });
  it('balances every round, keeps neighbours different and allows one panda birth at most', () => {
    for (let i = 1; i <= 60; i++) { const xs = pickFacts(8, {}, rng(i * 97)); expect(new Set(xs.map(x => x.id)).size).toBe(8); for (const a of ['CN', 'DE', 'BOTH']) expect(xs.filter(x => x.a === a).length).toBeGreaterThanOrEqual(2); expect(xs.filter(x => PANDAS.includes(x.id)).length).toBeLessThanOrEqual(1); for (let j = 1; j < 8; j++) { expect(xs[j]!.cat).not.toBe(xs[j - 1]!.cat); expect(xs[j]!.tags?.some(t => xs[j - 1]!.tags?.includes(t)) ?? false).toBe(false); } }
  });
  it('uses all forty before repeating in the same room', () => { for (let k = 1; k <= 12; k++) { const used: Record<string, boolean> = {}, r = rng(k * 31), seen: string[] = []; for (let i = 0; i < 5; i++) { const xs = pickFacts(8, used, r); expect(xs.filter(x => PANDAS.includes(x.id)).length).toBeLessThanOrEqual(1); for (const x of xs) { used[`china_${x.id}`] = true; seen.push(x.id); } } expect(new Set(seen).size, `room ${k}`).toBe(40); } });
  it('pays both of a pair alike and keeps answer and fact secret until the reveal', () => {
    const p = { ...plan('china', DEFAULTS, {}, rng(4)).qs[0]!, answer: 'BOTH' } as Planned, [g] = asking(p), all = ctx({ plan: [p], answers: { a: 'BOTH', b: 'CN', d: 'BOTH', f: 'DE' } });
    expect(g.q).not.toHaveProperty('answer'); expect(g.q).not.toHaveProperty('fact'); const h = advance(g, all); expect(h.res!.answer).toBe('BOTH'); expect(h.res!.fact).toBe(p.fact); expect(FACT[p.fact!]).toBeDefined();
    const t = tally(h, U); expect([t.one.a_a!.total, t.one.a_c!.total, t.one.b_a!.total, t.one.c_a!.total, t.one.f_a!.total]).toEqual([100, 100, 0, 0, 0]); expect(t.fam).toMatchObject({ snow: { total: 200 }, star: { total: 200 } }); expect(h.ends! - h.starts).toBe(SUSPENSE + 10_000);
  });
  it('the host can linger, never before the answer is out', () => {
    const [g, p] = asking({ game: 'china', answer: 'CN', fact: '01' }), h = advance(g, ctx({ plan: p })), more = linger(h, h.starts + 5000)!; expect(linger(g, 0)).toBeNull(); expect(more.ends).toBe(h.ends! + 10_000); let x = h; for (let i = 0; i < 20; i++) x = linger(x, h.starts)!; expect(x.ends).toBe(h.starts + 60_000); expect(linger({ ...h, ends: null }, h.starts)).toBeNull();
  });
  it('has a real, credited photo for the Rizzi House, and every listed photo exists and is small', () => {
    expect(PHOTOS['28']?.length).toBeGreaterThan(0); const files = Object.entries(PHOTOS).flatMap(([id, ps]) => { expect(FACT[id], id).toBeDefined(); return ps.map(p => { expect(statSync(`public/photos/${p.f}`).size, p.f).toBeLessThan(140_000); expect(p.by && p.url.startsWith('https://commons.wikimedia.org/')).toBe(true); expect(p.lic).toMatch(/^(CC0|CC BY|Public domain)/); expect(p.alt[0]).toMatch(zh); const a = FACT[id]!.a; expect(a === 'BOTH' || a === p.land, p.f).toBe(true); return p.f; }); });
    expect(readdirSync('public/photos').filter(f => f.endsWith('.webp')).sort()).toEqual([...files].sort());
  });
});

describe('crystal ball', () => {
  it('has 24 questions with four different options and a neutral, measured recording', () => { expect(SOUND_BANK.length).toBe(24); for (const q of SOUND_BANK) { expect(new Set(q.opts.map(o => o.t[0])).size, q.id).toBe(4); expect(new Set(q.opts.map(o => o.t[1])).size, q.id).toBe(4); expect(new Set(q.opts.map(o => o.e)).size, q.id).toBe(4); expect(SOUND_FILE[q.clip], q.id).toMatch(/^s\d\d$/); expect(existsSync(`public/sounds/${SOUND_FILE[q.clip]}.mp3`), q.id).toBe(true); expect(SOUND_GAIN[q.clip], q.id).toBeGreaterThan(0); } });
  it('plays eight different sounds, no two alike in a row, all 24 before repeating', () => { for (let k = 1; k <= 20; k++) { const used: Record<string, boolean> = {}, r = rng(k * 17), seen: string[] = []; for (let i = 0; i < 3; i++) { const xs = pickSounds(8, used, r); if (!i) expect(new Set(xs.map(x => x.cat)).size).toBe(5); for (let j = 1; j < 8; j++) expect(xs[j]!.like).not.toBe(xs[j - 1]!.like); for (const x of xs) { used[`sound_${x.id}`] = true; seen.push(x.id); } } expect(new Set(seen).size).toBe(24); } });
  it('one device per village: the chosen one, else a big screen, else a phone, and it moves on when that one is gone', () => {
    const live = (s: { on?: boolean }) => !!s.on, all = new Set(Object.keys(U)), tv = { tv1: { team: 'snow' as const, sound: true, on: true } }; expect(audioOf('snow', undefined, U, all, {}, live)).toBe('u_a'); expect(audioOf('snow', undefined, U, all, tv, live)).toBe('s_tv1'); expect(audioOf('star', undefined, U, all, tv, live)).toBe('u_d'); expect(audioOf('snow', 'u_b', U, all, tv, live)).toBe('u_b');
    expect(audioOf('snow', 'u_b', U, new Set(['a', 'c']), tv, live)).toBe('s_tv1'); expect(audioOf('snow', 's_tv1', U, all, { tv1: { ...tv.tv1, on: false } }, live)).toBe('u_a'); expect(audioOf('snow', 'u_d', U, all, {}, live)).toBe('u_a'); expect(audioOf('snow', undefined, U, new Set(), {}, live)).toBeUndefined();
  });
});

describe('choosing the games, and the duel', () => {
  const two: Units = { a: { ...U.a!, child: undefined }, d: { ...U.d!, child: undefined } };
  it('taps games out and back in at their usual place, and keeps at least one', () => {
    let s = toggle(DEFAULTS, 'china'); expect(s.order).toEqual(['sound', 'says', 'hunt', 'likely']); s = toggle(s, 'china'); expect(s.order).toEqual(DEFAULTS.order);
    for (const id of DEFAULTS.order) s = toggle(s, id); expect(s.order).toEqual(['likely']);
  });
  it('plays only the chosen games', () => { let g = start(lobby({ ...DEFAULTS, order: ['hunt', 'sound'] }), 0); const seen: string[] = []; for (let i = 0; i < 99 && g.phase !== 'ceremony'; i++) { if (g.phase === 'board') seen.push(g.order[g.gi]!); g = advance(g, ctx({ plan: plan(g.order[g.gi]!, { ...DEFAULTS, creative: false }, {}, rng()).qs })); } expect(seen).toEqual(['hunt', 'sound']); });
  it('a duel has no secret vote, no creativity vote and no family challenges', () => {
    const s = checkSettings({ ...DUEL_SETTINGS, creative: true, order: ['likely', 'riddle', 'hunt'] }); expect(s.order).toEqual(['hunt']); expect(s.creative).toBe(false); expect(choices(true)).not.toContain('likely');
    expect(norm(strip(lobby(DUEL_SETTINGS)))!.settings).toMatchObject({ duel: true, order: DUEL_SETTINGS.order }); for (let i = 1; i < 20; i++) { const { qs, ids } = plan('says', DUEL_SETTINGS, {}, rng(i)); expect(qs.length).toBe(6); expect(qs.every(q => !q.family && q.text)).toBe(true); expect(qs.some(q => !q.valid)).toBe(true); expect(new Set(ids).size).toBe(6); }
  });
  it('scores a duel one against one and goes straight on after a hunt', () => {
    const c = ctx({ units: two, online: new Set(['a', 'd']), plan: [{ game: 'hunt', points: 100, secs: 60 }], answers: { a: 'a', d: '-' }, done: { a: 'yes', d: 'yes' } }), g = advance(advance(start(lobby(DUEL_SETTINGS), 0), c), c); expect(g.phase).toBe('reveal'); const t = tally(g, two); expect([t.fam.snow.total, t.fam.star.total]).toEqual([100, 0]);
  });
});
