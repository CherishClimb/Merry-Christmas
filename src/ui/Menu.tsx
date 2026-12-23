import { useState } from 'react';
import type { GameId } from '../data/types';
import { GAME, GAMES } from '../data/games';
import { nextGame, type RiddleLevel } from '../engine/state';
import { Unicorn } from '../art/Unicorn';
import { audio } from '../audio/engine';
import { useStore } from './store';
import { Btn, Confirm, Gem, Ico, IconBtn, Star, T, join } from './kit';

const SPOTS: [number, number][] = [[24, 88], [70, 70], [27, 50], [73, 31], [36, 12]];
/** Winding path through the snow with one gemstone per game. */
export function MapScreen({ onMenu, onBoard, onCeremony }: { onMenu: () => void; onBoard: () => void; onCeremony: () => void }) {
  const { st, ses, send } = useStore(); const [fresh, setFresh] = useState(false);
  const adv = st.mode === 'adventure', next = nextGame(ses), live = ses.round && !ses.round.finished ? ses.round.game : null, all = adv && !next;
  const open = (g: GameId) => { audio.fx('sparkle'); if (live) send({ t: 'go', screen: 'play' }); else send({ t: 'intro', game: g }); };
  const target = live ?? next;
  return <main className="screen map">
    <header className="top"><IconBtn label={['返回首页', 'Home']} onClick={() => send({ t: 'go', screen: 'home' })}>{Ico.back}</IconBtn><h1 className="fest"><T v={adv ? ['圣诞大冒险', 'Christmas Adventure'] : ['快速游戏', 'Quick Play']} /></h1><IconBtn label={['菜单', 'Menu']} onClick={onMenu}>{Ico.menu}</IconBtn></header>
    <div className="trail"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M24 88 C60 92 88 82 70 70 S6 66 27 50 S92 44 73 31 S10 28 36 12" /></svg>
      {GAMES.map((g, i) => { const got = ses.gems.includes(g.id), can = live ? live === g.id : adv ? next === g.id : true, off = adv && !got;
        return <button type="button" key={g.id} className={`node ${can ? 'can' : ''} ${got ? 'got' : ''} ${target === g.id && (adv || live) ? 'now' : ''}`} style={{ left: `${SPOTS[i]![0]}%`, top: `${SPOTS[i]![1]}%` }} disabled={!can} onClick={() => open(g.id)}><Gem game={g.id} off={off} />{got && <span className="tick">{Ico.check}</span>}<span className="label"><T v={g.name} /></span></button>; })}
      {target && (adv || live) && <div className="walker" style={{ left: `${SPOTS[GAMES.findIndex(g => g.id === target)]![0] + (SPOTS[GAMES.findIndex(g => g.id === target)]![0] < 50 ? 34 : -34)}%`, top: `${SPOTS[GAMES.findIndex(g => g.id === target)]![1] + 4}%` }}><Unicorn mood="excited" /></div>}</div>
    <div className="dock">{!adv && !live && <p className="hint"><T v={['选一颗宝石开始游戏，星星会一直累计', 'Pick a gemstone to play. Stars keep adding up']} /></p>}
      {adv && !live && !all && <p className="hint"><T v={[`已收集 ${ses.gems.length} / 5 颗魔法宝石`, `${ses.gems.length} of 5 magical gemstones collected`]} /></p>}
      <div className="row"><Btn v={['排行榜', 'Leaderboard']} icon={Ico.cup} onClick={onBoard} />
        {!adv && !live && ses.ledger.length > 0 && <Btn v={['分数清零', 'Fresh scores']} onClick={() => setFresh(true)} />}
        {live ? <Btn v={['继续游戏', 'Resume game']} kind="gold" icon={Ico.play} onClick={() => open(live)} /> : all ? <Btn v={['圣诞庆典', 'Final celebration']} kind="gold" onClick={onCeremony} /> : adv && next && <Btn v={['出发！', "Let's go!"]} kind="gold" icon={Ico.play} onClick={() => open(next)} />}</div></div>
    {fresh && <Confirm title={['分数清零？', 'Start a fresh scoreboard?']} text={['快速游戏的星星会全部清空。', 'All Quick Play stars will be cleared.']} yes={['清零', 'Clear']} onNo={() => setFresh(false)} onYes={() => { setFresh(false); send({ t: 'newSession', mode: 'quick' }); }} />}
  </main>;
}

const LEVELS: [RiddleLevel, readonly [string, string]][] = [['mix', ['混合', 'Mixed']], ['easy', ['简单', 'Easy']], ['family', ['全家', 'Family']], ['tricky', ['烧脑', 'Tricky']]];
export function Intro() {
  const { st, send } = useStore(); const g = GAME[st.introGame ?? 'sound']; const s = st.settings;
  return <main className="screen intro">
    <header className="top"><IconBtn label={['返回', 'Back']} onClick={() => send({ t: 'go', screen: 'menu' })}>{Ico.back}</IconBtn><span /><span className="iconbtn ghosted" /></header>
    <div className="intro-in"><div className="introart"><Unicorn mood={({ sound: 'curious', riddle: 'thinking', says: 'excited', hunt: 'surprised', likely: 'laughing' } as const)[g.id]} /><Gem game={g.id} /></div>
      <div className="introtext"><h1 className="fest"><T v={g.name} /></h1>
      <section className="paper rules"><ol>{g.rules.map((r, i) => <li key={i}><i>{i + 1}</i><T v={r} /></li>)}</ol></section>
      <div className="opts"><div role="radiogroup" aria-label="题目数量 Number of questions"><T row v={['题目数量', 'Questions']} /><span>{([5, 10, 15] as const).map(n => <button type="button" key={n} role="radio" aria-checked={s.count === n} className={`chip ${s.count === n ? 'on' : ''}`} onClick={() => { audio.fx('tap'); send({ t: 'settings', patch: { count: n } }); }}>{n}</button>)}</span></div>
        {g.id === 'riddle' && <div role="radiogroup" aria-label="难度 Level"><T row v={['难度', 'Level']} /><span>{LEVELS.map(([id, v]) => <button type="button" key={id} role="radio" aria-checked={s.level === id} aria-label={join(v)} className={`chip two ${s.level === id ? 'on' : ''}`} onClick={() => { audio.fx('tap'); send({ t: 'settings', patch: { level: id } }); }}><T v={v} /></button>)}</span></div>}
        <div><T row v={['魔法惊喜', 'Magical surprises']} /><button type="button" role="switch" aria-checked={s.events} aria-label="魔法惊喜 Magical surprises" className={`switch ${s.events ? 'on' : ''}`} onClick={() => { audio.fx('tap'); send({ t: 'settings', patch: { events: !s.events } }); }}><i><Star /></i></button></div></div>
      <Btn v={['开始游戏', 'Start game']} kind="gold" className="big" quiet onClick={() => { audio.fx('gem'); send({ t: 'start', game: g.id, seed: Math.floor(Math.random() * 2 ** 31) }); }} /></div></div>
  </main>;
}
