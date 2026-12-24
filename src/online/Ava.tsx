import type { ReactNode } from 'react';
import type { Bi } from '../data/types';
import { Avatar } from '../art/Avatars';
import type { Deco, Look, Team } from './logic';

/** Hats sit on the rim of the circle, above the face. */
const HATS: Record<Deco, () => ReactNode> = {
  santa: () => <g transform="rotate(-9 50 14)"><path d="M23 15 C28 -12 52 -29 76 -21 C90 -16 97 -3 94 9 C87 -1 80 -4 73 -3 C76 3 77 9 77 15z" fill="#dc2b41" /><path d="M33 9 C39 -9 54 -19 70 -18" stroke="#f4717d" strokeWidth="4" fill="none" strokeLinecap="round" /><circle cx="94" cy="11" r="8.5" fill="#fff" stroke="#e5dcec" /><rect x="17" y="8" width="66" height="14" rx="7" fill="#fff" stroke="#e5dcec" /></g>,
  antlers: () => <><g fill="none" stroke="#8a5530" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round"><path d="M33 11 C29 -3 20 -9 13 -21 M26 -3 C18 -2 12 -4 7 -9 M22 -10 C25 -15 26 -20 26 -26" /><path d="M67 11 C71 -3 80 -9 87 -21 M74 -3 C82 -2 88 -4 93 -9 M78 -10 C75 -15 74 -20 74 -26" /></g><path d="M22 15 Q50 -5 78 15" fill="none" stroke="#d92c43" strokeWidth="5.5" strokeLinecap="round" /><circle cx="50" cy="5" r="5.5" fill="#ffd25e" stroke="#b8741a" strokeWidth="1.5" /></>,
  elf: () => <g transform="rotate(7 50 14)"><path d="M22 15 C32 1 41 -14 52 -30 C59 -14 69 1 78 15z" fill="#2f9358" /><path d="M36 8 C42 -4 47 -12 52 -22" stroke="#6cc98d" strokeWidth="4" fill="none" strokeLinecap="round" /><circle cx="52" cy="-30" r="6.5" fill="#ffd25e" stroke="#b8741a" strokeWidth="1.5" /><path d="M16 14 L25 22 34 14 43 22 52 14 61 22 70 14 79 22 85 13 C65 5 36 5 16 14z" fill="#d92c43" /></g>,
};
export const DECOS: { id: Deco | undefined; name: Bi }[] = [{ id: undefined, name: ['不戴', 'None'] }, { id: 'santa', name: ['圣诞帽', 'Santa hat'] }, { id: 'antlers', name: ['鹿角', 'Antlers'] }, { id: 'elf', name: ['精灵帽', 'Elf hat'] }];

/** Everybody's picture, everywhere online: photo or cartoon, the village's colour around it, and maybe a hat. */
export const Ava = ({ of, team, className = '' }: { of: Look; team?: Team; className?: string }) => <span className={`avatar ava ${team ? `b-${team}` : ''} ${className}`}>
  {of.photo ? <img className="avimg" src={of.photo} alt="" draggable={false} /> : <svg className="avimg" viewBox="0 0 100 100" aria-hidden="true"><Avatar bare id={of.avatar} /></svg>}
  {of.deco && <svg className="avhat" viewBox="0 0 100 100" aria-hidden="true">{HATS[of.deco]()}</svg>}</span>;
