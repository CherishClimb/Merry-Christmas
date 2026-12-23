import { AWARDS, type AwardInfo } from '../data/awards';
import { ranks, totals, type Player, type Session } from './state';

export interface Given { player: Player; award: AwardInfo; stars?: number }

/** One positive award each: champions first, then the best of each game, then special recognition. */
export function giveAwards(s: Session, players: Player[]): Given[] {
  const total = totals(s, players);
  const rank = ranks(total);
  const out = new Map<string, Given>();
  const used = new Set<string>();
  const give = (p: Player, id: string, stars?: number) => { out.set(p.id, { player: p, award: AWARDS.find(a => a.id === id)!, stars }); used.add(id); };
  const left = () => players.filter(p => !out.has(p.id));

  if (players.some(p => total[p.id]! > 0)) for (const p of players) if (rank[p.id] === 1) give(p, 'champion', total[p.id]);

  // Game awards go to the strongest remaining score, biggest lead over the game's average first.
  const games = AWARDS.filter(a => a.game);
  const per = Object.fromEntries(games.map(a => [a.id, totals(s, players, a.game)]));
  const mean = (r: Record<string, number>) => Object.values(r).reduce((x, y) => x + y, 0) / (players.length || 1) || 1;
  const pairs = games.flatMap(a => players.map(p => ({ a, p, v: per[a.id]![p.id]!, w: per[a.id]![p.id]! / mean(per[a.id]!) })))
    .filter(x => x.v > 0).sort((x, y) => y.w - x.w || y.v - x.v);
  for (const { a, p, v } of pairs) if (!used.has(a.id) && !out.has(p.id)) give(p, a.id, v);

  const bonus = totals({ ...s, ledger: s.ledger.filter(e => e.kind === 'event') }, players);
  const lucky = left().sort((a, b) => bonus[b.id]! - bonus[a.id]!)[0];
  if (lucky && bonus[lucky.id]! > 0) give(lucky, 'friend');
  const little = left().find(p => p.age === 'little') ?? left().find(p => p.age === 'explorer');
  if (little) give(little, 'magicstar');
  const rest = ['heart', 'snowflake', 'explorer', 'helper', 'friend', 'magicstar', ...games.map(a => a.id)].filter(id => !used.has(id));
  for (const p of left()) give(p, rest.shift() ?? 'heart');
  return players.map(p => out.get(p.id)!).sort((a, b) => rank[a.player.id]! - rank[b.player.id]!);
}
