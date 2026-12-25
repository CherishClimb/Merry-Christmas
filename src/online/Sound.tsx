import { useEffect, useRef, useState } from 'react';
import type { Bi } from '../data/types';
import { SOUNDS } from '../data/sounds';
import { Emoji } from '../art/Pictures';
import { audio } from '../audio/engine';
import { Btn, Ico, Sheet, T } from '../ui/kit';
import { Badge } from './Boards';
import { REPLAYS, TEAMS, label, type Question, type Team } from './logic';
import type { Room } from './net';
import { VName } from './Village';

/** Mystery sounds play for six seconds at most. */
export const CLIP = 6;
/** Which device plays the sound for a village. */
export function deviceName(room: Room, team: Team): Bi { const id = room.audioOf(team); if (!id) return ['还没有', 'none yet']; if (id === room.device) return room.tv ? ['这个大屏幕', 'this screen'] : ['这部手机', 'this phone']; const u = room.units[id.slice(2)]; return id.startsWith('s_') ? ['大屏幕', 'the big screen'] : u ? [`${label(u)} 的手机`, `${label(u)}'s phone`] : ['还没有', 'none yet']; }

/** True once this device may make sound. */
export function useSoundReady() { const [on, set] = useState(audio.ready); useEffect(() => { const id = setInterval(() => set(audio.ready), 400); return () => clearInterval(id); }, []); return on; }

/**
 * The crystal ball. Only the village's sound device plays; on every other screen it just glows, so nobody hears an echo.
 * It looks the same for every sound, and moves with the loudness alone.
 */
export function Crystal({ room, q, paused }: { room: Room; q: Question; paused: boolean }) {
  const id = SOUNDS[q.clip ?? 0]!.id, mine = room.audible, team = room.team, used = team ? room.replays[team] ?? 0 : 0, seen = useRef(used), ball = useRef<HTMLDivElement>(null), alive = useRef(true);
  const [state, setState] = useState<'load' | 'play' | 'idle' | 'error' | 'locked'>('load'), [glow, setGlow] = useState(true), ready = useSoundReady();
  // Only the latest playback may change what the ball shows; one cut short by a replay must not call it finished.
  const turn = useRef(0), play = () => { const n = ++turn.current, now = () => alive.current && n === turn.current; setState('load'); audio.load(id).then(() => { if (!now()) return; setState('play'); return audio.playMystery(id, CLIP).then(() => { if (now()) setState('idle'); }); }).catch(() => { if (now()) setState('error'); }); };
  useEffect(() => { alive.current = true; return () => { alive.current = false; audio.stopMystery(); }; }, []);
  useEffect(() => { if (!mine || paused) { audio.stopMystery(); return; } if (ready) play(); else setState('locked'); }, [mine, paused, ready, id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (used > seen.current) { setGlow(true); if (mine && ready && !paused) play(); } seen.current = used; }, [used]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!glow) return; const t = setTimeout(() => setGlow(false), CLIP * 1000); return () => clearTimeout(t); }, [glow, used]);
  useEffect(() => { if (!mine) return; let f = 0; const step = () => { ball.current?.style.setProperty('--lv', audio.level().toFixed(2)); f = requestAnimationFrame(step); }; step(); return () => cancelAnimationFrame(f); }, [mine]);
  const on = mine ? state === 'play' : glow && !paused, where = team ? deviceName(room, team) : null;
  const note: Bi = mine ? state === 'locked' ? ['点一下水晶球，打开声音', 'Tippe auf die Kugel, um den Ton einzuschalten'] : state === 'error' ? ['声音没有加载成功，点水晶球再试一次', 'Ton nicht geladen. Tippe auf die Kugel'] : state === 'load' ? ['水晶球正在醒来……', 'Die Kugel wacht auf …'] : ['仔细听……', 'Hör genau hin …'] : where && team && room.audioOf(team) ? [`声音来自${where[0]}`, room.audioOf(team)!.startsWith('s_') ? 'Der Ton kommt vom großen Bildschirm' : `Der Ton kommt vom Handy: ${label(room.units[room.audioOf(team)!.slice(2)]!)}`] : ['仔细听……', 'Hör genau hin …'];
  const face = <><span className="orb"><i /><i /><i /></span><span className="stand" /></>, tap = mine && (state === 'locked' || state === 'error');
  return <div ref={ball} className={`crystal ${on ? 'on' : ''} ${mine ? 'live' : ''} ${state}`} data-sound={mine ? state : 'other'}>{tap ? <button type="button" aria-label="打开声音 Ton einschalten" onClick={() => { audio.unlock(); if (state === 'error') play(); }}>{face}</button> : <div className="ballbox" aria-hidden="true">{face}</div>}<p role="status"><T de v={note} /></p></div>;
}
/** Two extra replays per village and question. The request goes to the village's sound device. */
export function Replay({ room, over }: { room: Room; over: boolean }) { const left = REPLAYS - (room.team ? room.replays[room.team] ?? 0 : 0); return <Btn v={left > 0 ? [`再听一次（还剩 ${left} 次）`, `Noch einmal hören (noch ${left})`] : ['重播用完了', 'Schon zweimal wiederholt']} kind="ghost" className="replay small" icon={Ico.sound} disabled={left <= 0 || over} onClick={() => void room.replay()} />; }
/** The reveal: the picture hops in and the original sound is heard once more. */
export function SoundAnswer({ room, q, answer }: { room: Room; q: Question; answer?: string }) {
  const o = q.opts?.find(x => x.k === answer), mine = room.audible; useEffect(() => { if (!mine) return; const t = setTimeout(() => { if (audio.ready) audio.playMystery(SOUNDS[q.clip ?? 0]!.id, CLIP).catch(() => undefined); }, 700); return () => { clearTimeout(t); audio.stopMystery(); }; }, [mine]); // eslint-disable-line react-hooks/exhaustive-deps
  return <h2 className="fest soundanswer"><Emoji e={o?.e} /><T de v={o?.t ?? ['答案', 'Antwort']} /></h2>;
}

