import { state } from './game-state';
import type { MapId } from '../types';

export type MusicTrackId = 'title' | 'town' | 'route' | 'forest' | 'cave' | 'indoor' | 'gym' | 'battle';

export type SfxId =
  | 'uiClick'
  | 'confirm'
  | 'cancel'
  | 'warning'
  | 'step'
  | 'grass'
  | 'bump'
  | 'dialogue'
  | 'correct'
  | 'wrong'
  | 'encounterWild'
  | 'encounterTrainer'
  | 'attack'
  | 'hit'
  | 'superEffective'
  | 'faint'
  | 'catchThrow'
  | 'catchShake'
  | 'catchSuccess'
  | 'catchFail'
  | 'heal'
  | 'purchase'
  | 'levelUp'
  | 'victory'
  | 'defeat'
  | 'run';

type Instrument = 'lead' | 'harmony' | 'bass' | 'drums';

interface SequenceEvent {
  notes: string[];
  duration: number;
}

interface TrackDefinition {
  bpm: number;
  lead: string[];
  harmony: string[];
  bass: string[];
  drums: string[];
  leadWave: OscillatorType;
  harmonyWave: OscillatorType;
  bassWave: OscillatorType;
}

interface PlayingTrack {
  id: MusicTrackId;
  bus: GainNode;
  leadOut: GainNode;
  harmonyOut: GainNode;
  bassOut: GainNode;
  step: number;
  nextStepTime: number;
  stepDuration: number;
  sequences: Record<Exclude<Instrument, 'drums'>, Map<number, SequenceEvent>>;
  drums: Map<number, string>;
}

const LOOP_STEPS = 64;
const STEP_LOOKAHEAD_SECONDS = 0.24;
const CROSSFADE_SECONDS = 0.45;
const SPEECH_DUCKING = 0.28;

