import { useEffect, useMemo, useRef, useState } from 'react';
import type { Bi } from '../data/types';
import { SOUNDS } from '../data/sounds';
import { Avatar } from '../art/Avatars';
import { Picture } from '../art/Pictures';
import { Unicorn } from '../art/Unicorn';
import { audio } from '../audio/engine';
import { Btn, Gem, Ico, IconBtn, Star, T } from '../ui/kit';
import { Badge, Families, Pair, Ranking } from './Boards';
import { TITLES } from './content';
import { FAMILY_BONUS, NAMES, TEAMS, captainOf, doubled, label, list, people, voters, type Game, type Question } from './logic';
import type { Room } from './net';
import { TEAM } from './Village';

const MEMORY_MS = 6000;
/** Re-renders a few times a second so that countdowns follow the shared clock. */
export function useNow(room: Room, on = true) { const [, tick] = useState(0); useEffect(() => { if (!on) return; const id = setInterval(() => tick(n => n + 1), 200); return () => clearInterval(id); }, [on]); return room.game?.paused ?? room.now(); }

function Ring({ left, total }: { left: number; total: number }) { const s = Math.max(0, Math.ceil(left / 1000)); return <div className={`timer ${s <= 5 && s > 0 ? 'hurry' : ''}`}><div className="ring" role="timer" aria-label={`${s} 秒 seconds`}><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="43" className="ring-bg" /><circle cx="50" cy="50" r="43" className="ring-fg" style={{ strokeDashoffset: 270.2 * (1 - Math.min(1, Math.max(0, left / total))) }} /></svg><b>{s}</b></div></div>; }
const Host = ({ mood }: { mood: Parameters<typeof Unicorn>[0]['mood'] }) => <div className="hosty"><Unicorn mood={mood} /></div>;
const Speak = ({ v }: { v: Bi }) => audio.canSpeak() ? <div className="corner"><IconBtn label={['朗读', 'Read aloud']} onClick={() => audio.speak(v[0], v[1])}>{Ico.sound}</IconBtn></div> : null;

