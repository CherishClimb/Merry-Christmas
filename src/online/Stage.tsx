import { useEffect, useMemo, useRef, useState } from 'react';
import type { Bi } from '../data/types';
import { SOUNDS } from '../data/sounds';
import { Emoji, Picture } from '../art/Pictures';
import { Unicorn } from '../art/Unicorn';
import { audio } from '../audio/engine';
import { Btn, Gem, Ico, IconBtn, Sheet, Star, T } from '../ui/kit';
import { Ava } from './Ava';
import { ChinaReveal, Flag, Lands, Riddle } from './China';
import { Crystal, Replay, SoundAnswer } from './Sound';
import { Badge, Face, Families, Pair, Ranking } from './Boards';
import { TITLES } from './content';
import { Category, HowToVote, VoteRules } from './HowToVote';
import { NAMES, TEAMS, byTick, candidates, label, list, people, shuffle, tick, treasures, voters, SUSPENSE, MAP, type Game, type Question } from './logic';
import type { Room } from './net';
import { Trail } from './Trail';
import { VName, useNames } from './Village';

export const MEMORY_MS = 6000;
/** Re-renders a few times a second so that countdowns follow the shared clock. */
export function useNow(room: Room, on = true) { const [, tick] = useState(0); useEffect(() => { if (!on) return; const id = setInterval(() => tick(n => n + 1), 200); return () => clearInterval(id); }, [on]); return room.game?.paused ?? room.now(); }

export function Ring({ left, total }: { left: number; total: number }) { const s = Math.max(0, Math.ceil(left / 1000)); return <div className={`timer ${s <= 5 && s > 0 ? 'hurry' : ''}`}><div className="ring" role="timer" aria-label={`${s} 秒 seconds`}><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="43" className="ring-bg" /><circle cx="50" cy="50" r="43" className="ring-fg" style={{ strokeDashoffset: 270.2 * (1 - Math.min(1, Math.max(0, left / total))) }} /></svg><b>{s}</b></div></div>; }
const Host = ({ mood }: { mood: Parameters<typeof Unicorn>[0]['mood'] }) => <div className="hosty"><Unicorn mood={mood} /></div>;
const Speak = ({ v }: { v: Bi }) => audio.canSpeak() ? <div className="corner"><IconBtn label={['朗读', 'Read aloud']} onClick={() => audio.speak(v[0], v[1])}>{Ico.sound}</IconBtn></div> : null;

export function Options({ q, value, locked, right, picks, room, onPick }: { q: Question; value: string | null; locked: boolean; right?: string; picks?: Record<string, string>; room: Room; onPick?: (k: string) => void }) {
  const art = q.opts!.some(o => o.art || o.e), de = q.game === 'sound';
  return <div className={`tiles ${art ? '' : 'words'} ${right ? 'shown' : ''}`} role="radiogroup" aria-label="选项 Answers">{q.opts!.map(o => <button type="button" key={o.k} role="radio" aria-checked={value === o.k} disabled={locked} className={`tile t${o.k} ${value === o.k ? 'on' : ''} ${right ? o.k === right ? 'right' : 'wrong' : ''}`} onClick={() => { audio.fx('select'); onPick?.(o.k); }}><i className="key">{o.k}</i><Emoji e={o.e} />{o.art && <Picture id={o.art} />}<T de={de} v={o.t} />{right === o.k && <span className="tick">{Ico.check}</span>}
    {picks && <span className="pickers">{list(room.units).filter(u => picks[u.id] === o.k).map(u => <Pair key={u.id} u={u} />)}</span>}</button>)}</div>;
}

export function Clue({ q, hide }: { q: Question; hide?: boolean }) {
  if (!q.show) return null;
  if (q.fx === 'sil' || q.fx === 'zoom') return <div className={`clue ${q.fx}`}><Picture id={q.show[0]!} /></div>;
  return hide ? <div className="showrow">{q.show.map((_, i) => <span key={i} className="cardback"><Star /></span>)}</div> : <div className={`showrow ${q.fx ?? ''}`}>{q.show.map((a, i) => <Picture key={i} id={a} />)}</div>;
}

