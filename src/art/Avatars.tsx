import { AVATAR } from '../data/avatars';
import { ART } from './Pictures';

export const avatarFile = (id: string) => `${ART}av-${AVATAR[id] ? id : 'unicorn'}.webp`;
/** A painted portrait in a golden ring. `bare` returns an image that can be nested in other SVGs. */
export function Avatar({ id, className = '', bare = false }: { id: string; className?: string; bare?: boolean }) {
  const inner = <image href={avatarFile(id)} width="100" height="100" />;
  return bare ? inner : <svg viewBox="0 0 100 100" className={`avatar ${className}`} role="img" aria-label={(AVATAR[id] ?? AVATAR.unicorn!).name.join(' ')}>{inner}</svg>;
}
