import { useEffect, useState } from 'react';
import type { GameId } from '../data/types';
import type { Mode } from '../engine/state';
import { Scene, type SceneId } from '../art/Scenes';
import { Unicorn } from '../art/Unicorn';
import { audio } from '../audio/engine';
import { GAME } from '../data/games';
import { useStore } from './store';
import { Btn, Confirm, Gem, Ico, IconBtn, Snowfall, T } from './kit';
import { Board } from './Leaderboard';
import { Setup } from './Setup';
import { HostMenu, SoundSheet } from './HostMenu';
import { Intro, MapScreen } from './Menu';
import { Play } from './Play';
import { Ceremony } from './Ceremony';
import { usePwa } from './pwa';

const PLACE: Record<GameId, SceneId> = { sound: 'tower', riddle: 'library', says: 'forest', hunt: 'workshop', likely: 'living' };

const WARM: Partial<Record<SceneId, string>> = { village: '76%', library: '80%', cottage: '74%', workshop: '62%', living: '66%', castle: '78%', stage: '72%' };
/** Pulsing window or fire light, plus a few twinkling stars. */
const Glimmer = ({ id }: { id: SceneId }) => <>{WARM[id] && <i className="warmth" style={{ top: WARM[id] }} />}{[[12, 9], [31, 17], [55, 6], [73, 21], [90, 12], [20, 31], [84, 34], [46, 25]].map(([x, y], i) => <svg key={i} className="twinkle" viewBox="-14 -14 28 28" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * -.7}s`, transform: `scale(${.6 + (i % 3) * .25})` }}><path d="M0 -14 L2 -2 14 0 2 2 0 14 -2 2 -14 0 -2 -2z" fill="#fff6d8" /></svg>)}</>;

function Home({ onMode, onSetup, onSound }: { onMode: (m: Mode) => void; onSetup: () => void; onSound: () => void }) {
  const { st, send } = useStore(); const pwa = usePwa(); const [again, setAgain] = useState(false); const a = st.sessions.adventure;
  const running = (m: Mode) => { const s = st.sessions[m]; return st.players.length > 1 && (!!s.round || s.ledger.length > 0 || s.gems.length > 0); };
  const resume: Mode | null = running(st.mode) ? st.mode : running('adventure') ? 'adventure' : running('quick') ? 'quick' : null;
  return <main className="screen home">
    <div className="corner-tools"><IconBtn label={['声音设置', 'Sound settings']} onClick={onSound}>{Ico.sound}</IconBtn></div>
    <h1 className="logo"><span lang="zh-CN">独角兽圣诞派对</span><span lang="en">Unicorn Christmas Party</span></h1>
    <p className="tagline"><T v={['一点魔法，满屋欢笑。', 'A little magic, a lot of laughter.']} /></p>
    <div className="hero"><Unicorn mood="waiting" /></div>
    <div className="homebtns">
      {resume && <Btn v={['继续派对', 'Resume the party']} kind="gold" className="big" icon={Ico.play} onClick={() => { send({ t: 'mode', mode: resume }); const r = st.sessions[resume].round; send({ t: 'go', screen: r ? (r.finished ? 'results' : 'play') : 'menu' }); }} />}
      <Btn v={['圣诞大冒险', 'Christmas Adventure']} kind={resume ? 'red' : 'gold'} className="big" onClick={() => a.gems.length || a.ledger.length || a.round ? setAgain(true) : onMode('adventure')} />
      <div className="row"><Btn v={['快速游戏', 'Quick Play']} kind="red" onClick={() => onMode('quick')} /><Btn v={['我们的家人', 'Our family']} onClick={onSetup} /></div>
      {pwa.update && <button type="button" className="toast" onClick={pwa.apply}><T v={['有新版本，点这里更新（分数会保留）', 'New version ready. Tap to update, scores are kept']} /></button>}
      {pwa.offline && !pwa.update && <p className="toast" role="status"><T v={['已可离线游玩', 'Ready to play offline']} /></p>}
    </div>
    {again && <Confirm title={['开始新的冒险？', 'Start a new adventure?']} text={['上一次冒险的星星和宝石会清空。想接着玩，请按「继续派对」。', 'Stars and gems from the last adventure will be cleared. To carry on, choose Resume the party.']} yes={['新的冒险', 'New adventure']} onNo={() => setAgain(false)} onYes={() => { setAgain(false); send({ t: 'newSession', mode: 'adventure' }); onMode('adventure'); }} />}
  </main>;
}

export function App() {
  const { st, ses, send } = useStore(); const [over, setOver] = useState<'menu' | 'board' | 'sound' | null>(null);
  useEffect(() => { const f = () => audio.unlock(); addEventListener('pointerdown', f); addEventListener('keydown', f); return () => { removeEventListener('pointerdown', f); removeEventListener('keydown', f); }; }, []);
  // Screens that need a round fall back to the menu if there is none.
  const screen = st.screen === 'play' && (!ses.round || ses.round.finished) ? (ses.round ? 'results' : 'menu') : st.screen === 'results' && !ses.round?.finished ? 'menu' : st.screen;
  const active = screen === 'play' || screen === 'results' || screen === 'ceremony';
  useEffect(() => { // keep the phone awake during a round
    if (!active || !('wakeLock' in navigator)) return; let l: WakeLockSentinel | null = null, off = false;
    const on = () => { if (!document.hidden) navigator.wakeLock.request('screen').then(x => { if (off) void x.release(); else l = x; }).catch(() => undefined); }; on(); document.addEventListener('visibilitychange', on);
    return () => { off = true; document.removeEventListener('visibilitychange', on); void l?.release(); };
  }, [active]);
  const scene: SceneId = over === 'board' || screen === 'results' ? 'castle' : screen === 'home' || screen === 'menu' ? 'village' : screen === 'setup' ? 'cottage' : screen === 'ceremony' ? 'stage' : PLACE[screen === 'play' ? ses.round!.game : st.introGame ?? 'sound'];
  const inside = ['cottage', 'library', 'workshop', 'living'].includes(scene); const close = () => setOver(null);
  const choose = (m: Mode) => { send({ t: 'mode', mode: m }); send({ t: 'go', screen: st.players.length < 2 ? 'setup' : 'menu' }); };
  const leave = () => { const party = st.mode === 'adventure' && ses.gems.length === 5 && !ses.ceremonySeen; send({ t: 'leaveResults' }); if (party) send({ t: 'go', screen: 'ceremony' }); };
  const r = ses.round;
  return <div className={`app on-${over === 'board' ? 'board' : screen}`}>
    <div className="backdrop" key={scene}><Scene id={scene} /><Glimmer id={scene} /></div><Snowfall mode={screen === 'ceremony' ? 'gold' : inside ? 'dust' : 'snow'} />
    {/* The play screen stays mounted under the leaderboard so timers and state survive a peek. */}
    <div className="stagewrap" hidden={over === 'board'}>
      {screen === 'home' && <Home onMode={choose} onSetup={() => send({ t: 'go', screen: 'setup' })} onSound={() => setOver('sound')} />}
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
