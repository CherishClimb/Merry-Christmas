import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import type { Bi, PartyGame } from '../data/types';
import { GAME } from '../data/games';
import { audio } from '../audio/engine';

/** Bilingual text: Chinese above, English below (or side by side with `row`). `de` marks the second language as German. */
export const T = ({ v, row, de, className = '' }: { v: Bi; row?: boolean; de?: boolean; className?: string }) => <span className={`t ${row ? 't-row' : ''} ${className}`}><span lang="zh-CN" className="zh">{v[0]}</span><span lang={de ? 'de' : 'en'} className="en">{v[1]}</span></span>;
export const join = (v: Bi) => `${v[0]} · ${v[1]}`;

export function Btn({ v, kind = 'plain', icon, className = '', onClick, quiet, ...rest }: { v: Bi; kind?: 'gold' | 'red' | 'plain' | 'ghost'; icon?: ReactNode; quiet?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...rest} className={`btn btn-${kind} ${className}`} onClick={e => { if (!quiet) audio.fx('tap'); onClick?.(e); }}>{icon}<T v={v} /></button>;
}
export const IconBtn = ({ label, children, onClick, className = '' }: { label: Bi; children: ReactNode; onClick: () => void; className?: string }) => <button type="button" className={`iconbtn ${className}`} aria-label={join(label)} title={join(label)} onClick={() => { audio.fx('tap'); onClick(); }}>{children}</button>;

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
export const Ico = {
  menu: <svg viewBox="0 0 24 24" className="ico"><path d="M5 7h14M5 12h14M5 17h14" {...stroke} /></svg>,
  back: <svg viewBox="0 0 24 24" className="ico"><path d="M14.5 5.5 8 12l6.5 6.5" {...stroke} /></svg>,
  close: <svg viewBox="0 0 24 24" className="ico"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" {...stroke} /></svg>,
  info: <svg viewBox="0 0 24 24" className="ico"><path d="M12 11v7M12 6.4v.1" {...stroke} strokeWidth={3.4} /></svg>,
  cup: <svg viewBox="0 0 24 24" className="ico"><path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1.2 5 3.4 5M17 6h3c0 3-1.2 5-3.4 5M12 14v4M8 20h8" {...stroke} /></svg>,
  sound: <svg viewBox="0 0 24 24" className="ico"><path d="M4 10v4h3.5L12 18V6L7.5 10zM15.5 9.5c1.3 1.6 1.3 3.4 0 5M18 7c2.7 3 2.7 7 0 10" {...stroke} /></svg>,
  undo: <svg viewBox="0 0 24 24" className="ico"><path d="M8 5 4 9l4 4M4 9h9.5a5 5 0 0 1 0 10H9" {...stroke} /></svg>,
  skip: <svg viewBox="0 0 24 24" className="ico"><path d="M5 6l7 6-7 6zM13 6l7 6-7 6z" {...stroke} /></svg>,
  plus: <svg viewBox="0 0 24 24" className="ico"><path d="M12 5v14M5 12h14" {...stroke} strokeWidth={3} /></svg>,
  minus: <svg viewBox="0 0 24 24" className="ico"><path d="M5 12h14" {...stroke} strokeWidth={3} /></svg>,
  check: <svg viewBox="0 0 24 24" className="ico"><path d="M5 12.5l4.5 4.5L19 7.5" {...stroke} strokeWidth={3.4} /></svg>,
  pause: <svg viewBox="0 0 24 24" className="ico"><path d="M8.5 6v12M15.5 6v12" {...stroke} strokeWidth={3.4} /></svg>,
  play: <svg viewBox="0 0 24 24" className="ico"><path d="M8 5.5v13l10-6.5z" fill="currentColor" /></svg>,
  bulb: <svg viewBox="0 0 24 24" className="ico"><path d="M9 17h6M10 20h4M8.5 14.5A6 6 0 1 1 15.5 14.5c-.6.6-.9 1.4-.9 2.2h-5.2c0-.8-.3-1.6-.9-2.2z" {...stroke} /></svg>,
};
export const Star = ({ className = '' }: { className?: string }) => <svg viewBox="0 0 24 24" className={`star ${className}`} aria-hidden="true"><path d="M12 2.2 14.9 8.6 21.8 9.3 16.6 13.9 18.1 20.7 12 17.2 5.9 20.7 7.4 13.9 2.2 9.3 9.1 8.6z" fill="#ffd25e" stroke="#c98315" strokeWidth="1.2" strokeLinejoin="round" /><path d="M12 4.6 9.9 9.4 5 9.9 8.8 13.3z" fill="#fff6cf" opacity=".8" /></svg>;
export const Crown = ({ className = '' }: { className?: string }) => <svg viewBox="0 0 48 34" className={`crown ${className}`} aria-hidden="true"><path d="M5 28 L2 9 14 17 24 3 34 17 46 9 43 28z" fill="#ffd25e" stroke="#b8741a" strokeWidth="2" strokeLinejoin="round" /><path d="M5 28h38v4H5z" fill="#e8a52e" stroke="#b8741a" strokeWidth="1.6" /><circle cx="24" cy="21" r="3.4" fill="#e8394f" /><circle cx="13" cy="23" r="2.3" fill="#59b0ee" /><circle cx="35" cy="23" r="2.3" fill="#59b0ee" />{[[2, 9], [24, 3], [46, 9]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.6" fill="#fff4c4" stroke="#b8741a" />)}</svg>;

/** Magical gemstone; `off` draws the empty golden setting. */
export function Gem({ game, off, className = '' }: { game: PartyGame; off?: boolean; className?: string }) {
  const [a, b, c] = game === 'china' ? ['#ffe3cf', '#ff8a4c', '#b3400f'] as const : GAME[game].gemColor;
  const shape = ['M50 14 L82 34 82 68 50 88 18 68 18 34z', 'M50 12 L84 40 68 86 32 86 16 40z', 'M30 16 H70 L86 34 V68 L70 86 H30 L14 68 V34z', 'M50 10 L88 50 50 90 12 50z', 'M50 88 C14 62 10 44 16 30 C24 14 42 16 50 32 C58 16 76 14 84 30 C90 44 86 62 50 88z', 'M50 9 L62 24 81 19 79 39 95 50 79 61 81 81 62 76 50 91 38 76 19 81 21 61 5 50 21 39 19 19 38 24z'][['sound', 'riddle', 'says', 'hunt', 'likely', 'china'].indexOf(game)]!;
  return <svg viewBox="0 0 100 100" className={`gem ${off ? 'gem-off' : ''} ${className}`} aria-hidden="true">
    <path d={shape} fill={off ? '#2b2350' : b} stroke={off ? '#e8bd6a' : '#fff3c9'} strokeWidth={off ? 4 : 5} strokeLinejoin="round" strokeDasharray={off ? '7 6' : undefined} opacity={off ? .75 : 1} />
    {!off && <g><g transform="translate(50 50) scale(.62) translate(-50 -50)"><path d={shape} fill={a} opacity=".55" /></g><path d="M50 50 L18 68 50 90 82 68z" fill={c} opacity=".45" /><path d="M50 50 L18 34 50 14z" fill="#fff" opacity=".5" /><path d="M72 22 l2.4 7 7 2.4 -7 2.4 -2.4 7 -2.4 -7 -7 -2.4 7 -2.4z" fill="#fff" /></g>}
  </svg>;
}

export function Sheet({ title, onClose, children }: { title: Bi; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null; ref.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k); return () => { window.removeEventListener('keydown', k); prev?.focus?.(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div className="veil" onClick={onClose}><div ref={ref} tabIndex={-1} className="sheet" role="dialog" aria-modal="true" aria-label={join(title)} onClick={e => e.stopPropagation()}>
    <header><h2><T v={title} /></h2><IconBtn label={['关闭', 'Close']} onClick={onClose}>{Ico.close}</IconBtn></header><div className="sheet-body">{children}</div></div></div>;
}
export function Confirm({ title, text, yes, onYes, onNo }: { title: Bi; text: Bi; yes: Bi; onYes: () => void; onNo: () => void }) {
  return <div className="veil veil-top" onClick={onNo}><div className="confirm paper" role="alertdialog" aria-modal="true" aria-label={join(title)} onClick={e => e.stopPropagation()}><h2><T v={title} /></h2><p><T v={text} /></p><div className="row"><Btn v={['取消', 'Cancel']} onClick={onNo} autoFocus /><Btn v={yes} kind="red" onClick={onYes} /></div></div></div>;
}

/** Keeps the phone awake during a round. */
export function useAwake(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return; let l: WakeLockSentinel | null = null, off = false;
    const on = () => { if (!document.hidden) navigator.wakeLock.request('screen').then(x => { if (off) void x.release(); else l = x; }).catch(() => undefined); }; on(); document.addEventListener('visibilitychange', on);
    return () => { off = true; document.removeEventListener('visibilitychange', on); void l?.release(); };
  }, [active]);
}

/** 3 - 2 - 1 overlay with a drum-roll of ticks. */
export function Countdown({ go, onDone }: { go: Bi; onDone: () => void }) {
  const [n, setN] = useState(3); const done = useRef(onDone); done.current = onDone;
  useEffect(() => {
    if (n > 0) audio.fx('tick'); else audio.fx('go');
    const id = setTimeout(() => n > 0 ? setN(n - 1) : done.current(), n > 0 ? 850 : 700); return () => clearTimeout(id);
  }, [n]);
  return <div className="veil count-veil" role="status"><div key={n} className="count">{n > 0 ? n : <T v={go} />}</div></div>;
}

/** Counts smoothly from the previous value to the new one. */
export function Num({ to }: { to: number }) {
  const [n, setN] = useState(to); const from = useRef(to);
  useEffect(() => {
    const a = from.current, t0 = performance.now(); if (a === to) return; let id = 0;
    const f = (t: number) => { const k = Math.min(1, (t - t0) / 700); setN(Math.round(a + (to - a) * (1 - (1 - k) ** 3))); if (k < 1) id = requestAnimationFrame(f); else from.current = to; };
    id = requestAnimationFrame(f); return () => { cancelAnimationFrame(id); from.current = to; };
  }, [to]);
  return <>{n}</>;
}

/** Falling snow with three depth layers, or golden confetti. Stops drawing when the page is hidden. */
export function Snowfall({ mode = 'snow' }: { mode?: 'snow' | 'dust' | 'gold' }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext('2d')!; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, id = 0, last = 0; const dpr = Math.min(2, devicePixelRatio || 1);
    const size = () => { w = innerWidth; h = innerHeight; cv.width = w * dpr; cv.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); }; size();
    const n = Math.round(Math.min(130, 40 + w * h / 9000) * (mode === 'dust' ? .35 : 1));
    const ps = Array.from({ length: n }, (_, i) => { const z = .3 + (i % 3) * .35; return { x: Math.random(), y: Math.random(), z, p: Math.random() * 7, c: ['#ffd25e', '#fff3c4', '#ff9ab0', '#9cd6ff', '#c9b0ff'][i % 5]!, gold: mode === 'gold' && i % 3 > 0 }; });
    const draw = (t: number) => {
      const dt = Math.min(50, t - last) / 1000; last = t; g.clearRect(0, 0, w, h);
      for (const q of ps) {
        q.y += dt * (mode === 'dust' ? -.012 : .045 + q.z * .07); q.x += Math.sin(t / 1400 + q.p) * dt * .012;
        if (q.y > 1.03) { q.y = -.03; q.x = Math.random(); } if (q.y < -.03) { q.y = 1.03; q.x = Math.random(); }
        const x = q.x * w, y = q.y * h;
        if (q.gold) { g.save(); g.translate(x, y); g.rotate(t / 500 + q.p); g.fillStyle = q.c; const s = 3 + q.z * 5; g.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? s * .4 : s, a = k * Math.PI / 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); }
        else { g.globalAlpha = mode === 'dust' ? .25 + .3 * Math.sin(t / 900 + q.p) ** 2 : .35 + q.z * .55; g.fillStyle = mode === 'dust' ? '#ffe6a8' : '#fff'; g.beginPath(); g.arc(x, y, mode === 'dust' ? 1.4 + q.z : .9 + q.z * 2.5, 0, 7); g.fill(); g.globalAlpha = 1; }
      }
      if (!calm) id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw); addEventListener('resize', size);
    return () => { cancelAnimationFrame(id); removeEventListener('resize', size); };
  }, [mode]);
  return <canvas ref={ref} className="snowfall" aria-hidden="true" />;
}
