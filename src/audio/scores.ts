/** [음 이름 또는 쉼표(null), 박자] */
type Note = [string | null, number];
type Chord = 'C' | 'F' | 'G';

export type Score = { bpm: number; beatsPerBar: number; melody: Note[]; chords: Chord[]; sleigh: boolean };

/** 화음별 [베이스, 가운데, 위] */
export const CHORDS: Record<Chord, [string, string, string]> = {
  C: ['C3', 'E3', 'G3'],
  F: ['F2', 'A3', 'C4'],
  G: ['G2', 'B3', 'D4'],
};

// 1857년 곡
const jingleOpening: Note[] = [
  ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2],
  ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
  ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
];

export const jingleBells: Score = {
  bpm: 112,
  beatsPerBar: 4,
  sleigh: true,
  melody: [
    ...jingleOpening, ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
    ...jingleOpening, ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 4],
  ],
  chords: ['C', 'C', 'C', 'C', 'F', 'C', 'G', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G', 'C'],
};

// 1818년 곡
const silentPhrase: Note[] = [['G4', 1.5], ['A4', 0.5], ['G4', 1], ['E4', 3]];
const silentRise: Note[] = [['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', 0.5], ['A4', 1], ...silentPhrase];

export const silentNight: Score = {
  bpm: 84,
  beatsPerBar: 3,
  sleigh: false,
  melody: [
    ...silentPhrase, ...silentPhrase,
    ['D5', 2], ['D5', 1], ['B4', 3], ['C5', 2], ['C5', 1], ['G4', 3],
    ...silentRise, ...silentRise,
    ['D5', 2], ['D5', 1], ['F5', 1.5], ['D5', 0.5], ['B4', 1], ['C5', 3], ['E5', 3],
    ['C5', 1], ['G4', 1], ['E4', 1], ['G4', 1.5], ['F4', 0.5], ['D4', 1], ['C4', 3], [null, 3],
  ],
  chords: ['C', 'C', 'C', 'C', 'G', 'G', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C', 'G', 'G', 'C', 'C', 'C', 'G', 'C', 'C'],
};

export const PLAYLIST = [jingleBells, jingleBells, silentNight];
