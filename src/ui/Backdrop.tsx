import { memo } from 'react';
import type { PartyGame } from '../data/types';
import { Scene, type SceneId } from '../art/Scenes';
import { Snowfall } from './kit';

/** Online the sound game has a crystal ball instead of the bell tower. */
export const placeOnline = (g: PartyGame): SceneId => g === 'sound' ? 'village' : PLACE[g];
export const PLACE: Record<PartyGame, SceneId> = { china: 'village', sound: 'tower', riddle: 'library', says: 'forest', hunt: 'workshop', likely: 'living' };

const WARM: Partial<Record<SceneId, string>> = { village: '76%', library: '80%', cottage: '74%', workshop: '62%', living: '66%', castle: '78%', stage: '72%' };
/** Pulsing window or fire light, plus a few twinkling stars. */
const Glimmer = ({ id }: { id: SceneId }) => <>{WARM[id] && <i className="warmth" style={{ top: WARM[id] }} />}{[[12, 9], [31, 17], [55, 6], [73, 21], [90, 12], [20, 31], [84, 34], [46, 25]].map(([x, y], i) => <svg key={i} className="twinkle" viewBox="-14 -14 28 28" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * -.7}s`, transform: `scale(${.6 + (i % 3) * .25})` }}><path d="M0 -14 L2 -2 14 0 2 2 0 14 -2 2 -14 0 -2 -2z" fill="#fff6d8" /></svg>)}</>;

/** Painted scene, warm light and falling snow behind every screen. */
export const Backdrop = memo(({ scene, gold }: { scene: SceneId; gold?: boolean }) => <><div className="backdrop" key={scene}><Scene id={scene} /><Glimmer id={scene} /></div><Snowfall mode={gold ? 'gold' : ['cottage', 'library', 'workshop', 'living'].includes(scene) ? 'dust' : 'snow'} /></>);
