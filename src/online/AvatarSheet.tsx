import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Bi } from '../data/types';
import { AVATARS } from '../data/avatars';
import { Avatar } from '../art/Avatars';
import { audio } from '../audio/engine';
import { Btn, Sheet, T } from '../ui/kit';
import { Ava, DECOS } from './Ava';
import type { Look, Team } from './logic';

export const PHOTO = 160, PHOTO_MAX = 24_000;
interface Shot { src: string; w: number; h: number; cam: boolean }
const paint = (w: number, h: number, f: (c: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); f(x); return c; };
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** Large pictures are made smaller straight away. Drawing them again also drops hidden data such as the place where they were taken. */
async function open(file: File): Promise<Shot> {
  const url = URL.createObjectURL(file);
  try { const i = await load(url), k = Math.min(1, 1000 / Math.min(i.naturalWidth, i.naturalHeight), 2400 / Math.max(i.naturalWidth, i.naturalHeight)), w = Math.max(1, Math.round(i.naturalWidth * k)), h = Math.max(1, Math.round(i.naturalHeight * k)); return { src: paint(w, h, c => c.drawImage(i, 0, 0, w, h)).toDataURL('image/jpeg', .92), w, h, cam: false }; } finally { URL.revokeObjectURL(url); }
}
const squeeze = (c: HTMLCanvasElement) => { let q = .84, s = c.toDataURL('image/jpeg', q); while (s.length > PHOTO_MAX && q > .3) s = c.toDataURL('image/jpeg', q -= .12); return s; };

function Camera({ onShot, onFail, onBack }: { onShot: (s: Shot) => void; onFail: () => void; onBack: () => void }) {
  const video = useRef<HTMLVideoElement>(null), [ready, setReady] = useState(false);
  useEffect(() => { let stream: MediaStream | undefined, gone = false; const stop = () => stream?.getTracks().forEach(t => t.stop());
    (async () => { try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 960 } }, audio: false }); if (gone) { stop(); return; } video.current!.srcObject = stream; await video.current!.play(); } catch { if (!gone) onFail(); } })();
    return () => { gone = true; stop(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const shoot = () => { const v = video.current!, w = v.videoWidth, h = v.videoHeight; if (!w) return; audio.fx('sparkle'); onShot({ src: paint(w, h, c => { c.translate(w, 0); c.scale(-1, 1); c.drawImage(v, 0, 0); }).toDataURL('image/jpeg', .92), w, h, cam: true }); };
  return <div className="cropper"><div className="cropbox live"><video ref={video} playsInline muted onLoadedData={() => setReady(true)} /></div><p className="hint"><T v={ready ? ['看镜头，笑一笑！', 'Look here and smile!'] : ['正在打开相机……', 'Opening the camera…']} /></p>
    <div className="row"><Btn v={['返回', 'Back']} onClick={onBack} /><Btn v={['拍照', 'Take the photo']} kind="gold" className="big" disabled={!ready} onClick={shoot} /></div></div>;
}

function Crop({ shot, onDone, onAgain }: { shot: Shot; onDone: (photo: string) => void; onAgain: () => void }) {
  const box = useRef<HTMLDivElement>(null), side = Math.min(shot.w, shot.h), [zoom, setZoom] = useState(1), [mid, setMid] = useState({ x: shot.w / 2, y: shot.h / 2 }), touch = useRef(new Map<number, { x: number; y: number }>());
  const seen = side / zoom, keep = (x: number, y: number, s = seen) => ({ x: Math.min(shot.w - s / 2, Math.max(s / 2, x)), y: Math.min(shot.h - s / 2, Math.max(s / 2, y)) });
  const scale = (z: number) => { const n = Math.min(4, Math.max(1, z)); setZoom(n); setMid(m => keep(m.x, m.y, side / n)); };
  const move = (e: PointerEvent) => { const was = touch.current.get(e.pointerId); if (!was) return; const all = [...touch.current.values()], k = seen / (box.current?.clientWidth ?? 260);
    if (all.length > 1) { const o = [...touch.current.entries()].find(([id]) => id !== e.pointerId)![1], d = (p: { x: number; y: number }) => Math.max(20, Math.hypot(p.x - o.x, p.y - o.y)); scale(zoom * d({ x: e.clientX, y: e.clientY }) / d(was)); } else setMid(m => keep(m.x - (e.clientX - was.x) * k, m.y - (e.clientY - was.y) * k));
    touch.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
  const save = async () => { const i = await load(shot.src); onDone(squeeze(paint(PHOTO, PHOTO, c => c.drawImage(i, mid.x - seen / 2, mid.y - seen / 2, seen, seen, 0, 0, PHOTO, PHOTO)))); };
  const nudge = (x: number, y: number) => setMid(m => keep(m.x + x * seen * .05, m.y + y * seen * .05));
  return <div className="cropper"><div ref={box} className="cropbox" tabIndex={0} role="group" aria-label="拖动照片 Drag the photo, or use the arrow keys" onKeyDown={e => { const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key]; if (d) { e.preventDefault(); nudge(...d); } }}
    onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); touch.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); }} onPointerMove={move} onPointerUp={e => touch.current.delete(e.pointerId)} onPointerCancel={e => touch.current.delete(e.pointerId)}>
    <img src={shot.src} alt="" draggable={false} style={{ width: `${shot.w / seen * 100}%`, left: `${50 - mid.x / seen * 100}%`, top: `${50 - mid.y / seen * 100}%` }} /></div>
    <label className="zoomer"><T row v={['缩放', 'Zoom']} /><input type="range" min={1} max={4} step={.02} value={zoom} aria-label="缩放 Zoom" onChange={e => scale(+e.target.value)} /></label><p className="hint"><T v={['拖动照片，把脸放在中间', 'Drag the photo to put the face in the middle']} /></p>
    <div className="row"><Btn v={shot.cam ? ['重拍', 'Retake'] : ['换一张', 'Choose another']} onClick={onAgain} /><Btn v={['用这张', 'Use this photo']} kind="gold" className="big" onClick={() => void save()} /></div></div>;
}

