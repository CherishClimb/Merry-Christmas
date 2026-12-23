/**
 * Public-domain carols, arranged here for a small music-box and piano synth.
 * Melody: "note:beats" tokens. Chords: "name:beats" tokens over the same length.
 */
export interface Song { name: string; bpm: number; beatsPerBar: 3 | 4; pickup?: number; melody: string; chords: string }

const jbA = 'E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5';
const snEnd = 'D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1 G4:1 E4:1 G4:1.5 F4:.5 D4:1 C4:6';
const otA = 'C5:.75 C5:.25 C5:1.5 D5:.5 E5:.75 E5:.25 E5:1.5 E5:.5 D5:.5 E5:.5 F5:1 B4:1 D5:1 C5:1';
const dhA = 'G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 C5:1 B4:1 C5:2';

export const SONGS: Song[] = [
  { name: 'Silent Night', bpm: 84, beatsPerBar: 3,
    melody: `G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 ${snEnd}`,
    chords: 'C:12 G:6 C:6 F:6 C:6 F:6 C:6 G:6 C:6 C:3 G:3 C:6' },
  { name: 'Jingle Bells', bpm: 132, beatsPerBar: 4,
    melody: `${jbA} E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 ${jbA} G5:1 G5:1 F5:1 D5:1 C5:4`,
    chords: 'C:16 F:4 C:4 D:4 G:4 C:16 F:4 C:4 G:4 C:4' },
  { name: 'O Tannenbaum', bpm: 92, beatsPerBar: 3, pickup: .5,
    melody: `G4:.5 ${otA} R:.5 G4:.5 ${otA} R:.5 G5:.5 G5:.5 E5:.5 A5:1.5 G5:.5 G5:.5 F5:.5 F5:1.5 F5:.5 F5:.5 D5:.5 G5:1.5 F5:.5 F5:.5 E5:.5 E5:1 R:.5 G4:.5 ${otA} R:1`,
    chords: 'R:.5 C:3 C:3 G:3 C:3 C:3 C:3 G:3 C:3 C:3 Dm:3 G:3 C:3 C:3 C:3 G:3 C:3' },
  { name: 'Deck the Halls', bpm: 126, beatsPerBar: 4,
    melody: `${dhA} ${dhA} D5:1.5 E5:.5 F5:1 D5:1 E5:1.5 F5:.5 G5:1 D5:1 E5:.5 F#5:.5 G5:1 A5:.5 B5:.5 C6:1 B5:1 A5:1 G5:2 G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 A5:.5 A5:.5 A5:.5 A5:.5 G5:1.5 F5:.5 E5:1 D5:1 C5:2`,
    chords: 'C:8 G:2 C:2 G:2 C:2 C:8 G:2 C:2 G:2 C:2 G:4 C:4 C:4 G:4 C:8 F:2 C:2 G:2 C:2' },
  { name: 'We Wish You a Merry Christmas', bpm: 138, beatsPerBar: 3, pickup: 1,
    melody: 'G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2 G4:1 C5:1 C5:1 C5:1 B4:2 B4:1 C5:1 B4:1 A4:1 G4:2 D5:1 E5:1 D5:1 C5:1 G5:1 G4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2 R:1',
    chords: 'R:1 C:3 F:3 D:3 G:3 E:3 Am:3 G:3 C:3 C:3 G:3 F:3 G:3 C:3 C:3 G:3 C:3' },
];
const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const freq = (n: string) => { const m = /^([A-G])(#?)(\d)$/.exec(n)!; return 440 * 2 ** ((SEMI[m[1]!]! + (m[2] ? 1 : 0) + (Number(m[3]) - 4) * 12 - 9) / 12); };
export const parse = (s: string) => s.trim().split(/\s+/).map(t => { const [n, b] = t.split(':'); return { n: n!, b: Number(b) }; });
/** Root-position triad, as semitone offsets from C4. */
export const chord = (n: string) => { const r = SEMI[n[0]!]!; const minor = n.endsWith('m'); return [r, r + (minor ? 3 : 4), r + 7]; };
