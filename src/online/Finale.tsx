import { useEffect, useMemo, useState } from 'react';
import type { Bi, GameId } from '../data/types';
import { AWARDS } from '../data/awards';
import { Unicorn } from '../art/Unicorn';
import { audio } from '../audio/engine';
import { Medal, Sleigh } from '../ui/Ceremony';
import { Btn, Crown, Star, T } from '../ui/kit';
import { Face, Families, Pair, Ranking } from './Boards';
import { TEAMS, people, places, tally, type Game, type Person, type Units } from './logic';
import type { Room } from './net';
import { Ava } from './Ava';
import { Fireworks, VName, Village } from './Village';

const extra: { id: string; name: Bi; note: Bi }[] = [['heart', '最佳小搭档', 'Best Little Teammate', '没有你可不行', 'We could not do it without you'], ['star', '独角兽小骑士', 'Little Unicorn Knight', '勇敢又可爱', 'Brave and adorable'], ['rainbow', '笑声魔法师', 'Giggle Magician', '一笑，全家都笑', 'One giggle and everyone laughs'], ['moon', '夜空小星星', 'Little Night Star', '两个村庄都看得见你', 'Both villages can see you shine'], ['present', '圣诞惊喜王', 'King of Christmas Surprises', '总有新点子', 'Always full of ideas'], ['bell', '节日气氛组长', 'Head of Holiday Spirit', '让派对热闹起来', 'Keeps the party going']].map(([id, a, b, c, d]) => ({ id: { heart: 'heart', star: 'champion', rainbow: 'friend', moon: 'magicstar', present: 'helper', bell: 'listener' }[id!]!, name: [a!, b!], note: [c!, d!] }));

/** One personal award for each of the family members, the same on every phone. */
export function honours(g: Game, units: Units): { p: Person; id: string; name: Bi; note: Bi }[] {
  const t = tally(g, units).one, ps = people(units), left = AWARDS.map(a => ({ ...a })), take = (id: string) => { const i = left.findIndex(a => a.id === id); return i < 0 ? undefined : left.splice(i, 1)[0]; }, out = new Map<string, { id: string; name: Bi; note: Bi }>(), all = [...ps.filter(p => !p.child), ...ps.filter(p => p.child)];
  const best = (xs: Person[], f: (p: Person) => number) => xs.filter(p => !out.has(p.id)).reduce<Person | undefined>((b, p) => f(p) > 0 && (!b || f(p) > f(b)) ? p : b, undefined);
  const set = (p: Person | undefined, id: string) => { if (!p) return; const a = take(id); if (a) out.set(p.id, a); };
  const top = Math.max(0, ...ps.map(p => t[p.id]!.total)), crown = take('champion')!; if (top) for (const p of ps) if (t[p.id]!.total === top) out.set(p.id, crown); // equal points, equal honour
  set(best(ps, p => g.stars[p.id] ?? 0), 'comedian');
  for (const [game, id] of [['riddle', 'brain'], ['sound', 'listener'], ['says', 'reflexes'], ['hunt', 'hunter']] as [GameId, string][]) set(best(all, p => t[p.id]!.g[game]), id);
  const world = best(all, p => t[p.id]!.g.china); if (world) { take('explorer'); out.set(world.id, { id: 'explorer', name: ['环球小博士', 'World Explorer'], note: ['中国和德国都难不倒', 'Knows both China and Germany'] }); }
  const kids = extra.slice(0, 5), spare = [...left.filter(a => ['friend', 'heart', 'explorer', 'snowflake', 'helper', 'magicstar'].includes(a.id)), extra[5]!];
  return ps.map((p, i) => { const a = out.get(p.id) ?? (p.child ? kids.shift() ?? spare.shift() : spare.shift() ?? kids.shift()) ?? extra[i % extra.length]!; return { p, id: a.id, name: a.name, note: a.note }; });
}

