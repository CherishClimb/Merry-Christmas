import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { SOUNDS, SOUND_FILE } from '../src/data/sounds';
import { RIDDLES } from '../src/data/riddles';
import { ACTIONS } from '../src/data/actions';
import { TREASURES } from '../src/data/treasures';
import { LIKELY } from '../src/data/likely';
import { AVATARS } from '../src/data/avatars';
import { AWARDS } from '../src/data/awards';
import { EVENTS, FAMILY_CHALLENGES } from '../src/data/events';
import { GAMES, GAME_IDS } from '../src/data/games';
import type { GameId } from '../src/data/types';
import { PICTURE_IDS } from '../src/art/Pictures';
import { initialState, isDouble, ranks, reduce, totals, type Msg, type State } from '../src/engine/state';
import { giveAwards } from '../src/engine/awards';

const family = (n: number): State => ({ ...initialState(), settings: { ...initialState().settings, events: false }, players: Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}`, avatar: AVATARS[i]!.id, age: i < 4 ? 'little' as const : 'family' as const })) });
const run = (s: State, ...ms: Msg[]) => ms.reduce(reduce, s);
const ses = (s: State) => s.sessions[s.mode]; const rd = (s: State) => ses(s).round!;
const at = (s: State) => ({ round: rd(s).id, index: rd(s).index });
const total = (s: State, g?: GameId) => totals(ses(s), s.players, g);
const answer = (s: State, ...who: string[]) => { s = reduce(s, { t: 'reveal', ...at(s) }); s = reduce(s, { t: 'select', players: who }); return reduce(s, { t: 'commit', ...at(s) }); };
const start = (s: State, game: GameId, seed = 1) => reduce(s, { t: 'start', game, seed });

describe('content', () => {
  const sets = { SOUNDS, RIDDLES, ACTIONS, TREASURES, LIKELY, AVATARS, AWARDS };
  it('meets the minimum quantities', () => { const min = { SOUNDS: 30, RIDDLES: 60, ACTIONS: 40, TREASURES: 40, LIKELY: 50, AVATARS: 15, AWARDS: 12 }; for (const k in min) expect(sets[k as keyof typeof sets].length, k).toBeGreaterThanOrEqual(min[k as keyof typeof min]); });
  it('is complete in Chinese and English everywhere', () => {
    const bad: string[] = []; const walk = (v: unknown, path: string) => {
      if (Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && typeof v[1] === 'string' && !/bg$|show$/.test(path)) { if (!/[\u4e00-\u9fff]/.test(v[0]) || !/[A-Za-z]/.test(v[1]) || /[\u4e00-\u9fff]/.test(v[1])) bad.push(`${path}: ${v}`); }
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k}`);
    }; walk(sets, 'sets'); walk({ EVENTS, FAMILY_CHALLENGES }, 'events'); expect(bad).toEqual([]);
  });
  it('has no duplicate ids or texts', () => { for (const [k, xs] of Object.entries(sets)) { expect(new Set(xs.map(x => x.id)).size, k).toBe(xs.length); } for (const texts of [RIDDLES.map(r => r.q[0]), RIDDLES.map(r => r.q[1]), ACTIONS.map(a => a.text[1]), TREASURES.map(t => t.text[1]), LIKELY.map(l => l.q[1])]) expect(new Set(texts).size).toBe(texts.length); });
  it('has a recording and drawing for every sound, and drawings for riddles', () => { for (const s of SOUNDS) { expect(existsSync(`public/sounds/${SOUND_FILE[s.id]}.mp3`), s.id).toBe(true); expect(PICTURE_IDS).toContain(s.art); } for (const r of RIDDLES) for (const a of [r.art, ...(r.show ?? [])]) if (a) expect(PICTURE_IDS, r.id).toContain(a); });
});

