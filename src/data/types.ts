/** Every user-facing string is a [Simplified Chinese, English] pair. */
export type Bi = readonly [zh: string, en: string];
export type GameId = 'sound' | 'riddle' | 'says' | 'hunt' | 'likely';
/** The online party has one game more than the local one. */
export type PartyGame = GameId | 'china';
export type AgeGroup = 'little' | 'explorer' | 'family';

export interface SoundItem { id: string; answer: Bi; art: string; hint: Bi }
export interface Riddle {
  id: string;
  level: 'easy' | 'family' | 'tricky';
  kind: 'animal' | 'object' | 'logic' | 'christmas' | 'trick' | 'visual' | 'number';
  q: Bi; a: Bi; hint: Bi;
  /** Illustration id shown with the answer. */
  art?: string;
  /** Illustration ids shown with the question, for picture puzzles. */
  show?: string[];
}
export interface Action { id: string; text: Bi; seated?: Bi }
export interface Treasure { id: string; text: Bi; tip?: Bi }
export interface Likely { id: string; q: Bi }
