import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Bi } from '../data/types';
import { GAME } from '../data/games';
import { SOUNDS } from '../data/sounds';
import { RIDDLES } from '../data/riddles';
import { ACTIONS } from '../data/actions';
import { TREASURES } from '../data/treasures';
import { LIKELY } from '../data/likely';
import { EVENTS, FAMILY_CHALLENGES } from '../data/events';
import { isDouble, isMagic, pointsFor, totals, type Round } from '../engine/state';
import { Avatar } from '../art/Avatars';
import { Picture, hasPicture } from '../art/Pictures';
import { Unicorn, type Mood } from '../art/Unicorn';
import { audio } from '../audio/engine';
import { useStore } from './store';
import { Btn, Countdown, Ico, IconBtn, Star, T, join } from './kit';
import { Burst, type BurstInfo } from './Leaderboard';

const find = <X extends { id: string }>(xs: X[], id: string) => xs.find(x => x.id === id) ?? xs[0]!;

/** Optional timer with an animated ring. It freezes while the pause menu is open. */
function Timer({ options, frozen }: { options: number[]; frozen: boolean }) {
  const [total, setTotal] = useState(0), [left, setLeft] = useState(0), [run, setRun] = useState(false);
  useEffect(() => {
    if (!run || frozen || left <= 0) return;
    const id = setTimeout(() => { const n = left - 1; setLeft(n); if (n === 0) { setRun(false); audio.fx('bell'); } else if (n <= 5) audio.fx('tick'); }, 1000); return () => clearTimeout(id);
  }, [run, left, frozen]);
  if (!total) return <div className="timer-pick"><T row v={['计时器（可选）', 'Timer (optional)']} /><div>{options.map(o => <button type="button" key={o} className="chip" onClick={() => { audio.fx('select'); setTotal(o); setLeft(o); setRun(true); }} aria-label={`${o} 秒 seconds`}>{o}<small>秒 s</small></button>)}</div></div>;
  return <div className={`timer ${left <= 5 && left > 0 ? 'hurry' : ''}`}><div className="ring" role="timer"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="43" className="ring-bg" /><circle cx="50" cy="50" r="43" className="ring-fg" style={{ strokeDashoffset: 270.2 * (1 - left / total) }} /></svg><b>{left || <span className="ringbell"><Picture id="bell" /></span>}</b></div>
    {left > 0 ? <><IconBtn label={run ? ['暂停', 'Pause'] : ['继续', 'Resume']} onClick={() => setRun(!run)}>{run ? Ico.pause : Ico.play}</IconBtn><button type="button" className="chip" onClick={() => { audio.fx('tap'); setLeft(l => l + 15); setTotal(t => Math.max(t, left + 15)); }}>+15<small>秒 s</small></button></>
      : <div className="timeup"><T v={['时间到！', "Time's up!"]} /><button type="button" className="chip" onClick={() => { audio.fx('tap'); setTotal(30); setLeft(30); setRun(true); }}>+30<small>秒 s</small></button></div>}</div>;
}

function MysteryButton({ id, small }: { id: string; small?: boolean }) {
  const [state, setState] = useState<'idle' | 'on' | 'error'>('idle'); const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; audio.stopMystery(); }; }, [id]);
  const play = () => { setState('on'); audio.playMystery(id).then(() => alive.current && setState('idle')).catch(() => alive.current && setState('error')); };
  if (small) return <IconBtn label={['再听一次', 'Play again']} onClick={play}>{Ico.sound}</IconBtn>;
  return <div className="mystery"><button type="button" className={`magicbell ${state === 'on' ? 'ringing' : ''}`} onClick={play} aria-label="播放神秘声音 Play the mystery sound"><i /><i /><i /><span><Picture id="bell" /></span></button>
    <p role="status"><T v={state === 'on' ? ['仔细听……', 'Listen carefully…'] : state === 'error' ? ['声音没有加载成功，请再按一次', 'The sound did not load. Please tap again'] : ['按铃铛听声音，可以重复听', 'Tap the bell. Listen as often as you like']} /></p></div>;
}