export function Answered({ room, marks, among, de }: { room: Room; de?: boolean; marks: Record<string, string>; among: ReturnType<typeof list> }) {
  const on = among.filter(u => room.online.has(u.id) || marks[u.id]), n = on.filter(u => marks[u.id]).length;
  return <div className="answered"><T row de={de} v={[`${n} / ${on.length} 已回答`, `${n} / ${on.length} ${de ? 'haben geantwortet' : 'answered'}`]} /><span>{on.map(u => <span key={u.id} className={marks[u.id] ? 'yes' : ''}><Pair u={u} />{marks[u.id] && <i>{Ico.check}</i>}</span>)}</span></div>;
}

/** Our village has finished and the other has not: say so by name. */
function useWaiting(room: Room, among: ReturnType<typeof list>, de?: boolean): Bi | null {
  const names = useNames(), mine = room.unit!.team, left = among.filter(u => room.online.has(u.id) && !room.done[u.id]), their = left[0]?.team;
  return !their || their === mine || left.some(u => u.team === mine) ? null : room.duel ? [`你答好了！等等 ${names[their]}……`, de ? `Fertig! Warten auf ${names[their]}` : `Done! Waiting for ${names[their]}`] : [`我们村完成了！等等 ${names[their]}……`, de ? `Unser Dorf ist fertig! Warten auf ${names[their]}` : `Our village is done! Waiting for ${names[their]}`];
}

/** Yes or no for every person on this phone. An adult with a child chooses twice, once for each of them. */
function Ticks({ room, title, yes, no, picks, setPicks, locked, left }: { room: Room; title: Bi; yes: Bi; no: Bi; picks: Record<string, boolean>; setPicks: (p: Record<string, boolean>) => void; locked: boolean; left: number }) {
  const mine = people(room.units).filter(p => p.unit === room.me), last = left <= 10_000, s = Math.ceil(left / 1000);
  useEffect(() => { if (last) navigator.vibrate?.(300); }, [last]);
  return <div className={`confirmers ${last ? 'nudge' : ''}`}><h2 className="fest"><T v={last ? [`还剩 ${s} 秒，快选！`, `${s} seconds left: choose now!`] : title} /></h2>
    <div className="ticks">{mine.map(p => <div key={p.id} className="tickrow" role="radiogroup" aria-label={p.name}><span className="tickwho"><Ava of={p} team={p.team} /><b>{p.name}</b></span>{([[true, yes], [false, no]] as const).map(([v, t]) => <button type="button" key={String(v)} role="radio" aria-checked={picks[p.id] === v} disabled={locked} className={`${v ? 'yes' : 'no'} ${picks[p.id] === v ? 'on' : ''}`} onClick={() => { audio.fx('select'); setPicks({ ...picks, [p.id]: v }); }}>{v ? Ico.check : Ico.close}<T v={t} /></button>)}</div>)}</div></div>;
}

