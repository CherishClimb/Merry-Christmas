import { Suspense, lazy, useEffect, useState } from 'react';
import type { Mode } from '../engine/state';
import type { SceneId } from '../art/Scenes';
import { lastRoom, roomInLink, saved, tvInLink } from '../online/config';
import { Backdrop, PLACE } from './Backdrop';
import { Unicorn } from '../art/Unicorn';
import { audio } from '../audio/engine';
import { GAME } from '../data/games';
import { useStore } from './store';
import { Btn, Confirm, Gem, Ico, IconBtn, T, useAwake } from './kit';
import { Board } from './Leaderboard';
import { Setup } from './Setup';
import { HostMenu, SoundSheet } from './HostMenu';
import { Intro, MapScreen } from './Menu';
import { Play } from './Play';
import { Ceremony } from './Ceremony';
import { usePwa } from './pwa';

/** Firebase is only downloaded by phones that open an online room. */
const Online = lazy(() => import('../online/Online'));
export type OnlineStart = { mode: 'create' | 'join' | 'resume' | 'tv'; code?: string; tv?: boolean };

function Home({ onMode, onSetup, onSound, onOnline, local, setLocal }: { onOnline: (s: OnlineStart) => void; local: boolean; setLocal: (l: boolean) => void; onMode: (m: Mode) => void; onSetup: () => void; onSound: () => void }) {
  const { st, send } = useStore(); const pwa = usePwa(); const [again, setAgain] = useState(false); const last = lastRoom(); const a = st.sessions.adventure;
  const running = (m: Mode) => { const s = st.sessions[m]; return st.players.length > 1 && (!!s.round || s.ledger.length > 0 || s.gems.length > 0); };
  const resume: Mode | null = running(st.mode) ? st.mode : running('adventure') ? 'adventure' : running('quick') ? 'quick' : null;
  return <main className="screen home">
    {local && <div className="corner-tools left"><IconBtn label={['返回', 'Back']} onClick={() => setLocal(false)}>{Ico.back}</IconBtn></div>}
    <div className="corner-tools"><IconBtn label={['声音设置', 'Sound settings']} onClick={onSound}>{Ico.sound}</IconBtn></div>
    <h1 className="logo"><span lang="zh-CN">独角兽圣诞派对</span><span lang="en">Unicorn Christmas Party</span></h1>
    <p className="tagline"><T v={['一点魔法，满屋欢笑。', 'A little magic, a lot of laughter.']} /></p>
    <div className="hero"><Unicorn mood="waiting" /></div>
    <div className="homebtns">
      {!local && <>{last && <Btn v={[`回到房间 ${last.code}`, `Back to room ${last.code}`]} kind="gold" className="big" icon={Ico.play} onClick={() => onOnline({ mode: 'resume', code: last.code, tv: last.tv })} />}
        <Btn v={['创建游戏', 'Create Game']} kind={last ? 'red' : 'gold'} className="big" onClick={() => onOnline({ mode: 'create' })} /><Btn v={['加入游戏', 'Join Game']} kind="red" className="big" onClick={() => onOnline({ mode: 'join' })} />
        <div className="row"><Btn v={['本地游戏', 'Local Game']} onClick={() => setLocal(true)} /><Btn v={['大屏幕', 'Big Screen']} onClick={() => onOnline({ mode: 'tv' })} /></div><p className="toast"><T v={['创建和加入需要网络，本地游戏可以离线玩', 'Online rooms need the internet. Local Game works offline']} /></p></>}
      {local && <>{resume && <Btn v={['继续派对', 'Resume the party']} kind="gold" className="big" icon={Ico.play} onClick={() => { send({ t: 'mode', mode: resume }); const r = st.sessions[resume].round; send({ t: 'go', screen: r ? (r.finished ? 'results' : 'play') : 'menu' }); }} />}
      <Btn v={['圣诞大冒险', 'Christmas Adventure']} kind={resume ? 'red' : 'gold'} className="big" onClick={() => a.gems.length || a.ledger.length || a.round ? setAgain(true) : onMode('adventure')} />
      <div className="row"><Btn v={['快速游戏', 'Quick Play']} kind="red" onClick={() => onMode('quick')} /><Btn v={['我们的家人', 'Our family']} onClick={onSetup} /></div></>}
      {pwa.update && <button type="button" className="toast" onClick={pwa.apply}><T v={['有新版本，点这里更新（分数会保留）', 'New version ready. Tap to update, scores are kept']} /></button>}
      {pwa.offline && !pwa.update && <p className="toast" role="status"><T v={['已可离线游玩', 'Ready to play offline']} /></p>}
    </div>
    {again && <Confirm title={['开始新的冒险？', 'Start a new adventure?']} text={['上一次冒险的星星和宝石会清空。想接着玩，请按「继续派对」。', 'Stars and gems from the last adventure will be cleared. To carry on, choose Resume the party.']} yes={['新的冒险', 'New adventure']} onNo={() => setAgain(false)} onYes={() => { setAgain(false); send({ t: 'newSession', mode: 'adventure' }); onMode('adventure'); }} />}
  </main>;
}

