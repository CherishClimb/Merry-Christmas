import { createContext, useContext, useId } from 'react';
import { Picture } from '../art/Pictures';
import { VILLAGES, type Team } from './logic';

export const TEAM: Record<Team, { art: string }> = { snow: { art: 'snowflake' }, star: { art: 'cookie' } };
/** The names the two families gave their villages, the same on every screen. */
export const Names = createContext<Record<Team, string>>(VILLAGES);
export const useNames = () => useContext(Names);
export const VName = ({ team }: { team: Team }) => <span className="vname">{useNames()[team]}</span>;
const PAL = { snow: { sky: ['#1c3f86', '#6aa4e0', '#cfe6fa'], hill: '#b9d5f2', wall: ['#d96a5b', '#5b8fd0', '#7f6fc4'], roof: '#7d2f3c', scarf: '#d7263d' }, star: { sky: ['#3a1d6e', '#a0569f', '#ffc99a'], hill: '#d9c3ee', wall: ['#c9803f', '#a9612f', '#d6974f'], roof: '#6e3a1c', scarf: '#f0a72b' } };
const LIGHTS = ['#ffd25e', '#ff7f9c', '#7cd0ff', '#9be58f'];

/** A Christmas village that grows more festive from level 0 to 5. */
export function Village({ team, level, lead, className = '' }: { team: Team; level: number; lead?: boolean; className?: string }) {
  const p = PAL[team], id = 'v' + useId().replace(/[^a-zA-Z0-9]/g, ''), lit = level >= 2;
  const house = (x: number, y: number, s: number, i: number) => <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
    {lit && <circle cx="24" cy="30" r="44" fill="#ffd680" opacity=".28" className="tw" style={{ animationDelay: `${i * -.8}s` }} />}
    <rect x="36" y="-26" width="8" height="20" fill="#8a4a46" /><rect x="34" y="-29" width="12" height="5" rx="2.5" fill="#fff" />
    {lit && <g fill="#fff" className="float" style={{ animationDelay: `${i * -.9}s` }}><circle cx="42" cy="-37" r="4.5" opacity=".7" /><circle cx="47" cy="-46" r="6" opacity=".45" /></g>}
    <rect x="0" y="6" width="50" height="42" rx="3" fill={p.wall[i]} /><rect x="0" y="6" width="50" height="6" fill="#00000022" />
    <path d="M-9 9 L25 -24 59 9z" fill={p.roof} /><path d="M-11 11 C-9 -2 -2 -2 2 -8 L25 -29 48 -8 C52 -2 59 -2 61 11 C54 3 49 9 43 4 C37 -1 33 7 25 2 C17 7 13 -1 7 4 C1 9 -4 3 -11 11z" fill="#fff" />
    {[8, 30].map(wx => <g key={wx}><rect x={wx} y="17" width="12" height="13" rx="2" fill={lit ? '#ffe08a' : '#2b3566'} stroke="#fff6df" strokeWidth="1.6" /><path d={`M${wx + 6} 17 v13 M${wx} 23.5 h12`} stroke="#fff6df" strokeWidth="1.1" /></g>)}
    <path d="M19 48 V38 a6 6 0 0 1 12 0 V48z" fill="#6b3a2a" />{level >= 4 && <circle cx="25" cy="35" r="4" fill="none" stroke="#3fae63" strokeWidth="2.6" />}
    {level >= 1 && LIGHTS.concat(LIGHTS.slice(0, 2)).map((c, k) => <circle key={k} cx={-4 + k * 11.6} cy={11 + (k % 2) * 2.6} r="2" fill={c} className="tw" style={{ animationDelay: `${k * -.4}s` }} />)}</g>;
  return <svg viewBox="0 0 320 200" className={`village ${className}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1">{p.sky.map((c, i) => <stop key={c} offset={i * .42} stopColor={c} />)}</linearGradient></defs>
    <rect width="320" height="200" fill={`url(#${id})`} />
    {[[22, 22], [58, 44], [96, 16], [142, 36], [206, 20], [248, 46], [296, 26], [180, 58], [30, 66]].map(([x, y], i) => <path key={i} transform={`translate(${x} ${y}) scale(${.3 + (i % 3) * .14})`} d="M0 -10 L2 -2 10 0 2 2 0 10 -2 2 -10 0 -2 -2z" fill="#fff6d0" className="tw" style={{ animationDelay: `${i * -.5}s` }} />)}
    <g transform="translate(254 14) scale(.44)" opacity=".96"><Picture bare id={TEAM[team].art} /></g>
    {level >= 5 && <g className="tw" fill="none" strokeWidth="5" strokeLinecap="round" opacity=".7"><path d="M20 82 C70 40 130 74 180 44 S280 62 316 34" stroke="#8ff0c4" /><path d="M10 92 C70 54 130 86 184 58 S284 74 318 48" stroke="#c9a6ff" /></g>}
    <path d="M0 132 C50 96 96 116 140 104 S250 84 320 122 V200 H0z" fill={p.hill} />
    {([[14, 116, .55], [288, 108, .6], [262, 104, .45]] as const).map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 26 L-16 26 0 0 16 26z M0 14 L-12 14 0 -8 12 14z" fill="#3f7f74" /><path d="M-5 0 L0 -8 5 0z M-7 14 L-4 9 1 13z" fill="#fff" /></g>)}
    {house(44, 100, .92, 0)}{house(196, 92, 1.04, 1)}{house(254, 112, .86, 2)}
    <path d="M0 158 C60 136 110 154 164 148 S270 142 320 156 V200 H0z" fill="#fff" /><path d="M0 178 C80 160 150 182 320 170 V200 H0z" fill="#e6f0fb" />
    <g transform="translate(142 154)">{level >= 1 && <ellipse cy="-34" rx="46" ry="56" fill="#ffe08a" opacity=".22" className="tw" />}
      <rect x="-5" y="-8" width="10" height="14" fill="#7a4a30" />{([[34, 0, 30], [28, -22, 26], [20, -42, 22]] as const).map(([w, y, h], i) => <path key={i} d={`M${-w} ${y} Q0 ${y + 9} ${w} ${y} L0 ${y - h}z`} fill={['#23724f', '#2b8459', '#359764'][i]} />)}
      {level >= 1 && [[-20, -4], [-6, -8], [9, -3], [22, -5], [-14, -25], [2, -28], [15, -24], [-8, -46], [7, -47]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.9" fill={LIGHTS[i % 4]} className="tw" style={{ animationDelay: `${i * -.37}s` }} />)}
      <path transform={`translate(0 -67) scale(${level >= 5 ? 1.5 : 1})`} d="M0 -9 L2.6 -2.8 9 -2.6 4 1.6 5.8 8 0 4.2 -5.8 8 -4 1.6 -9 -2.6 -2.6 -2.8z" fill={level >= 1 ? '#ffd25e' : '#c8bfa8'} /></g>
    {level >= 4 && <g>{([[112, 168, 13, '#e8394f', '#ffe08a'], [128, 172, 10, '#4b9bf0', '#fff'], [162, 170, 12, '#35a06a', '#ffe08a'], [178, 173, 9, '#a865e8', '#fff']] as [number, number, number, string, string][]).map(([x, y, s, c, r]) => <g key={x} transform={`translate(${x} ${y}) scale(${s / 12})`}><rect x="-9" y="-9" width="18" height="16" rx="2" fill={c} /><path d="M0 -9 V7 M-9 -2 H9" stroke={r} strokeWidth="3" /><path d="M0 -9 C-9 -19 -10 -7 0 -9 C10 -7 9 -19 0 -9z" fill="none" stroke={r} strokeWidth="2.4" /></g>)}
      <path d="M66 98 Q104 126 142 88 M142 88 Q176 122 220 90" fill="none" stroke="#5a3a20" strokeWidth="1.4" />{[[78, 105], [92, 110], [106, 111], [120, 105], [156, 98], [172, 105], [188, 105], [204, 99]].map(([x, y], i) => <circle key={x} cx={x} cy={y! + 2} r="3.2" fill={LIGHTS[i % 4]} className="tw" style={{ animationDelay: `${i * -.3}s` }} />)}</g>}
    <g transform="translate(18 146)" className={level >= 3 ? 'hopper' : undefined} opacity={level >= 3 ? 1 : .85}>
      <circle cx="14" cy="26" r="14" fill="#fff" stroke="#cfe0f2" /><circle cx="14" cy="6" r="10" fill="#fff" stroke="#cfe0f2" />
      {level >= 3 ? <><circle cx="10.5" cy="4" r="1.6" fill="#3b2a3e" /><circle cx="17.5" cy="4" r="1.6" fill="#3b2a3e" /><path d="M14 6 l9 2.4 -9 1.6z" fill="#f2882e" /><path d="M9 10 Q14 14.5 19 10" stroke="#3b2a3e" strokeWidth="1.4" fill="none" strokeLinecap="round" /><path d="M5 14 Q14 19 23 14 L22 18 Q14 22 6 18z" fill={p.scarf} /><rect x="7" y="-15" width="14" height="12" rx="1.5" fill="#3b2a4e" /><rect x="3.5" y="-5" width="21" height="3" rx="1.5" fill="#3b2a4e" /><path d="M27 20 L39 9 M37 11 l1 -6 M38 10 l6 -1" stroke="#7a4a30" strokeWidth="2.4" strokeLinecap="round" /></> : <path d="M9.5 5 h3 M16 5 h3" stroke="#8a93b8" strokeWidth="1.4" />}</g>
    {lead && <g transform="translate(142 34)"><circle r="26" fill="#ffe08a" opacity=".45" className="tw" /><g className="float"><path d="M-22 12 L-26 -9 -12 0 0 -16 12 0 26 -9 22 12z" fill="#ffd25e" stroke="#b8741a" strokeWidth="2" strokeLinejoin="round" /><circle cy="4" r="3.6" fill="#e8394f" /><circle cx="-12" cy="6" r="2.4" fill="#59b0ee" /><circle cx="12" cy="6" r="2.4" fill="#59b0ee" /></g></g>}
  </svg>;
}

export const Fireworks = () => <svg className="fireworks" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{[[80, 90, '#ffd25e'], [310, 70, '#ff8fb0'], [200, 130, '#7cd0ff'], [60, 220, '#c9a6ff'], [340, 210, '#9be58f'], [230, 50, '#fff0a8']].map(([x, y, c], k) => <g key={k} transform={`translate(${x} ${y})`}><g className="boom" style={{ animationDelay: `${k * .55}s` }}>{Array.from({ length: 14 }, (_, i) => <g key={i} transform={`rotate(${i * 360 / 14})`}><path d="M0 -18 V-44" stroke={c as string} strokeWidth="3" strokeLinecap="round" /><circle cy="-54" r="3.4" fill="#fff" /></g>)}</g></g>)}</svg>;
