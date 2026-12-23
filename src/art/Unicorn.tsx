import { useId } from 'react';

export type Mood = 'waiting' | 'excited' | 'curious' | 'thinking' | 'surprised' | 'celebrating' | 'laughing' | 'sleepy';

const MANE = ['#ffb3cf', '#ffd3a8', '#fff0b0', '#bdebd0', '#b3dcff', '#d5c1ff'];

/** A tapered, curled lock of hair between two points. */
const lock = (d: string, c: string, k: string | number) => <path key={k} d={d} fill={c} stroke="#fff" strokeOpacity=".35" strokeWidth="2" />;

function Eye({ x, mood, flip }: { x: number; mood: Mood; flip?: boolean }) {
  const s = flip ? -1 : 1;
  const lash = <g stroke="#4a2a55" strokeWidth="4" strokeLinecap="round" fill="none"><path d="M-23 -13 l-9 -6" /><path d="M-18 -21 l-7 -8" /></g>;
  if (mood === 'laughing' || mood === 'celebrating')
    return <g transform={`translate(${x} 200) scale(${s} 1)`}><path d="M-22 8 Q0 -24 22 8" fill="none" stroke="#4a2a55" strokeWidth="8" strokeLinecap="round" /></g>;
  if (mood === 'sleepy')
    return <g transform={`translate(${x} 204) scale(${s} 1)`}><path d="M-22 -2 Q0 17 22 -2" fill="none" stroke="#4a2a55" strokeWidth="7" strokeLinecap="round" /><path d="M-19 5 l-7 7 M-8 11 l-4 8" stroke="#4a2a55" strokeWidth="4" strokeLinecap="round" /></g>;
  const big = mood === 'surprised' ? 1.14 : mood === 'excited' ? 1.08 : 1;
  const look = mood === 'thinking' ? [flip ? -5 : 5, -7] : mood === 'curious' ? [flip ? 4 : -4, 0] : [0, 0];
  return (
    <g transform={`translate(${x} 200) scale(${s * big} ${big})`}>
      <g className="uni-blink">
        <ellipse rx="24" ry="29" fill="#3a2149" />
        <ellipse cx={look[0]! * .4} cy={9 + look[1]! * .3} rx="18" ry="17" fill="#8a5cc7" /><ellipse cx={look[0]! * .4} cy={14 + look[1]! * .3} rx="13" ry="10" fill="#c9a2f5" />
        <ellipse cx={look[0]! * .5} cy={1 + look[1]! * .5} rx="11" ry="13" fill="#24102f" />
        <g transform={`scale(${s} 1) translate(${look[0]! * .5} ${look[1]! * .5})`}><circle cx="-7" cy="-11" r="8.5" fill="#fff" /><circle cx="8" cy="8" r="4.2" fill="#fff" opacity=".95" />
          <path d="M9 -14 l1.6 4 4 1.6 -4 1.6 -1.6 4 -1.6 -4 -4 -1.6 4 -1.6z" fill="#fff" opacity=".9" /></g>
        {lash}
      </g>
    </g>);
}
function Mouth({ mood }: { mood: Mood }) {
  const line = { fill: 'none', stroke: '#a1566f', strokeWidth: 5, strokeLinecap: 'round' as const };
  switch (mood) {
    case 'laughing': case 'celebrating': case 'excited':
      return <g><path d="M171 262 Q200 270 229 262 Q226 299 200 299 Q174 299 171 262z" fill="#a33a5c" /><path d="M183 288 Q200 275 217 288 Q210 299 200 299 Q190 299 183 288z" fill="#ff9bb3" /></g>;
    case 'surprised': return <ellipse cx="200" cy="278" rx="11" ry="14" fill="#a33a5c" />;
    case 'thinking': return <path d="M188 275 Q202 267 214 274" {...line} />;
    case 'sleepy': return <ellipse cx="203" cy="276" rx="8" ry="6" fill="#b85a78" />;
    default: return <path d="M179 266 Q189 279 200 269 Q211 279 221 266" {...line} />;
  }
}