/** Take a photo, choose one, or be a cartoon; then maybe put on a hat. */
export function AvatarSheet({ title, look, team, taken, onChange, onClose }: { title: Bi; look: Look; team?: Team; taken: string[]; onChange: (l: Look) => void; onClose: () => void }) {
  const [step, setStep] = useState<'choose' | 'camera'>('choose'), [shot, setShot] = useState<Shot | null>(null), [note, setNote] = useState<Bi | null>(null), file = useRef<HTMLInputElement>(null);
  const set = (l: Partial<Look>) => { const { photo, deco, avatar } = { ...look, ...l }; onChange({ avatar, ...(photo ? { photo } : {}), ...(deco ? { deco } : {}) }); };
  const camera = () => { setNote(null); setShot(null); setStep('camera'); }, gallery = () => { setNote(null); file.current?.click(); };
  return <Sheet title={title} onClose={onClose}><div className="looks">
    <input ref={file} type="file" accept="image/*" hidden aria-label="选择照片 Choose a photo" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; open(f).then(s => { setShot(s); setStep('choose'); }, () => setNote(['这张照片打不开，换一张试试', 'This picture cannot be opened. Please try another one'])); }} />
    {shot ? <Crop key={shot.src.length} shot={shot} onAgain={() => shot.cam ? camera() : gallery()} onDone={photo => { setShot(null); setStep('choose'); set({ photo }); audio.fx('chime'); }} />
      : step === 'camera' ? <Camera onShot={setShot} onBack={() => setStep('choose')} onFail={() => { setStep('choose'); setNote(['相机没有打开。可以从相册选一张，或者选一个卡通头像', 'The camera is not available. Choose a photo from the gallery, or pick a cartoon']); }} />
      : <><div className="lookbig"><Ava of={look} team={team} /></div>{note && <p className="hint problemnote" role="alert"><T v={note} /></p>}
        <div className="row lookbtns"><Btn v={['拍照', 'Take a photo']} kind="red" onClick={camera} /><Btn v={['从相册选', 'From gallery']} kind="red" onClick={gallery} />{look.photo && <Btn v={['删除照片', 'Remove photo']} onClick={() => set({ photo: undefined })} />}</div>
        <div className="decos" role="radiogroup" aria-label="圣诞装饰 Christmas hat">{DECOS.map(d => <button type="button" key={d.id ?? 'none'} role="radio" aria-checked={look.deco === d.id} className={look.deco === d.id ? 'on' : ''} onClick={() => { audio.fx('select'); set({ deco: d.id }); }}><Ava of={{ ...look, deco: d.id }} team={team} /><T v={d.name} /></button>)}</div>
        <Btn v={['好了', 'Done']} kind="gold" className="big lookdone" onClick={onClose} />
        <h3><T v={['或者选一个卡通头像', 'Or be a cartoon']} /></h3><div className="avgrid" role="radiogroup" aria-label="头像 Avatar">{AVATARS.map(a => <button type="button" key={a.id} role="radio" aria-checked={!look.photo && look.avatar === a.id} className={`${!look.photo && look.avatar === a.id ? 'on' : ''} ${taken.includes(a.id) ? 'taken' : ''}`} onClick={() => { audio.fx('select'); set({ avatar: a.id, photo: undefined }); }}><Avatar id={a.id} /><T v={a.name} /></button>)}</div>
        <p className="hint"><T v={['照片会缩小，只有这个房间的人能看到，删除房间时一起删除', 'Photos are made tiny, shown only in this room, and deleted together with it']} /></p></>}
  </div></Sheet>;
}