/** Lobby: can this village already hear something? One tap on its sound device is all it takes. */
export function SoundState({ room, team }: { room: Room; team: Team }) {
  const id = room.audioOf(team), ok = room.soundReady(team), name = deviceName(room, team); useSoundReady(); if (!id) return null;
  return <p className={`sndstate ${ok ? 'ok' : ''}`}>{ok ? Ico.check : Ico.sound}<T row v={ok ? ['声音准备好了', 'Sound is ready'] : [`还没有声音：请点一下${name[0]}`, `No sound yet: please tap ${name[1]}`]} /></p>;
}
/** Lobby and menu: who plays the sound here, a test, and taking over. */
export function SoundBox({ room }: { room: Room }) {
  const [tested, setTested] = useState(false), ready = useSoundReady(), team = room.team; if (!team) return null; const mine = room.audible, name = deviceName(room, team);
  const test = () => { audio.unlock(); setTested(true); setTimeout(() => audio.fx('fanfare'), 150); };
  return <section className={`soundbox ${mine ? 'mine' : ''}`} data-audio={mine ? 'here' : 'elsewhere'}><p>{Ico.sound}<T v={room.duel ? [`我的声音：${name[0]}`, `My sound: ${name[1]}`] : [`我们村的声音：${name[0]}`, `Sound for our village: ${name[1]}`]} /></p>
    {mine ? <><Btn v={ready || tested ? ['试听声音', 'Test the sound'] : ['打开声音', 'Enable sound']} kind={tested ? 'plain' : 'gold'} className="small" quiet onClick={test} />{tested && <p className="hint"><T v={['听到了吗？没有的话，把音量调大，关掉静音', 'Heard it? If not, turn the volume up and silent mode off']} /></p>}</>
      : <Btn v={room.tv ? ['改用这个屏幕', 'Use this screen instead'] : ['改用这部手机', 'Use this phone instead']} className="small" onClick={() => { audio.unlock(); void room.claimAudio(); }} />}</section>;
}
/** A big screen first says which village it stands in. */
export function ScreenSound({ room, onClose }: { room: Room; onClose: () => void }) {
  const pick = (team: Team) => { audio.unlock(); void room.screen(team, true).then(() => { audio.fx('fanfare'); onClose(); }); };
  return <Sheet title={room.duel ? ['这个屏幕在谁那里？', 'Whose screen is this?'] : ['这个屏幕在哪个村庄？', 'Which village is this screen in?']} onClose={onClose}><div className="screenpick">{TEAMS.map(k => <button type="button" key={k} className={`v-${k}`} onClick={() => pick(k)}><Badge team={k} /><VName team={k} /></button>)}<p className="hint"><T v={['声音会从这里播放，这一边的手机会保持安静', 'Sound plays here, and the phones on that side stay quiet']} /></p>
    {room.audible && <Btn v={['关闭这里的声音', 'Turn the sound off here']} onClick={() => { void room.screen(room.team, false); onClose(); }} />}</div></Sheet>;
}