function Ask({ room, g, q, now }: { room: Room; g: Game; q: Question; now: number }) {
  const [pick, setPick] = useState<string | null>(null), [sending, setSending] = useState(false), sent = room.mine, us = list(room.units), left = (g.ends ?? now) - now, over = left <= 0;
  const send = (v: string) => { if (sending || sent) return; setSending(true); audio.fx('sparkle'); void room.answer(v).then(() => setSending(false)); };
  useEffect(() => { if (pick && !sent && !sending && left < 700 && left > -500 && !g.paused) send(pick); }); // a chosen answer is never lost when time runs out
  const [ticks, setTicks] = useState<Record<string, boolean>>({}), de = german(q.game), waiting = useWaiting(room, us, de), chosen = Object.keys(ticks), all = chosen.length === people(room.units).filter(p => p.unit === room.me).length, sendTicks = () => send(tick(chosen.filter(id => ticks[id])));
  useEffect(() => { if (chosen.length && !sent && !sending && !g.paused && left < 700 && left > -500) sendTicks(); });
  const ticking = (title: Bi, yes: Bi, no: Bi) => status() ?? <><Ticks room={room} title={title} yes={yes} no={no} picks={ticks} setPicks={setTicks} locked={locked} left={left} />{all && <Btn v={['就这样！', "That's right!"]} kind="gold" className="big lockin" quiet disabled={locked} onClick={sendTicks} />}</>;
  const memorise = q.fx === 'mem' && now < g.starts + MEMORY_MS, locked = !!sent || sending || over;
  const lock = pick && !sent ? <Btn v={['就选这个！', de ? 'Das nehmen wir!' : 'Lock it in!']} kind="gold" className="big lockin" quiet disabled={locked} onClick={() => send(pick)} /> : null;
  const status = (yes: Bi = ['已回答，等大家一起揭晓', de ? 'Abgeschickt! Warten auf die anderen' : 'Answered! Waiting for the others']) => sent ? <p className="paper sentnote">{Ico.check}<T de={de} v={waiting ?? yes} /></p> : over ? <p className="paper sentnote"><T de={de} v={['时间到！', de ? 'Die Zeit ist um!' : "Time's up!"]} /></p> : null;
  let body;
  if (q.game === 'sound') body = <><h2 className="fest ask-title"><T de v={['猜猜这是什么声音？', 'Was hörst du?']} /></h2><Crystal room={room} q={q} paused={!!g.paused} /><Replay room={room} over={over} /><Options q={q} value={sent ?? pick} locked={locked} room={room} onPick={setPick} />{lock ?? status()}</>;
  else if (q.game === 'china') body = <><Riddle q={q} /><Lands room={room} value={sent ?? pick} locked={locked} onPick={setPick} />{lock ?? status()}</>;
  else if (q.game === 'riddle') body = <><section className="paper question"><Clue q={q} hide={q.fx === 'mem' && !memorise} /><h2><T v={memorise ? ['记住这些图片！', 'Remember these pictures!'] : q.text!} /></h2>{!memorise && <Speak v={q.text!} />}{q.tier === 3 && <span className="hard"><T row v={['挑战题', 'Tricky one']} /></span>}</section>{!memorise && <Options q={q} value={sent ?? pick} locked={locked} room={room} onPick={setPick} />}{lock ?? status()}</>;
  else if (q.game === 'says') { const v: Bi = q.valid ? [`独角兽说：${q.text![0]}`, `Unicorn says: ${q.text![1]}`] : q.text!;
    body = <><section className="paper bubble">{q.family && <p className="famtag"><T row v={['全家一起', 'Whole family']} /></p>}{q.valid && <p className="saysline"><T v={['独角兽说……', 'Unicorn says…']} /></p>}<h2><T v={q.text!} /></h2>{q.note && <p className="seated"><T v={[`坐着玩：${q.note[0]}`, `Seated: ${q.note[1]}`]} /></p>}<Speak v={v} /></section><Host mood={q.family ? 'laughing' : 'excited'} />
      {ticking([room.duel ? '你做对了吗？' : '你们做对了吗？', 'Did you do it right?'], ['做对了', 'Did it'], ['没做对', 'Missed it'])}</>; }
  else if (q.game === 'hunt') body = <><Host mood="excited" /><section className="paper question"><h2><T v={q.text!} /></h2>{q.note && <p className="seated"><T v={q.note} /></p>}<Speak v={q.text!} /></section><p className="onscene"><T v={['慢慢走，不跑不爬高。坐着的人可以指一指', 'Walk, no running or climbing. Pointing counts if you are seated']} /></p>
      {ticking([room.duel ? '你找到了吗？' : '你们找到了吗？', 'Did you find it?'], ['找到了', 'Found it'], ['没找到', 'Not found'])}</>;
  else body = <><Category cat={q.cat ?? 'all'} /><section className="paper question"><h2><T v={q.text!} /></h2><Speak v={q.text!} /></section><p className="onscene"><T v={q.cat === 'decide' && room.unit!.child ? [`${room.unit!.child.name} 来选！大人只读题`, `${room.unit!.child.name} chooses! Adults just read`] : room.unit!.child ? ['一起商量，投一票。嘘！', 'Choose together: one vote. Shhh!'] : ['秘密投一票。嘘！', 'One secret vote. Shhh!']} /></p><div className="faces" role="radiogroup" aria-label="选一个人 Choose somebody">{candidates(room.units, q.cat).map(p => <button type="button" key={p.id} role="radio" aria-checked={(sent ?? pick) === p.id} disabled={locked} className={(sent ?? pick) === p.id ? 'on' : ''} onClick={() => { audio.fx('select'); setPick(p.id); }}><Ava of={p} team={p.team} /><b>{p.name}</b><Badge team={p.team} /></button>)}</div>{lock ?? status(['已投票，嘘！', 'Vote cast. Shhh!'])}</>;
  return <div className={`ask online ${q.game}`}>{body}<Answered de={de} room={room} marks={room.done} among={us} /></div>;
}