const Paper = ({ children, className = '' }: { children: ReactNode; className?: string }) => <section className={`paper ${className}`}>{children}</section>;
const Host = ({ mood }: { mood: Mood }) => <div className="hosty"><Unicorn mood={mood} /></div>;
function Hint({ v }: { v: Bi }) { const [open, setOpen] = useState(false); return open ? <p className="hintbox">{Ico.bulb}<T v={v} /></p> : <Btn v={['提示', 'Hint']} icon={Ico.bulb} className="small" onClick={() => setOpen(true)} />; }

function Ask({ round, onReveal, frozen }: { round: Round; onReveal: () => void; frozen: boolean }) {
  const q = round.questions[round.index]!; const [count, setCount] = useState(false);
  const spoken = (v: Bi) => audio.canSpeak() && <IconBtn label={['朗读', 'Read aloud']} onClick={() => audio.speak(v[0], v[1])}>{Ico.sound}</IconBtn>;
  switch (round.game) {
    case 'sound': { const s = find(SOUNDS, q.id); return <div className="ask"><h2 className="fest ask-title"><T v={['猜猜这是什么声音？', 'Can you guess this sound?']} /></h2><MysteryButton id={s.id} /><Hint v={s.hint} /><Btn v={['揭晓答案', 'Reveal Answer']} kind="gold" className="big" quiet onClick={onReveal} /></div>; }
    case 'riddle': { const r = find(RIDDLES, q.id); return <div className="ask"><Host mood="thinking" /><Paper className="question">{r.show && <div className="showrow">{r.show.map((a, i) => <Picture key={i} id={a} />)}</div>}<h2><T v={r.q} /></h2><div className="corner">{spoken(r.q)}</div></Paper><div className="tools"><Hint v={r.hint} /><Timer options={[30, 60]} frozen={frozen} /></div><Btn v={['揭晓答案', 'Reveal Answer']} kind="gold" className="big" quiet onClick={onReveal} /></div>; }
    case 'says': { const a = find(ACTIONS, q.id); const v: Bi = q.valid ? [`独角兽说：${a.text[0]}`, `Unicorn says: ${a.text[1]}`] : a.text;
      return <div className="ask"><Paper className="bubble">{q.valid && <p className="saysline"><T v={['独角兽说……', 'Unicorn says…']} /></p>}<h2><T v={a.text} /></h2>{a.seated && <p className="seated"><T v={[`坐着玩：${a.seated[0]}`, `Seated: ${a.seated[1]}`]} /></p>}<div className="corner">{spoken(v)}</div></Paper><Host mood={round.index % 2 ? 'curious' : 'excited'} /><Btn v={['倒数揭晓', 'Count down & check']} kind="gold" className="big" disabled={count} onClick={() => setCount(true)} />{count && <Countdown go={['定住！', 'Freeze!']} onDone={onReveal} />}</div>; }
    case 'hunt': { const t = find(TREASURES, q.id); return <div className="ask"><Host mood="excited" /><Paper className="question"><h2><T v={t.text} /></h2>{t.tip && <p className="seated"><T v={t.tip} /></p>}<div className="corner">{spoken(t.text)}</div></Paper><Timer options={[30, 60, 90]} frozen={frozen} /><p className="onscene"><T v={['小朋友可以请大人帮忙；坐着的人用手指一指', 'Little ones can team up with an adult. Seated players can point']} /></p><Btn v={['大家找到了！', 'Show your treasures!']} kind="gold" className="big" quiet onClick={onReveal} /></div>; }
    case 'likely': { const l = find(LIKELY, q.id); return <div className="ask"><Host mood="laughing" /><Paper className="question"><h2><T v={l.q} /></h2><div className="corner">{spoken(l.q)}</div></Paper><Btn v={['三、二、一，指！', '3, 2, 1, point!']} kind="gold" className="big" disabled={count} onClick={() => setCount(true)} />{count && <Countdown go={['指！', 'Point!']} onDone={onReveal} />}</div>; }
  }
}

