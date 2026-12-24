import { PICTURE_IDS } from './ids';

/** Everything in this folder is painted: vector originals (./vector) drawn by scripts/draw.mjs and painted by scripts/paint.py into public/art. */
export const ART = `${import.meta.env.BASE_URL}art/`;
const known = new Set<string>(PICTURE_IDS);
export { PICTURE_IDS };
export const hasPicture = (id?: string) => !!id && known.has(id);
/** The symbols of the question bank as small paintings: the same on every phone. */
export const Emoji = ({ e }: { e?: string }) => e ? <span className="bigemoji" aria-hidden="true"><img src={`${ART}emo-${[...e].map(c => c.codePointAt(0)!.toString(16)).join('-')}.webp`} alt="" draggable={false} /></span> : null;
export function Picture({ id, className = '', bare = false }: { id: string; className?: string; bare?: boolean }) {
  const body = <image href={`${ART}pic-${known.has(id) ? id : 'star'}.webp`} x="-6" y="-6" width="112" height="112" />;
  return bare ? <g>{body}</g> : <svg viewBox="-6 -6 112 112" className={`picture ${className}`} aria-hidden="true">{body}</svg>;
}