function Vote({ room, g }: { room: Room; g: Game }) {
  const found = treasures(g.res?.picks ?? {}, room.done), us = list(room.units), mine = room.unit!, can = voters(room.units, found), finders = us.filter(u => found[u.id] === 'yes'), [pick, setPick] = useState<string | null>(null), rivals = finders.filter(u => u.team !== mine.team), names = useNames();
  return <div className="ask online vote"><h2 className="fest"><T v={['把宝贝举到镜头前！', 'Hold your treasures up to the camera!']} /></h2><section className="paper question"><h2><T v={g.q!.text!} /></h2></section>
    {rivals.length ? <><p className="onscene"><T v={[`${names[rivals[0]!.team]} 谁的宝贝最有创意？`, `Whose treasure from ${names[rivals[0]!.team]} is the most creative?`]} /></p><div className="rivals">{rivals.map(u => <button type="button" key={u.id} disabled={!!room.myVote} aria-pressed={(room.myVote ?? pick) === u.id} className={(room.myVote ?? pick) === u.id ? 'on' : ''} onClick={() => { audio.fx('select'); setPick(u.id); }}><Pair u={u} /><b>{label(u)}</b></button>)}</div>
      {room.myVote ? <p className="paper sentnote">{Ico.check}<T v={['已投票！', 'Vote cast!']} /></p> : <Btn v={['投一票', 'Cast my vote']} kind="gold" className="big lockin" disabled={!pick} onClick={() => { if (pick) void room.vote(pick); }} />}</> : <p className="paper sentnote"><T v={['欣赏一下你们家的宝贝，另一家正在投票', 'Show off your treasures while the other family votes']} /></p>}
    <Answered room={room} marks={room.voted} among={can} /></div>;
}

