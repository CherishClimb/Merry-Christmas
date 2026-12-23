import type { AgeGroup, GameId } from '../data/types';
import type { EventType } from '../data/events';
import { FAMILY_CHALLENGES } from '../data/events';
import { GAME, GAME_IDS } from '../data/games';
import { SOUNDS } from '../data/sounds';
import { RIDDLES } from '../data/riddles';
import { ACTIONS } from '../data/actions';
import { TREASURES } from '../data/treasures';
import { LIKELY } from '../data/likely';

export type Mode = 'adventure' | 'quick';
export type Screen = 'home' | 'setup' | 'menu' | 'intro' | 'play' | 'results' | 'ceremony';
export type RiddleLevel = 'mix' | 'easy' | 'family' | 'tricky';

export interface Player { id: string; name: string; avatar: string; age: AgeGroup }
export interface Settings { count: 5 | 10 | 15; events: boolean; level: RiddleLevel; master: number; music: number; sfx: number; mystery: number }

/**
 * Every star ever awarded is one ledger entry with a deterministic id.
 * Totals are always derived from the ledger, so applying the same entry twice
 * (double tap, reload, undo + redo) can never change a score.
 */
export interface Entry { id: string; kind: 'answer' | 'event' | 'manual'; game: GameId | null; round: string | null; deltas: Record<string, number> }
export interface MagicEvent { type: EventType; player?: string; stars?: number; challenge?: number }
export interface Question { id: string; valid?: boolean }
export interface Round {
  id: string; game: GameId; questions: Question[]; index: number;
  phase: 'ask' | 'reveal' | 'event'; selected: string[];
  events: Record<number, MagicEvent>; eventsDone: number[];
  finished: boolean; gemAdded: boolean;
  /** Totals when the round began, used for ranking movement. */
  before: Record<string, number>;
}
export interface Session { id: string; ledger: Entry[]; gems: GameId[]; round: Round | null; ceremonySeen: boolean }
export interface State {
  v: 1; players: Player[]; settings: Settings; screen: Screen; mode: Mode;
  sessions: Record<Mode, Session>;
  introGame: GameId | null;
  /** Recently used question ids per game, so replays feel fresh. */
  seen: Record<GameId, string[]>;
  lastLucky: string[];
}

export type Msg =
  | { t: 'go'; screen: Screen }
  | { t: 'players'; players: Player[] }
  | { t: 'settings'; patch: Partial<Settings> }
  | { t: 'mode'; mode: Mode }
  | { t: 'newSession'; mode: Mode }
  | { t: 'intro'; game: GameId }
  | { t: 'start'; game: GameId; seed: number }
  | { t: 'reveal'; round: string; index: number }
  | { t: 'toggle'; player: string }
  | { t: 'select'; players: string[] }
  | { t: 'commit'; round: string; index: number }
  | { t: 'eventDone'; round: string; index: number }
  | { t: 'skip'; round: string; index: number }
  | { t: 'undo' }
  | { t: 'endRound' }
  | { t: 'leaveResults' }
  | { t: 'adjust'; id: string; player: string; delta: number }
  | { t: 'ceremonySeen' }
  | { t: 'resetAll' };

export const DEFAULT_SETTINGS: Settings = { count: 10, events: true, level: 'mix', master: 0.9, music: 0.45, sfx: 0.8, mystery: 1 };
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const session = (): Session => ({ id: newId(), ledger: [], gems: [], round: null, ceremonySeen: false });
export const initialState = (): State => ({
  v: 1, players: [], settings: DEFAULT_SETTINGS, screen: 'home', mode: 'adventure',
  sessions: { adventure: session(), quick: session() }, introGame: null,
  seen: { sound: [], riddle: [], says: [], hunt: [], likely: [] }, lastLucky: [],
});

/** Small seeded generator, so a round plan is reproducible in tests. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shuffle<T>(xs: readonly T[], r: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; }
  return a;
}

export function pool(game: GameId, level: RiddleLevel): string[] {
  switch (game) {
    case 'sound': return SOUNDS.map(x => x.id);
    case 'riddle': return RIDDLES.filter(x => level === 'mix' || x.level === level).map(x => x.id);
    case 'says': return ACTIONS.map(x => x.id);
    case 'hunt': return TREASURES.map(x => x.id);
    case 'likely': return LIKELY.map(x => x.id);
  }
}
/** Unseen questions first; then the ones seen longest ago. */
function ordered(ids: string[], seen: string[], r: () => number) {
  const fresh = shuffle(ids.filter(i => !seen.includes(i)), r);
  return [...fresh, ...seen.filter(i => ids.includes(i))];
}

export function totals(s: Session, players: Player[], game?: GameId): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of players) out[p.id] = 0;
  for (const e of s.ledger) if (!game || e.game === game)
    for (const [id, d] of Object.entries(e.deltas)) if (id in out) out[id] = Math.max(0, out[id]! + d);
  return out;
}
export const roundTotals = (s: Session, players: Player[], round: string) =>
  totals({ ...s, ledger: s.ledger.filter(e => e.round === round) }, players);