export function App() {
  // An invitation link, or a refresh in the middle of an online party, goes straight to the room.
  const [online, setOnline] = useState<OnlineStart | null>(() => { const code = roomInLink(), screen = tvInLink(), s = saved(); if (screen) return { mode: 'tv', code: screen }; return s.active && s.code && (!code || code === s.code) && lastRoom() ? { mode: 'resume', code: s.code, tv: s.tv } : code ? { mode: 'join', code } : null; });
  useEffect(() => { const f = () => audio.unlock(); addEventListener('pointerdown', f); addEventListener('keydown', f); return () => { removeEventListener('pointerdown', f); removeEventListener('keydown', f); }; }, []);
  return online ? <Suspense fallback={<div className="app"><Backdrop scene="village" /></div>}><Online start={online} onExit={() => { history.replaceState(null, '', location.pathname); setOnline(null); }} /></Suspense> : <Local onOnline={setOnline} />;
}

function Local({ onOnline }: { onOnline: (s: OnlineStart) => void }) {
  const [local, setLocal] = useState(false);
  const { st, ses, send } = useStore(); const [over, setOver] = useState<'menu' | 'board' | 'sound' | null>(null);
  // Screens that need a round fall back to the menu if there is none.
  const screen = st.screen === 'play' && (!ses.round || ses.round.finished) ? (ses.round ? 'results' : 'menu') : st.screen === 'results' && !ses.round?.finished ? 'menu' : st.screen;
  const active = screen === 'play' || screen === 'results' || screen === 'ceremony';
  useAwake(active);
  const scene: SceneId = over === 'board' || screen === 'results' ? 'castle' : screen === 'home' || screen === 'menu' ? 'village' : screen === 'setup' ? 'cottage' : screen === 'ceremony' ? 'stage' : PLACE[screen === 'play' ? ses.round!.game : st.introGame ?? 'sound'];
  const close = () => setOver(null);
  const choose = (m: Mode) => { send({ t: 'mode', mode: m }); send({ t: 'go', screen: st.players.length < 2 ? 'setup' : 'menu' }); };
  const leave = () => { const party = st.mode === 'adventure' && ses.gems.length === 5 && !ses.ceremonySeen; send({ t: 'leaveResults' }); if (party) send({ t: 'go', screen: 'ceremony' }); };
  const r = ses.round;
  return <div className={`app on-${over === 'board' ? 'board' : screen}`}>
    <Backdrop scene={scene} gold={screen === 'ceremony'} />
    {/* The play screen stays mounted under the leaderboard so timers and state survive a peek. */}
    <div className="stagewrap" hidden={over === 'board'}>
      {screen === 'home' && <Home onOnline={onOnline} local={local} setLocal={setLocal} onMode={choose} onSetup={() => send({ t: 'go', screen: 'setup' })} onSound={() => setOver('sound')} />}
      {screen === 'setup' && <Setup onBack={() => send({ t: 'go', screen: 'home' })} onReady={() => send({ t: 'go', screen: 'menu' })} />}
      {screen === 'menu' && <MapScreen onMenu={() => setOver('menu')} onBoard={() => setOver('board')} onCeremony={() => send({ t: 'go', screen: 'ceremony' })} />}
      {screen === 'intro' && <Intro />}
      {screen === 'play' && <Play onMenu={() => setOver('menu')} onBoard={() => setOver('board')} frozen={over !== null} />}
      {screen === 'results' && r && <Board key={r.id} reveal onClose={leave} closeLabel={['继续', 'Continue']} onUndo={() => send({ t: 'undo' })}>{r.gemAdded && <div className="gemwon"><Gem game={r.game} /><T v={[`获得魔法${GAME[r.game].gem[0]}！`, `Magical ${GAME[r.game].gem[1]} unlocked!`]} /></div>}</Board>}
      {screen === 'ceremony' && <Ceremony onExit={() => send({ t: 'go', screen: 'home' })} />}
    </div>
    {over === 'board' && <Board onClose={close} closeLabel={['返回', 'Back']} />}
    {over === 'menu' && <HostMenu inGame={screen === 'play'} onClose={close} onBoard={() => setOver('board')} />}
    {over === 'sound' && <SoundSheet onClose={close} />}
  </div>;
}
