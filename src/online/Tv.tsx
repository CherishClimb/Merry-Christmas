import { useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react';
import type { SceneId } from '../art/Scenes';
import { Unicorn } from '../art/Unicorn';
import { audio } from '../audio/engine';
import { Backdrop, placeOnline } from '../ui/Backdrop';
import { Btn, Gem, Ico, IconBtn, T, useAwake } from '../ui/kit';
import { useStore } from '../ui/store';
import { Ava } from './Ava';
import { Badge, Families, Pair, Ranking } from './Boards';
import { remember } from './config';
import { Finale } from './Finale';
import { Category } from './HowToVote';
import { Qr, inviteLink } from './Lobby';
import { MAP, NAMES, TEAMS, byTick, candidates, label, list, people, treasures, voters, type Game } from './logic';
import type { Room } from './net';
import { Lands, Riddle } from './China';
import { Crystal, ScreenSound, SoundBox, useSoundReady } from './Sound';
import { Answered, Clue, MEMORY_MS, Options, rulesOf, Reveal, Ring, Teaser, german, useNow } from './Stage';
import { Trail } from './Trail';
import { Names, VName, Village } from './Village';

/** Everything is laid out on one fixed canvas and scaled up, so a television shows the same picture at any resolution. */
function useCanvas() {
  const fit = () => { const wide = innerWidth >= innerHeight, w = wide ? Math.max(1180, 700 * innerWidth / innerHeight) : 800, k = innerWidth / w; return { width: w, height: innerHeight / k, transform: `scale(${k})` } as CSSProperties; };
  const [s, set] = useState(fit); useEffect(() => { const f = () => set(fit()); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []); return s;
}

function Waiting({ room, onSound }: { room: Room; onSound: () => void }) {
  const us = list(room.units);
  return <div className="tv-lobby"><section className="paper tv-join"><h2><T v={['扫码加入', 'Scan to join']} /></h2><Qr text={inviteLink(room.code)} /><p className="bigcode">{room.code.slice(0, 3)} {room.code.slice(3)}</p>{room.audible ? <SoundBox room={room} /> : <Btn v={['在这里播放声音', 'Enable sound here']} icon={Ico.sound} className="small" onClick={onSound} />}</section>
    {TEAMS.map(k => { const t = us.filter(u => u.team === k); return <section key={k} className={`vcard v-${k}`}><Village team={k} level={t.length ? 1 + t.filter(u => u.ready).length : 0} />{!room.duel && <h2 className="fest"><VName team={k} /></h2>}
      <div className="members">{t.map(u => <div key={u.id} className={`member ${u.ready ? 'ready' : ''} ${room.online.has(u.id) ? '' : 'away'}`}><Pair u={u} off={!room.online.has(u.id)} /><b>{label(u)}</b><span className="state">{u.ready && Ico.check}</span></div>)}{!t.length && <p className="hint"><T v={room.duel ? ['等待对手……', 'Waiting for your opponent…'] : ['等待村民到来……', 'Waiting for villagers…']} /></p>}</div></section>; })}</div>;
}

/** The question as everybody may see it: no choices, no hints, only who has already answered. */
function Asking({ room, g, now }: { room: Room; g: Game; now: number }) {
  const q = g.q!, us = list(room.units), hide = q.fx === 'mem' && now >= g.starts + MEMORY_MS, memorise = q.fx === 'mem' && !hide;
  return <div className={`tv-ask ${q.game}`}><div className="tv-q">
    {q.game === 'sound' && <><h2 className="fest"><T de v={['猜猜这是什么声音？', 'Was hörst du?']} /></h2><Crystal room={room} q={q} paused={!!g.paused} /></>}
    {q.game === 'china' && <Riddle q={q} />}
    {q.game === 'likely' && <Category cat={q.cat ?? 'all'} />}
    {q.text && q.game !== 'china' && <section className="paper question">{q.valid && <p className="saysline"><T v={['独角兽说……', 'Unicorn says…']} /></p>}<Clue q={q} hide={hide} /><h2><T v={memorise ? ['记住这些图片！', 'Remember these pictures!'] : q.text} /></h2>{q.note && <p className="seated"><T v={q.note} /></p>}</section>}
    {byTick(q.game) && <div className="hosty"><Unicorn mood="excited" /></div>}</div>
    {q.game === 'china' && <Lands room={room} locked />}
    {q.opts && !memorise && <Options q={q} value={null} locked room={room} />}
    {q.game === 'likely' && <div className="faces">{candidates(room.units, q.cat).map(p => <span key={p.id} className="tv-face"><Ava of={p} team={p.team} /><b>{p.name}</b></span>)}</div>}
    <Answered de={german(q.game)} room={room} marks={room.done} among={us} /></div>;
}

function Showing({ room, g }: { room: Room; g: Game }) {
  const found = treasures(g.res?.picks ?? {}, room.done), us = list(room.units);
  return <div className="tv-ask hunt"><h2 className="fest"><T v={['把宝贝举到镜头前！', 'Hold your treasures up to the camera!']} /></h2><section className="paper question"><h2><T v={g.q!.text!} /></h2></section><div className="doers big">{us.filter(u => found[u.id]).map(u => <figure key={u.id}><Pair u={u} /><figcaption>{label(u)}</figcaption></figure>)}</div>
    <p className="onscene"><T v={['在手机上给另一家最有创意的宝贝投票', "Vote on your phone for the other family's most creative treasure"]} /></p><Answered room={room} marks={room.voted} among={voters(room.units, found)} /></div>;
}

/** A big screen. It only watches: no answers, no host controls, no points, and the party does not need it. */
export function Tv({ room, onExit }: { room: Room; onExit: () => void }) {
  useSyncExternalStore(room.subscribe, room.snapshot); const canvas = useCanvas(), now = useNow(room), { st } = useStore(), [place, setPlace] = useState(false), unlocked = useSoundReady(), sound = room.audible && unlocked, g = room.game, phase = g?.phase, before = !!g && now < g.starts;
  useAwake(true);
  useEffect(() => { const s = st.settings; audio.setLevels({ ...s, music: sound ? s.music : 0, sfx: sound ? s.sfx : 0 }); if (!sound) audio.stopMystery(); }, [st.settings, sound]);
  const leave = () => { remember({ code: undefined, active: false, tv: false }); onExit(); }, id = g ? g.q?.game ?? g.order[g.gi]! : 'sound', left = g?.ends ? Math.max(0, g.ends - now) : 0;
  const scene: SceneId = !g || phase === 'lobby' ? 'village' : phase === 'board' ? 'castle' : phase === 'ceremony' ? 'stage' : placeOnline(id);
  const message = room.closed ? ['房间已经关闭', 'This room is closed'] as const : !g ? ['正在走进圣诞村……', 'Walking into the Christmas village…'] as const : null;
  return <Names.Provider value={room.names}><div className="app online tv" data-phase={phase}><Backdrop scene={scene} gold={phase === 'ceremony'} /><div className="tv-canvas" style={canvas}>
    {phase !== 'ceremony' && <header className="tv-top"><span className="tv-code"><T row v={['房间', 'Room']} /> <b>{room.code}</b></span>{g && phase !== 'lobby' && <span className="tv-title"><Gem game={id} /><T row v={NAMES[id]} />{g.qi >= 0 && phase !== 'board' && <b>{g.qi + 1} / {g.qn}</b>}</span>}{g && (phase === 'ask' || phase === 'vote') && !before && <Ring left={left} total={(g.ends ?? 0) - g.starts} />}</header>}
    <main className="tv-main">
      {message ? <section className="paper confirm"><h2><T v={message} /></h2>{room.closed && <Btn v={['返回首页', 'Home']} kind="gold" onClick={leave} />}</section> : g && <>
        {phase === 'lobby' && <Waiting room={room} onSound={() => setPlace(true)} />}
        {phase === 'intro' && now < g.starts + MAP && <Trail g={g} wide />}
        {phase === 'intro' && now >= g.starts + MAP && <div className="tv-intro"><div className="introart"><Unicorn mood="excited" /><Gem game={id} /></div><div><h1 className="fest"><T de={german(id)} v={NAMES[id]} /></h1>{id === 'china' && <Teaser />}<section className="paper rules"><ol>{rulesOf(id, room.duel).map((r, i) => <li key={i}><i>{i + 1}</i><T v={r} /></li>)}</ol></section></div></div>}
        {phase === 'ask' && before && <div className="getready"><p className="fest"><T v={[`第 ${g.qi + 1} 题`, `Question ${g.qi + 1}`]} /></p><div key={Math.ceil((g.starts - now) / 1000)} className="count">{Math.min(3, Math.ceil((g.starts - now) / 1000))}</div></div>}
        {phase === 'ask' && !before && <Asking key={g.seq} room={room} g={g} now={now} />}
        {phase === 'vote' && <Showing room={room} g={g} />}
        {phase === 'reveal' && !before && <Reveal key={g.seq} room={room} g={g} now={now} shared={sound} />}
        {phase === 'board' && <div className="tv-board"><Families game={g} units={room.units} from="roundStart" delay={1800} big /><div className="frame"><Ranking key={g.gi} game={g} units={room.units} from="roundStart" delay={2600} detail={room.duel} online={room.online} /></div></div>}
        {phase === 'ceremony' && <Finale key={g.run} room={room} shared={sound} auto onLeave={leave} />}</>}
    </main>
    {g && ['ask', 'vote', 'intro'].includes(phase!) && <footer className="tv-foot">{TEAMS.map(k => <span key={k} className={`fam v-${k}`}><Badge team={k} /><VName team={k} /><span className="tv-people">{people(room.units).filter(p => p.team === k).map(p => <Ava key={p.id} of={p} team={k} />)}</span></span>)}</footer>}
  </div>
    <div className="tv-tools"><IconBtn label={sound ? ['声音设置', 'Sound'] : ['在这里播放声音', 'Play sound here']} className={sound ? 'on' : ''} onClick={() => setPlace(true)}>{Ico.sound}</IconBtn><IconBtn label={['全屏', 'Full screen']} onClick={() => { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch(() => undefined); }}>{Ico.plus}</IconBtn><IconBtn label={['离开', 'Leave']} onClick={leave}>{Ico.close}</IconBtn></div>
    {place && <ScreenSound room={room} onClose={() => setPlace(false)} />}
    {g?.paused && <div className="veil paused"><div className="confirm paper"><div className="nap"><Unicorn mood="sleepy" /></div><h2><T v={['休息一下', 'Time for a little break']} /></h2></div></div>}
    {!room.connected && g && <p className="lost" role="status"><T row v={['正在重新连接……', 'Reconnecting…']} /></p>}
  </div></Names.Provider>;
}
