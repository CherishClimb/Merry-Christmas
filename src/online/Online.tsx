import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Bi } from '../data/types';
import type { SceneId } from '../art/Scenes';
import { Unicorn } from '../art/Unicorn';
import { audio } from '../audio/engine';
import { Backdrop, placeOnline } from '../ui/Backdrop';
import type { OnlineStart } from '../ui/App';
import { Btn, Confirm, Gem, Ico, IconBtn, Star, T, useAwake } from '../ui/kit';
import { useStore } from '../ui/store';
import { Families, Ranking } from './Boards';
import { CONFIG, TEST, remember } from './config';
import { Entry, failText } from './Entry';
import { Finale } from './Finale';
import { Lobby } from './Lobby';
import { NAMES } from './logic';
import { NetError, reopen, watch, type Room } from './net';
import { RoomMenu } from './RoomMenu';
import { Stage, useNow } from './Stage';
import { Tv } from './Tv';
import { useSoundReady } from './Sound';
import { Names } from './Village';
import './online.css';

export const Notice = ({ title, text, children }: { title: Bi; text: Bi; children: React.ReactNode }) => <main className="screen notice"><div className="hosty"><Unicorn mood="sleepy" /></div><section className="paper confirm"><h2><T v={title} /></h2><p><T v={text} /></p></section><div className="dock">{children}</div></main>;