describe('scoring', () => {
  it.each([['sound', 2], ['riddle', 3], ['says', 1], ['hunt', 2], ['likely', 2]] as [GameId, number][])('%s gives %i to each of several winners', (g, pts) => { const s = answer(start(family(9), g), 'p1', 'p4'); expect(total(s)).toMatchObject({ p0: 0, p1: pts, p4: pts }); expect(total(s, g)).toMatchObject({ p1: pts }); });
  it('ignores double taps and stale messages', () => {
    let s = start(family(3), 'riddle'); s = run(s, { t: 'reveal', ...at(s) }, { t: 'toggle', player: 'p0' }); const m: Msg = { t: 'commit', ...at(s) }; s = run(s, m, m, m); expect(total(s).p0).toBe(3); expect(rd(s).index).toBe(1);
  });
  it('survives a reload at any point without changing scores', () => { let s = answer(start(family(3), 'sound'), 'p0'); s = JSON.parse(JSON.stringify(s)) as State; expect(total(s).p0).toBe(2); s = answer(s, 'p0'); expect(total(s).p0).toBe(4); });
  it('undoes and re-scores a question', () => { let s = answer(start(family(3), 'riddle'), 'p0', 'p1'); s = reduce(s, { t: 'undo' }); expect(total(s)).toEqual({ p0: 0, p1: 0, p2: 0 }); expect(rd(s)).toMatchObject({ index: 0, phase: 'reveal', selected: ['p0', 'p1'] }); s = run(s, { t: 'select', players: ['p2'] }, { t: 'commit', ...at(s) }); expect(total(s)).toEqual({ p0: 0, p1: 0, p2: 3 }); });
  it('corrects scores but never below zero', () => { let s = answer(start(family(2), 'sound'), 'p0'); for (let i = 0; i < 5; i++) s = reduce(s, { t: 'adjust', id: `a${i}`, player: 'p0', delta: -1 }); expect(total(s).p0).toBe(0); s = run(s, { t: 'adjust', id: 'b', player: 'p1', delta: 1 }, { t: 'adjust', id: 'b', player: 'p1', delta: 1 }); expect(total(s).p1).toBe(1); s = answer(s, 'p0'); expect(total(s).p0).toBe(2); });
  it('shares ranks on ties', () => expect(ranks({ a: 9, b: 5, c: 5, d: 1 })).toEqual({ a: 1, b: 2, c: 2, d: 4 }));
});

describe('rounds', () => {
  it.each([5, 10, 15] as const)('asks %i different questions', n => { for (const g of GAME_IDS) { let s = family(3); s = start({ ...s, settings: { ...s.settings, count: n } }, g); expect(new Set(rd(s).questions.map(q => q.id)).size).toBe(n); } });
  it('skips to a fresh question without scoring', () => { let s = start(family(3), 'says'); const old = rd(s).questions[0]!.id; s = reduce(s, { t: 'skip', ...at(s) }); const ids = rd(s).questions.map(q => q.id); expect(ids).not.toContain(old); expect(new Set(ids).size).toBe(10); expect(rd(s).index).toBe(0); expect(Object.values(total(s))).toEqual([0, 0, 0]); });
  it('mixes real and trick commands', () => { for (let seed = 0; seed < 200; seed++) { const v = rd(start(family(2), 'says', seed)).questions.map(q => q.valid); expect(v).toContain(true); expect(v).toContain(false); } });
  it('unlocks one gem per game in the adventure, and undo takes it back', () => {
    let s = family(4); for (const g of GAMES) { s = start(s, g.id); for (let i = 0; i < 10; i++) s = answer(s, 'p1'); expect(rd(s).finished).toBe(true); expect(ses(s).gems).toContain(g.id); if (g.id === 'sound') { s = reduce(s, { t: 'undo' }); expect(ses(s).gems).toEqual([]); s = reduce(s, { t: 'commit', ...at(s) }); expect(ses(s).gems).toEqual(['sound']); } s = reduce(s, { t: 'leaveResults' }); }
    expect(ses(s).gems).toEqual(GAME_IDS); expect(total(s).p1).toBe(10 * (2 + 3 + 1 + 2 + 2));
  });
  it('keeps points when ending early and drops an unscored round', () => { let s = reduce(answer(start(family(2), 'hunt'), 'p0'), { t: 'endRound' }); expect(s.screen).toBe('results'); expect(total(s).p0).toBe(2); s = reduce(start(family(2), 'hunt'), { t: 'endRound' }); expect(ses(s).round).toBeNull(); expect(ses(s).gems).toEqual([]); });
  it('keeps adventure and quick play scores apart', () => { let s = answer(start(family(2), 'sound'), 'p0'); s = reduce(s, { t: 'mode', mode: 'quick' }); expect(total(s).p0).toBe(0); s = reduce(s, { t: 'mode', mode: 'adventure' }); expect(total(s).p0).toBe(2); });
});

