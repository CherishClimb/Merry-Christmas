import { useEffect, useState, type ReactNode } from 'react';
import type { Bi } from '../data/types';
import { Avatar } from '../art/Avatars';
import { Picture } from '../art/Pictures';
import { audio } from '../audio/engine';
import { Btn, Ico, Star, T } from '../ui/kit';
import { Pair } from './Boards';
import { cats, list, people, type Cat, type Units } from './logic';
import type { Room } from './net';

export const CATS: Record<Cat, { icon: string; name: Bi; rule: Bi }> = {
  all: { icon: '👨‍👩‍👧‍👦', name: ['全家篇', 'Everyone'], rule: ['可以选择任何人', 'Choose anyone'] },
  adults: { icon: '🎅', name: ['大人篇', 'Adults Only'], rule: ['只能选择成年人', 'Choose an adult'] },
  kids: { icon: '🦄', name: ['萌娃篇', 'Kids Only'], rule: ['只能选择小朋友', 'Choose a child'] },
  decide: { icon: '🌟', name: ['小朋友做主', 'Kids Decide'], rule: ['由小朋友决定答案', 'Children make the decision'] },
};
export const Category = ({ cat }: { cat: Cat }) => <p className={`catchip c-${cat}`}><span aria-hidden="true">{CATS[cat].icon}</span><T v={CATS[cat].name} /><small><T v={CATS[cat].rule} /></small></p>;

/** One phone, one ballot: an adult and a child inside the same phone. */
const Phone = ({ children }: { children: ReactNode }) => <span className="onephone"><span>{children}</span><i>=</i><Picture id="heart" /></span>;

export function VoteRules({ units }: { units: Units }) {
  const us = list(units), duo = us.find(u => u.child) ?? { avatar: 'fox', child: { name: '', avatar: 'babyunicorn' } }, solo = us.find(u => !u.child), ps = people(units), open = cats(units);
  const step = (n: number, art: ReactNode, name: Bi, text: Bi) => <li key={n}><h3><i>{n}</i><T v={name} /></h3><div className="vart" aria-hidden="true">{art}</div><T v={text} /></li>;
  return <div className="voterules"><ol>
    {step(1, <><Phone><Pair u={duo} /></Phone>{solo && <Phone><Pair u={solo} /></Phone>}</>, ['每组一票', 'One Team, One Vote'], ['每部手机一票。大人和孩子一起商量，选一个答案。', 'Each phone has one vote. Adults and their little teammates choose one answer together.'])}
    {step(2, <span className="cands">{ps.slice(0, 6).map(p => <Avatar key={p.id} id={p.avatar} />)}</span>, ['每个人都可以被选', 'Everyone Can Be Chosen'], ['每个人都有自己的头像，都可以被单独选中，包括小朋友和你自己。', 'Everyone has their own avatar and can be chosen, including children and yourself.'])}
    {step(3, <><Picture id="silence" /><Picture id="present" /></>, ['秘密投票', 'Secret Voting'], ['不要告诉其他组。投票结束后一起揭晓！', 'Keep your choice secret from other teams. We reveal the results together!'])}
    {step(4, <><Picture id="heart" /><Picture id="heart" /><Picture id="heart" /><b>+100</b></>, ['猜中大家的想法', 'Think Like Everyone Else'], ['选中得票最多的人，大人和小朋友每人得 100 分！并列时，选中任何一位都得分。所有组都选同一个人，每人再加 50 分！', 'Pick the person with the most votes: adult and child earn 100 points each! In a tie, any top choice counts. If every team picks the same person, everyone gets 50 more!'])}
    {step(5, <><Star /><Picture id="medal" /><Star /></>, ['被选中也是一种荣誉', 'Enjoy the Spotlight'], ['得票最多的人赢得一个有趣的称号，不会被扣分。', 'The person with the most votes wins a funny title. No points are lost.'])}
  </ol><h3 className="special"><T v={['特殊题型', 'Special Questions']} /></h3><div className="catlist">{(Object.keys(CATS) as Cat[]).filter(c => open.includes(c)).map(c => <Category key={c} cat={c} />)}</div>
    {open.includes('decide') && <p className="hint"><T v={['小朋友做主：大人可以读题和解释，让小朋友来选。独自参加的大人照常投票。', 'Kids Decide: adults may read and explain, but let the child choose. Adults playing alone vote normally.']} /></p>}</div>;
}

/** Shown before the first vote. The game starts when every connected phone has understood, or the host begins. */
export function HowToVote({ room }: { room: Room }) {
  const [got, setGot] = useState(false), on = list(room.units).filter(u => room.online.has(u.id)), n = on.filter(u => u.ready).length;
  useEffect(() => { if (room.unit?.ready) void room.ready(false).catch(() => undefined); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="howto"><h1 className="fest"><T v={['投票规则', 'How to Vote']} /></h1><section className="paper"><VoteRules units={room.units} /></section>
    <div className="gotit">{got ? <p className="paper sentnote">{Ico.check}<T v={[`等大家准备好（${n} / ${on.length}）`, `Waiting for everyone (${n} / ${on.length})`]} /></p> : <Btn v={['明白了！', 'Got it!']} kind="gold" className="big" onClick={() => { audio.fx('sparkle'); setGot(true); void room.ready(true).catch(() => setGot(false)); }} />}</div></div>;
}