/** Anonymous votes drop in one at a time, in an order that says nothing about who voted. */
function Votes({ room, g, now, shared }: { room: Room; g: Game; now: number; shared: boolean }) {
  const counts = g.res?.counts ?? {}, win = g.res?.win ?? [], ps = people(room.units), order = useMemo(() => { let s = [...g.seq].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483647, 7); return shuffle(Object.keys(counts).sort().flatMap(id => Array.from({ length: counts[id]! }, () => id)), () => { s = (s * 16807) % 2147483647; return s / 2147483647; }); }, [g.seq]); // eslint-disable-line react-hooks/exhaustive-deps
  const step = Math.min(700, 4600 / Math.max(1, order.length)), n = Math.min(order.length, Math.max(0, Math.floor((now - g.starts - 1300) / step))), done = n >= order.length && now > g.starts + 1300 + step * order.length + 300, title = TITLES[[...g.seq].reduce((a, c) => a * 7 + c.charCodeAt(0), 3) % TITLES.length]!;
  useEffect(() => { if (n > 0 && shared) audio.fx('tick'); }, [n, shared]); useEffect(() => { if (done && shared && win.length) audio.fx('fanfare'); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = ps.filter(p => counts[p.id]), at = (id: string) => order.slice(0, n).filter(x => x === id).length;
  return <><Category cat={g.q!.cat ?? 'all'} /><section className="paper question small"><h2><T v={g.q!.text!} /></h2></section>{order.length === 0 ? <p className="paper sentnote"><T v={['这次没有人投票', 'Nobody voted this time']} /></p> : <div className={`tally ${done ? 'done' : ''}`}>{show.map(p => <div key={p.id} className={done && win.includes(p.id) ? 'winner' : ''}><span className="tav"><Ava of={p} team={p.team} />{done && win.includes(p.id) && <span className="party" aria-hidden="true"><Star /><Star /><Star /></span>}</span><b>{p.name}</b><span className="hearts">{Array.from({ length: at(p.id) }, (_, i) => <Picture key={i} id="heart" />)}</span>{done && win.includes(p.id) && <em><T v={title} /></em>}</div>)}</div>}</>;
}

/** The two games whose texts are Chinese and German. */
export const german = (game: Question['game']) => game === 'china' || game === 'sound';
export const Reveal = (p: { room: Room; g: Game; now: number; shared: boolean }) => p.g.q!.game === 'china' ? <ChinaReveal {...p} /> : <Answer {...p} />;
function Answer({ room, g, now, shared }: { room: Room; g: Game; now: number; shared: boolean }) {
  const q = g.q!, r = g.res ?? {}, us = list(room.units), ps = people(room.units), my = ps.filter(p => p.unit === room.me), won = my.map(p => ({ name: p.name, n: (r.pts?.[p.id] ?? 0) + (r.cre?.[p.id] ?? 0) })).filter(x => x.n > 0), gain = won.length > 0, wait = q.game === 'likely' ? 7200 : q.opts ? 4500 : 3000, late = now > g.starts + wait, picks = r.picks ?? {};
  useEffect(() => { if (q.game === 'likely' || q.game === 'sound') return; if (shared) audio.fx('reveal'); const id = setTimeout(() => audio.fx(gain ? 'chime' : 'deselect'), 700); return () => clearTimeout(id); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (late && shared && q.game !== 'sound') audio.fx('sparkle'); }, [late, shared]);
  const each = won.length > 1 && won.every(x => x.n === won[0]!.n), solo = my.length === 1, names = won.map(x => `${x.name} +${x.n}`).join(' · ');
  const verdict: Bi = gain && r.same ? [`全体一致！每人 +${won[0]!.n} 分！`, `Everyone agreed! +${won[0]!.n} points each!`] : gain ? each ? [`每人 +${won[0]!.n} 分！`, `+${won[0]!.n} points each!`] : solo ? [`+${won[0]!.n} 分！`, `+${won[0]!.n} points!`] : [`${names} 分！`, `${names} points!`] : picks[byTick(q.game) ? `${room.me}_a` : room.me] === undefined && q.game !== 'likely' ? ['这题没有回答', 'No answer this time'] : ['下一题加油！', 'Next one is yours!'];
  const say: Bi = q.game !== 'sound' ? verdict : gain ? [verdict[0], solo ? `Richtig! +${won[0]!.n} Punkte!` : `Richtig! Je +${won[0]!.n} Punkte!`] : picks[room.me] === undefined ? [verdict[0], 'Diesmal keine Antwort'] : [verdict[0], 'Beim nächsten Mal klappt es!'];
  return <div className={`ask online revealing ${q.game} ${late ? 'late' : ''}`}>
    {q.opts && <>{q.game === 'sound' ? <SoundAnswer room={room} q={q} answer={r.answer} /> : <section className="paper question small"><h2><T v={q.text!} /></h2>{(q.fx === 'mem' || q.fx === 'sum') && <Clue q={{ ...q, fx: 'sum' }} />}</section>}<Options q={q} value={picks[room.me] ?? null} locked right={r.answer} picks={picks} room={room} /></>}
    {q.game === 'says' && <><section className="paper answer"><div className="ans-art"><Unicorn mood={q.valid ? 'celebrating' : 'laughing'} /></div><div className="ans-text"><small><T row v={q.family ? ['全家挑战', 'Family challenge'] : q.valid ? ['独角兽真的说了', 'Unicorn really said it'] : ['独角兽没有说哦', 'Unicorn did not say it']} /></small><h2><T v={q.family ? q.text! : q.valid ? ['要做动作！', 'You should do it!'] : ['不动才对！', 'Staying still was right!']} /></h2></div></section><div className="doers">{ps.filter(p => r.pts?.[p.id]).map(p => <Face key={p.id} p={p} />)}</div>{(r.all ?? []).map(t => <p key={t} className="paper sentnote"><Badge team={t} /><VName team={t} /><T v={['全家都做到了！', 'did it all together!']} /></p>)}</>}
    {q.game === 'hunt' && <><section className="paper question small"><h2><T v={q.text!} /></h2></section>{r.win?.length ? <div className="creative"><p className="onscene"><T v={['最有创意的宝贝', 'Most creative treasure']} /></p><div className="doers big">{r.win.map(id => room.units[id]).filter(u => !!u).map(u => <figure key={u.id}><Pair u={u} /><figcaption>{label(u)}</figcaption><b>+{Math.max(r.cre?.[`${u.id}_a`] ?? 0, r.cre?.[`${u.id}_c`] ?? 0)}</b></figure>)}</div></div> : <div className="doers">{ps.filter(p => picks[p.id] === 'yes').map(p => <Face key={p.id} p={p} />)}</div>}</>}
    {q.game === 'likely' && <Votes room={room} g={g} now={now} shared={shared} />}
    {(q.game !== 'likely' || late) && <p className={`verdict ${gain ? 'good' : ''}`}><T row de={q.game === 'sound'} v={say} />{gain && <Star />}</p>}
    {late && <div className="scorestrip"><Families game={g} units={room.units} from="before" />{!room.duel && <div className="frame"><Ranking game={g} units={room.units} me={room.me} from="before" small online={room.online} /></div>}</div>}
  </div>;
}

export function Stage({ room, shared, onMenu, onBoard }: { room: Room; shared: boolean; onMenu: () => void; onBoard: () => void }) {
  const now = useNow(room), g = room.game!, id = g.phase === 'intro' ? g.order[g.gi]! : g.q!.game, info = { id, name: NAMES[id] }, before = now < g.starts, left = (g.ends ?? now) - now, s = Math.ceil(left / 1000), [busy, setBusy] = useState(false), [rules, setRules] = useState(false);
  useEffect(() => { if (g.phase === 'ask' && g.q?.clip !== undefined) audio.preload(SOUNDS[g.q.clip]!.id); }, [g.seq, g.phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const beat = g.paused ? '' : g.phase === 'ask' && before ? `c${Math.ceil((g.starts - now) / 1000)}` : (g.phase === 'ask' || (g.phase === 'intro' && s <= 3)) && s <= 5 && s > 0 ? `t${s}` : '';
  useEffect(() => { if (beat && shared && !(g.q?.game === 'sound' && beat[0] === 't')) audio.fx('tick'); }, [beat]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (g.phase === 'ask' && !before && shared && g.q?.game !== 'sound') audio.fx('go'); }, [g.seq, before]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = () => { setBusy(true); void room.host.next().finally(() => setBusy(false)); }, lead = Math.min(3, Math.ceil((g.starts - now) / 1000)), map = g.phase === 'intro' && now < g.starts + MAP;
  return <main className={`screen play online-play p-${g.phase}`}>
    <header className="top"><IconBtn label={['菜单', 'Menu']} onClick={onMenu}>{Ico.menu}</IconBtn>{g.phase !== 'intro' && <IconBtn className="inforules" label={['游戏规则', 'Rules']} onClick={() => setRules(true)}>{Ico.info}</IconBtn>}<div className="prog"><T row v={info.name} />{g.qi >= 0 && <><div className="bar"><i style={{ width: `${(g.qi + (g.phase === 'reveal' ? 1 : .5)) / g.qn * 100}%` }} /></div><b>{g.qi + 1} / {g.qn}</b></>}</div>{(g.phase === 'ask' || g.phase === 'vote') && !before ? <Ring left={left} total={(g.ends ?? 0) - g.starts} /> : g.phase === 'reveal' && g.q?.game === 'china' && now < g.starts + SUSPENSE ? <span className="iconbtn ghosted" /> : <IconBtn label={['排行榜', 'Leaderboard']} onClick={onBoard}>{Ico.cup}</IconBtn>}</header>
    {map && <Trail g={g} />}
    {g.phase === 'intro' && !map && info.id === 'likely' && <HowToVote key={g.seq} room={room} />}
    {g.phase === 'intro' && !map && info.id !== 'likely' && <div className="intro-in"><div className="introart"><Unicorn mood="excited" /><Gem game={info.id} /></div><div className="introtext"><h1 className="fest"><T de={german(info.id)} v={info.name} /></h1>{info.id === 'china' && <Teaser />}<section className="paper rules"><ol>{rulesOf(info.id, room.duel).map((r, i) => <li key={i}><i>{i + 1}</i><T v={r} /></li>)}</ol></section><p className="fest starting"><T row v={s > 3 ? [`第 ${g.gi + 1} / ${g.order.length} 局`, `Game ${g.gi + 1} of ${g.order.length}`] : ['准备好……', 'Get ready…']} /></p></div></div>}
    {g.phase === 'ask' && before && <div className="ask online"><div className="getready"><p className="fest"><T v={[`第 ${g.qi + 1} 题`, `Question ${g.qi + 1}`]} /></p><div key={lead} className="count">{lead}</div><Host mood="waiting" /></div></div>}
    {g.phase === 'ask' && !before && <Ask key={g.seq} room={room} g={g} q={g.q!} now={now} />}
    {g.phase === 'vote' && <Vote key={g.seq} room={room} g={g} />}
    {g.phase === 'reveal' && (before ? <div className="ask online"><Host mood="surprised" /></div> : <Reveal key={g.seq} room={room} g={g} now={now} shared={shared} />)}
    {room.isHost && !g.paused && <div className="hostbar"><span><T row v={['主持人', 'Host']} /></span><Btn v={['暂停', 'Pause']} icon={Ico.pause} kind="ghost" onClick={() => void room.host.pause()} />{(g.phase === 'intro' || g.phase === 'reveal') && <Btn v={g.phase === 'intro' ? ['开始', 'Begin'] : ['下一题', 'Next']} kind={g.phase === 'reveal' && !g.settings.auto ? 'gold' : 'ghost'} disabled={busy} onClick={() => next()} />}</div>}
    {rules && <Sheet title={info.id === 'likely' ? ['投票规则', 'How to Vote'] : info.name} onClose={() => setRules(false)}>{info.id === 'likely' ? <VoteRules units={room.units} /> : <div className="rules"><ol>{rulesOf(info.id, room.duel).map((r, i) => <li key={i}><i>{i + 1}</i><T v={r} /></li>)}</ol></div>}<Btn v={['明白了！', 'Got it!']} kind="gold" className="big okrules" onClick={() => setRules(false)} /></Sheet>}
  </main>;
}

/** The line under the title of China oder Deutschland. */
export const Teaser = () => <p className="teaser"><Flag land="CN" /><T de v={['你早就知道吗？', 'Hättest du das gewusst?']} /><Flag land="DE" /></p>;

/** The same games, told to one person who plays alone against another. */
const DUEL_RULES: Partial<Record<Game['order'][number], Bi[]>> = {
  sound: [['水晶球会播放一个神秘的声音', 'Die Kristallkugel spielt ein Geräusch'], ['选一张图片。可以再听两次', 'Wähle ein Bild. Du darfst zweimal nachhören'], ['答对了得 100 分', 'Richtig geraten: 100 Punkte']],
  china: [['读一读题目，想一想', 'Lies die Frage und überlege'], ['中国、德国，还是两个都有？', 'China, Deutschland oder beide?'], ['答对了得 100 分', 'Richtig geraten: 100 Punkte']],
  says: [['听到「独角兽说」才能做动作', 'Only move if it starts with "Unicorn says"'], ['没有听到？一动也不要动！', 'No "Unicorn says"? Stay still!'], ['诚实地选「做对了」或「没做对」，做对得 100 分', 'Choose "Did it" or "Missed it" honestly: 100 points if you did']],
  hunt: [['两个人同时寻找同一样东西', 'You both look for the same thing'], ['找到了就给对方看一看', 'Show each other what you found'], ['选「找到了」或「没找到」，找到得 100 分', 'Choose "Found it" or "Not found": 100 points if you did']],
};
export const rulesOf = (id: Game['order'][number], duel: boolean) => (duel && DUEL_RULES[id]) || RULES[id];
const RULES: Record<Game['order'][number], Bi[]> = {
  sound: [['水晶球会播放一个神秘的声音', 'Die Kristallkugel spielt ein Geräusch'], ['一起商量，选一张图片。可以再听两次', 'Sucht zusammen ein Bild aus. Ihr dürft zweimal nachhören'], ['答对了，每人得 100 分', 'Richtig geraten: 100 Punkte für jeden']],
  china: [['读一读题目，一起商量', 'Lest die Frage und beratet euch'], ['中国、德国，还是两个都有？', 'China, Deutschland oder beide?'], ['答对了，每人得 100 分', 'Richtig geraten: 100 Punkte für jeden']],
  riddle: [['看图或听题，选一个答案', 'Look or listen, then choose an answer'], ['大人和小朋友一起选，答对每人 100 分', 'Choose together: right means 100 points each'], ['大家都答完，就一起揭晓', 'The answer appears once everyone has chosen']],
  says: [['听到「独角兽说」才能做动作', 'Only move if it starts with "Unicorn says"'], ['没有听到？一动也不要动！', 'No "Unicorn says"? Stay still!'], ['选「做对了」或「没做对」，做对每人 100 分。大人替小朋友选', 'Choose "Did it" or "Missed it": 100 points each. Adults choose for their child']],
  hunt: [['两家同时寻找同一样东西', 'Both families look for the same thing'], ['选「找到了」或「没找到」，找到每人 100 分。大人替小朋友选', 'Choose "Found it" or "Not found": 100 points each. Adults choose for their child'], ['投票选出最有创意的，再得 50 分', 'Vote for the most creative one: 50 more']],
  likely: [['秘密选出最有可能的人', 'Secretly choose the most likely person'], ['可以选自己，也可以选小朋友', 'You may choose yourself or a child'], ['猜中大家的选择，每人得 100 分', '100 points each if you match the top choice']],
};
