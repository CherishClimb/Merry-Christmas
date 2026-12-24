import { memo } from 'react';
import { ART } from './Pictures';

export type SceneId = 'village' | 'cottage' | 'tower' | 'library' | 'forest' | 'workshop' | 'living' | 'castle' | 'stage';
/** Full-screen painting, anchored to the ground so houses and floors line up on every screen shape. */
export const Scene = memo(({ id }: { id: SceneId }) => <img className="scene" src={`${ART}scene-${id}.webp`} alt="" draggable={false} />);