describe('magical events', () => {
  const withEvents = (n: number, seed: number) => { const s = family(n); return start({ ...s, settings: { ...s.settings, events: true, count: 15 } }, 'sound', seed); };
  it('are spaced 5 to 8 questions apart and never pick the same person twice running', () => { let last: string | undefined; let s = withEvents(5, 0); for (let seed = 0; seed < 300; seed++) { s = withEvents(5, seed); const k = Object.keys(rd(s).events).map(Number); for (let i = 1; i < k.length; i++) { expect(k[i]! - k[i - 1]!).toBeGreaterThanOrEqual(5); expect(k[i]! - k[i - 1]!).toBeLessThanOrEqual(8); } } for (let i = 0; i < 60; i++) { s = reduce(start({ ...s, sessions: initialState().sessions }, 'sound', i), { t: 'go', screen: 'menu' }); for (const e of Object.values(rd(s).events)) if (e.player) { expect(e.player).not.toBe(last); last = e.player; } } });
  it('pay out exactly once, even after double taps, reload and undo; golden star doubles', () => {
    const seenTypes = new Set<string>();
    for (let seed = 0; seed < 60; seed++) {
      let s = withEvents(4, seed); while (rd(s).phase !== 'event') s = answer(s); const i = rd(s).index, ev = rd(s).events[i]!; seenTypes.add(ev.type);
      const pay: Msg = { t: 'eventDone', ...at(s) }; s = run(s, pay, pay); const sum = () => Object.values(total(s)).reduce((a, b) => a + b, 0); const want = { golden: 0, magic: 0, miracle: 4, family: 8, santa: ev.stars ?? 0 }[ev.type]; expect(sum()).toBe(want);
      s = JSON.parse(JSON.stringify(s)) as State; s = reduce(s, { t: 'undo' }); s = reduce(s, { t: 'commit', ...at(s) }); expect(rd(s)).toMatchObject({ index: i, phase: 'ask' }); expect(sum()).toBe(want);
      expect(isDouble(rd(s))).toBe(ev.type === 'golden'); s = answer(s, 'p0'); expect(sum()).toBe(want + (ev.type === 'golden' ? 4 : 2));
    }
    expect(seenTypes.size).toBe(5);
  });
  it('can be switched off', () => { let s = start(family(3), 'sound', 5); for (let i = 0; i < 10; i++) { expect(rd(s).phase).toBe('ask'); s = answer(s); } });
});

describe('awards', () => { it.each([2, 5, 9, 12])('gives each of %i players one positive award', n => { let s = start(family(n), 'riddle'); s = answer(s, 'p1'); s = answer(s, 'p1', 'p0'); const a = giveAwards(ses(s), s.players); expect(a).toHaveLength(n); expect(a.every(x => x?.award)).toBe(true); expect(a[0]!.player.id).toBe('p1'); expect(a[0]!.award.id).toBe('champion'); expect(new Set(a.map(x => x.award.id)).size).toBe(n); }); });
