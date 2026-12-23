import { useState } from 'react';
import type { Bi } from '../data/types';
import { Avatar } from '../art/Avatars';
import { Unicorn } from '../art/Unicorn';
import { audio } from '../audio/engine';
import { useStore } from './store';
import { Btn, Confirm, Ico, IconBtn, Sheet, Star, T, join } from './kit';

const VOL: [k: 'master' | 'music' | 'sfx' | 'mystery', v: Bi][] = [['master', ['总音量', 'Overall volume']], ['music', ['背景音乐', 'Background music']], ['sfx', ['音效', 'Sound effects']], ['mystery', ['神秘声音', 'Mystery sounds']]];
export function Volumes() {
  const { st, send } = useStore();
  return <div className="vols">{VOL.map(([k, v]) => <label key={k}><T v={v} row /><input type="range" min="0" max="1" step="0.05" value={st.settings[k]} aria-label={join(v)} style={{ '--p': `${st.settings[k] * 100}%` } as React.CSSProperties} onChange={e => send({ t: 'settings', patch: { [k]: Number(e.target.value) } })} onPointerUp={() => k !== 'music' && audio.fx('chime')} /></label>)}
    <p className="hint"><T v={['听不到声音？请关闭手机的静音开关。', 'No sound? Switch off silent mode on your phone.']} /></p></div>;
}
export const SoundSheet = ({ onClose }: { onClose: () => void }) => <Sheet title={['声音设置', 'Sound settings']} onClose={onClose}><Volumes /></Sheet>;

/** Pause menu for the host: sound, corrections, leaving, resetting. */
export function HostMenu({ onClose, onBoard, inGame }: { onClose: () => void; onBoard: () => void; inGame: boolean }) {
  const { st, ses, total, send } = useStore(); const [tab, setTab] = useState<'main' | 'scores'>('main'); const [ask, setAsk] = useState<'end' | 'reset' | null>(null);
  const answered = ses.round && ses.ledger.some(e => e.round === ses.round!.id && e.kind === 'answer');
  const fix = (player: string, delta: number) => { audio.fx(delta > 0 ? 'select' : 'deselect'); send({ t: 'adjust', id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, player, delta }); };
  return <><Sheet title={tab === 'scores' ? ['修改分数', 'Correct scores'] : inGame ? ['休息一下', 'Game paused'] : ['主持人菜单', 'Host menu']} onClose={onClose}>
    {tab === 'scores' ? <><div className="fixes">{st.players.map(p => <div key={p.id}><Avatar id={p.avatar} /><b>{p.name}</b><IconBtn label={['减一颗星', 'Remove a star']} onClick={() => fix(p.id, -1)}>{Ico.minus}</IconBtn><span className="rtotal">{total[p.id]}<Star /></span><IconBtn label={['加一颗星', 'Add a star']} onClick={() => fix(p.id, 1)}>{Ico.plus}</IconBtn></div>)}</div><div className="row sticky"><Btn v={['完成', 'Done']} kind="gold" onClick={() => setTab('main')} /></div></>
      : <div className="hostmenu">{inGame && <div className="nap"><Unicorn mood="sleepy" /><Btn v={['继续游戏', 'Resume']} kind="gold" className="big" icon={Ico.play} onClick={onClose} /></div>}
        <Volumes />
        <div className="menugrid"><Btn v={['排行榜', 'Leaderboard']} icon={Ico.cup} onClick={onBoard} /><Btn v={['修改分数', 'Correct scores']} onClick={() => setTab('scores')} />
          {inGame && <Btn v={['提前结束本局', 'End round early']} onClick={() => setAsk('end')} />}
          <Btn v={inGame ? ['返回游戏菜单', 'Game menu'] : ['返回首页', 'Home']} onClick={() => { send({ t: 'go', screen: inGame ? 'menu' : 'home' }); onClose(); }} />
          <Btn v={['重新开始', 'Reset game']} onClick={() => setAsk('reset')} /></div>
        {inGame && <p className="hint"><T v={['进度已自动保存，随时可以回来。', 'Progress is saved. Come back any time.']} /></p>}</div>}
  </Sheet>
    {ask === 'end' && <Confirm title={['提前结束？', 'End this round?']} text={answered ? ['已经得到的星星会保留。', 'Everyone keeps the stars they earned.'] : ['还没有计分，这一局不会保存。', 'Nothing has been scored yet, so this round will not count.']} yes={['结束', 'End round']} onNo={() => setAsk(null)} onYes={() => { setAsk(null); onClose(); send({ t: 'endRound' }); }} />}
    {ask === 'reset' && <Confirm title={['重新开始游戏？', 'Reset the whole game?']} text={['所有星星和宝石都会清空，家庭名单会保留。', 'All stars and gemstones will be cleared. Your family list stays.']} yes={['全部清空', 'Reset']} onNo={() => setAsk(null)} onYes={() => { setAsk(null); onClose(); send({ t: 'resetAll' }); }} />}</>;
}