/** Plays at the same moment on every main speaker. Tapping replays it without touching the clock. */
function Bell({ q, auto, small }: { q: Question; auto: boolean; small?: boolean }) {
  const id = SOUNDS[q.clip ?? 0]!.id, [state, setState] = useState<'idle' | 'on' | 'error'>('idle'), alive = useRef(true);
  const play = () => { setState('on'); audio.playMystery(id).then(() => alive.current && setState('idle')).catch(() => alive.current && setState('error')); };
  useEffect(() => { alive.current = true; if (auto && audio.ready) play(); return () => { alive.current = false; audio.stopMystery(); }; }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (small) return <IconBtn label={['再听一次', 'Play again']} onClick={play}>{Ico.sound}</IconBtn>;
  return <div className="mystery"><button type="button" className={`magicbell ${state === 'on' ? 'ringing' : ''}`} onClick={play} aria-label="播放神秘声音 Play the mystery sound"><i /><i /><i /><span><Picture id="bell" /></span></button><p role="status"><T row v={state === 'on' ? ['仔细听……', 'Listen…'] : state === 'error' ? ['没有加载成功，再点一次', 'Did not load, tap again'] : ['点铃铛再听一次', 'Tap the bell to hear it again']} /></p></div>;
}

function Options({ q, value, locked, right, picks, room, onPick }: { q: Question; value: string | null; locked: boolean; right?: string; picks?: Record<string, string>; room: Room; onPick?: (k: string) => void }) {
  const art = q.opts!.some(o => o.art);
  return <div className={`tiles ${art ? '' : 'words'} ${right ? 'shown' : ''}`} role="radiogroup" aria-label="选项 Answers">{q.opts!.map(o => <button type="button" key={o.k} role="radio" aria-checked={value === o.k} disabled={locked} className={`tile t${o.k} ${value === o.k ? 'on' : ''} ${right ? o.k === right ? 'right' : 'wrong' : ''}`} onClick={() => { audio.fx('select'); onPick?.(o.k); }}><i className="key">{o.k}</i>{o.art && <Picture id={o.art} />}<T v={o.t} />{right === o.k && <span className="tick">{Ico.check}</span>}
    {picks && <span className="pickers">{list(room.units).filter(u => picks[u.id] === o.k).map(u => <Pair key={u.id} u={u} />)}</span>}</button>)}</div>;
}

function Clue({ q, hide }: { q: Question; hide?: boolean }) {
  if (!q.show) return null;
  if (q.fx === 'sil' || q.fx === 'zoom') return <div className={`clue ${q.fx}`}><Picture id={q.show[0]!} /></div>;
  return hide ? <div className="showrow">{q.show.map((_, i) => <span key={i} className="cardback"><Star /></span>)}</div> : <div className={`showrow ${q.fx ?? ''}`}>{q.show.map((a, i) => <Picture key={i} id={a} />)}</div>;
}

export function Answered({ room, marks, among }: { room: Room; marks: Record<string, string>; among: ReturnType<typeof list> }) {
  const on = among.filter(u => room.online.has(u.id) || marks[u.id]), n = on.filter(u => marks[u.id]).length;
  return <div className="answered"><T row v={[`${n} / ${on.length} 已回答`, `${n} / ${on.length} answered`]} /><span>{on.map(u => <span key={u.id} className={marks[u.id] ? 'yes' : ''}><Pair u={u} />{marks[u.id] && <i>{Ico.check}</i>}</span>)}</span></div>;
}

function Ask({ room, g, q, now, shared }: { room: Room; g: Game; q: Question; now: number; shared: boolean }) {
  const [pick, setPick] = useState<string | null>(null), [sending, setSending] = useState(false), sent = room.mine, us = list(room.units), captain = captainOf(room.units, room.online, room.unit!.team)?.id === room.me, left = (g.ends ?? now) - now, over = left <= 0;
  const send = (v: string) => { if (sending || sent) return; setSending(true); audio.fx('sparkle'); void room.answer(v).then(() => setSending(false)); };
  useEffect(() => { if (pick && !sent && !sending && left < 700 && left > -500 && !g.paused) send(pick); }); // a chosen answer is never lost when time runs out
  const memorise = q.fx === 'mem' && now < g.starts + MEMORY_MS, locked = !!sent || sending || over;
  const lock = pick && !sent ? <Btn v={['就选这个！', 'Lock it in!']} kind="gold" className="big lockin" quiet disabled={locked} onClick={() => send(pick)} /> : null;
  const status = (yes: Bi = ['已回答，等大家一起揭晓', 'Answered! Waiting for the others']) => sent ? <p className="paper sentnote">{Ico.check}<T v={yes} /></p> : over ? <p className="paper sentnote"><T v={['时间到！', "Time's up!"]} /></p> : null;
  let body;
  if (q.game === 'sound') body = <><h2 className="fest ask-title"><T v={['猜猜这是什么声音？', 'Can you guess this sound?']} /></h2><Bell q={q} auto={shared} /><Options q={q} value={sent ?? pick} locked={locked} room={room} onPick={setPick} />{lock ?? status()}</>;
  else if (q.game === 'riddle') body = <><section className="paper question"><Clue q={q} hide={q.fx === 'mem' && !memorise} /><h2><T v={memorise ? ['记住这些图片！', 'Remember these pictures!'] : q.text!} /></h2>{!memorise && <Speak v={q.text!} />}{q.tier === 3 && <span className="hard"><T row v={[`挑战题 ${q.points}`, `Tricky ${q.points}`]} /></span>}</section>{!memorise && <Options q={q} value={sent ?? pick} locked={locked} room={room} onPick={setPick} />}{lock ?? status()}</>;
  else if (q.game === 'says') { const v: Bi = q.valid ? [`独角兽说：${q.text![0]}`, `Unicorn says: ${q.text![1]}`] : q.text!;
    body = <><section className="paper bubble">{q.family && <p className="famtag"><T row v={['全家一起', 'Whole family']} /></p>}{q.valid && <p className="saysline"><T v={['独角兽说……', 'Unicorn says…']} /></p>}<h2><T v={q.text!} /></h2>{q.note && <p className="seated"><T v={[`坐着玩：${q.note[0]}`, `Seated: ${q.note[1]}`]} /></p>}<Speak v={v} /></section><Host mood={q.family ? 'laughing' : 'excited'} />
      {status(sent === 'no' ? ['没关系，下次再来', 'No problem, next time'] : ['太棒了！', 'Brilliant!']) ?? <div className="confirmers">{q.family && captain && <Btn v={['队长：我们全家完成了！', 'Captain: our whole family did it!']} kind="gold" className="big" quiet disabled={locked} onClick={() => send('family')} />}<Btn v={q.family ? ['我做到了！', 'I did it!'] : ['我做对了！', 'I got it right!']} kind={q.family && captain ? 'red' : 'gold'} className="big" quiet disabled={locked} onClick={() => send('yes')} /><Btn v={['这次没有', 'Not this time']} kind="ghost" disabled={locked} onClick={() => send('no')} /></div>}</>; }
  else if (q.game === 'hunt') body = <><Host mood="excited" /><section className="paper question"><h2><T v={q.text!} /></h2>{q.note && <p className="seated"><T v={q.note} /></p>}<Speak v={q.text!} /></section><p className="onscene"><T v={['慢慢走，不跑不爬高。坐着的人可以指一指', 'Walk, no running or climbing. Pointing counts if you are seated']} /></p>
      {status(sent === 'no' ? ['没关系，看看大家找到了什么', "No problem. Let's see what the others found"] : ['找到啦！等一下给大家看', 'Found it! Get ready to show everyone']) ?? <div className="confirmers"><Btn v={['找到了！', 'I found it!']} kind="gold" className="big" quiet disabled={locked} onClick={() => send('yes')} /><Btn v={['没找到', 'Nothing this time']} kind="ghost" disabled={locked} onClick={() => send('no')} /></div>}</>;
  else body = <><section className="paper question"><h2><T v={q.text!} /></h2><Speak v={q.text!} /></section><p className="onscene"><T v={['秘密投票：谁也不知道你选了谁', 'Secret vote: nobody will know who you chose']} /></p><div className="faces" role="radiogroup" aria-label="选一个人 Choose somebody">{people(room.units).map(p => <button type="button" key={p.id} role="radio" aria-checked={(sent ?? pick) === p.id} disabled={locked} className={(sent ?? pick) === p.id ? 'on' : ''} onClick={() => { audio.fx('select'); setPick(p.id); }}><Avatar id={p.avatar} /><b>{p.name}</b><Badge team={p.team} /></button>)}</div>{lock ?? status(['已投票，嘘！', 'Vote cast. Shhh!'])}</>;
  return <div className={`ask online ${q.game}`}>{body}<Answered room={room} marks={room.done} among={us} /></div>;
}

function Vote({ room, g }: { room: Room; g: Game }) {
  const found = g.res?.picks ?? {}, us = list(room.units), mine = room.unit!, can = voters(room.units, found), finders = us.filter(u => found[u.id] === 'yes'), [pick, setPick] = useState<string | null>(null), rivals = finders.filter(u => u.team !== mine.team);
  return <div className="ask online vote"><h2 className="fest"><T v={['把宝贝举到镜头前！', 'Hold your treasures up to the camera!']} /></h2><section className="paper question"><h2><T v={g.q!.text!} /></h2></section>
    {rivals.length ? <><p className="onscene"><T v={[`${TEAM[rivals[0]!.team].name[0]}谁的宝贝最有创意？`, `Whose treasure from ${TEAM[rivals[0]!.team].name[1]} is the most creative?`]} /></p><div className="rivals">{rivals.map(u => <button type="button" key={u.id} disabled={!!room.myVote} aria-pressed={(room.myVote ?? pick) === u.id} className={(room.myVote ?? pick) === u.id ? 'on' : ''} onClick={() => { audio.fx('select'); setPick(u.id); }}><Pair u={u} /><b>{label(u)}</b></button>)}</div>
      {room.myVote ? <p className="paper sentnote">{Ico.check}<T v={['已投票！', 'Vote cast!']} /></p> : <Btn v={['投一票', 'Cast my vote']} kind="gold" className="big lockin" disabled={!pick} onClick={() => { if (pick) void room.vote(pick); }} />}</> : <p className="paper sentnote"><T v={['欣赏一下你们家的宝贝，另一家正在投票', 'Show off your treasures while the other family votes']} /></p>}
    <Answered room={room} marks={room.voted} among={can} /></div>;
}

/** Anonymous votes drop in one at a time, in an order that says nothing about who voted. */
function Votes({ room, g, now, shared }: { room: Room; g: Game; now: number; shared: boolean }) {
  const counts = g.res?.counts ?? {}, win = g.res?.win ?? [], ps = people(room.units), order = useMemo(() => Object.entries(counts).flatMap(([id, n]) => Array.from({ length: n }, (_, i) => ({ id, k: (id.charCodeAt(1) * 31 + i * 17) % 97 }))).sort((a, b) => a.k - b.k).map(x => x.id), [g.seq]); // eslint-disable-line react-hooks/exhaustive-deps
  const step = Math.min(700, 4600 / Math.max(1, order.length)), n = Math.min(order.length, Math.max(0, Math.floor((now - g.starts - 1300) / step))), done = n >= order.length && now > g.starts + 1300 + step * order.length + 300, title = TITLES[[...g.seq].reduce((a, c) => a * 7 + c.charCodeAt(0), 3) % TITLES.length]!;
  useEffect(() => { if (n > 0 && shared) audio.fx('tick'); }, [n, shared]); useEffect(() => { if (done && shared && win.length) audio.fx('fanfare'); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = ps.filter(p => counts[p.id]), at = (id: string) => order.slice(0, n).filter(x => x === id).length;
  return <><section className="paper question small"><h2><T v={g.q!.text!} /></h2></section>{order.length === 0 ? <p className="paper sentnote"><T v={['这次没有人投票', 'Nobody voted this time']} /></p> : <div className={`tally ${done ? 'done' : ''}`}>{show.map(p => <div key={p.id} className={done && win.includes(p.id) ? 'winner' : ''}><span className="tav"><Avatar id={p.avatar} />{done && win.includes(p.id) && <span className="party" aria-hidden="true"><Star /><Star /><Star /></span>}</span><b>{p.name}</b><span className="hearts">{Array.from({ length: at(p.id) }, (_, i) => <Picture key={i} id="heart" />)}</span>{done && win.includes(p.id) && <em><T v={title} /></em>}</div>)}</div>}</>;
}

function Reveal({ room, g, now, shared }: { room: Room; g: Game; now: number; shared: boolean }) {
  const q = g.q!, r = g.res ?? {}, mine = r.pts?.[room.me] ?? 0, extra = r.cre?.[room.me] ?? 0, wait = q.game === 'likely' ? 7200 : q.opts ? 4500 : 3000, late = now > g.starts + wait, us = list(room.units), picks = r.picks ?? {};
  useEffect(() => { if (q.game === 'likely') return; if (shared) audio.fx('reveal'); const id = setTimeout(() => audio.fx(mine ? 'chime' : 'deselect'), 700); return () => clearTimeout(id); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (late && shared) audio.fx('sparkle'); }, [late, shared]);
  const verdict: Bi = mine + extra ? [`+${mine + extra} 分！`, `+${mine + extra} points!`] : picks[room.me] === undefined && q.game !== 'likely' ? ['这题没有回答', 'No answer this time'] : ['下一题加油！', 'Next one is yours!'];
  return <div className={`ask online revealing ${q.game} ${late ? 'late' : ''}`}>
    {q.opts && <>{q.game === 'sound' ? <h2 className="fest ask-title"><T v={q.opts.find(o => o.k === r.answer)?.t ?? ['答案', 'Answer']} /><Bell q={q} auto={false} small /></h2> : <section className="paper question small"><h2><T v={q.text!} /></h2>{(q.fx === 'mem' || q.fx === 'sum') && <Clue q={{ ...q, fx: 'sum' }} />}</section>}<Options q={q} value={picks[room.me] ?? null} locked right={r.answer} picks={picks} room={room} /></>}
    {q.game === 'says' && <><section className="paper answer"><div className="ans-art"><Unicorn mood={q.valid ? 'celebrating' : 'laughing'} /></div><div className="ans-text"><small><T row v={q.family ? ['全家挑战', 'Family challenge'] : q.valid ? ['独角兽真的说了', 'Unicorn really said it'] : ['独角兽没有说哦', 'Unicorn did not say it']} /></small><h2><T v={q.family ? q.text! : q.valid ? ['要做动作！', 'You should do it!'] : ['不动才对！', 'Staying still was right!']} /></h2></div></section><div className="doers">{us.filter(u => r.pts?.[u.id]).map(u => <Pair key={u.id} u={u} />)}</div>{TEAMS.filter(t => r.fam?.[t]).map(t => <p key={t} className="paper sentnote"><Badge team={t} /><T v={[`${TEAM[t].name[0]}全家完成，奖励 +${r.fam![t] ?? FAMILY_BONUS}`, `${TEAM[t].name[1]} did it together: +${r.fam![t]}`]} /></p>)}</>}
    {q.game === 'hunt' && <><section className="paper question small"><h2><T v={q.text!} /></h2></section>{r.win?.length ? <div className="creative"><p className="onscene"><T v={['最有创意的宝贝', 'Most creative treasure']} /></p><div className="doers big">{r.win.map(id => room.units[id]).filter(u => !!u).map(u => <figure key={u.id}><Pair u={u} /><figcaption>{label(u)}</figcaption><b>+{r.cre?.[u.id]}</b></figure>)}</div></div> : <div className="doers">{us.filter(u => picks[u.id] === 'yes').map(u => <Pair key={u.id} u={u} />)}</div>}</>}
    {q.game === 'likely' && <Votes room={room} g={g} now={now} shared={shared} />}
    {(q.game !== 'likely' || late) && <p className={`verdict ${mine + extra ? 'good' : ''}`}><T row v={verdict} />{mine + extra > 0 && <Star />}</p>}
    {late && <div className="scorestrip"><Families game={g} units={room.units} from="before" /><div className="frame"><Ranking game={g} units={room.units} me={room.me} from="before" small online={room.online} /></div></div>}
  </div>;
}

export function Stage({ room, shared, onMenu, onBoard }: { room: Room; shared: boolean; onMenu: () => void; onBoard: () => void }) {
  const now = useNow(room), g = room.game!, id = g.phase === 'intro' ? g.order[g.gi]! : g.q!.game, info = { id, name: NAMES[id] }, before = now < g.starts, left = (g.ends ?? now) - now, s = Math.ceil(left / 1000), [busy, setBusy] = useState(false);
  useEffect(() => { if (g.phase === 'ask' && g.q?.clip !== undefined) audio.preload(SOUNDS[g.q.clip]!.id); }, [g.seq, g.phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const beat = g.paused ? '' : g.phase === 'ask' && before ? `c${Math.ceil((g.starts - now) / 1000)}` : (g.phase === 'ask' || (g.phase === 'intro' && s <= 3)) && s <= 5 && s > 0 ? `t${s}` : '';
  useEffect(() => { if (beat && shared && !(g.q?.game === 'sound' && beat[0] === 't')) audio.fx('tick'); }, [beat]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (g.phase === 'ask' && !before && shared && g.q?.game !== 'sound') audio.fx('go'); }, [g.seq, before]); // eslint-disable-line react-hooks/exhaustive-deps
  const next = (skip = false) => { setBusy(true); void room.host.next(skip).finally(() => setBusy(false)); }, lead = Math.min(3, Math.ceil((g.starts - now) / 1000));
  return <main className={`screen play online-play p-${g.phase}`}>
    <header className="top"><IconBtn label={['菜单', 'Menu']} onClick={onMenu}>{Ico.menu}</IconBtn><div className="prog"><T row v={info.name} />{g.qi >= 0 && <><div className="bar"><i style={{ width: `${(g.qi + (g.phase === 'reveal' ? 1 : .5)) / g.qn * 100}%` }} /></div><b>{g.qi + 1} / {g.qn}</b></>}</div>{(g.phase === 'ask' || g.phase === 'vote') && !before ? <Ring left={left} total={(g.ends ?? 0) - g.starts} /> : <IconBtn label={['排行榜', 'Leaderboard']} onClick={onBoard}>{Ico.cup}</IconBtn>}</header>
    {doubled(g) && <p className="ribbon"><Star /><T row v={['最后一局，双倍分！', 'Last game: double points!']} /><Star /></p>}
    {g.phase === 'intro' && <div className="intro-in"><div className="introart"><Unicorn mood="excited" /><Gem game={info.id} /></div><div className="introtext"><h1 className="fest"><T v={info.name} /></h1><section className="paper rules"><ol>{RULES[info.id].map((r, i) => <li key={i}><i>{i + 1}</i><T v={r} /></li>)}</ol></section><p className="fest starting"><T row v={s > 3 ? [`第 ${g.gi + 1} / ${g.order.length} 局`, `Game ${g.gi + 1} of ${g.order.length}`] : ['准备好……', 'Get ready…']} /></p></div></div>}
    {g.phase === 'ask' && before && <div className="ask online"><div className="getready"><p className="fest"><T v={[`第 ${g.qi + 1} 题`, `Question ${g.qi + 1}`]} /></p><div key={lead} className="count">{lead}</div><Host mood="waiting" /></div></div>}
    {g.phase === 'ask' && !before && <Ask key={g.seq} room={room} g={g} q={g.q!} now={now} shared={shared} />}
    {g.phase === 'vote' && <Vote key={g.seq} room={room} g={g} />}
    {g.phase === 'reveal' && (before ? <div className="ask online"><Host mood="surprised" /></div> : <Reveal key={g.seq} room={room} g={g} now={now} shared={shared} />)}
    {room.isHost && !g.paused && <div className="hostbar"><span><T row v={['主持人', 'Host']} /></span><Btn v={['暂停', 'Pause']} icon={Ico.pause} kind="ghost" onClick={() => void room.host.pause()} />{g.phase === 'ask' && <Btn v={['跳过', 'Skip']} icon={Ico.skip} kind="ghost" disabled={busy} onClick={() => next(true)} />}{!(g.phase === 'ask' && before) && <Btn v={g.phase === 'ask' ? ['现在揭晓', 'Reveal now'] : g.phase === 'vote' ? ['结束投票', 'End vote'] : g.phase === 'intro' ? ['开始', 'Begin'] : ['下一题', 'Next']} kind={g.phase === 'reveal' && !g.settings.auto ? 'gold' : 'ghost'} disabled={busy} onClick={() => next()} />}</div>}
  </main>;
}

const RULES: Record<Game['order'][number], Bi[]> = {
  sound: [['仔细听神秘的声音', 'Listen to the mystery sound'], ['点一张图片，再按「就选这个」', 'Tap a picture, then lock it in'], ['答对得 100 分，不用抢快', '100 points if you are right. No need to rush']],
  riddle: [['看图或听题，选一个答案', 'Look or listen, then choose an answer'], ['答对得 100 分', '100 points for a correct answer'], ['挑战题值 150 分', 'Tricky ones are worth 150']],
  says: [['听到「独角兽说」才能做动作', 'Only move if it starts with "Unicorn says"'], ['没有听到？一动也不要动！', 'No "Unicorn says"? Stay still!'], ['全家挑战：队长确认，全家多得 50 分', 'Family challenges: the captain confirms for 50 extra']],
  hunt: [['两家同时寻找同一样东西', 'Both families look for the same thing'], ['找到得 100 分，然后给镜头看看', 'Find it for 100 points, then show the camera'], ['投票选出最有创意的，再得 50 分', 'Vote for the most creative one: 50 more']],
  likely: [['秘密选出最有可能的人', 'Secretly choose the most likely person'], ['可以选自己，也可以选小朋友', 'You may choose yourself or a child'], ['猜中大家的选择得 100 分', '100 points if you match the most popular choice']],
};
