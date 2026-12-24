import { ART } from './Pictures';

export type Mood = 'waiting' | 'excited' | 'curious' | 'thinking' | 'surprised' | 'celebrating' | 'laughing' | 'sleepy';
/** The unicorn from the story pictures: flying with the girl, or a portrait in a Christmas wreath. */
const POSE: Record<Mood, 'fly' | 'glide' | 'near' | 'rest'> = { excited: 'fly', celebrating: 'fly', laughing: 'glide', waiting: 'near', curious: 'near', surprised: 'near', thinking: 'rest', sleepy: 'rest' };
export const unicornFile = (mood: Mood) => `${ART}uni-${POSE[mood]}.webp`;
export function Unicorn({ mood }: { mood: Mood }) {
  const pose = POSE[mood];
  return <span className={`unicorn u-${pose}`} role="img" aria-label="独角兽 Unicorn"><img src={unicornFile(mood)} alt="" draggable={false} /><i className="magic" aria-hidden="true">{[[90, 22], [78, 6], [97, 40], [64, 14]].map(([x, y], i) => <svg key={i} viewBox="-10 -10 20 20" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * -.9}s` }}><path d="M0 -10 L1.5 -1.5 10 0 1.5 1.5 0 10 -1.5 1.5 -10 0 -1.5 -1.5z" fill="#ffe9a8" /></svg>)}</i></span>;
}
