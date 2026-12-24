import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { Bi } from '../data/types';
import { audio } from '../audio/engine';
import { Btn, Ico, Star, T } from '../ui/kit';
import { Pair } from './Boards';
import { FACT, photosOf, type Land, type Photo } from './china-questions';
import { SUSPENSE, label, list, people, type Game, type Question } from './logic';
import type { Room } from './net';

export const LANDS: Land[] = ['CN', 'DE', 'BOTH'];
export const LAND: Record<Land, Bi> = { CN: ['中国', 'China'], DE: ['德国', 'Deutschland'], BOTH: ['两个都有', 'Beide'] };
const star = (x: number, y: number, r: number, turn = 0) => <path key={`${x}${y}`} transform={`translate(${x} ${y}) rotate(${turn}) scale(${r})`} d="M0-1 .225-.309 .951-.309 .363.118 .588.809 0 .382-.588.809-.363.118-.951-.309-.225-.309z" fill="#ffde00" />;
/** Drawn here, because flag emoji are missing on Windows and many televisions. */
export function Flag({ land }: { land: Land }) {
  if (land === 'BOTH') return <svg viewBox="0 0 60 60" className="flag globe" aria-hidden="true"><circle cx="30" cy="30" r="27" fill="#3d9be9" stroke="#fff" strokeWidth="3" /><path d="M12 17 C19 9 28 10 31 14 C33 18 27 21 26 26 C25 31 18 30 15 27 C11 25 9 21 12 17z M35 27 C40 22 50 24 53 29 C54 36 49 46 43 48 C38 46 40 40 37 37 C33 34 32 30 35 27z M18 37 C23 35 29 39 28 44 C27 49 23 53 21 51 C17 47 14 41 18 37z M38 10 C43 11 48 15 49 18 C44 20 38 17 38 10z" fill="#63c174" /><path d="M10 24 A22 22 0 0 1 24 10" stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round" opacity=".6" /></svg>;
  return <svg viewBox="0 0 90 60" className="flag" aria-hidden="true">{land === 'DE' ? <><rect width="90" height="60" rx="8" fill="#1b1b1b" /><path d="M0 20h90v20H0z" fill="#dd0000" /><path d="M0 40h90v12a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8z" fill="#ffce00" /></> : <><rect width="90" height="60" rx="8" fill="#de2910" />{star(15, 15, 9)}{star(30, 6, 3, 23)}{star(36, 12, 3, 46)}{star(36, 21, 3, 70)}{star(30, 27, 3, 21)}</>}<rect x="1" y="1" width="88" height="58" rx="7" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" /></svg>;
}

/** The three answers. With `picks` everybody's pictures stand under the country they chose. */
export function Lands({ value, locked, picks, room, onPick }: { value?: string | null; locked?: boolean; picks?: Record<string, string>; room: Room; onPick?: (k: Land) => void }) {
  return <div className={`lands ${picks ? 'chosen' : ''}`} role="radiogroup" aria-label="选项 Antworten">{LANDS.map(k => <button type="button" key={k} role="radio" aria-checked={value === k} disabled={locked || !onPick} className={`land l-${k} ${value === k ? 'on' : ''}`} onClick={() => { audio.fx('select'); onPick?.(k); }}><Flag land={k} /><T de v={LAND[k]} />
    {picks && <span className="landers">{list(room.units).filter(u => picks[u.id] === k).map((u, i) => <span key={u.id} style={{ animationDelay: `${.15 + i * .12}s` }}><Pair u={u} /></span>)}</span>}</button>)}</div>;
}
export const Riddle = ({ q, small }: { q: Question; small?: boolean }) => <section className={`paper question chinaq ${small ? 'small' : ''}`}><span className="bigemoji" aria-hidden="true">{q.emoji}</span><h2><T de v={q.text!} /></h2></section>;