function Boards({ room, peek, shared, onClose }: { room: Room; peek: boolean; shared: boolean; onClose: () => void }) {
  const g = room.game!, now = useNow(room, !peek), [detail, setDetail] = useState(false), from = peek ? 'total' : 'roundStart', last = g.gi === g.order.length - 1, left = g.ends ? Math.max(0, Math.ceil((g.ends - now) / 1000)) : null;
  useEffect(() => { if (peek || !shared) return; audio.fx('bell'); const a = setTimeout(() => audio.fx('fanfare'), 1900), b = setTimeout(() => audio.fx('applause'), 3000); return () => { clearTimeout(a); clearTimeout(b); }; }, [peek]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="board online-board" role="region" aria-label="排行榜 Leaderboards"><div className="board-in"><h1 className="fest"><T v={room.duel ? ['两人对战', 'Duel for Two'] : ['家庭对抗榜', 'Family Championship']} /></h1><Families game={g} units={room.units} from={from} delay={1800} big />
    {!peek && <p className="gemdone"><Gem game={g.order[g.gi]!} /><T row v={[`${NAMES[g.order[g.gi]!][0]} 完成！`, `${NAMES[g.order[g.gi]!][1]} complete!`]} /></p>}
    <h2 className="fest"><T row v={room.duel ? ['各游戏得分', 'By game'] : ['个人排行榜', 'Individual Championship']} /></h2><div className="frame"><Ranking game={g} units={room.units} me={room.me} from={from} delay={2600} detail={detail || room.duel} online={room.online} /></div></div>
    <div className="dock">{!room.duel && <Btn v={detail ? ['显示总分', 'Totals'] : ['各游戏得分', 'By game']} aria-pressed={detail} onClick={() => setDetail(!detail)} />}{peek ? <Btn v={['返回', 'Back']} kind="gold" onClick={onClose} /> : room.isHost ? <Btn v={last ? ['去颁奖！', 'To the awards!'] : ['下一个游戏', 'Next game']} kind="gold" onClick={() => void room.host.next()} /> : <p className="hint"><T v={last ? ['马上颁奖……', 'Awards coming up…'] : left !== null ? [`${left} 秒后下一个游戏`, `Next game in ${left}`] : ['等主持人继续', 'Waiting for the host']} /></p>}{!peek && <IconBtn label={['菜单', 'Menu']} onClick={onClose}>{Ico.menu}</IconBtn>}</div></div>;
}

function Party({ room, onExit }: { room: Room; onExit: (leave: boolean) => void }) {
  useSyncExternalStore(room.subscribe, room.snapshot); const { st } = useStore(), [over, setOver] = useState<'menu' | 'board' | null>(null), [leaving, setLeaving] = useState(false), silent = !useSoundReady() && room.audible, g = room.game, me = room.unit, phase = g?.phase;
  const speaker = room.audible, shared = speaker && !!g?.settings.sfx;
  useAwake(!!phase && phase !== 'lobby');
  // One device per village plays sound: this phone, another one, or a big screen. All others stay silent.
  useEffect(() => { const s = st.settings; audio.setLevels({ ...s, music: speaker && g?.settings.music !== false ? s.music : 0, sfx: g?.settings.sfx === false ? 0 : speaker ? s.sfx : 0, mystery: speaker ? s.mystery : 0 }); }, [st.settings, speaker, g?.settings.music, g?.settings.sfx]);
  useEffect(() => { setOver(o => o === 'board' ? null : o); }, [phase]);
  // Short hiccups are normal on phones; only mention it when it lasts.
  const [lost, setLost] = useState(false); useEffect(() => { if (room.connected) { setLost(false); return; } const id = setTimeout(() => setLost(true), 2500); return () => clearTimeout(id); }, [room.connected]);
  const scene: SceneId = !g || phase === 'lobby' ? 'village' : phase === 'board' || over === 'board' ? 'castle' : phase === 'ceremony' ? 'stage' : placeOnline(phase === 'intro' ? g.order[g.gi]! : g.q?.game ?? 'sound');
  if (room.closed) return <div className="app"><Backdrop scene="village" /><Notice title={['房间已经关闭', 'This room is closed']} text={['房间被删除了，或者主持人移除了这部手机。', 'It was deleted, or the host removed this phone.']}><Btn v={['返回首页', 'Home']} kind="gold" className="big" onClick={() => { remember({ code: undefined }); onExit(false); }} /></Notice></div>;
  return <Names.Provider value={room.names}><div className={`app online on-${phase ?? 'load'}`} data-phase={phase} data-seq={g?.seq}><Backdrop scene={scene} gold={phase === 'ceremony'} />
    {!g || !me ? <main className="screen notice"><div className="hosty"><Unicorn mood="waiting" /></div><p className="toast"><T v={['正在走进圣诞村……', 'Walking into the Christmas village…']} /></p></main>
      : <div className="stagewrap" hidden={over === 'board'}>{phase === 'lobby' ? <Lobby room={room} onMenu={() => setOver('menu')} /> : phase === 'board' ? <Boards key={g.gi} room={room} peek={false} shared={shared} onClose={() => setOver('menu')} /> : phase === 'ceremony' ? <Finale room={room} shared={shared} onLeave={() => setLeaving(true)} /> : <Stage room={room} shared={shared} onMenu={() => setOver('menu')} onBoard={() => setOver('board')} />}</div>}
    {over === 'board' && g && <Boards room={room} peek shared={false} onClose={() => setOver(null)} />}
    {g?.paused && over !== 'menu' && <div className="veil paused"><div className="confirm paper"><div className="nap"><Unicorn mood="sleepy" /></div><h2><T v={['休息一下', 'Time for a little break']} /></h2><p><T v={['时间停住了，分数都很安全。', 'The clock has stopped and every point is safe.']} /></p>{room.isHost ? <Btn v={['继续游戏', 'Resume']} kind="gold" className="big" icon={Ico.play} onClick={() => void room.host.resume()} /> : <p className="hint"><T v={['主持人会继续游戏', 'The host will carry on soon']} /></p>}</div></div>}
    {over === 'menu' && g && me && <RoomMenu room={room} onClose={() => setOver(null)} onLeave={() => setLeaving(true)} />}
    {lost && <p className="lost" role="status"><Star /><T row v={['正在重新连接……分数已保存', 'Reconnecting… your points are safe']} /></p>}
    {silent && !lost && phase !== 'lobby' && <button type="button" className="lost tapsound" onClick={() => audio.unlock()}>{Ico.sound}<T row v={['点一下打开声音', 'Tap to turn the sound on']} /></button>}
    {leaving && <Confirm title={['离开房间？', 'Leave the room?']} text={['随时可以用同一部手机回来，分数会保留。', 'You can come back on this phone at any time. Your points stay.']} yes={['离开', 'Leave']} onNo={() => setLeaving(false)} onYes={() => onExit(true)} />}
  </div></Names.Provider>;
}

export default function Online({ start, onExit }: { start: OnlineStart; onExit: () => void }) {
  const [room, setRoom] = useState<Room | null>(null), [mode, setMode] = useState(start), [error, setError] = useState<Bi | null>(null), { st } = useStore(), live = useRef<Room | null>(null);
  const enter = useCallback((r: Room) => { live.current = r; if (TEST) (window as unknown as { room: Room }).room = r; history.replaceState(null, '', location.pathname); setRoom(r); }, []);
  const out = (leave: boolean) => { void live.current?.close(leave); live.current = null; audio.stopMystery(); audio.setLevels(st.settings); onExit(); };
  const resume = useCallback(() => { setError(null); (start.tv ? watch : reopen)(start.code!).then(enter, e => { if (e instanceof NetError && e.kind === 'offline') setError(failText(e)); else setMode({ mode: start.tv ? 'tv' : 'join', code: start.tv ? undefined : start.code }); }); }, [start.code, start.tv, enter]);
  const once = useRef(false); useEffect(() => { if (CONFIG && start.mode === 'resume' && !once.current) { once.current = true; resume(); } }, [start.mode, resume]);
  if (!CONFIG) return <div className="app"><Backdrop scene="village" /><Notice title={['在线房间还没有开通', 'Online rooms are not switched on yet']} text={['现在可以用一部手机玩本地游戏，不需要网络。', 'You can already play Local Game on one phone, even without internet.']}><Btn v={['返回', 'Back']} kind="gold" className="big" onClick={onExit} /></Notice></div>;
  if (room) return room.tv ? <Tv room={room} onExit={() => out(false)} /> : <Party room={room} onExit={out} />;
  return <div className="app"><Backdrop scene={mode.mode === 'resume' ? 'village' : 'cottage'} />{mode.mode === 'resume' ? error ? <Notice title={['还没有连上', 'Not connected yet']} text={error}><div className="row"><Btn v={['再试一次', 'Try again']} kind="gold" onClick={resume} /><Btn v={['返回首页', 'Home']} onClick={() => { remember({ active: false }); onExit(); }} /></div></Notice> : <main className="screen notice"><div className="hosty"><Unicorn mood="waiting" /></div><p className="toast"><T v={['正在回到房间……', 'Taking you back to the room…']} /></p></main> : <Entry mode={mode.mode} code={mode.code} onRoom={enter} onBack={onExit} />}</div>;
}