/** The host of the party. Drawn entirely in vector so it stays crisp on any screen. */
export function Unicorn({ mood = 'waiting', className = '', still = false }: { mood?: Mood; className?: string; still?: boolean }) {
  const u = 'u' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const g = (n: string) => `url(#${u}${n})`;
  const arms = mood === 'celebrating' || mood === 'excited';
  return (
    <svg viewBox="-10 -20 420 480" className={`unicorn uni-${mood} ${still ? 'uni-still' : ''} ${className}`} role="img" aria-label="独角兽 Unicorn" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={u + 'fur'} cx=".42" cy=".28" r=".85"><stop offset="0" stopColor="#ffffff" /><stop offset=".55" stopColor="#fff6ee" /><stop offset="1" stopColor="#ecd3e2" /></radialGradient>
        <linearGradient id={u + 'body'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff8f1" /><stop offset="1" stopColor="#ead3e6" /></linearGradient>
        <linearGradient id={u + 'gold'} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff3bd" /><stop offset=".45" stopColor="#ffd25e" /><stop offset="1" stopColor="#d38a1c" /></linearGradient>
        <linearGradient id={u + 'red'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ee4a55" /><stop offset="1" stopColor="#b3182f" /></linearGradient>
        <radialGradient id={u + 'muz'} cx=".45" cy=".3" r=".8"><stop offset="0" stopColor="#fff1ee" /><stop offset="1" stopColor="#ffcfd6" /></radialGradient>
        <radialGradient id={u + 'cheek'}><stop offset="0" stopColor="#ff8fab" stopOpacity=".75" /><stop offset="1" stopColor="#ff8fab" stopOpacity="0" /></radialGradient>
        <radialGradient id={u + 'sh'}><stop offset="0" stopColor="#1a1440" stopOpacity=".45" /><stop offset="1" stopColor="#1a1440" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="205" cy="438" rx="140" ry="17" fill={g('sh')} />
      <g className="uni-bounce">
        {/* tail */}
        <g className="uni-tail">
          {['M282 388 C352 400 398 352 372 296 C364 268 384 250 398 262 C420 330 374 432 288 410z',
            'M282 386 C340 390 376 348 352 300 C342 274 356 254 374 260 C398 326 352 418 286 406z',
            'M280 384 C326 382 354 344 334 304 C326 282 336 264 352 268 C374 326 334 402 284 400z',
            'M278 382 C312 376 334 344 318 312 C312 294 320 280 332 282 C350 330 316 390 282 396z',
            'M276 380 C300 370 314 346 304 322 C300 308 306 298 314 300 C326 334 302 378 280 390z'].map((d, i) => lock(d, MANE[(i * 1 + 0) % 6]!, i))}
        </g>
        <g className="uni-breathe">
          {/* body */}
          <path d="M200 270 C268 270 304 330 300 385 C298 424 262 436 200 436 C138 436 102 424 100 385 C96 330 132 270 200 270z" fill={g('body')} stroke="#dfc0d6" strokeWidth="2.5" />
          <ellipse cx="200" cy="372" rx="58" ry="52" fill="#fffdf9" opacity=".8" />
          {/* back hooves */}
          {[[132, 1], [268, -1]].map(([x, s]) => <g key={x} transform={`translate(${x} 412) scale(${s} 1)`}><ellipse rx="42" ry="27" fill={g('fur')} stroke="#dfc0d6" strokeWidth="2.5" /><path d="M-41 -4 C-46 14 -34 27 -12 27 C-14 12 -22 -4 -41 -4z" fill={g('gold')} opacity=".95" /></g>)}
          {/* front legs */}
          {arms
            ? null
            : [[166, 1], [234, -1]].map(([x, s]) => <g key={x} transform={`translate(${x} 0) scale(${s} 1)`}>{mood === 'thinking' && s === -1
              ? <><path d="M-22 372 C-42 340 -34 306 -8 298 C10 294 22 312 10 326 C0 342 6 356 14 366z" fill={g('fur')} stroke="#dfc0d6" strokeWidth="2.5" /><path d="M-14 301 C2 290 22 306 11 326 C0 324 -10 314 -14 301z" fill={g('gold')} /></>
              : <><path d="M-22 330 C-26 370 -26 400 -24 416 C-22 434 22 434 23 416 C25 396 24 360 18 330z" fill={g('fur')} stroke="#dfc0d6" strokeWidth="2.5" /><path d="M-25 407 C-24 436 23 436 24 407 C10 414 -10 414 -25 407z" fill={g('gold')} /></>}</g>)}
        </g>
        {/* scarf */}
        <g>
          <path d="M232 318 C250 340 258 372 250 402 L212 396 C218 368 212 344 200 326z" fill={g('red')} />
          <path d="M213 380 l39 7 M216 364 l38 5" stroke="#ffe9d6" strokeWidth="6" opacity=".9" />
          {[214, 224, 234, 244].map(x => <path key={x} d={`M${x} ${396 + (x - 214) * .15} l-1 13`} stroke="#d93546" strokeWidth="6" strokeLinecap="round" />)}
          <path d="M118 292 C150 330 250 330 282 292 C292 304 290 324 278 332 C240 354 160 354 122 332 C110 324 108 304 118 292z" fill={g('red')} />
          <g stroke="#8f1226" strokeWidth="3" opacity=".35" strokeLinecap="round">{[136, 154, 172, 190, 208, 226, 244, 262].map((x, i) => <path key={x} d={`M${x} ${316 + 9 * Math.sin((i + .5) / 8 * Math.PI)} q5 8 -2 17`} fill="none" />)}</g>
          <path d="M126 303 C160 332 240 332 274 303" stroke="#ff9a96" strokeWidth="3" fill="none" opacity=".6" />
        </g>
        {/* head */}
        <g className="uni-head">
          {[
            'M128 110 C70 118 46 180 62 236 C68 262 50 284 30 280 C28 300 70 310 88 282 C108 250 96 190 134 150z',
            'M126 118 C82 130 64 184 78 232 C86 262 76 292 58 300 C70 316 104 300 106 270 C110 232 104 190 138 156z',
            'M126 128 C96 142 84 190 94 230 C100 256 96 280 86 292 C102 298 122 280 120 254 C118 222 118 190 142 162z'].map((d, i) => lock(d, MANE[[5, 0, 4][i]!]!, i))}
          {[
            'M272 110 C330 118 354 180 338 236 C332 262 350 284 370 280 C372 300 330 310 312 282 C292 250 304 190 266 150z',
            'M274 118 C318 130 336 184 322 232 C314 262 324 292 342 300 C330 316 296 300 294 270 C290 232 296 190 262 156z',
            'M274 128 C304 142 316 190 306 230 C300 256 304 280 314 292 C298 298 278 280 280 254 C282 222 282 190 258 162z'].map((d, i) => lock(d, MANE[[3, 1, 2][i]!]!, 'r' + i))}
          {/* ears */}
          {[1, -1].map(s => <g key={s} transform={`translate(200 0) scale(${s} 1)`}><g className="uni-ear"><path d="M-86 134 C-120 112 -126 72 -112 48 C-84 56 -58 82 -54 112z" fill={g('fur')} stroke="#dfc0d6" strokeWidth="2.5" /><path d="M-86 120 C-104 104 -110 82 -104 66 C-88 74 -74 92 -70 110z" fill="#ffbccd" /></g></g>)}
          {/* face */}
          <path d="M200 88 C270 88 310 134 308 194 C306 238 284 262 262 280 C244 304 222 312 200 312 C178 312 156 304 138 280 C116 262 94 238 92 194 C90 134 130 88 200 88z" fill={g('fur')} stroke="#dfc0d6" strokeWidth="2.5" />
          <path d="M200 234 C240 234 256 254 252 276 C248 300 226 310 200 310 C174 310 152 300 148 276 C144 254 160 234 200 234z" fill={g('muz')} />
          <ellipse cx="181" cy="252" rx="4.5" ry="6" fill="#d98a9c" transform="rotate(14 181 252)" /><ellipse cx="219" cy="252" rx="4.5" ry="6" fill="#d98a9c" transform="rotate(-14 219 252)" />
          <ellipse cx="122" cy="238" rx="27" ry="20" fill={g('cheek')} /><ellipse cx="278" cy="238" rx="27" ry="20" fill={g('cheek')} />
          <Eye x={146} mood={mood} /><Eye x={254} mood={mood} flip />
          {(mood === 'thinking' || mood === 'curious') && <g stroke="#cfa6c4" strokeWidth="6" strokeLinecap="round" fill="none"><path d="M124 158 Q142 146 160 156" /><path d="M240 148 Q258 138 276 152" /></g>}
          {mood === 'surprised' && <g stroke="#cfa6c4" strokeWidth="6" strokeLinecap="round" fill="none"><path d="M124 152 Q142 138 160 150" /><path d="M240 150 Q258 138 276 152" /></g>}
          <Mouth mood={mood} />
          {mood === 'laughing' && <g fill="#8fd0ff"><path d="M112 206 c-10 12 -10 20 -3 22 c8 1 9 -8 3 -22z" /><path d="M288 206 c10 12 10 20 3 22 c-8 1 -9 -8 -3 -22z" /></g>}
          {/* horn */}
          <g className="uni-horn">
            <path d="M176 104 C184 60 194 16 203 -14 C212 18 220 62 226 104 C212 114 190 114 176 104z" fill={g('gold')} />
            <g stroke="#b8741a" strokeWidth="4" fill="none" opacity=".55" strokeLinecap="round"><path d="M181 87 Q204 91 221 76" /><path d="M187 63 Q204 67 216 52" /><path d="M193 39 Q204 41 211 30" /><path d="M199 15 Q203 16 206 10" /></g>
            <path d="M190 92 C194 60 198 34 202 10" stroke="#fffbe0" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".8" />
          </g>
          {/* forelock */}
          {[
            'M214 92 C250 88 282 112 288 150 C264 150 236 138 218 108z',
            'M210 92 C240 98 262 128 262 160 C240 156 218 136 206 106z',
            'M204 92 C222 104 236 134 230 164 C212 156 198 130 194 104z',
            'M200 92 C204 112 200 142 184 160 C170 148 172 118 186 98z',
            'M194 92 C186 112 166 134 142 144 C138 122 156 100 180 92z'].map((d, i) => lock(d, MANE[i]!, 'f' + i))}
          {/* little hat */}
          <g transform="translate(112 92) rotate(-24)">
            <path d="M-40 0 C-34 -44 -8 -76 26 -80 C52 -82 66 -64 62 -46 C54 -58 44 -58 36 -50 C42 -32 42 -14 40 0z" fill={g('red')} />
            <path d="M-20 -8 C-14 -38 2 -58 24 -66" stroke="#ff8f8a" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".6" />
            <path d="M-46 4 C-50 -12 -34 -16 -28 -10 C-22 -20 -8 -18 -4 -11 C4 -20 16 -18 20 -11 C28 -19 46 -14 44 2 C44 14 32 16 26 11 C18 19 4 18 0 12 C-8 19 -20 18 -24 12 C-34 18 -44 14 -46 4z" fill="#fffdf8" stroke="#ead9e4" strokeWidth="2" />
            <circle cx="64" cy="-42" r="14" fill="#fffdf8" stroke="#ead9e4" strokeWidth="2" />
          </g>
        </g>
        {arms && [[112, 352, 1], [288, 352, -1]].map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s} 1)`}><g className="uni-arm">
          <path d="M22 22 C-6 24 -44 4 -62 -30 C-72 -54 -38 -70 -25 -48 C-12 -26 10 -20 28 -16z" fill={g('fur')} stroke="#dfc0d6" strokeWidth="2.5" /><path d="M-63 -32 C-72 -55 -38 -70 -25 -48 C-32 -38 -46 -31 -63 -32z" fill={g('gold')} /></g></g>)}
        {mood === 'sleepy' && <g className="uni-zzz" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"><path d="M318 96 h22 l-22 26 h22" /><path d="M350 50 h28 l-28 32 h28" /></g>}
        {mood === 'thinking' && <g fill="#fff" className="uni-zzz"><circle cx="322" cy="104" r="7" /><circle cx="342" cy="78" r="10" /><circle cx="372" cy="42" r="19" /></g>}
        {(mood === 'celebrating' || mood === 'excited') && <g className="uni-stars" fill="#ffd866">{[[24, 110, 1.3], [372, 80, 1.5], [20, 330, .9], [385, 190, .9], [60, 24, 1]].map(([x, y, s]) => <path key={x} transform={`translate(${x} ${y}) scale(${s})`} d="M0 -14 L4 -4 14 0 4 4 0 14 -4 4 -14 0 -4 -4z" />)}</g>}
      </g>
    </svg>);
}
