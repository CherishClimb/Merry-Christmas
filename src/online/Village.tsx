import { createContext, useContext, useId } from 'react';
import { Picture } from '../art/Pictures';
import { VILLAGES, type Team } from './logic';

export const TEAM: Record<Team, { art: string }> = { snow: { art: 'snowflake' }, star: { art: 'cookie' } };
/** The names the two families gave their villages, the same on every screen. */
export const Names = createContext<Record<Team, string>>(VILLAGES);
export const useNames = () => useContext(Names);
export const VName = ({ team }: { team: Team }) => <span className="vname">{useNames()[team]}</span>;
const PAINTED = `${import.meta.env.BASE_URL}art/village-`;

/** A painted Christmas village that grows more festive from level 0 to 5. */
export function Village({ team, level, lead, className = '' }: { team: Team; level: number; lead?: boolean; className?: string }) {
  return <svg viewBox="0 0 320 200" className={`village ${className}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <image href={`${PAINTED}${team}-${Math.max(0, Math.min(5, level))}.webp`} width="320" height="200" />
    {level >= 2 && <g className="fairylights">{[[62, 60], [118, 42], [205, 54], [262, 70], [160, 92], [92, 128], [232, 132]].slice(0, level + 2).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.8" fill="#ffe9a8" className="tw" style={{ animationDelay: `${i * -.5}s` }} />)}</g>}
    {lead && <g transform="translate(142 34)"><circle r="26" fill="#ffe08a" opacity=".45" className="tw" /><g className="float"><path d="M-22 12 L-26 -9 -12 0 0 -16 12 0 26 -9 22 12z" fill="#e9bd5b" stroke="#8a5a22" strokeWidth="1.6" strokeLinejoin="round" /><circle cy="4" r="3.4" fill="#a3313f" /><circle cx="-12" cy="6" r="2.2" fill="#4f7fa8" /><circle cx="12" cy="6" r="2.2" fill="#4f7fa8" /></g></g>}
  </svg>;
}

export const Fireworks = () => <svg className="fireworks" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{[[80, 90, '#ffd25e'], [310, 70, '#ff8fb0'], [200, 130, '#7cd0ff'], [60, 220, '#c9a6ff'], [340, 210, '#9be58f'], [230, 50, '#fff0a8']].map(([x, y, c], k) => <g key={k} transform={`translate(${x} ${y})`}><g className="boom" style={{ animationDelay: `${k * .55}s` }}>{Array.from({ length: 14 }, (_, i) => <g key={i} transform={`rotate(${i * 360 / 14})`}><path d="M0 -18 V-44" stroke={c as string} strokeWidth="3" strokeLinecap="round" /><circle cy="-54" r="3.4" fill="#fff" /></g>)}</g></g>)}</svg>;