export function Finale({ room, shared, onLeave, auto }: { room: Room; shared: boolean; onLeave: () => void; auto?: boolean }) {
  const g = room.game!, [act, setAct] = useState(0), t = useMemo(() => tally(g, room.units), [g, room.units]), awards = useMemo(() => honours(g, room.units), [g, room.units]), us = people(room.units), rank = places(Object.fromEntries(us.map(u => [u.id, t.one[u.id]!.total]))), [shown, setShown] = useState(0), duel = room.duel;
  const top = [...us].sort((a, b) => rank[a.id]! - rank[b.id]!), diff = t.fam.snow.total - t.fam.star.total, champs = diff === 0 ? TEAMS : [diff > 0 ? 'snow' as const : 'star' as const], fx = (n: Parameters<typeof audio.fx>[0]) => { if (shared) audio.fx(n); };
  useEffect(() => { // the first acts play by themselves on every phone
    if (act === 0) fx('bell'); if (act === 1 || act === 3) fx('fanfare'); if (act === 4) fx('gem'); const clap = act === 3 ? setTimeout(() => fx('applause'), 1500) : undefined;
    const ms = [6200, auto ? 13_000 : 0, auto ? 9_000 + awards.length * 650 : 0, auto ? 11_000 : 0][act], id = ms ? setTimeout(() => setAct(duel && act === 2 ? 4 : act + 1), ms) : undefined; return () => { clearTimeout(clap); clearTimeout(id); };
  }, [act]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (act !== 2 || shown >= awards.length) return; const id = setTimeout(() => { setShown(shown + 1); fx('chime'); }, shown ? 650 : 300); return () => clearTimeout(id); }, [act, shown, awards.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return <main className={`screen ceremony finale-online act${act === 0 ? 4 : 6}`}>
    {act > 0 && act !== 2 && <Fireworks />}
    {act === 0 && <div className="show"><div className="flyer"><Unicorn mood="celebrating" /></div><Sleigh /><h2 className="fest showline"><T v={['圣诞老人带着奖杯来了……', 'Santa is on his way with the trophies…']} /></h2><Btn v={['跳过动画', 'Skip animation']} kind="ghost" onClick={() => setAct(1)} /></div>}
    {act === 1 && <><div className="page"><h1 className="fest"><T v={duel ? top.length > 1 && rank[top[1]!.id] === 1 ? ['平局！两位都是冠军！', 'A tie! Two champions!'] : [`${top[0]?.name ?? ''} 赢了！`, `${top[0]?.name ?? ''} wins!`] : ['个人冠军', 'Individual Champions']} /></h1><div className="podium">{[top[1], top[0], top[2]].map((u, i) => u ? <div key={u.id} className={`pod in pod${Math.min(3, rank[u.id]!)}`}><div className="podman">{rank[u.id] === 1 && <Crown />}<Pair u={{ avatar: u.avatar, photo: u.photo, deco: u.deco, team: u.team }} /><b>{u.name}</b><span className="pscore">{t.one[u.id]!.total}</span></div><div className="podblock"><strong>{rank[u.id]}</strong><T v={([['冠军', 'First'], ['亚军', 'Second'], ['季军', 'Third']] as Bi[])[Math.min(3, rank[u.id]!) - 1]!} /></div></div> : <div key={i} />)}</div><div className="frame"><Ranking game={g} units={room.units} me={room.me} detail /></div></div><div className="dock"><Btn v={['颁发奖项', 'Give the awards']} kind="gold" className="big" onClick={() => setAct(2)} /></div></>}
    {act === 2 && <><div className="page"><h1 className="fest"><T v={['每个人都有奖！', 'An award for everyone!']} /></h1><div className="awards">{awards.map((a, i) => <article key={a.p.id} className={`award paper ${i < shown ? 'in' : ''}`}><span className="aw-av"><Ava of={a.p} team={a.p.team} /><i><Medal id={a.id} /></i></span><div><b>{a.p.name}</b><h3><T v={a.name} /></h3><small><T v={a.note} /></small></div></article>)}</div></div><div className="dock"><Btn v={duel ? ['继续', 'Continue'] : ['冠军村庄', 'Winning village']} kind="gold" className="big" onClick={() => setAct(duel ? 4 : 3)} /></div></>}
    {act === 3 && <><div className="page"><h1 className="fest"><T v={['冠军村庄', 'Winning Village']} /></h1><div className={`champfam ${champs.length > 1 ? 'both' : ''}`}>{champs.map(k => <section key={k} className={`vcard v-${k}`}><Village team={k} level={5} lead /><h2 className="fest"><VName team={k} /></h2><div className="doers">{people(room.units).filter(p => p.team === k).map(p => <Face key={p.id} p={p} />)}</div></section>)}</div>{champs.length > 1 && <p className="paper sentnote"><T v={['平局！两个村庄都是冠军！', 'A tie! Both villages are champions!']} /></p>}<Families game={g} units={room.units} /></div><div className="dock"><Btn v={['继续', 'Continue']} kind="gold" className="big" onClick={() => setAct(4)} /></div></>}
    {act >= 4 && <><div className="page finale"><Unicorn mood="celebrating" /><h1 className="fest"><T v={['无论相隔多远，我们都在一起。', "No matter how far apart we are, we're always together."]} /></h1><div className="both">{TEAMS.map(k => <Village key={k} team={k} level={5} />)}</div><div className="everyone">{people(room.units).map((p, i) => <figure key={p.id} style={{ animationDelay: `${i * .12}s` }}><Ava of={p} team={p.team} /><figcaption>{p.name}</figcaption></figure>)}</div></div>
      <div className="dock"><div className="row"><Btn v={['再看颁奖', 'See it again']} icon={<Star />} onClick={() => { setShown(0); setAct(0); }} />{room.isHost && <Btn v={['再玩一次', 'Play again']} kind="gold" onClick={() => void room.host.again()} />}<Btn v={['离开', 'Leave']} onClick={onLeave} /></div></div></>}
  </main>;
}