const src = (p: Photo) => `${import.meta.env.BASE_URL}photos/${p.f}`;
/** The real thing, with its author. A picture that does not load simply steps aside. */
function Photos({ id, emoji }: { id: string; emoji: string }) {
  const [bad, setBad] = useState<string[]>([]), all = photosOf(id).filter(p => !bad.includes(p.f));
  if (!all.length) return <div className="nophoto" aria-hidden="true"><i>{emoji}</i></div>;
  return <div className={`photos n${all.length}`}>{all.map(p => <figure key={p.f}><img src={src(p)} alt={`${p.alt[0]} ${p.alt[1]}`} onError={() => setBad(b => [...b, p.f])} /><span className="where"><Flag land={p.land} /></span><figcaption><T row de v={p.alt} /><small>{p.by}, {p.lic}</small></figcaption></figure>)}</div>;
}

/** The host can stay with a surprising answer. */
function Linger({ room, g }: { room: Room; g: Game }) {
  if (!room.isHost || g.ends === null) return null;
  return <div className="linger"><Btn v={['多看 10 秒', '10 Sekunden mehr']} kind="ghost" className="small" icon={Ico.plus} onClick={() => void room.linger()} /></div>;
}

/** Three seconds of suspense with everybody's choice, then the discovery card. */
export function ChinaReveal({ room, g, now, shared }: { room: Room; g: Game; now: number; shared: boolean }) {
  const q = g.q!, r = g.res ?? {}, fact = FACT[r.fact ?? ''], picks = r.picks ?? {}, out = now >= g.starts + SUSPENSE, us = list(room.units), pts = r.pts ?? {}, winners = us.filter(u => pts[`${u.id}_a`]), mine = !!pts[`${room.me}_a`], n = pts[`${winners[0]?.id}_a`] ?? 100;
  useEffect(() => { for (const p of photosOf(r.fact ?? '')) new Image().src = src(p); }, [r.fact]);
  useEffect(() => { if (shared) audio.fx(out ? 'fanfare' : 'whoosh'); if (!out) return; const id = setTimeout(() => audio.fx(winners.length ? 'chime' : 'boing'), 1500); return () => clearTimeout(id); }, [out]); // eslint-disable-line react-hooks/exhaustive-deps
  const sparks = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ left: `${(i * 37 + 6) % 97}%`, top: `${(i * 53 + 4) % 92}%`, animationDelay: `${(i * .31) % 2.4}s`, fontSize: `${12 + i % 4 * 5}px` }) as CSSProperties), []);
  if (!out || !fact) return <div className="ask online china hold"><Riddle q={q} small /><Lands room={room} picks={picks} value={picks[room.me]} locked /><p className="fest suspense"><T de v={['答案是……', 'Und die Antwort ist …']} /></p></div>;
  const land = r.answer as Land, alone = people(room.units).filter(p => p.unit === room.me).length < 2;
  return <div className="ask online china out"><section className={`paper found f-${land}`}><span className="sparks" aria-hidden="true">{sparks.map((s, i) => <i key={i} style={s}><Star /></i>)}</span>
      <h2 className="landname">{land === 'BOTH' ? <><Flag land="CN" /><Flag land="DE" /></> : <Flag land={land} />}<T de v={land === 'BOTH' ? ['两个国家都有！', 'In beiden Ländern!'] : [`${LAND[land][0]}！`, `${LAND[land][1]}!`]} /></h2>
      <Photos id={fact.id} emoji={fact.emoji} /><p className="funfact"><T de v={fact.fact} /></p></section>
    <div className="winners">{winners.length ? winners.map((u, i) => <span key={u.id} className={u.id === room.me ? 'me' : ''} style={{ animationDelay: `${.5 + i * .14}s` }}><Pair u={u} /><b>{label(u)}</b><em>+{n}</em></span>) : <p className="sentnote paper"><T de v={['这题难倒了所有人！', 'Diesmal hat es niemand gewusst!']} /></p>}</div>
    {!room.tv && <p className={`verdict ${mine ? 'good' : ''}`}><T row de v={mine ? alone ? [`答对了！+${n} 分`, `Richtig! +${n} Punkte`] : [`答对了！每人 +${n} 分`, `Richtig! Je +${n} Punkte`] : picks[room.me] ? ['下一题加油！', 'Beim nächsten Mal klappt es!'] : ['这题没有回答', 'Diesmal keine Antwort']} />{mine && <Star />}</p>}
    <Linger room={room} g={g} /></div>;
}
