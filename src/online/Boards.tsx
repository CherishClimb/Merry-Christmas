import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Bi } from '../data/types';
import { Picture } from '../art/Pictures';
import { Crown, Gem, Num, Star, T, join } from '../ui/kit';
import { NAMES, TEAMS, glow, other, people, places, tally, type Game, type Look, type Person, type Team, type Units } from './logic';
import { Ava } from './Ava';
import { TEAM, VName, Village, useNames } from './Village';

/** An adult and their little teammate always appear together. */
export const Pair = ({ u, off, team = u.team }: { u: Look & { child?: Look; team?: Team }; team?: Team; off?: boolean }) => <span className={`pair ${u.child ? 'two' : ''} ${off ? 'off' : ''}`}><Ava of={u} team={team} />{u.child && <Ava of={u.child} team={team} />}</span>;
export const Badge = ({ team }: { team: Team }) => <span className={`badge v-${team}`} title={useNames()[team]}><Picture id={TEAM[team].art} /></span>;
export const Face = ({ p }: { p: Person }) => <span className="face"><Ava of={p} team={p.team} /><b>{p.name}</b></span>;

/** Two villages side by side. `from` animates the count and announces a change of leader. */
export function Families({ game, units, from = 'total', delay = 700, big }: { game: Game; units: Units; from?: 'total' | 'before' | 'roundStart'; delay?: number; big?: boolean }) {
  const names = useNames(), t = useMemo(() => tally(game, units).fam, [game, units]); const [late, setLate] = useState(from === 'total');
  useEffect(() => { if (from === 'total') return; const id = setTimeout(() => setLate(true), delay); return () => clearTimeout(id); }, [from, delay]);
  const val = (k: Team) => late ? t[k].total : t[k][from], first = (k: Team, f: (x: Team) => number) => f(k) > f(other(k)), diff = Math.abs(val('snow') - val('star')), leader = TEAMS.find(k => first(k, val));
  const was = TEAMS.find(k => first(k, x => t[x][from])), changed = late && from !== 'total' && !!leader && !!was && leader !== was, close = val('snow') + val('star') > 0 && diff <= 200;
  const note: Bi = changed ? [`${names[leader!]} 反超了！`, `${names[leader!]} takes the lead!`] : !leader ? (val('snow') || game.phase === 'ceremony' ? ['平分秋色！', 'All square!'] : ['比赛马上开始', 'Everything to play for']) : close ? [`只差 ${diff} 分，太激烈了！`, `Only ${diff} points apart!`] : [`${names[leader]} 领先 ${diff} 分`, `${names[leader]} leads by ${diff}`];
  return <section className={`families ${big ? 'big' : ''} ${changed ? 'changed' : ''}`} aria-label="家庭对抗榜 Family Championship">
    <div className="fams">{TEAMS.map(k => <div key={k} className={`fam v-${k} ${leader === k ? 'lead' : ''}`}>{big && <Village team={k} level={glow(val(k), game, units)} lead={leader === k} />}
      <div className="famline"><Badge team={k} /><VName team={k} /><strong><Num to={val(k)} /></strong></div></div>)}</div>
    <p className={`famnote ${close && leader ? 'close' : ''}`} key={changed ? 'c' : 'n'}><T row v={note} /></p>
  </section>;
}

/** Everybody has a place of their own, gliding to their new places. */
export function Ranking({ game, units, me, from = 'total', delay = 900, detail, small, online }: { game: Game; units: Units; me?: string; from?: 'total' | 'before' | 'roundStart'; delay?: number; detail?: boolean; small?: boolean; online?: Set<string> }) {
  const t = useMemo(() => tally(game, units).one, [game, units]), us = useMemo(() => people(units), [units]), [late, setLate] = useState(from === 'total');
  useEffect(() => { if (from === 'total') return; const id = setTimeout(() => setLate(true), delay); return () => clearTimeout(id); }, [from, delay]);
  const get = (k: 'total' | 'before' | 'roundStart') => Object.fromEntries(us.map(u => [u.id, t[u.id]?.[k] ?? 0])), old = get(from), end = get('total'), now = late ? end : old;
  const rank = places(now), r0 = places(old), r1 = places(end), order = [...us].sort((a, b) => now[b.id]! - now[a.id]! || us.indexOf(a) - us.indexOf(b)).map(u => u.id), moved = Object.values(old).some(v => v > 0), h = detail ? 74 : small ? 42 : 54;
  const box = useRef<HTMLDivElement>(null); const [cols, setCols] = useState(1);
  useEffect(() => { const f = () => setCols(small || ((box.current?.clientWidth ?? 0) > 640 && innerHeight < 620) ? 2 : 1); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  const rows = Math.ceil(us.length / cols);
  return <div ref={box} className={`ranklist pairs ${small ? 'compact' : ''} ${detail ? 'detailed' : ''}`} style={{ height: rows * h }} role="list" aria-label="个人排行榜 Individual Championship">{us.map(u => {
    const i = order.indexOf(u.id), up = r0[u.id]! - r1[u.id]!, gain = end[u.id]! - old[u.id]!, won = from === 'before' && gain > 0, col = Math.floor(i / rows);
    return <div key={u.id} role="listitem" data-team={u.team} className={`rankrow r${rank[u.id]} ${u.unit === me ? 'mine' : ''} ${won ? 'won' : ''} ${late && up > 0 && moved ? 'rose' : ''}`} style={{ height: h - 6, width: `calc(${100 / cols}% - ${cols > 1 ? 6 : 0}px)`, transform: `translate(calc(${col * 100}% + ${col * 12}px), ${i % rows * h}px)`, zIndex: won ? 2 : 1 }}>
      <b className="rk">{rank[u.id]}</b><span className="rav"><Pair u={{ avatar: u.avatar, photo: u.photo, deco: u.deco, team: u.team }} off={online && !online.has(u.unit)} />{rank[u.id] === 1 && now[u.id]! > 0 && <Crown />}{won && !late && <span className="fly" aria-hidden="true">{[0, 1, 2, 3, 4].map(k => <i key={k} style={{ '--a': `${-150 + k * 30}deg`, animationDelay: `${k * 70}ms` } as CSSProperties}><Star /></i>)}</span>}</span>
      <span className="rwho"><span className="rname">{u.name}{late && moved && up !== 0 && <em className={up > 0 ? 'up' : 'down'}>{up > 0 ? '▲' : '▼'}{Math.abs(up)}</em>}</span>{detail && <span className="rdetail">{game.order.map(g => <i key={g} title={join(NAMES[g])}><Gem game={g} />{t[u.id]?.g[g] ?? 0}</i>)}</span>}</span>
      {!detail && <Badge team={u.team} />}{from !== 'total' && gain > 0 && !detail && <span className="rgain">+{gain}</span>}<span className="rtotal"><Num to={now[u.id]!} /></span></div>;
  })}</div>;
}