const TRACKS: Record<MusicTrackId, TrackDefinition> = {
  title: {
    bpm: 90,
    leadWave: 'square',
    harmonyWave: 'triangle',
    bassWave: 'triangle',
    lead: [
      'E5 ~ ~ G5 ~ ~ A5 ~ G5 ~ - E5 ~ D5 ~ -',
      'E5 ~ ~ G5 ~ ~ A5 ~ B5 ~ A5 ~ G5 ~ - -',
      'C5 ~ ~ E5 ~ ~ G5 ~ E5 ~ D5 ~ C5 ~ - -',
      'D5 ~ ~ E5 ~ ~ G5 ~ ~ E5 ~ D5 ~ - - -'
    ],
    harmony: [
      'C4+E4+G4 ~ ~ ~ ~ ~ ~ ~ A3+C4+E4 ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4 ~ ~ ~ ~ ~ ~ ~ C4+E4+G4 ~ ~ ~ ~ ~ ~ ~',
      'C4+E4+G4 ~ ~ ~ ~ ~ ~ ~ A3+C4+E4 ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4 ~ ~ ~ ~ ~ ~ ~ G3+B3+D4 ~ ~ ~ C4+E4+G4 ~ ~ ~'
    ],
    bass: [
      'C3 ~ ~ ~ G2 ~ ~ ~ A2 ~ ~ ~ E2 ~ ~ ~',
      'F2 ~ ~ ~ C3 ~ ~ ~ F2 ~ ~ ~ G2 ~ ~ ~',
      'C3 ~ ~ ~ G2 ~ ~ ~ A2 ~ ~ ~ E2 ~ ~ ~',
      'F2 ~ ~ ~ G2 ~ ~ ~ C3 ~ ~ ~ C3 ~ ~ ~'
    ],
    drums: [
      '- - H - - - H - - - H - - - H -',
      '- - H - - - H - - - H - - - H -',
      '- - H - - - H - - - H - - - H -',
      '- - H - - - H - - - H - - - H H'
    ]
  },
  town: {
    bpm: 116,
    leadWave: 'square',
    harmonyWave: 'triangle',
    bassWave: 'triangle',
    lead: [
      'C5 - E5 - G5 - E5 - D5 - C5 - A4 - G4 -',
      'F4 - A4 - C5 - F5 - E5 - D5 - C5 - - -',
      'G4 - B4 - D5 - G5 - F5 - E5 - D5 - B4 -',
      'C5 - E5 - G5 - C6 - B5 - G5 - E5 - - -'
    ],
    harmony: [
      'C4+E4+G4 ~ ~ ~ ~ ~ ~ ~ F3+A3+C4 ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4 ~ ~ ~ ~ ~ ~ ~ G3+B3+D4 ~ ~ ~ ~ ~ ~ ~',
      'G3+B3+D4 ~ ~ ~ ~ ~ ~ ~ C4+E4+G4 ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4 ~ ~ ~ ~ ~ ~ ~ G3+B3+D4 ~ ~ ~ C4+E4+G4 ~ ~ ~'
    ],
    bass: [
      'C3 - - - G2 - - - F2 - - - C3 - - -',
      'F2 - - - F2 - - - G2 - - - G2 - - -',
      'G2 - - - G2 - - - C3 - - - C3 - - -',
      'F2 - - - G2 - - - C3 - - - C3 - - -'
    ],
    drums: [
      'K - H - S - H - K - H K S - H -',
      'K - H - S - H - K - H K S - H -',
      'K - H - S - H - K - H K S - H -',
      'K - H - S - H - K - H K S - H H'
    ]
  },
  route: {
    bpm: 126,
    leadWave: 'square',
    harmonyWave: 'triangle',
    bassWave: 'triangle',
    lead: [
      'G4 - C5 - E5 - G5 - A5 G5 E5 - D5 - C5 -',
      'A4 - C5 - F5 - A5 - G5 F5 E5 - D5 - B4 -',
      'C5 - E5 - G5 - C6 - B5 G5 E5 - G5 - A5 -',
      'G5 - E5 - D5 - B4 - C5 - D5 - E5 - G5 -'
    ],
    harmony: [
      'C4+E4+G4 ~ ~ ~ ~ ~ ~ ~ G3+B3+D4 ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4 ~ ~ ~ ~ ~ ~ ~ C4+E4+G4 ~ ~ ~ ~ ~ ~ ~',
      'C4+E4+G4 ~ ~ ~ ~ ~ ~ ~ A3+C4+E4 ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4 ~ ~ ~ ~ ~ ~ ~ G3+B3+D4 ~ ~ ~ C4+E4+G4 ~ ~ ~'
    ],
    bass: [
      'C3 - - - C3 - - - G2 - - - G2 - - -',
      'F2 - - - F2 - - - C3 - - - G2 - - -',
      'C3 - - - C3 - - - A2 - - - A2 - - -',
      'F2 - - - G2 - - - C3 - - - C3 - - -'
    ],
    drums: [
      'K - H - S - H - K - H K S - H -',
      'K - H - S - H - K - H K S - H -',
      'K - H - S - H - K - H K S - H -',
      'K - H - S - H - K - H K S - H H'
    ]
  },
  forest: {
    bpm: 104,
    leadWave: 'triangle',
    harmonyWave: 'triangle',
    bassWave: 'sine',
    lead: [
      'A4 - C5 - E5 - D5 C5 B4 - A4 - - - - -',
      'F4 - A4 - C5 - B4 A4 G4 - E4 - - - - -',
      'A4 - C5 - E5 - G5 E5 D5 - C5 - B4 - - -',
      'E5 - D5 - C5 - B4 A4 G4 - A4 - - - - -'
    ],
    harmony: [
      'A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ F3+A3+C4 ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4 ~ ~ ~ ~ ~ ~ ~ G3+B3+D4 ~ ~ ~ ~ ~ ~ ~',
      'A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ E3+G3+B3 ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4 ~ ~ ~ ~ ~ ~ ~ E3+G3+B3 ~ ~ ~ A3+C4+E4 ~ ~ ~'
    ],
    bass: [
      'A2 - - - A2 - - - F2 - - - F2 - - -',
      'F2 - - - F2 - - - G2 - - - G2 - - -',
      'A2 - - - A2 - - - E2 - - - E2 - - -',
      'F2 - - - G2 - - - A2 - - - A2 - - -'
    ],
    drums: [
      'K - - - H - - - K - - - S - - -',
      'K - - - H - - - K - - - S - - -',
      'K - - - H - - - K - - - S - - -',
      'K - - - H - - - K - - - S - H -'
    ]
  },
  cave: {
    bpm: 84,
    leadWave: 'triangle',
    harmonyWave: 'sine',
    bassWave: 'triangle',
    lead: [
      'D4 ~ ~ F4 ~ ~ A4 ~ G4 ~ F4 ~ E4 ~ - -',
      'D4 ~ ~ F4 ~ ~ A4 ~ C5 ~ A4 ~ F4 ~ - -',
      'Bb4 ~ ~ A4 ~ ~ G4 ~ F4 ~ E4 ~ D4 ~ - -',
      'A4 ~ ~ G4 ~ ~ F4 ~ E4 ~ D4 ~ D4 ~ - -'
    ],
    harmony: [
      'D3+F3+A3 ~ ~ ~ ~ ~ ~ ~ Bb2+D3+F3 ~ ~ ~ ~ ~ ~ ~',
      'D3+F3+A3 ~ ~ ~ ~ ~ ~ ~ G2+Bb2+D3 ~ ~ ~ ~ ~ ~ ~',
      'Bb2+D3+F3 ~ ~ ~ ~ ~ ~ ~ A2+C3+E3 ~ ~ ~ ~ ~ ~ ~',
      'G2+Bb2+D3 ~ ~ ~ ~ ~ ~ ~ A2+C3+E3 ~ ~ ~ D3+F3+A3 ~ ~ ~'
    ],
    bass: [
      'D2 ~ ~ ~ D2 ~ ~ ~ Bb1 ~ ~ ~ Bb1 ~ ~ ~',
      'D2 ~ ~ ~ D2 ~ ~ ~ G2 ~ ~ ~ G2 ~ ~ ~',
      'Bb1 ~ ~ ~ Bb1 ~ ~ ~ F2 ~ ~ ~ F2 ~ ~ ~',
      'G2 ~ ~ ~ A2 ~ ~ ~ D2 ~ ~ ~ D2 ~ ~ ~'
    ],
    drums: [
      'K - - - - - H - K - - - - - H -',
      'K - - - - - H - K - - - - - H -',
      'K - - - - - H - K - - - - - H -',
      'K - - - - - H - K - - - - - H H'
    ]
  },
  indoor: {
    bpm: 96,
    leadWave: 'triangle',
    harmonyWave: 'sine',
    bassWave: 'triangle',
    lead: [
      'F4 - A4 - C5 - A4 - G4 - F4 - E4 - - -',
      'D4 - F4 - A4 - G4 - F4 - E4 - D4 - - -',
      'Bb4 - A4 - G4 - F4 - E4 - D4 - C4 - - -',
      'F4 - A4 - C5 - F5 - E5 - C5 - A4 - - -'
    ],
    harmony: [
      'F3+A3+C4 ~ ~ ~ ~ ~ ~ ~ C3+E3+G3 ~ ~ ~ ~ ~ ~ ~',
      'D3+F3+A3 ~ ~ ~ ~ ~ ~ ~ Bb2+D3+F3 ~ ~ ~ ~ ~ ~ ~',
      'Bb2+D3+F3 ~ ~ ~ ~ ~ ~ ~ F3+A3+C4 ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4 ~ ~ ~ ~ ~ ~ ~ C3+E3+G3 ~ ~ ~ F3+A3+C4 ~ ~ ~'
    ],
    bass: [
      'F2 - - - F2 - - - C3 - - - C3 - - -',
      'D3 - - - D3 - - - Bb2 - - - Bb2 - - -',
      'Bb2 - - - Bb2 - - - F2 - - - F2 - - -',
      'F2 - - - C3 - - - F2 - - - F2 - - -'
    ],
    drums: [
      '- - H - - - H - - - H - - - H -',
      '- - H - - - H - - - H - - - H -',
      '- - H - - - H - - - H - - - H -',
      '- - H - - - H - - - H - - - H H'
    ]
  },
  gym: {
    bpm: 146,
    leadWave: 'square',
    harmonyWave: 'square',
    bassWave: 'triangle',
    lead: [
      'E4 - B4 - E5 - D5 B4 A4 - G4 - F#4 - E4 -',
      'G4 - B4 - E5 - G5 F#5 E5 - D5 - B4 - G4 -',
      'A4 - C5 - E5 - A5 G5 F#5 - E5 - D5 - B4 -',
      'E5 - D5 - B4 - G4 - F#4 - G4 - A4 - B4 -'
    ],
    harmony: [
      'E3+G3+B3 ~ ~ ~ ~ ~ ~ ~ C3+E3+G3 ~ ~ ~ ~ ~ ~ ~',
      'C3+E3+G3 ~ ~ ~ ~ ~ ~ ~ D3+F#3+A3 ~ ~ ~ ~ ~ ~ ~',
      'A2+C3+E3 ~ ~ ~ ~ ~ ~ ~ D3+F#3+A3 ~ ~ ~ ~ ~ ~ ~',
      'C3+E3+G3 ~ ~ ~ ~ ~ ~ ~ D3+F#3+A3 ~ ~ ~ E3+G3+B3 ~ ~ ~'
    ],
    bass: [
      'E2 - E2 - E2 - E2 - C2 - C2 - C2 - C2 -',
      'C2 - C2 - C2 - C2 - D2 - D2 - D2 - D2 -',
      'A1 - A1 - A1 - A1 - D2 - D2 - D2 - D2 -',
      'C2 - C2 - D2 - D2 - E2 - E2 - E2 - E2 -'
    ],
    drums: [
      'K - H K S - H - K - H K S - H -',
      'K - H K S - H - K - H K S - H -',
      'K - H K S - H - K - H K S - H -',
      'K - H K S - H - K - H K S - H H'
    ]
  },
  battle: {
    bpm: 154,
    leadWave: 'square',
    harmonyWave: 'square',
    bassWave: 'triangle',
    lead: [
      'A4 - E5 - A5 - G5 - E5 - D5 - C5 - B4 -',
      'C5 - E5 - G5 - A5 - G5 E5 D5 - B4 - G4 -',
      'A4 - C5 - E5 - A5 - B5 - A5 - G5 - E5 -',
      'F5 - E5 - D5 - C5 - B4 - G4 - A4 - - -'
    ],
    harmony: [
      'A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ F3+A3+C4 ~ ~ ~ ~ ~ ~ ~',
      'A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ G3+B3+D4 ~ ~ ~ ~ ~ ~ ~',
      'A3+C4+E4 ~ ~ ~ ~ ~ ~ ~ D3+F3+A3 ~ ~ ~ ~ ~ ~ ~',
      'F3+A3+C4 ~ ~ ~ ~ ~ ~ ~ G3+B3+D4 ~ ~ ~ A3+C4+E4 ~ ~ ~'
    ],
    bass: [
      'A2 - A2 - A2 - A2 - F2 - F2 - G2 - G2 -',
      'A2 - A2 - A2 - A2 - F2 - F2 - G2 - G2 -',
      'A2 - A2 - A2 - A2 - D3 - D3 - E3 - E3 -',
      'F2 - F2 - G2 - G2 - A2 - A2 - E2 - E2 -'
    ],
    drums: [
      'K - H K S - H - K - H K S - H -',
      'K - H K S - H - K - H K S - H -',
      'K - H K S - H - K - H K S - H -',
      'K - H K S - H - K - H K S - H H'
    ]
  }
};