function Answer({ round }: { round: Round }) {
  const q = round.questions[round.index]!;
  const box = (art: ReactNode, small: Bi, big: Bi, extra?: ReactNode) => <Paper className="answer"><div className="ans-art">{art}</div><div className="ans-text"><small><T row v={small} /></small><h2><T v={big} /></h2></div>{extra}</Paper>;
  switch (round.game) {
    case 'sound': { const s = find(SOUNDS, q.id); return box(<Picture id={s.art} />, ['答案', 'Answer'], s.answer, <MysteryButton id={s.id} small />); }
    case 'riddle': { const r = find(RIDDLES, q.id); return box(hasPicture(r.art) ? <Picture id={r.art!} /> : <Unicorn mood="celebrating" />, ['答案', 'Answer'], r.a); }
    case 'says': return q.valid ? box(<Unicorn mood="celebrating" />, ['独角兽真的说了', 'Unicorn really said it'], ['要做动作！', 'You should do it!']) : box(<Unicorn mood="laughing" />, ['独角兽没有说哦', 'Unicorn did not say it'], ['不动才对！', 'Staying still was right!']);
    case 'hunt': return box(<Unicorn mood="excited" />, ['给大家看看宝贝', 'Show everyone what you found'], find(TREASURES, q.id).text);
    case 'likely': return box(<Unicorn mood="laughing" />, ['谁被指得最多？平票可以多选', 'Who got the most votes? Ties can share'], find(LIKELY, q.id).q);
  }
}

function EventCard({ round, onDone }: { round: Round; onDone: () => void }) {
  const { st } = useStore(); const ev = round.events[round.index]!, info = EVENTS[ev.type]; const [open, setOpen] = useState(false);
  const lucky = st.players.find(p => p.id === ev.player);
  useEffect(() => { audio.fx('gem'); }, []);
  return <div className="veil event" role="dialog" aria-label={join(info.name)}><div className="rays" aria-hidden="true" /><div className="event-in">
    <h2 className="fest"><T v={info.name} /></h2>
    {ev.type === 'santa' && lucky ? <><div className="lucky"><Avatar id={lucky.avatar} /><b>{lucky.name}</b></div>
      {open ? <div className="opened"><Picture id="present" /><div className="plus">+{ev.stars}<Star /></div></div> : <button type="button" className="giftbtn" onClick={() => { audio.fx('gift'); setOpen(true); }} aria-label="打开礼物 Open the present"><Picture id="present" /></button>}
      <p className="paper"><T v={open ? [`${lucky.name} 得到 ${ev.stars} 颗星！`, `${lucky.name} gets ${ev.stars} bonus ${ev.stars === 1 ? 'star' : 'stars'}!`] : [`${lucky.name}，点一下礼物！`, `${lucky.name}, tap the present!`]} /></p></>
      : <><div className="eventart"><Picture id={info.art} /></div><p className="paper"><T v={info.text} /></p>{ev.type === 'family' && <p className="paper challenge"><T v={FAMILY_CHALLENGES[ev.challenge ?? 0]!} /></p>}</>}
    {(ev.type !== 'santa' || open || !lucky) && <Btn v={ev.type === 'family' ? ['我们做到了！', 'We did it!'] : ['太棒了，继续', 'Hooray, continue']} kind="gold" className="big" onClick={onDone} />}
  </div></div>;
}

