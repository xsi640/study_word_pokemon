import type { MapId } from '../types';

export type MusicTrackId = 'title' | 'town' | 'route' | 'forest' | 'cave' | 'indoor' | 'gym' | 'battle';

export type LeadTimbre = 'synth' | 'bell' | 'flute' | 'pluck';
export type BassStyle = 'round' | 'drive' | 'sub';
export type ArpMode = 'up' | 'updown' | 'pulse' | 'none';

export interface TrackDefinition {
  bpm: number;
  leadTimbre: LeadTimbre;
  bassStyle: BassStyle;
  arpMode: ArpMode;
  arpRate: number;
  arpGain: number;
  keysSteps: number[];
  padGain: number;
  keysGain: number;
  leadGain: number;
  bassGain: number;
  drumGain: number;
  reverb: number;
  delay: number;
  pump: number;
  bars: {
    lead: string[];
    pad: string[];
    bass: string[];
    drums: string[];
  };
}

export const TITLE_TRACK: TrackDefinition = {
  bpm: 88,
  leadTimbre: 'bell',
  bassStyle: 'round',
  arpMode: 'updown',
  arpRate: 2,
  arpGain: 0.52,
  keysSteps: [0, 10],
  padGain: 1,
  keysGain: 0.86,
  leadGain: 1,
  bassGain: 0.86,
  drumGain: 0.82,
  reverb: 0.34,
  delay: 0.2,
  pump: 0.14,
  bars: {
    lead: [
      'E5 ~ ~ G5 ~ ~ B5 ~ A5 ~ G5 ~ E5 ~ D5 ~',
      'C5 ~ ~ E5 ~ ~ G5 ~ E5 ~ D5 ~ C5 ~ - -',
      'A4 ~ ~ C5 ~ ~ E5 ~ D5 ~ C5 ~ A4 ~ - -',
      'B4 ~ ~ D5 ~ ~ G5 ~ F5 ~ E5 ~ D5 ~ - -',
      'E5 ~ ~ G5 ~ ~ B5 ~ C6 ~ B5 ~ G5 ~ E5 ~',
      'A5 ~ ~ G5 ~ ~ E5 ~ D5 ~ C5 ~ D5 ~ E5 ~',
      'F5 ~ ~ E5 ~ ~ C5 ~ D5 ~ E5 ~ D5 ~ C5 ~',
      'B4 ~ ~ D5 ~ ~ G5 ~ E5 ~ D5 ~ C5 ~ - -'
    ],
    pad: [
      'C4+E4+G4+B4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'A3+C4+E4+G4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'G3+B3+D4+E4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'C4+E4+G4+B4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'A3+C4+E4+G4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'G3+B3+D4+E4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'
    ],
    bass: [
      'C2 ~ - - C2 ~ - - G2 ~ - - C2 ~ - -',
      'A1 ~ - - A1 ~ - - E2 ~ - - A1 ~ - -',
      'F2 ~ - - F2 ~ - - C3 ~ - - F2 ~ - -',
      'G2 ~ - - G2 ~ - - D2 ~ - - G2 ~ - -',
      'C2 ~ - - C2 ~ - - G2 ~ - - C2 ~ - -',
      'A1 ~ - - A1 ~ - - E2 ~ - - A1 ~ - -',
      'F2 ~ - - F2 ~ - - C3 ~ - - F2 ~ - -',
      'G2 ~ - - G2 ~ - - D2 ~ - - G2 ~ ~ -'
    ],
    drums: [
      'K - - H S - - H - K H - S - H -',
      'K - H - S - H - - K H - S - H R',
      'K - - H S - - H - K H - S - H -',
      'K - H - S - H - - K H - S - H O',
      'Y - H - S - H - - K H - S - H -',
      'K - H - S - H - - K H - S - H R',
      'K - - H S - - H - K H - S - H -',
      'K - H - S - H - - K H - S - H O'
    ]
  }
};