const MAP_MUSIC: Record<MapId, MusicTrackId> = {
  pallet: 'town',
  lab: 'indoor',
  route1: 'route',
  'route1-meadow': 'route',
  'route1-grove': 'route',
  'route1-hill': 'route',
  'route1-north': 'route',
  viridian: 'town',
  centerViridian: 'indoor',
  route2: 'route',
  'route2-grove': 'route',
  forest: 'forest',
  'forest-deep': 'forest',
  'forest-north': 'forest',
  cave: 'cave',
  pewter: 'town',
  centerPewter: 'indoor',
  gym: 'gym'
};

export function musicTrackForMap(mapId: MapId): MusicTrackId {
  return MAP_MUSIC[mapId] ?? 'town';
}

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

function noteFrequency(note: string): number | null {
  const match = /^([A-G](?:#|b)?)(-?\d)$/.exec(note);
  if (!match) return null;
  const offset = NOTE_OFFSETS[match[1]];
  if (offset === undefined) return null;
  const midi = (Number(match[2]) + 1) * 12 + offset;
  return 440 * 2 ** ((midi - 69) / 12);
}

function parseSequence(bars: string[]): {
  events: Map<number, SequenceEvent>;
  drums: Map<number, string>;
} {
  const events = new Map<number, SequenceEvent>();
  const drums = new Map<number, string>();
  const tokens = bars.flatMap((bar) => bar.trim().split(/\s+/)).slice(0, LOOP_STEPS);
  for (let step = 0; step < tokens.length; step += 1) {
    const token = tokens[step];
    if (token === '~' || token === '-') continue;
    if (/^[KSH]$/.test(token)) {
      drums.set(step, token);
      continue;
    }
    let duration = 1;
    while (step + duration < tokens.length && tokens[step + duration] === '~') duration += 1;
    events.set(step, {
      notes: token.split('+').filter((note) => noteFrequency(note) !== null),
      duration
    });
  }
  return { events, drums };
}

function parseDrums(bars: string[]): Map<number, string> {
  return parseSequence(bars).drums;
}

function parseNotes(bars: string[]): Map<number, SequenceEvent> {
  return parseSequence(bars).events;
}

class AudioManager {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private current: PlayingTrack | null = null;
  private targetTrack: MusicTrackId | null = null;
  private timer: number | null = null;
  private unlockInstalled = false;
  private unlocked = false;
  private enabled = true;
  private volume = 0.35;
  private sfxGain: GainNode | null = null;
  private sfxEnabled = true;
  private sfxVolume = 0.55;
  private pendingSfx: SfxId[] = [];
  private lastSfx: SfxId | null = null;
  private recentSfx: SfxId[] = [];
  private speechDucking = false;
  private readonly unlockPointer = (): void => {
    void this.unlock();
  };
  private readonly unlockKey = (): void => {
    void this.unlock();
  };

  installUnlockHandlers(): void {
    if (this.unlockInstalled) return;
    this.unlockInstalled = true;
    window.addEventListener('pointerdown', this.unlockPointer, { passive: true });
    window.addEventListener('keydown', this.unlockKey);
  }

  async unlock(): Promise<void> {
    if (this.unlocked) return;
    const context = this.ensureContext();
    if (!context) return;
    try {
      if (context.state !== 'running') await context.resume();
      if (context.state !== 'running') return;
      this.unlocked = true;
      window.removeEventListener('pointerdown', this.unlockPointer);
      window.removeEventListener('keydown', this.unlockKey);
      this.flushPendingSfx();
      if (this.enabled && this.targetTrack) this.play(this.targetTrack);
    } catch {
      // Browsers may reject resume outside a direct user gesture. The next input retries.
    }
  }

  play(track: MusicTrackId): void {
    this.targetTrack = track;
    if (!this.enabled) return;
    const context = this.ensureContext();
    if (!context) return;
    if (context.state !== 'running') {
      this.installUnlockHandlers();
      return;
    }
    this.startTrack(track);
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.applyMasterGain();
    if (enabled && this.targetTrack) this.play(this.targetTrack);
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    this.applyMasterGain();
  }

  setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    this.applySfxGain();
  }

  setSfxVolume(volume: number): void {
    this.sfxVolume = Math.min(1, Math.max(0, volume));
    this.applySfxGain();
  }

  playSfx(id: SfxId): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0) return;
    this.recordSfx(id);
    const context = this.ensureContext();
    if (!context || context.state !== 'running') {
      this.installUnlockHandlers();
      this.queueSfx(id);
      return;
    }
    this.synthesizeSfx(id);
  }

  syncFromSettings(): void {
    this.setVolume(state.settings.musicVolume);
    this.setEnabled(state.settings.musicEnabled);
    this.setSfxVolume(state.settings.sfxVolume);
    this.setSfxEnabled(state.settings.sfxEnabled);
  }

  setSpeechDucking(active: boolean): void {
    this.speechDucking = active;
    this.applyMasterGain();
  }

  async suspend(): Promise<void> {
    if (!this.context || this.context.state !== 'running') return;
    try {
      await this.context.suspend();
    } catch {
      // A suspended or already-closed context can ignore this request.
    }
  }

  async resume(): Promise<void> {
    if (!this.context) return;
    try {
      if (this.context.state !== 'running') await this.context.resume();
    } catch {
      // Autoplay restrictions may require another gesture; unlock handler remains active.
    }
  }

  getDebugState(): {
    supported: boolean;
    enabled: boolean;
    volume: number;
    track: MusicTrackId | null;
    playing: boolean;
    contextState: string;
    sfxEnabled: boolean;
    sfxVolume: number;
    lastSfx: SfxId | null;
    recentSfx: SfxId[];
  } {
    return {
      supported: Boolean(window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext),
      enabled: this.enabled,
      volume: this.volume,
      track: this.targetTrack,
      playing: Boolean(this.current),
      contextState: this.context?.state ?? 'not-created',
      sfxEnabled: this.sfxEnabled,
      sfxVolume: this.sfxVolume,
      lastSfx: this.lastSfx,
      recentSfx: [...this.recentSfx]
    };
  }

  private ensureContext(): AudioContext | null {
    if (this.context) return this.context;
    const AudioCtor =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    try {
      const context = new AudioCtor();
      const master = context.createGain();
      const sfxGain = context.createGain();
      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.knee.value = 16;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.2;
      master.gain.value = 0;
      sfxGain.gain.value = 0;
      master.connect(compressor);
      sfxGain.connect(compressor);
      compressor.connect(context.destination);
      this.context = context;
      this.master = master;
      this.sfxGain = sfxGain;
      this.compressor = compressor;
      this.applyMasterGain();
      this.applySfxGain();
      this.ensureTimer();
      return context;
    } catch {
      return null;
    }
  }

  private applyMasterGain(): void {
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    const target = this.enabled ? this.volume * (this.speechDucking ? SPEECH_DUCKING : 1) : 0;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(target, now, this.speechDucking ? 0.04 : 0.08);
  }

  private applySfxGain(): void {
    if (!this.context || !this.sfxGain) return;
    const now = this.context.currentTime;
    const target = this.sfxEnabled ? this.sfxVolume : 0;
    this.sfxGain.gain.cancelScheduledValues(now);
    this.sfxGain.gain.setTargetAtTime(target, now, 0.025);
  }

  private queueSfx(id: SfxId): void {
    if (this.pendingSfx.length >= 8) this.pendingSfx.shift();
    this.pendingSfx.push(id);
  }

  private recordSfx(id: SfxId): void {
    this.lastSfx = id;
    this.recentSfx.push(id);
    if (this.recentSfx.length > 12) this.recentSfx.shift();
  }

  private flushPendingSfx(): void {
    if (!this.sfxEnabled || this.sfxVolume <= 0) {
      this.pendingSfx.length = 0;
      return;
    }
    const pending = this.pendingSfx.splice(0);
    for (const id of pending) this.synthesizeSfx(id);
  }

  private ensureTimer(): void {
    if (this.timer !== null) return;
    this.timer = window.setInterval(() => this.scheduleAhead(), 70);
  }

  private startTrack(id: MusicTrackId, force = false): void {
    if (!this.context || !this.master) return;
    if (!force && this.current?.id === id) return;
    const old = this.current;
    const now = this.context.currentTime;
    const definition = TRACKS[id];
    const bus = this.context.createGain();
    const leadOut = this.context.createGain();
    const harmonyOut = this.context.createGain();
    const bassOut = this.context.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.exponentialRampToValueAtTime(1, now + CROSSFADE_SECONDS);
    leadOut.gain.value = 1;
    harmonyOut.gain.value = 1;
    bassOut.gain.value = 1;
    leadOut.connect(bus);
    harmonyOut.connect(bus);
    bassOut.connect(bus);
    bus.connect(this.master);

    const delay = this.context.createDelay(1.5);
    const feedback = this.context.createGain();
    const wet = this.context.createGain();
    delay.delayTime.value = (60 / definition.bpm / 4) * 3;
    feedback.gain.value = 0.16;
    wet.gain.value = 0.1;
    leadOut.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(bus);

    const stepDuration = 60 / definition.bpm / 4;
    this.current = {
      id,
      bus,
      leadOut,
      harmonyOut,
      bassOut,
      step: 0,
      nextStepTime: now + 0.06,
      stepDuration,
      sequences: {
        lead: parseNotes(definition.lead),
        harmony: parseNotes(definition.harmony),
        bass: parseNotes(definition.bass)
      },
      drums: parseDrums(definition.drums)
    };

    if (old) {
      const currentGain = Math.max(0.0001, old.bus.gain.value);
      old.bus.gain.cancelScheduledValues(now);
      old.bus.gain.setValueAtTime(currentGain, now);
      old.bus.gain.exponentialRampToValueAtTime(0.0001, now + CROSSFADE_SECONDS);
      window.setTimeout(() => {
        old.bus.disconnect();
        old.leadOut.disconnect();
        old.harmonyOut.disconnect();
        old.bassOut.disconnect();
      }, (CROSSFADE_SECONDS + 0.25) * 1000);
    }
  }

  private scheduleAhead(): void {
    const context = this.context;
    const current = this.current;
    if (!context || !current || context.state !== 'running') return;
    const horizon = context.currentTime + STEP_LOOKAHEAD_SECONDS;
    while (current.nextStepTime < horizon) {
      this.scheduleStep(current, current.step, current.nextStepTime);
      current.step = (current.step + 1) % LOOP_STEPS;
      current.nextStepTime += current.stepDuration;
    }
  }

  private scheduleStep(track: PlayingTrack, step: number, when: number): void {
    const definition = TRACKS[track.id];
    const lead = track.sequences.lead.get(step);
    if (lead) this.playNotes(track.leadOut, lead, when, track.stepDuration, definition.leadWave, 0.032);
    const harmony = track.sequences.harmony.get(step);
    if (harmony) this.playNotes(track.harmonyOut, harmony, when, track.stepDuration, definition.harmonyWave, 0.017);
    const bass = track.sequences.bass.get(step);
    if (bass) this.playNotes(track.bassOut, bass, when, track.stepDuration, definition.bassWave, 0.045);
    const drum = track.drums.get(step);
    if (drum) this.playDrum(drum, when);
  }

  private playNotes(
    output: AudioNode,
    event: SequenceEvent,
    when: number,
    stepDuration: number,
    wave: OscillatorType,
    peak: number
  ): void {
    if (!this.context) return;
    const duration = Math.max(0.06, event.duration * stepDuration * 0.92);
    for (const note of event.notes) {
      const frequency = noteFrequency(note);
      if (frequency === null) continue;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = wave;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(peak, when + 0.008);
      gain.gain.setValueAtTime(peak, when + Math.max(0.012, duration * 0.62));
      gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
      oscillator.connect(gain);
      gain.connect(output);
      oscillator.start(when);
      oscillator.stop(when + duration + 0.03);
    }
  }

  private scheduleTone(
    when: number,
    frequency: number,
    duration: number,
    wave: OscillatorType,
    peak: number,
    endFrequency?: number
  ): void {
    const context = this.context;
    const output = this.sfxGain;
    if (!context || !output) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(Math.max(20, frequency), when);
    if (endFrequency !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), when + duration);
    }
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), when + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    oscillator.connect(gain);
    gain.connect(output);
    oscillator.start(when);
    oscillator.stop(when + duration + 0.02);
  }

  private scheduleNoise(
    when: number,
    duration: number,
    peak: number,
    filterType: BiquadFilterType,
    filterFrequency: number
  ): void {
    const context = this.context;
    const output = this.sfxGain;
    if (!context || !output) return;
    if (!this.noiseBuffer) {
      const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.4), context.sampleRate);
      const channel = buffer.getChannelData(0);
      for (let index = 0; index < channel.length; index += 1) {
        channel[index] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = this.noiseBuffer;
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFrequency, when);
    gain.gain.setValueAtTime(Math.max(0.001, peak), when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(output);
    source.start(when);
    source.stop(when + duration + 0.01);
  }

  private synthesizeSfx(id: SfxId): void {
    const context = this.context;
    if (!context || !this.sfxGain || context.state !== 'running') return;
    const now = context.currentTime + 0.008;
    switch (id) {
      case 'uiClick':
        this.scheduleTone(now, 540, 0.045, 'square', 0.05, 360);
        break;
      case 'confirm':
        this.scheduleTone(now, 660, 0.075, 'triangle', 0.07);
        this.scheduleTone(now + 0.055, 990, 0.1, 'triangle', 0.06);
        break;
      case 'cancel':
        this.scheduleTone(now, 360, 0.07, 'triangle', 0.05, 220);
        break;
      case 'warning':
        this.scheduleTone(now, 220, 0.13, 'square', 0.055, 180);
        this.scheduleTone(now + 0.13, 180, 0.16, 'square', 0.045, 140);
        break;
      case 'step':
        this.scheduleNoise(now, 0.035, 0.035, 'lowpass', 420);
        this.scheduleTone(now, 95, 0.04, 'sine', 0.025, 70);
        break;
      case 'grass':
        this.scheduleNoise(now, 0.09, 0.045, 'highpass', 2100);
        this.scheduleNoise(now + 0.045, 0.07, 0.025, 'highpass', 3200);
        break;
      case 'bump':
        this.scheduleTone(now, 120, 0.12, 'sine', 0.08, 55);
        this.scheduleNoise(now, 0.06, 0.03, 'lowpass', 500);
        break;
      case 'dialogue':
        this.scheduleTone(now, 620, 0.045, 'square', 0.032, 760);
        break;
      case 'correct':
        [523.25, 659.25, 783.99].forEach((note, index) => {
          this.scheduleTone(now + index * 0.075, note, 0.14, 'triangle', 0.07);
        });
        break;
      case 'wrong':
        this.scheduleTone(now, 260, 0.16, 'sawtooth', 0.05, 190);
        this.scheduleTone(now + 0.14, 190, 0.2, 'sawtooth', 0.04, 120);
        break;
      case 'encounterWild':
        [392, 523.25, 659.25, 783.99].forEach((note, index) => {
          this.scheduleTone(now + index * 0.085, note, 0.16, 'square', 0.06);
        });
        this.scheduleNoise(now + 0.27, 0.12, 0.035, 'highpass', 2400);
        break;
      case 'encounterTrainer':
        [440, 440, 554.37, 659.25].forEach((note, index) => {
          this.scheduleTone(now + index * 0.11, note, 0.18, 'square', 0.055);
        });
        break;
      case 'attack':
        this.scheduleNoise(now, 0.11, 0.06, 'bandpass', 1600);
        this.scheduleTone(now, 320, 0.12, 'sawtooth', 0.055, 110);
        break;
      case 'hit':
        this.scheduleTone(now, 145, 0.14, 'square', 0.075, 65);
        this.scheduleNoise(now, 0.1, 0.055, 'lowpass', 1100);
        break;
      case 'superEffective':
        [880, 1108.73, 1318.51].forEach((note, index) => {
          this.scheduleTone(now + index * 0.045, note, 0.12, 'square', 0.06);
        });
        this.scheduleNoise(now, 0.1, 0.045, 'highpass', 2800);
        break;
      case 'faint':
        this.scheduleTone(now, 392, 0.5, 'triangle', 0.07, 82);
        this.scheduleNoise(now + 0.23, 0.25, 0.035, 'lowpass', 700);
        break;
      case 'catchThrow':
        this.scheduleNoise(now, 0.22, 0.05, 'bandpass', 2100);
        this.scheduleTone(now, 210, 0.22, 'triangle', 0.045, 760);
        break;
      case 'catchShake':
        this.scheduleTone(now, 820, 0.045, 'square', 0.05);
        this.scheduleTone(now + 0.08, 620, 0.045, 'square', 0.035);
        break;
      case 'catchSuccess':
        [523.25, 659.25, 783.99, 1046.5].forEach((note, index) => {
          this.scheduleTone(now + index * 0.1, note, 0.22, 'triangle', 0.075);
        });
        break;
      case 'catchFail':
        this.scheduleTone(now, 330, 0.2, 'triangle', 0.05, 220);
        this.scheduleTone(now + 0.16, 220, 0.24, 'triangle', 0.04, 130);
        break;
      case 'heal':
        [659.25, 783.99, 1046.5, 1318.51].forEach((note, index) => {
          this.scheduleTone(now + index * 0.07, note, 0.18, 'sine', 0.06);
        });
        break;
      case 'purchase':
        this.scheduleTone(now, 880, 0.06, 'square', 0.05);
        this.scheduleTone(now + 0.06, 1320, 0.12, 'square', 0.055);
        break;
      case 'levelUp':
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((note, index) => {
          this.scheduleTone(now + index * 0.075, note, 0.16, 'square', 0.055);
        });
        break;
      case 'victory':
        [392, 523.25, 659.25, 783.99, 1046.5].forEach((note, index) => {
          this.scheduleTone(now + index * 0.12, note, 0.24, 'square', 0.06);
        });
        break;
      case 'defeat':
        [392, 329.63, 261.63, 196].forEach((note, index) => {
          this.scheduleTone(now + index * 0.15, note, 0.28, 'triangle', 0.055);
        });
        break;
      case 'run':
        this.scheduleNoise(now, 0.1, 0.04, 'bandpass', 1800);
        this.scheduleTone(now, 480, 0.11, 'square', 0.035, 240);
        break;
    }
  }

  private playDrum(kind: string, when: number): void {
    const context = this.context;
    if (!context) return;
    if (kind === 'K') {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(135, when);
      oscillator.frequency.exponentialRampToValueAtTime(48, when + 0.11);
      gain.gain.setValueAtTime(0.075, when);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.13);
      oscillator.connect(gain);
      gain.connect(this.master ?? context.destination);
      oscillator.start(when);
      oscillator.stop(when + 0.15);
      return;
    }
    if (!this.noiseBuffer) {
      const buffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.12), context.sampleRate);
      const channel = buffer.getChannelData(0);
      for (let index = 0; index < channel.length; index += 1) {
        channel[index] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = this.noiseBuffer;
    filter.type = 'highpass';
    filter.frequency.value = kind === 'S' ? 1500 : 6200;
    const duration = kind === 'S' ? 0.075 : 0.032;
    gain.gain.setValueAtTime(kind === 'S' ? 0.035 : 0.016, when);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master ?? context.destination);
    source.start(when);
    source.stop(when + duration + 0.01);
  }
}

export const audio = new AudioManager();