/** Equal scores share a rank: 1, 2, 2, 4. */
export function ranks(score: Record<string, number>): Record<string, number> {
  const vals = Object.values(score);
  return Object.fromEntries(Object.entries(score).map(([id, v]) => [id, 1 + vals.filter(x => x > v).length]));
}
export const isDouble = (r: Round, i = r.index) => r.events[i]?.type === 'golden' && r.eventsDone.includes(i);
export const isMagic = (r: Round, i = r.index) => r.events[i]?.type === 'magic' && r.eventsDone.includes(i);
export const pointsFor = (r: Round) => GAME[r.game].points * (isDouble(r) ? 2 : 1);
export const nextGame = (s: Session) => GAME_IDS.find(g => !s.gems.includes(g)) ?? null;

function planEvents(count: number, players: Player[], lastLucky: string[], r: () => number) {
  const plan: Record<number, MagicEvent> = {};
  const types: EventType[] = shuffle(['golden', 'miracle', 'santa', 'family', 'magic'], r);
  const lucky = [...lastLucky];
  let k = 0;
  // First surprise after 3-4 questions, then every 5-8.
  for (let i = 3 + Math.floor(r() * 2); i < count; i += 5 + Math.floor(r() * 4)) {
    const type = types[k++ % types.length]!;
    const ev: MagicEvent = { type };
    if (type === 'santa') {
      const recent = lucky.slice(-Math.max(0, players.length - 1));
      const options = players.filter(p => !recent.includes(p.id));
      const who = (options.length ? options : players)[Math.floor(r() * (options.length || players.length))]!;
      ev.player = who.id; ev.stars = 1 + Math.floor(r() * 3); lucky.push(who.id);
    }
    if (type === 'family') ev.challenge = Math.floor(r() * FAMILY_CHALLENGES.length);
    plan[i] = ev;
  }
  return { plan, lucky: lucky.slice(-12) };
}

/** Commands are a mix of real and trick ones, never more than three alike in a row. */
function validity(n: number, r: () => number) {
  const out: boolean[] = [];
  for (let i = 0; i < n; i++) {
    let v = r() < 0.6;
    if (i >= 3 && out[i - 1] === out[i - 2] && out[i - 2] === out[i - 3]) v = !out[i - 1];
    out.push(v);
  }
  if (n > 2 && !out.includes(false)) out[n - 1] = false;
  if (n > 2 && !out.includes(true)) out[0] = true;
  return out;
}

const addEntry = (s: Session, e: Entry): Session => s.ledger.some(x => x.id === e.id) ? s : { ...s, ledger: [...s.ledger, e] };
const answerId = (r: Round, i: number) => `${r.id}:q${i}`;
const eventId = (r: Round, i: number) => `${r.id}:e${i}`;

function finishRound(s: Session, r: Round, mode: Mode): Session {
  const addGem = mode === 'adventure' && !s.gems.includes(r.game);
  return { ...s, gems: addGem ? [...s.gems, r.game] : s.gems, round: { ...r, finished: true, gemAdded: addGem, selected: [] } };
}
/** Move to question i, stopping at a magical event first if one is waiting there. */
function enter(s: Session, r: Round, i: number, mode: Mode, events: boolean): Session {
  if (i >= r.questions.length) return finishRound(s, r, mode);
  const waiting = events && r.events[i] && !r.eventsDone.includes(i);
  return { ...s, round: { ...r, index: i, phase: waiting ? 'event' : 'ask', selected: [] } };
}