const TOWN_TRACK: TrackDefinition = {
  bpm: 112,
  leadTimbre: 'pluck',
  bassStyle: 'round',
  arpMode: 'up',
  arpRate: 2,
  arpGain: 0.54,
  keysSteps: [0, 6, 10, 14],
  padGain: 0.84,
  keysGain: 0.9,
  leadGain: 1,
  bassGain: 0.94,
  drumGain: 0.94,
  reverb: 0.25,
  delay: 0.15,
  pump: 0.26,
  bars: {
    lead: [
      'G5 - E5 G5 - C6 - B5 A5 - G5 E5 - D5 E5 -',
      'C5 - E5 G5 - A5 - G5 E5 - D5 C5 - E5 G5 -',
      'A5 - F5 A5 - C6 - B5 A5 - G5 F5 - E5 F5 -',
      'G5 - B5 D6 - E6 - D6 C6 - B5 G5 - A5 B5 -',
      'G5 - E5 G5 - B5 - C6 B5 - G5 E5 - D5 E5 -',
      'C6 - A5 C6 - B5 - A5 G5 - E5 D5 - E5 G5 -',
      'A5 - F5 A5 - C6 - E6 D6 - C6 A5 - G5 A5 -',
      'G5 - B5 D6 - C6 - B5 A5 - G5 D5 - E5 D5 -'
    ],
    pad: [
      'C4+E4+G4+B4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'A3+C4+E4+G4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4+E4+G4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'G3+B3+D4+E4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'E3+G3+B3+D4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'A3+C4+E4+G4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'G3+C4+D4+F4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'
    ],
    bass: [
      'C2 ~ C3 ~ C2 ~ G2 ~ C2 ~ C3 ~ F2 ~ G2 ~',
      'A1 ~ A2 ~ A1 ~ E2 ~ A1 ~ A2 ~ G2 ~ E2 ~',
      'F2 ~ F3 ~ F2 ~ C3 ~ F2 ~ F3 ~ A2 ~ C3 ~',
      'G2 ~ G3 ~ G2 ~ D3 ~ G2 ~ G3 ~ A2 ~ B2 ~',
      'E2 ~ E3 ~ E2 ~ B2 ~ E2 ~ E3 ~ D3 ~ B2 ~',
      'A1 ~ A2 ~ A1 ~ E2 ~ A1 ~ A2 ~ G2 ~ A2 ~',
      'F2 ~ F3 ~ F2 ~ C3 ~ F2 ~ F3 ~ A2 ~ C3 ~',
      'G2 ~ G3 ~ G2 ~ D3 ~ G2 ~ B2 ~ D3 ~ G2 ~'
    ],
    drums: [
      'K - H - C - H - K - H K C - H O',
      'K - H - C - H - K - H K C - H -',
      'K - H - C - H - K - H K C - H O',
      'K - H - C - H - K - H K C - H Q',
      'Y - H - C - H - K - H K C - H O',
      'K - H - C - H - K - H K C - H -',
      'K - H - C - H - K - H K C - H O',
      'K - H - C - H - K - H K C - H O'
    ]
  }
};

const ROUTE_TRACK: TrackDefinition = {
  bpm: 124,
  leadTimbre: 'synth',
  bassStyle: 'drive',
  arpMode: 'updown',
  arpRate: 2,
  arpGain: 0.48,
  keysSteps: [2, 10],
  padGain: 0.8,
  keysGain: 0.74,
  leadGain: 0.96,
  bassGain: 0.9,
  drumGain: 0.96,
  reverb: 0.22,
  delay: 0.19,
  pump: 0.3,
  bars: {
    lead: [
      'G4 - B4 D5 - G5 - F#5 E5 - D5 B4 - A4 B4 -',
      'A4 - D5 F#5 - A5 - G5 F#5 - E5 D5 - A4 D5 -',
      'E5 - G5 B5 - A5 - G5 E5 - D5 B4 - G4 B4 -',
      'C5 - E5 G5 - B5 - A5 G5 - E5 D5 - C5 E5 -',
      'G5 - B5 D6 - C6 - B5 A5 - G5 D5 - B4 D5 -',
      'A5 - F#5 A5 - D6 - C6 B5 - A5 F#5 - D5 E5 -',
      'E5 - G5 C6 - B5 - A5 G5 - E5 C5 - D5 E5 -',
      'D5 - F#5 A5 - C6 - B5 A5 - F#5 D5 - E5 F#5 -'
    ],
    pad: [
      'G3+B3+D4+F#4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'F#3+A3+D4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'E3+G3+B3+D4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'C3+E3+G3+B3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'G3+B3+D4+F#4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'D3+F#3+A3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'C3+E3+G3+B3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'D3+F#3+A3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'
    ],
    bass: [
      'G2 ~ G2 ~ G2 ~ G3 ~ G2 ~ G2 ~ D3 ~ E3 ~',
      'D2 ~ D2 ~ D2 ~ D3 ~ D2 ~ D2 ~ A2 ~ B2 ~',
      'E2 ~ E2 ~ E2 ~ E3 ~ E2 ~ E2 ~ D3 ~ B2 ~',
      'C2 ~ C2 ~ C2 ~ C3 ~ C2 ~ C2 ~ G2 ~ C3 ~',
      'G2 ~ G2 ~ G2 ~ G3 ~ G2 ~ G2 ~ D3 ~ E3 ~',
      'D2 ~ D2 ~ D2 ~ D3 ~ D2 ~ D2 ~ A2 ~ B2 ~',
      'C2 ~ C2 ~ C2 ~ C3 ~ C2 ~ C2 ~ G2 ~ C3 ~',
      'D2 ~ D2 ~ D2 ~ D3 ~ D2 ~ C3 ~ D3 ~ F#3 ~'
    ],
    drums: [
      'K - H - S - H K K - H - S - H -',
      'K - H - S - H - K - H K S - H R',
      'K - H - S - H K K - H - S - H -',
      'K - H - S - H - K - H K S - H O',
      'Y - H - S - H K K - H - S - H -',
      'K - H - S - H - K - H K S - H R',
      'K - H - S - H K K - H - S - H -',
      'K - H - S - H - K - H K S - Q O'
    ]
  }
};

const FOREST_TRACK: TrackDefinition = {
  bpm: 102,
  leadTimbre: 'flute',
  bassStyle: 'sub',
  arpMode: 'updown',
  arpRate: 2,
  arpGain: 0.5,
  keysSteps: [0, 8],
  padGain: 1,
  keysGain: 0.64,
  leadGain: 0.94,
  bassGain: 0.86,
  drumGain: 0.74,
  reverb: 0.38,
  delay: 0.2,
  pump: 0.1,
  bars: {
    lead: [
      'A4 ~ C5 - E5 ~ D5 C5 B4 - A4 ~ E4 - - -',
      'F4 ~ A4 - C5 ~ B4 A4 G4 - F4 ~ C4 - - -',
      'E4 ~ G4 - B4 ~ A4 G4 E4 - D4 ~ C4 - - -',
      'D5 ~ B4 - G4 ~ A4 B4 D5 - E5 ~ D5 - - -',
      'A4 ~ C5 - E5 ~ G5 E5 D5 - C5 ~ B4 - A4 -',
      'A4 ~ C5 - F5 ~ E5 C5 A4 - C5 ~ A4 - - -',
      'D5 ~ C5 - A4 ~ C5 D5 E5 - D5 ~ C5 - A4 -',
      'E5 ~ D5 - B4 ~ G4 A4 B4 - D5 ~ E5 - - -'
    ],
    pad: [
      'A3+C4+E4+G4+B4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'C3+E3+G3+B3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'G3+B3+D4+E4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'A3+C4+E4+G4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'D3+F3+A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'E3+G3+B3+D4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'
    ],
    bass: [
      'A1 ~ - - A1 ~ - - E2 ~ - - A1 ~ - -',
      'F2 ~ - - F2 ~ - - C3 ~ - - F2 ~ - -',
      'C2 ~ - - C2 ~ - - G2 ~ - - C2 ~ - -',
      'G2 ~ - - G2 ~ - - D3 ~ - - G2 ~ - -',
      'A1 ~ - - A1 ~ - - E2 ~ - - A1 ~ - -',
      'F2 ~ - - F2 ~ - - C3 ~ - - F2 ~ - -',
      'D2 ~ - - D2 ~ - - A2 ~ - - D2 ~ - -',
      'E2 ~ - - E2 ~ - - B2 ~ - - E2 ~ - -'
    ],
    drums: [
      'K - - R - H - - - - K - R - H -',
      'K - - R - H - - K - - R - H - X',
      'K - - R - H - - - - K - R - H -',
      'K - - R - H - - K - - R - H - O',
      'Y - - R - H - - - - K - R - H -',
      'K - - R - H - - K - - R - H - X',
      'K - - R - H - - - - K - R - H -',
      'K - - R - H - - K - - R - H - O'
    ]
  }
};

const CAVE_TRACK: TrackDefinition = {
  bpm: 84,
  leadTimbre: 'bell',
  bassStyle: 'sub',
  arpMode: 'pulse',
  arpRate: 4,
  arpGain: 0.42,
  keysSteps: [0, 8],
  padGain: 1.05,
  keysGain: 0.52,
  leadGain: 0.96,
  bassGain: 0.94,
  drumGain: 0.84,
  reverb: 0.44,
  delay: 0.3,
  pump: 0.18,
  bars: {
    lead: [
      'D5 ~ ~ F5 ~ ~ A5 ~ ~ G5 ~ F5 ~ E5 ~ -',
      'D5 ~ ~ F5 ~ ~ A5 ~ ~ C6 ~ A5 ~ F5 ~ -',
      'Bb5 ~ ~ A5 ~ ~ G5 ~ ~ F5 ~ D5 ~ F5 ~ -',
      'A5 ~ ~ G5 ~ ~ E5 ~ ~ D5 ~ ~ E5 ~ - -',
      'D5 ~ ~ F5 ~ ~ A5 ~ ~ C6 ~ D6 ~ C6 ~ A5',
      'Bb5 ~ ~ A5 ~ ~ F5 ~ ~ D5 ~ F5 ~ A5 ~ -',
      'G5 ~ ~ Bb5 ~ ~ A5 ~ ~ G5 ~ F5 ~ D5 ~ -',
      'E5 ~ ~ C#5 ~ ~ A4 ~ ~ C#5 ~ E5 ~ G5 ~ -'
    ],
    pad: [
      'D3+F3+A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'Bb2+D3+F3+A3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'G2+Bb2+D3+F3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'A2+C#3+E3+G3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'D3+F3+A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'Bb2+D3+F3+A3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'G2+Bb2+D3+F3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'A2+C#3+E3+G3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'
    ],
    bass: [
      'D2 ~ ~ ~ D2 ~ ~ ~ D2 ~ ~ ~ A1 ~ ~ ~',
      'Bb1 ~ ~ ~ Bb1 ~ ~ ~ Bb1 ~ ~ ~ F2 ~ ~ ~',
      'G1 ~ ~ ~ G1 ~ ~ ~ G1 ~ ~ ~ D2 ~ ~ ~',
      'A1 ~ ~ ~ A1 ~ ~ ~ E2 ~ ~ ~ A1 ~ ~ ~',
      'D2 ~ ~ ~ D2 ~ ~ ~ D2 ~ ~ ~ A1 ~ ~ ~',
      'Bb1 ~ ~ ~ Bb1 ~ ~ ~ Bb1 ~ ~ ~ F2 ~ ~ ~',
      'G1 ~ ~ ~ G1 ~ ~ ~ G1 ~ ~ ~ D2 ~ ~ ~',
      'A1 ~ ~ ~ A1 ~ ~ ~ E2 ~ ~ ~ A1 ~ ~ F2'
    ],
    drums: [
      'K - - H - - - - S - - H - - Q -',
      'K - - H - - - - S - - H - - H -',
      'K - - H - - - - S - - H - - Q -',
      'K - - H - - K - S - - H - - H O',
      'Y - - H - - - - S - - H - - Q -',
      'K - - H - - - - S - - H - - H -',
      'K - - H - - - - S - - H - - Q -',
      'K - - H - - K - S - - H - - H O'
    ]
  }
};

const INDOOR_TRACK: TrackDefinition = {
  bpm: 96,
  leadTimbre: 'bell',
  bassStyle: 'round',
  arpMode: 'up',
  arpRate: 2,
  arpGain: 0.44,
  keysSteps: [0, 6, 10],
  padGain: 0.86,
  keysGain: 1.02,
  leadGain: 0.9,
  bassGain: 0.86,
  drumGain: 0.8,
  reverb: 0.3,
  delay: 0.15,
  pump: 0.12,
  bars: {
    lead: [
      'F5 ~ A5 - C6 ~ A5 G5 F5 - E5 ~ C5 - - -',
      'D5 ~ F5 - A5 ~ G5 F5 E5 - D5 ~ C5 - - -',
      'D5 ~ F5 - Bb5 ~ A5 G5 F5 - D5 ~ F5 - - -',
      'E5 ~ G5 - C6 ~ B5 A5 G5 - E5 ~ D5 - - -',
      'A5 ~ C6 - A5 ~ G5 F5 C5 - F5 ~ A5 - - -',
      'E5 ~ G5 - E5 ~ D5 C5 A4 - C5 ~ E5 - - -',
      'F5 ~ A5 - Bb5 ~ A5 G5 F5 - D5 ~ F5 - - -',
      'G5 ~ E5 - D5 ~ C5 D5 E5 - G5 ~ C5 - - -'
    ],
    pad: [
      'F3+A3+C4+E4+G4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'D3+F3+A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'Bb2+D3+F3+A3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'C3+E3+G3+A3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4+E4+G4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'A2+C3+E3+G3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'Bb2+D3+F3+A3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'C3+E3+G3+Bb3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'
    ],
    bass: [
      'F2 ~ - - F2 ~ - - C3 ~ - - F2 ~ - -',
      'D2 ~ - - D2 ~ - - A2 ~ - - D2 ~ - -',
      'Bb1 ~ - - Bb1 ~ - - F2 ~ - - Bb1 ~ - -',
      'C2 ~ - - C2 ~ - - G2 ~ - - C2 ~ - -',
      'F2 ~ - - F2 ~ - - C3 ~ - - F2 ~ - -',
      'A1 ~ - - A1 ~ - - E2 ~ - - A1 ~ - -',
      'Bb1 ~ - - Bb1 ~ - - F2 ~ - - Bb1 ~ - -',
      'C2 ~ - - C2 ~ - - G2 ~ - - C2 ~ ~ -'
    ],
    drums: [
      'K - - H S - H - - K - - S - H -',
      'K - H - S - - H K - H - S - R -',
      'K - - H S - H - - K - - S - H -',
      'K - H - S - - H K - H - S - O -',
      'Y - - H S - H - - K - - S - H -',
      'K - H - S - - H K - H - S - R -',
      'K - - H S - H - - K - - S - H -',
      'K - H - S - - H K - H - S - Q O'
    ]
  }
};

const GYM_TRACK: TrackDefinition = {
  bpm: 148,
  leadTimbre: 'synth',
  bassStyle: 'drive',
  arpMode: 'pulse',
  arpRate: 1,
  arpGain: 0.42,
  keysSteps: [0, 4, 8, 12],
  padGain: 0.8,
  keysGain: 0.72,
  leadGain: 1,
  bassGain: 0.96,
  drumGain: 1.02,
  reverb: 0.18,
  delay: 0.14,
  pump: 0.36,
  bars: {
    lead: [
      'E5 - B4 E5 - G5 - F#5 E5 - B4 D5 - B4 - -',
      'C5 - E5 G5 - C6 - B5 G5 - E5 G5 - E5 - -',
      'D5 - G5 B5 - A5 - G5 D5 - B4 D5 - G5 - -',
      'F#5 - A5 D6 - C6 - B5 A5 - F#5 A5 - D6 - -',
      'E6 - D6 B5 - G5 - B5 E6 - D6 B5 - G5 E5 -',
      'C6 - B5 G5 - E5 - G5 C6 - B5 G5 - E5 C5 -',
      'A5 - C6 E6 - D6 - C6 B5 - A5 E5 - A5 B5 -',
      'B5 - D#6 F#6 - E6 - D#6 B5 - A5 F#5 - D#5 B4 -'
    ],
    pad: [
      'E3+G3+B3+D4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'C3+E3+G3+B3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'G3+B3+D4+F#4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'D3+F#3+A3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'E3+G3+B3+D4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'C3+E3+G3+B3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'A2+C3+E3+G3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'B2+D#3+F#3+A3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'
    ],
    bass: [
      'E2 ~ E2 ~ E2 ~ E3 ~ E2 ~ E2 ~ D3 ~ B2 ~',
      'C2 ~ C2 ~ C2 ~ C3 ~ C2 ~ C2 ~ B2 ~ G2 ~',
      'G2 ~ G2 ~ G2 ~ G3 ~ G2 ~ G2 ~ F#2 ~ D3 ~',
      'D2 ~ D2 ~ D2 ~ D3 ~ D2 ~ D2 ~ C3 ~ A2 ~',
      'E2 ~ E2 ~ E2 ~ E3 ~ E2 ~ E2 ~ D3 ~ B2 ~',
      'C2 ~ C2 ~ C2 ~ C3 ~ C2 ~ C2 ~ B2 ~ G2 ~',
      'A1 ~ A1 ~ A1 ~ A2 ~ A1 ~ A1 ~ G2 ~ E2 ~',
      'B1 ~ B1 ~ B1 ~ B2 ~ B1 ~ B1 ~ A2 ~ F#2 ~'
    ],
    drums: [
      'K - H K S - H - K - H K S - H O',
      'K - H K S - H - K - H K S - Q O',
      'K - H K S - H - K - H K S - H O',
      'K - H K S - H K K - H K S - H -',
      'Y - H K S - H - K - H K S - H O',
      'K - H K S - H - K - H K S - Q O',
      'K - H K S - H - K - H K S - H O',
      'K - H K S - H K K - H K S - Q O'
    ]
  }
};

const BATTLE_TRACK: TrackDefinition = {
  bpm: 158,
  leadTimbre: 'synth',
  bassStyle: 'drive',
  arpMode: 'updown',
  arpRate: 1,
  arpGain: 0.44,
  keysSteps: [0, 4, 8, 12],
  padGain: 0.78,
  keysGain: 0.68,
  leadGain: 1,
  bassGain: 1,
  drumGain: 1.04,
  reverb: 0.2,
  delay: 0.17,
  pump: 0.4,
  bars: {
    lead: [
      'A4 - E5 A5 - G5 - E5 D5 - C5 E5 - D5 - C5',
      'C5 - E5 G5 - A5 - G5 F5 - E5 D5 - C5 - A4',
      'G4 - C5 E5 - G5 - E5 D5 - C5 E5 - G5 - C6',
      'B5 - A5 G5 - D5 - B4 D5 - G5 B5 - A5 - G5',
      'A5 - E5 A5 - C6 - B5 A5 - G5 E5 - D5 - E5',
      'F5 - C5 F5 - A5 - G5 F5 - E5 D5 - C5 - A4',
      'D5 - F5 A5 - D6 - C6 A5 - G5 F5 - E5 - D5',
      'E5 - G#5 B5 - E6 - D6 B5 - A5 G#5 - E5 - B4'
    ],
    pad: [
      'A3+C4+E4+G4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'C3+E3+G3+B3 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'G3+B3+D4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'A3+C4+E4+G4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'D3+F3+A3+C4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~',
      'E3+G#3+B3+D4 ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~'
    ],
    bass: [
      'A1 ~ A1 ~ A1 ~ A2 ~ A1 ~ A1 ~ E2 ~ G2 ~',
      'F1 ~ F1 ~ F1 ~ F2 ~ F1 ~ F1 ~ C2 ~ F2 ~',
      'C2 ~ C2 ~ C2 ~ C3 ~ C2 ~ C2 ~ G2 ~ C3 ~',
      'G1 ~ G1 ~ G1 ~ G2 ~ G1 ~ G1 ~ D2 ~ G2 ~',
      'A1 ~ A1 ~ A1 ~ A2 ~ A1 ~ A1 ~ E2 ~ G2 ~',
      'F1 ~ F1 ~ F1 ~ F2 ~ F1 ~ F1 ~ C2 ~ F2 ~',
      'D2 ~ D2 ~ D2 ~ D3 ~ D2 ~ D2 ~ A2 ~ D3 ~',
      'E2 ~ E2 ~ E2 ~ E3 ~ E2 ~ E2 ~ B2 ~ E3 ~'
    ],
    drums: [
      'K - H K S - H - K - H K S - H O',
      'K - H K S - H K K - H K S - Q O',
      'K - H K S - H - K - H K S - H O',
      'K - H K S - H K K - H K S - H -',
      'Y - H K S - H - K - H K S - H O',
      'K - H K S - H K K - H K S - Q O',
      'K - H K S - H - K - H K S - H O',
      'K - H K S - H K K - H K S - Q O'
    ]
  }
};

export const TRACKS: Record<MusicTrackId, TrackDefinition> = {
  title: TITLE_TRACK,
  town: TOWN_TRACK,
  route: ROUTE_TRACK,
  forest: FOREST_TRACK,
  cave: CAVE_TRACK,
  indoor: INDOOR_TRACK,
  gym: GYM_TRACK,
  battle: BATTLE_TRACK
};

const MAP_MUSIC: Record<MapId, MusicTrackId> = {
  pallet: 'town',
  centerPallet: 'indoor',
  martPallet: 'indoor',
  lab: 'indoor',
  route1: 'route',
  'route1-meadow': 'route',
  'route1-grove': 'route',
  'route1-hill': 'route',
  'route1-north': 'route',
  viridian: 'town',
  centerViridian: 'indoor',
  martViridian: 'indoor',
  route2: 'route',
  'route2-grove': 'route',
  forest: 'forest',
  'forest-deep': 'forest',
  'forest-north': 'forest',
  cave: 'cave',
  'cave-depths-1': 'cave',
  'cave-depths-2': 'cave',
  'cave-core': 'cave',
  pewter: 'town',
  centerPewter: 'indoor',
  martPewter: 'indoor',
  gym: 'gym',
  'world-cerulean': 'route',
  'world-vermilion': 'route',
  'world-celadon': 'route',
  'world-fuchsia': 'route',
  'world-cinnabar': 'route',
  'world-indigo': 'route',
  'world-champion': 'route',
  'pallet-cavern': 'cave',
  'viridian-cavern': 'cave',
  'pewter-mine': 'cave',
  'world-cerulean-dungeon': 'cave',
  'world-vermilion-dungeon': 'cave',
  'world-celadon-dungeon': 'cave',
  'world-fuchsia-dungeon': 'cave',
  'world-cinnabar-dungeon': 'cave',
  'world-indigo-dungeon': 'cave',
  'world-champion-dungeon': 'cave'
};

export function musicTrackForMap(mapId: MapId): MusicTrackId {
  return MAP_MUSIC[mapId] ?? 'town';
}

export interface SequenceEvent {
  notes: string[];
  duration: number;
}

export interface ParsedTrackBars {
  steps: number;
  lead: Map<number, SequenceEvent>;
  pad: Map<number, SequenceEvent>;
  bass: Map<number, SequenceEvent>;
  drums: Map<number, string[]>;
}

const STEPS_PER_BAR = 16;
const NOTE_OFFSETS: Record<string, number> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11
};

export function noteFrequency(note: string): number | null {
  const match = /^([A-G](?:#|b)?)(-?\d)$/.exec(note);
  if (!match) return null;
  const offset = NOTE_OFFSETS[match[1]];
  if (offset === undefined) return null;
  const midi = (Number(match[2]) + 1) * 12 + offset;
  return 440 * 2 ** ((midi - 69) / 12);
}

function barTokens(bars: string[]): string[] {
  return bars.flatMap((bar) => {
    const tokens = bar.trim().split(/\s+/).filter(Boolean);
    if (tokens.length >= STEPS_PER_BAR) return tokens.slice(0, STEPS_PER_BAR);
    return [...tokens, ...Array.from({ length: STEPS_PER_BAR - tokens.length }, () => '-')];
  });
}

function parseNoteBars(bars: string[]): Map<number, SequenceEvent> {
  const events = new Map<number, SequenceEvent>();
  const tokens = barTokens(bars);
  for (let step = 0; step < tokens.length; step += 1) {
    const token = tokens[step];
    if (token === '~' || token === '-') continue;
    let duration = 1;
    while (step + duration < tokens.length && tokens[step + duration] === '~') duration += 1;
    const notes = token.split('+').filter((note) => noteFrequency(note) !== null);
    if (notes.length > 0) events.set(step, { notes, duration });
  }
  return events;
}

function parseDrumBars(bars: string[]): Map<number, string[]> {
  const drums = new Map<number, string[]>();
  const tokens = barTokens(bars);
  for (let step = 0; step < tokens.length; step += 1) {
    const token = tokens[step];
    if (token === '~' || token === '-') continue;
    const hits = token.split('').filter((hit) => /[KSCHOTRYXQ]/.test(hit));
    if (hits.length > 0) drums.set(step, hits);
  }
  return drums;
}

export function parseTrackBars(definition: TrackDefinition): ParsedTrackBars {
  const steps = definition.bars.lead.length * STEPS_PER_BAR;
  return {
    steps,
    lead: parseNoteBars(definition.bars.lead),
    pad: parseNoteBars(definition.bars.pad),
    bass: parseNoteBars(definition.bars.bass),
    drums: parseDrumBars(definition.bars.drums)
  };
}

export const STEPS_PER_BEAT = 4;
export const BAR_STEP_COUNT = STEPS_PER_BAR;