export function Play({ onMenu, onBoard, frozen }: { onMenu: () => void; onBoard: () => void; frozen: boolean }) {
  const { st, ses, total, send } = useStore(); const round = ses.round!; const [burst, setBurst] = useState<BurstInfo | null>(null); const lock = useRef('');
  const pts = pointsFor(round), key = `${round.id}:${round.index}:${round.questions[round.index]?.id}`, g = GAME[round.game], canUndo = ses.ledger.some(e => e.round === round.id && e.kind === 'answer');
  useEffect(() => () => { audio.hush(); audio.stopMystery(); }, [key]);
  const at = { round: round.id, index: round.index };
  const commit = (winners: string[]) => {
    if (lock.current === key + round.phase) return; lock.current = key + round.phase; // the reducer also rejects repeats
    setTimeout(() => { lock.current = ''; }, 500);
    send({ t: 'commit', ...at });
    if (winners.length) { const after = { ...total }; for (const w of winners) after[w] = (after[w] ?? 0) + pts; setBurst({ key: Date.now(), before: total, after, winners, points: pts, magic: isMagic(round) }); }
  };
  const undo = () => { lock.current = ''; setBurst(null); send({ t: 'undo' }); }; // the reopened question must accept a new score at once
  const n = st.players.length, picked = round.selected;
  const gameTotal = totals(ses, st.players, round.game);
  return <main className={`screen play play-${round.phase}`}>
    <header className="top"><IconBtn label={['暂停和菜单', 'Pause and menu']} onClick={onMenu}>{Ico.pause}</IconBtn>
      <div className="prog"><T row v={g.name} /><div className="bar" role="progressbar" aria-valuemin={1} aria-valuenow={round.index + 1} aria-valuemax={round.questions.length} aria-label="进度 Progress"><i style={{ width: `${(round.index + (round.phase === 'reveal' ? 1 : .5)) / round.questions.length * 100}%` }} /></div><b>{round.index + 1} / {round.questions.length}</b></div>
      <IconBtn label={['排行榜', 'Leaderboard']} onClick={onBoard}>{Ico.cup}</IconBtn></header>
    {(isDouble(round) || isMagic(round)) && round.phase !== 'event' && <p className="ribbon"><Star /><T row v={isDouble(round) ? ['双倍星星！', 'Double stars!'] : ['独角兽魔法准备好了！', 'Unicorn Magic is ready!']} /><Star /></p>}
    {round.phase === 'reveal' ? <div className="reveal" key={key + 'r'}><Answer round={round} />
      <section className="scoring" aria-label="计分 Scoring"><p className="who"><T row v={round.game === 'likely' ? ['选出得票最多的人', 'Tap the winner'] : round.game === 'says' ? ['谁做对了？', 'Who got it right?'] : round.game === 'hunt' ? ['谁找到了？', 'Who found something?'] : ['谁答对了？', 'Who got it right?']} /><span className="each">+{pts}<Star /></span></p>
        <div className={`pgrid n${n > 9 ? 12 : n > 6 ? 9 : n > 4 ? 6 : 4}`}>{st.players.map(p => { const on = picked.includes(p.id); return <button type="button" key={p.id} className={`pcard ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => { audio.fx(on ? 'deselect' : 'select'); send({ t: 'toggle', player: p.id }); }}><span className="pcv"><Avatar id={p.avatar} />{on && <span className="tick">{Ico.check}</span>}</span><b>{p.name}</b><span className="ptot" title={`${gameTotal[p.id]}`}>{total[p.id]}{on ? <em>+{pts}</em> : <Star />}</span></button>; })}</div>
        <div className="quick"><Btn v={['全部答对', 'Everyone']} onClick={() => { audio.fx('sparkle'); send({ t: 'select', players: st.players.map(p => p.id) }); }} /><Btn v={['无人答对', 'Nobody']} onClick={() => { send({ t: 'select', players: [] }); commit([]); }} /><Btn v={['撤销', 'Undo']} icon={Ico.undo} disabled={!canUndo} onClick={undo} /><Btn v={['跳过', 'Skip']} icon={Ico.skip} onClick={() => send({ t: 'skip', ...at })} /></div>
        <Btn v={picked.length ? [`下一题（${picked.length} 人各得 ${pts} 颗星）`, `Next: ${picked.length} × ${pts} stars`] : ['下一题', 'Next']} kind="gold" className="big next" onClick={() => commit(picked)} /></section></div>
      : round.phase === 'ask' ? <><Ask key={key} round={round} frozen={frozen || !!burst} onReveal={() => { audio.stopMystery(); audio.hush(); audio.fx('reveal'); send({ t: 'reveal', ...at }); }} />
        <div className="askfoot"><Btn v={['撤销上一题', 'Undo last']} icon={Ico.undo} kind="ghost" disabled={!canUndo} onClick={undo} /><Btn v={['跳过', 'Skip']} icon={Ico.skip} kind="ghost" onClick={() => send({ t: 'skip', ...at })} /></div></> : null}
    {round.phase === 'event' && !burst && <EventCard key={key} round={round} onDone={() => send({ t: 'eventDone', ...at })} />}
    {burst && <Burst key={burst.key} info={burst} onDone={() => setBurst(null)} />}
  </main>;
}