export function reduce(st: State, m: Msg): State {
  const ses = st.sessions[st.mode];
  const round = ses.round;
  const put = (s: Session, extra: Partial<State> = {}): State => ({ ...st, ...extra, sessions: { ...st.sessions, [st.mode]: s } });
  const live = (id: string, index: number, phase: Round['phase'][]) =>
    round && !round.finished && round.id === id && round.index === index && phase.includes(round.phase) ? round : null;

  switch (m.t) {
    case 'go': return { ...st, screen: m.screen };
    case 'players': return { ...st, players: m.players };
    case 'settings': return { ...st, settings: { ...st.settings, ...m.patch } };
    case 'mode': return { ...st, mode: m.mode };
    case 'newSession': return { ...st, mode: m.mode, sessions: { ...st.sessions, [m.mode]: session() } };
    case 'intro': return { ...st, introGame: m.game, screen: 'intro' };
    case 'start': {
      if (st.players.length < 2) return st;
      if (round && !round.finished) return { ...st, screen: 'play' };
      const r = rng(m.seed);
      const ids = ordered(pool(m.game, st.settings.level), st.seen[m.game], r).slice(0, st.settings.count);
      const valid = m.game === 'says' ? validity(ids.length, r) : null;
      const { plan, lucky } = planEvents(ids.length, st.players, st.lastLucky, r);
      const nr: Round = {
        id: newId(), game: m.game, questions: ids.map((id, i) => valid ? { id, valid: valid[i]! } : { id }),
        index: 0, phase: 'ask', selected: [], events: plan, eventsDone: [], finished: false, gemAdded: false,
        before: totals(ses, st.players),
      };
      return put({ ...ses, round: nr }, {
        screen: 'play', lastLucky: lucky,
        seen: { ...st.seen, [m.game]: [...st.seen[m.game].filter(i => !ids.includes(i)), ...ids] },
      });
    }
    case 'reveal': { const r = live(m.round, m.index, ['ask']); return r ? put({ ...ses, round: { ...r, phase: 'reveal' } }) : st; }
    case 'toggle': {
      if (!round || round.finished || round.phase !== 'reveal') return st;
      const has = round.selected.includes(m.player);
      return put({ ...ses, round: { ...round, selected: has ? round.selected.filter(x => x !== m.player) : [...round.selected, m.player] } });
    }
    case 'select': return round && !round.finished && round.phase === 'reveal' ? put({ ...ses, round: { ...round, selected: m.players } }) : st;
    case 'commit': {
      const r = live(m.round, m.index, ['reveal']);
      if (!r) return st; // stale or repeated tap
      const pts = pointsFor(r);
      const deltas = Object.fromEntries(r.selected.filter(id => st.players.some(p => p.id === id)).map(id => [id, pts]));
      const s = addEntry(ses, { id: answerId(r, r.index), kind: 'answer', game: r.game, round: r.id, deltas });
      const next = enter(s, r, r.index + 1, st.mode, st.settings.events);
      return put(next, next.round!.finished ? { screen: 'results' } : {});
    }
    case 'eventDone': {
      const r = live(m.round, m.index, ['event']);
      if (!r) return st;
      const ev = r.events[r.index]!;
      const deltas: Record<string, number> = {};
      if (ev.type === 'miracle') for (const p of st.players) deltas[p.id] = 1;
      if (ev.type === 'family') for (const p of st.players) deltas[p.id] = 2;
      if (ev.type === 'santa' && ev.player) deltas[ev.player] = ev.stars ?? 1;
      // Bonus stars count towards the total only, not a single game's score.
      const s = Object.keys(deltas).length ? addEntry(ses, { id: eventId(r, r.index), kind: 'event', game: null, round: r.id, deltas }) : ses;
      return put({ ...s, round: { ...r, phase: 'ask', eventsDone: [...r.eventsDone, r.index] } });
    }
    case 'skip': {
      const r = live(m.round, m.index, ['ask', 'reveal']);
      if (!r) return st;
      // Swap in an unused question when there is one; otherwise simply move on.
      const used = r.questions.map(q => q.id);
      const pick = pool(r.game, st.settings.level).filter(id => !used.includes(id)).sort((a, b) => st.seen[r.game].indexOf(a) - st.seen[r.game].indexOf(b))[0];
      if (pick) {
        const questions = r.questions.map((q, i) => i === r.index ? { ...q, id: pick } : q);
        return put({ ...ses, round: { ...r, questions, phase: 'ask', selected: [] } },
          { seen: { ...st.seen, [r.game]: [...st.seen[r.game].filter(i => i !== pick), pick] } });
      }
      const next = enter(ses, r, r.index + 1, st.mode, st.settings.events);
      return put(next, next.round!.finished ? { screen: 'results' } : {});
    }
    case 'undo': {
      if (!round) return st;
      // Find the most recent answered question of this round and reopen it.
      const last = [...ses.ledger].reverse().find(e => e.round === round.id && e.kind === 'answer');
      if (!last) return st;
      const i = Number(last.id.slice(last.id.lastIndexOf('q') + 1));
      return put({
        ...ses, ledger: ses.ledger.filter(e => e !== last),
        gems: round.gemAdded ? ses.gems.filter(g => g !== round.game) : ses.gems,
        round: { ...round, index: i, phase: 'reveal', selected: Object.keys(last.deltas), finished: false, gemAdded: false },
      }, { screen: 'play' });
    }
    case 'endRound': {
      if (!round || round.finished) return { ...st, screen: 'menu' };
      const answered = ses.ledger.some(e => e.round === round.id && e.kind === 'answer');
      return answered ? put(finishRound(ses, round, st.mode), { screen: 'results' }) : put({ ...ses, round: null }, { screen: 'menu' });
    }
    case 'leaveResults': return put({ ...ses, round: null }, { screen: 'menu' });
    case 'adjust': {
      const cur = totals(ses, st.players)[m.player];
      if (cur === undefined) return st;
      const d = Math.max(-cur, m.delta);
      return d ? put(addEntry(ses, { id: `m:${m.id}`, kind: 'manual', game: null, round: null, deltas: { [m.player]: d } })) : st;
    }
    case 'ceremonySeen': return put({ ...ses, ceremonySeen: true });
    case 'resetAll': return { ...initialState(), players: st.players, settings: st.settings };
  }
}

const KEY = 'unicorn-christmas-party:v1';
export function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const s = JSON.parse(raw) as State; if (s.v === 1 && Array.isArray(s.players) && s.sessions?.adventure && s.sessions.quick) return { ...initialState(), ...s, settings: { ...DEFAULT_SETTINGS, ...s.settings } }; }
  } catch { /* unreadable save: start clean */ }
  return initialState();
}
export function save(s: State): boolean { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } }
