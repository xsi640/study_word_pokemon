import { state } from './game-state';
import type { MapId } from '../types';
import {
  BAR_STEP_COUNT,
  STEPS_PER_BEAT,
  TRACKS,
  musicTrackForMap,
  noteFrequency,
  parseTrackBars,
  type MusicTrackId,
  type ParsedTrackBars,
  type SequenceEvent,
  type TrackDefinition
} from './audio-tracks';

export { musicTrackForMap };
export type { MusicTrackId };

export type AmbienceRegion = 'town' | 'route' | 'forest' | 'cave' | 'indoor' | 'gym';

export function ambienceRegionForMap(mapId: MapId): AmbienceRegion {
  const track = musicTrackForMap(mapId);
  return track === 'title' || track === 'battle' ? 'town' : track;
}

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

interface PlayingTrack {
  id: MusicTrackId;
  bus: GainNode;
  leadOut: GainNode;
  padOut: GainNode;
  padPump: GainNode;
  arpOut: GainNode;
  keysOut: GainNode;
  bassOut: GainNode;
  drumOut: GainNode;
  step: number;
  nextStepTime: number;
  stepDuration: number;
  parsed: ParsedTrackBars;
  padAtStep: Array<SequenceEvent | null>;
  arpEvents: Map<number, SequenceEvent>;
  cleanupNodes: AudioNode[];
}

interface PlayingAmbience {
  region: AmbienceRegion;
  bus: GainNode;
  sources: AudioScheduledSourceNode[];
  cleanupNodes: AudioNode[];
  nextEventTime: number;
  eventIndex: number;
}

interface ToneBurstOptions {
  when: number;
  frequency: number;
  duration: number;
  peak: number;
  wave?: OscillatorType;
  endFrequency?: number;
  attack?: number;
  release?: number;
  sustain?: number;
  cutoff?: number;
  cutoffEnd?: number;
  resonance?: number;
  detune?: number;
  pan?: number;
  panTo?: number;
  vibratoRate?: number;
  vibratoDepth?: number;
  reverbSend?: AudioNode | null;
  reverb?: number;
}

interface NoiseBurstOptions {
  when: number;
  duration: number;
  peak: number;
  filterType?: BiquadFilterType;
  filterFrequency: number;
  filterEnd?: number;
  q?: number;
  attack?: number;
  pan?: number;
  panTo?: number;
  reverbSend?: AudioNode | null;
  reverb?: number;
}

type SfxToneOptions = Omit<ToneBurstOptions, 'reverbSend'>;
type SfxNoiseOptions = Omit<NoiseBurstOptions, 'reverbSend'>;

const STEP_LOOKAHEAD_SECONDS = 0.24;
const TIMER_INTERVAL_MS = 70;
const CROSSFADE_SECONDS = 0.48;
const SPEECH_DUCKING = 0.28;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function safeFrequency(value: number): number {
  return clamp(value, 20, 18000);
}

class AudioManager {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private reverbBuffer: AudioBuffer | null = null;
  private current: PlayingTrack | null = null;
  private targetTrack: MusicTrackId | null = null;
  private ambienceBus: GainNode | null = null;
  private currentAmbience: PlayingAmbience | null = null;
  private targetAmbience: AmbienceRegion | null = null;
  private retiredAmbience = new WeakSet<PlayingAmbience>();
  private timer: number | null = null;
  private unlockInstalled = false;
  private unlocked = false;
  private enabled = true;
  private volume = 0.35;
  private sfxGain: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private sfxReverbSend: GainNode | null = null;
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
      if (this.enabled && this.targetAmbience) this.startAmbience(this.targetAmbience);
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

  setAmbience(mapId: MapId | null): void {
    const region = mapId ? ambienceRegionForMap(mapId) : null;
    this.targetAmbience = region;
    if (!this.enabled) return;
    const context = this.ensureContext();
    if (!context) return;
    if (context.state !== 'running') {
      this.installUnlockHandlers();
      return;
    }
    if (region) {
      this.startAmbience(region);
      return;
    }
    if (this.currentAmbience) {
      this.retireAmbience(this.currentAmbience);
      this.currentAmbience = null;
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.applyMasterGain();
    if (enabled && this.targetTrack) this.play(this.targetTrack);
    if (enabled && this.targetAmbience) {
      const context = this.ensureContext();
      if (context?.state === 'running') this.startAmbience(this.targetAmbience);
      else this.installUnlockHandlers();
    }
  }

  setVolume(volume: number): void {
    this.volume = clamp(volume, 0, 1);
    this.applyMasterGain();
  }

  setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    this.applySfxGain();
  }

  setSfxVolume(volume: number): void {
    this.sfxVolume = clamp(volume, 0, 1);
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
    ambience: AmbienceRegion | null;
    ambiencePlaying: boolean;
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
      recentSfx: [...this.recentSfx],
      ambience: this.targetAmbience,
      ambiencePlaying: Boolean(this.currentAmbience)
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
      const ambienceBus = context.createGain();
      const sfxBus = context.createGain();
      const sfxGain = context.createGain();
      const compressor = context.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.knee.value = 18;
      compressor.ratio.value = 3.5;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.18;
      master.gain.value = 0;
      ambienceBus.gain.value = 1;
      sfxBus.gain.value = 1;
      sfxGain.gain.value = 0;
      master.connect(compressor);
      ambienceBus.connect(master);
      sfxBus.connect(sfxGain);
      sfxGain.connect(compressor);
      compressor.connect(context.destination);

      const sfxReverb = context.createConvolver();
      sfxReverb.buffer = this.ensureReverbBuffer(context);
      const sfxReverbReturn = context.createGain();
      sfxReverbReturn.gain.value = 0.72;
      sfxReverb.connect(sfxReverbReturn);
      sfxReverbReturn.connect(sfxGain);
      const sfxReverbSend = context.createGain();
      sfxReverbSend.gain.value = 1;
      sfxReverbSend.connect(sfxReverb);

      this.context = context;
      this.master = master;
      this.ambienceBus = ambienceBus;
      this.compressor = compressor;
      this.sfxBus = sfxBus;
      this.sfxGain = sfxGain;
      this.sfxReverbSend = sfxReverbSend;
      this.applyMasterGain();
      this.applySfxGain();
      this.ensureTimer();
      return context;
    } catch {
      return null;
    }
  }

  private ensureNoiseBuffer(context: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = Math.floor(context.sampleRate * 3);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 0x51f15e;
    for (let index = 0; index < length; index += 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[index] = (seed / 0xffffffff) * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private ensureReverbBuffer(context: AudioContext): AudioBuffer {
    if (this.reverbBuffer && this.reverbBuffer.sampleRate === context.sampleRate) return this.reverbBuffer;
    const seconds = 1.85;
    const frames = Math.floor(context.sampleRate * seconds);
    const buffer = context.createBuffer(2, frames, context.sampleRate);
    let seed = 0x1a2b3c4d;
    const random = (): number => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return ((seed >>> 0) / 0xffffffff) * 2 - 1;
    };
    for (let channel = 0; channel < 2; channel += 1) {
      const data = buffer.getChannelData(channel);
      let smoothed = 0;
      for (let index = 0; index < frames; index += 1) {
        const progress = index / frames;
        smoothed += (random() - smoothed) * (0.36 + channel * 0.07);
        data[index] = smoothed * Math.pow(1 - progress, 2.35) * 0.62;
      }
      const reflections: Array<[number, number]> =
        channel === 0
          ? [[0.019, 0.32], [0.041, -0.19], [0.071, 0.14]]
          : [[0.023, 0.28], [0.049, -0.18], [0.083, 0.13]];
      for (const [offsetSeconds, amplitude] of reflections) {
        const index = Math.floor(offsetSeconds * context.sampleRate);
        if (index < frames) data[index] += amplitude;
      }
    }
    this.reverbBuffer = buffer;
    return buffer;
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
    this.timer = window.setInterval(() => this.scheduleAhead(), TIMER_INTERVAL_MS);
  }

  private scheduleAhead(): void {
    const context = this.context;
    if (!context || context.state !== 'running') return;
    const now = context.currentTime;
    const track = this.current;
    if (track) {
      if (track.nextStepTime < now - 0.08) track.nextStepTime = now + 0.04;
      const horizon = now + STEP_LOOKAHEAD_SECONDS;
      let guard = 0;
      while (track.nextStepTime < horizon && guard < 64) {
        this.scheduleStep(track, track.step, track.nextStepTime);
        track.step = (track.step + 1) % track.parsed.steps;
        track.nextStepTime += track.stepDuration;
        guard += 1;
      }
    }

    const ambience = this.currentAmbience;
    if (!ambience) return;
    if (ambience.nextEventTime < now - 0.1) ambience.nextEventTime = now + 0.24;
    const ambienceHorizon = now + 0.34;
    let events = 0;
    while (ambience.nextEventTime < ambienceHorizon && events < 4) {
      const interval = this.scheduleAmbienceEvent(ambience, ambience.nextEventTime);
      ambience.eventIndex += 1;
      ambience.nextEventTime += interval;
      events += 1;
    }
  }

  private startAmbience(region: AmbienceRegion): void {
    const context = this.context;
    const root = this.ambienceBus;
    if (!context || !root) return;
    if (this.currentAmbience?.region === region) return;
    if (this.currentAmbience) {
      this.retireAmbience(this.currentAmbience);
      this.currentAmbience = null;
    }

    const now = context.currentTime;
    const bus = context.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(1, now + 0.78);
    bus.connect(root);

    const sources: AudioScheduledSourceNode[] = [];
    const cleanupNodes: AudioNode[] = [bus];

    const addNoiseBed = (
      filterType: BiquadFilterType,
      filterFrequency: number,
      q: number,
      gainLevel: number,
      lfoRate: number,
      lfoDepth: number
    ): void => {
      const source = context.createBufferSource();
      source.buffer = this.ensureNoiseBuffer(context);
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = filterFrequency;
      filter.Q.value = q;
      const gain = context.createGain();
      gain.gain.value = gainLevel;
      const lfo = context.createOscillator();
      const lfoGain = context.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = lfoRate;
      lfoGain.gain.value = Math.min(gainLevel * 0.55, lfoDepth);
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      source.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      source.start(now + 0.01);
      lfo.start(now + 0.01);
      sources.push(source, lfo);
      cleanupNodes.push(source, filter, gain, lfo, lfoGain);
    };

    const addToneBed = (frequency: number, gainLevel: number, wave: OscillatorType): void => {
      const oscillator = context.createOscillator();
      oscillator.type = wave;
      oscillator.frequency.value = frequency;
      const gain = context.createGain();
      gain.gain.value = gainLevel;
      oscillator.connect(gain);
      gain.connect(bus);
      oscillator.start(now + 0.01);
      sources.push(oscillator);
      cleanupNodes.push(oscillator, gain);
    };

    switch (region) {
      case 'town':
        addNoiseBed('bandpass', 540, 0.45, 0.026, 0.11, 0.008);
        addToneBed(116, 0.0035, 'sine');
        break;
      case 'route':
        addNoiseBed('bandpass', 760, 0.55, 0.022, 0.16, 0.009);
        addNoiseBed('highpass', 2300, 0.35, 0.007, 0.23, 0.003);
        break;
      case 'forest':
        addNoiseBed('bandpass', 1180, 0.6, 0.02, 0.19, 0.008);
        addNoiseBed('lowpass', 330, 0.7, 0.013, 0.09, 0.004);
        break;
      case 'cave':
        addNoiseBed('lowpass', 190, 0.8, 0.034, 0.07, 0.011);
        addToneBed(53, 0.006, 'sine');
        break;
      case 'indoor':
        addNoiseBed('lowpass', 360, 0.7, 0.017, 0.08, 0.004);
        addToneBed(60, 0.003, 'sine');
        break;
      case 'gym':
        addNoiseBed('lowpass', 240, 0.75, 0.021, 0.12, 0.008);
        addToneBed(74, 0.0055, 'triangle');
        break;
    }

    this.currentAmbience = {
      region,
      bus,
      sources,
      cleanupNodes,
      nextEventTime: now + 0.38,
      eventIndex: 0
    };
  }

  private retireAmbience(ambience: PlayingAmbience): void {
    const context = this.context;
    if (!context || this.retiredAmbience.has(ambience)) return;
    this.retiredAmbience.add(ambience);
    const now = context.currentTime;
    ambience.bus.gain.cancelScheduledValues(now);
    ambience.bus.gain.setValueAtTime(Math.max(0.0001, ambience.bus.gain.value), now);
    ambience.bus.gain.linearRampToValueAtTime(0, now + 0.52);
    window.setTimeout(() => {
      for (const source of ambience.sources) {
        try {
          source.stop();
        } catch {}
      }
      for (const node of ambience.cleanupNodes) {
        try {
          node.disconnect();
        } catch {}
      }
    }, 640);
  }

  private scheduleAmbienceEvent(ambience: PlayingAmbience, when: number): number {
    const index = ambience.eventIndex;
    const fraction = (salt: number): number => {
      const value = Math.sin((index + 1) * 12.9898 + salt * 78.233 + ambience.region.length * 3.17) * 43758.5453;
      return value - Math.floor(value);
    };
    const pan = -0.72 + fraction(1) * 1.44;
    const pitch = 0.94 + fraction(2) * 0.12;
    const target = ambience.bus;
    const phase = index % 4;

    switch (ambience.region) {
      case 'town':
        if (phase === 0) {
          this.scheduleTone({ when, frequency: 1480 * pitch, endFrequency: 1710 * pitch, duration: 0.12, peak: 0.018, wave: 'sine', pan, panTo: pan + 0.18, reverb: 0.12 }, target);
          this.scheduleTone({ when: when + 0.14, frequency: 1320 * pitch, endFrequency: 1580 * pitch, duration: 0.11, peak: 0.014, wave: 'sine', pan: pan + 0.18, reverb: 0.12 }, target);
        } else if (phase === 1) {
          this.scheduleNoise({ when, duration: 0.72, peak: 0.012, filterType: 'bandpass', filterFrequency: 520, filterEnd: 820, q: 0.45, attack: 0.18, pan, panTo: -pan, reverb: 0.08 }, target);
        } else if (phase === 2) {
          this.scheduleTone({ when, frequency: 659 * pitch, duration: 0.88, peak: 0.009, wave: 'sine', attack: 0.02, release: 0.58, sustain: 0.24, pan, reverb: 0.2 }, target);
          this.scheduleTone({ when: when + 0.04, frequency: 988 * pitch, duration: 0.7, peak: 0.004, wave: 'sine', attack: 0.02, release: 0.5, sustain: 0.2, pan: -pan * 0.6, reverb: 0.18 }, target);
        } else {
          this.scheduleTone({ when, frequency: 440 * pitch, endFrequency: 523 * pitch, duration: 0.42, peak: 0.006, wave: 'triangle', attack: 0.03, release: 0.26, pan, reverb: 0.16 }, target);
        }
        return 1.75 + fraction(3) * 1.35;
      case 'route':
        if (phase === 0) {
          this.scheduleNoise({ when, duration: 0.66, peak: 0.016, filterType: 'bandpass', filterFrequency: 860, filterEnd: 1380, q: 0.5, attack: 0.14, pan, panTo: -pan * 0.7 }, target);
        } else if (phase === 1) {
          this.scheduleTone({ when, frequency: 1240 * pitch, endFrequency: 1510 * pitch, duration: 0.1, peak: 0.016, wave: 'sine', pan, panTo: pan + 0.22 }, target);
          this.scheduleTone({ when: when + 0.13, frequency: 1390 * pitch, endFrequency: 1690 * pitch, duration: 0.1, peak: 0.011, wave: 'sine', pan: pan + 0.22 }, target);
        } else if (phase === 2) {
          this.scheduleNoise({ when, duration: 0.29, peak: 0.012, filterType: 'bandpass', filterFrequency: 1850, filterEnd: 1150, q: 0.6, pan: -pan }, target);
        } else {
          this.scheduleTone({ when, frequency: 587 * pitch, endFrequency: 698 * pitch, duration: 0.38, peak: 0.007, wave: 'sine', attack: 0.03, release: 0.24, pan, reverb: 0.12 }, target);
        }
        return 1.35 + fraction(3) * 1.55;
      case 'forest':
        if (phase === 0) {
          this.scheduleTone({ when, frequency: 1690 * pitch, endFrequency: 1920 * pitch, duration: 0.13, peak: 0.014, wave: 'sine', pan, panTo: pan + 0.16 }, target);
          this.scheduleTone({ when: when + 0.17, frequency: 1510 * pitch, endFrequency: 1760 * pitch, duration: 0.1, peak: 0.01, wave: 'sine', pan: pan + 0.16 }, target);
        } else if (phase === 1) {
          this.scheduleNoise({ when, duration: 0.84, peak: 0.017, filterType: 'bandpass', filterFrequency: 1120, filterEnd: 690, q: 0.48, attack: 0.2, pan, panTo: -pan }, target);
        } else if (phase === 2) {
          this.scheduleTone({ when, frequency: 188 * pitch, endFrequency: 112 * pitch, duration: 0.16, peak: 0.017, wave: 'triangle', attack: 0.003, release: 0.12, pan }, target);
          this.scheduleNoise({ when, duration: 0.08, peak: 0.008, filterType: 'bandpass', filterFrequency: 920, q: 1.5, pan }, target);
        } else {
          this.scheduleNoise({ when, duration: 1.05, peak: 0.011, filterType: 'bandpass', filterFrequency: 470, filterEnd: 390, q: 0.35, attack: 0.3, pan: -pan * 0.8 }, target);
        }
        return 1.5 + fraction(3) * 1.65;
      case 'cave':
        if (phase === 0) {
          this.scheduleTone({ when, frequency: 850 * pitch, endFrequency: 375 * pitch, duration: 0.23, peak: 0.021, wave: 'sine', attack: 0.002, release: 0.18, pan, reverb: 0.16 }, target);
          this.scheduleTone({ when: when + 0.08, frequency: 1680 * pitch, endFrequency: 740 * pitch, duration: 0.16, peak: 0.006, wave: 'sine', pan: -pan * 0.5, reverb: 0.12 }, target);
        } else if (phase === 1) {
          this.scheduleNoise({ when, duration: 1.15, peak: 0.016, filterType: 'bandpass', filterFrequency: 330, filterEnd: 175, q: 0.5, attack: 0.32, pan, panTo: -pan * 0.6, reverb: 0.14 }, target);
        } else if (phase === 2) {
          this.scheduleTone({ when, frequency: 640 * pitch, endFrequency: 490 * pitch, duration: 0.38, peak: 0.008, wave: 'sine', attack: 0.008, release: 0.3, pan: -pan * 0.5, reverb: 0.18 }, target);
        } else {
          this.scheduleNoise({ when, duration: 0.56, peak: 0.015, filterType: 'lowpass', filterFrequency: 130, q: 0.8, attack: 0.12, pan }, target);
        }
        return 1.9 + fraction(3) * 1.75;
      case 'indoor':
        if (phase === 0) {
          this.scheduleTone({ when, frequency: 880 * pitch, endFrequency: 1175 * pitch, duration: 0.065, peak: 0.011, wave: 'triangle', release: 0.04 }, target);
        } else if (phase === 1) {
          this.scheduleNoise({ when, duration: 0.9, peak: 0.008, filterType: 'lowpass', filterFrequency: 340, q: 0.7, attack: 0.26, pan, panTo: -pan * 0.8 }, target);
        } else if (phase === 2) {
          this.scheduleNoise({ when, duration: 0.026, peak: 0.009, filterType: 'bandpass', filterFrequency: 2600, q: 2.4, pan }, target);
        } else {
          this.scheduleTone({ when, frequency: 1320 * pitch, duration: 0.44, peak: 0.007, wave: 'sine', attack: 0.004, release: 0.32, sustain: 0.16, pan: -pan * 0.4, reverb: 0.12 }, target);
        }
        return 1.8 + fraction(3) * 1.55;
      case 'gym':
        if (phase === 0) {
          this.scheduleTone({ when, frequency: 72, endFrequency: 142, duration: 0.38, peak: 0.014, wave: 'sawtooth', cutoff: 340, attack: 0.06, release: 0.24, sustain: 0.48, pan: -pan * 0.35 }, target);
        } else if (phase === 1) {
          this.scheduleTone({ when, frequency: 470 * pitch, endFrequency: 255 * pitch, duration: 0.24, peak: 0.011, wave: 'triangle', attack: 0.002, release: 0.16, pan }, target);
          this.scheduleNoise({ when, duration: 0.06, peak: 0.006, filterType: 'bandpass', filterFrequency: 2200, q: 1.6, pan }, target);
        } else if (phase === 2) {
          this.scheduleTone({ when, frequency: 180 * pitch, endFrequency: 620 * pitch, duration: 0.46, peak: 0.009, wave: 'sawtooth', cutoff: 900, cutoffEnd: 2100, attack: 0.08, release: 0.2, sustain: 0.42, pan: pan * 0.55 }, target);
        } else {
          this.scheduleNoise({ when, duration: 0.3, peak: 0.017, filterType: 'lowpass', filterFrequency: 185, q: 0.9, attack: 0.015, pan }, target);
        }
        return 1.45 + fraction(3) * 1.45;
    }
  }

  private startTrack(id: MusicTrackId): void {
    const context = this.context;
    const master = this.master;
    if (!context || !master) return;
    if (this.current?.id === id) return;

    const previous = this.current;
    if (previous) this.retireTrack(previous);

    const definition = TRACKS[id];
    const parsed = parseTrackBars(definition);
    const stepDuration = 60 / definition.bpm / STEPS_PER_BEAT;
    const now = context.currentTime;

    const bus = context.createGain();
    const leadOut = context.createGain();
    const padOut = context.createGain();
    const padPump = context.createGain();
    const arpOut = context.createGain();
    const keysOut = context.createGain();
    const bassOut = context.createGain();
    const drumOut = context.createGain();

    const reverbSend = context.createGain();
    const reverb = context.createConvolver();
    const reverbReturn = context.createGain();
    reverbSend.gain.value = definition.reverb * 0.62;
    reverb.buffer = this.ensureReverbBuffer(context);
    reverbReturn.gain.value = 0.78;
    reverbSend.connect(reverb);
    reverb.connect(reverbReturn);
    reverbReturn.connect(bus);

    const delaySend = context.createGain();
    const delayLeft = context.createDelay(1.5);
    const delayRight = context.createDelay(1.5);
    const feedbackLeft = context.createGain();
    const feedbackRight = context.createGain();
    const delayPanLeft = context.createStereoPanner();
    const delayPanRight = context.createStereoPanner();
    const delayReturn = context.createGain();
    const delaySeconds = stepDuration * 3;
    delaySend.gain.value = definition.delay * 0.72;
    delayLeft.delayTime.value = delaySeconds;
    delayRight.delayTime.value = delaySeconds;
    feedbackLeft.gain.value = 0.55;
    feedbackRight.gain.value = 0.55;
    delayPanLeft.pan.value = -0.72;
    delayPanRight.pan.value = 0.72;
    delayReturn.gain.value = 0.82;
    delaySend.connect(delayLeft);
    delayLeft.connect(delayPanLeft);
    delayPanLeft.connect(delayReturn);
    delayLeft.connect(feedbackLeft);
    feedbackLeft.connect(delayRight);
    delayRight.connect(delayPanRight);
    delayPanRight.connect(delayReturn);
    delayRight.connect(feedbackRight);
    feedbackRight.connect(delayLeft);
    delayReturn.connect(bus);

    bus.gain.setValueAtTime(0, now);
    bus.gain.linearRampToValueAtTime(1, now + 0.06);
    bus.connect(master);

    padPump.gain.value = 1;
    leadOut.connect(bus);
    padOut.connect(padPump);
    padPump.connect(bus);
    arpOut.connect(bus);
    keysOut.connect(bus);
    bassOut.connect(bus);
    drumOut.connect(bus);

    leadOut.connect(reverbSend);
    padOut.connect(reverbSend);
    arpOut.connect(reverbSend);
    keysOut.connect(reverbSend);
    drumOut.connect(reverbSend);

    leadOut.connect(delaySend);
    arpOut.connect(delaySend);
    keysOut.connect(delaySend);

    const padAtStep: Array<SequenceEvent | null> = Array.from({ length: parsed.steps }, () => null);
    for (const [startStep, event] of parsed.pad) {
      for (let offset = 0; offset < event.duration; offset += 1) {
        padAtStep[(startStep + offset) % parsed.steps] = event;
      }
    }

    const arpEvents = new Map<number, SequenceEvent>();
    if (definition.arpMode !== 'none') {
      const rate = Math.max(1, Math.round(definition.arpRate));
      for (let step = 0; step < parsed.steps; step += rate) {
        const chord = padAtStep[step];
        if (!chord || chord.notes.length === 0) continue;
        const ordered = this.arpOrder(chord.notes, definition.arpMode);
        const index = Math.floor(step / rate) % ordered.length;
        arpEvents.set(step, { notes: [ordered[index]], duration: rate });
      }
    }

    const track: PlayingTrack = {
      id,
      bus,
      leadOut,
      padOut,
      padPump,
      arpOut,
      keysOut,
      bassOut,
      drumOut,
      step: 0,
      nextStepTime: now + 0.07,
      stepDuration,
      parsed,
      padAtStep,
      arpEvents,
      cleanupNodes: [
        bus,
        leadOut,
        padOut,
        padPump,
        arpOut,
        keysOut,
        bassOut,
        drumOut,
        reverbSend,
        reverb,
        reverbReturn,
        delaySend,
        delayLeft,
        delayRight,
        feedbackLeft,
        feedbackRight,
        delayPanLeft,
        delayPanRight,
        delayReturn
      ]
    };
    this.current = track;
    this.scheduleAhead();
  }

  private retireTrack(track: PlayingTrack): void {
    const context = this.context;
    if (!context) return;
    const now = context.currentTime;
    track.bus.gain.cancelScheduledValues(now);
    track.bus.gain.setValueAtTime(Math.max(0.0001, track.bus.gain.value), now);
    track.bus.gain.linearRampToValueAtTime(0, now + CROSSFADE_SECONDS);
    window.setTimeout(() => {
      for (const node of track.cleanupNodes) {
        try {
          node.disconnect();
        } catch {}
      }
    }, Math.ceil(CROSSFADE_SECONDS * 1000) + 100);
  }

  private arpOrder(notes: string[], mode: TrackDefinition['arpMode']): string[] {
    const ascending = [...notes].sort((left, right) => (noteFrequency(left) ?? 0) - (noteFrequency(right) ?? 0));
    if (ascending.length === 0) return ascending;
    if (mode === 'updown' && ascending.length > 2) {
      return [...ascending, ...ascending.slice(1, -1).reverse()];
    }
    if (mode === 'pulse' && ascending.length > 1) {
      const top = ascending[ascending.length - 1];
      const color = ascending.length > 2 ? ascending[1] : ascending[0];
      return [ascending[0], top, color, top];
    }
    return ascending;
  }

  private scheduleStep(track: PlayingTrack, step: number, when: number): void {
    const definition = TRACKS[track.id];
    const stepSeconds = track.stepDuration;

    const leadEvent = track.parsed.lead.get(step);
    if (leadEvent) {
      const duration = leadEvent.duration * stepSeconds;
      for (const note of leadEvent.notes) {
        const frequency = noteFrequency(note);
        if (frequency !== null) this.playLead(track, definition, frequency, when, duration);
      }
    }

    const padEvent = track.parsed.pad.get(step);
    if (padEvent) {
      this.playPad(track, definition, padEvent.notes, when, padEvent.duration * stepSeconds);
    }

    const arpEvent = track.arpEvents.get(step);
    if (arpEvent) {
      for (const note of arpEvent.notes) {
        const frequency = noteFrequency(note);
        if (frequency !== null) this.playArp(track, definition, frequency, when, step);
      }
    }

    if (definition.keysSteps.includes(step % BAR_STEP_COUNT)) {
      const chord = track.padAtStep[step];
      if (chord) this.playKeys(track, definition, chord.notes, when);
    }

    const bassEvent = track.parsed.bass.get(step);
    if (bassEvent) {
      const duration = bassEvent.duration * stepSeconds;
      for (const note of bassEvent.notes) {
        const frequency = noteFrequency(note);
        if (frequency !== null) this.playBass(track, definition, frequency, when, duration);
      }
    }

    const hits = track.parsed.drums.get(step);
    if (hits) {
      for (const hit of hits) this.playDrum(track, hit, when, definition.drumGain, step);
      if (hits.includes('K')) this.duckPad(track, definition, when);
    }
  }

  private playLead(
    track: PlayingTrack,
    definition: TrackDefinition,
    frequency: number,
    when: number,
    duration: number
  ): void {
    const source = track.leadOut;
    const gain = definition.leadGain;
    const total = Math.max(0.09, duration);

    if (definition.leadTimbre === 'synth') {
      this.scheduleTone({
        when,
        frequency,
        duration: total,
        peak: 0.075 * gain,
        wave: 'sawtooth',
        detune: -7,
        cutoff: 4400,
        cutoffEnd: 1550,
        resonance: 2.2,
        attack: 0.008,
        release: Math.min(0.16, total * 0.35),
        sustain: 0.58,
        pan: -0.18
      }, source);
      this.scheduleTone({
        when,
        frequency,
        duration: total,
        peak: 0.06 * gain,
        wave: 'square',
        detune: 7,
        cutoff: 3300,
        cutoffEnd: 1200,
        resonance: 1.8,
        attack: 0.008,
        release: Math.min(0.16, total * 0.35),
        sustain: 0.55,
        pan: 0.18
      }, source);
      this.scheduleTone({
        when,
        frequency,
        duration: total,
        peak: 0.035 * gain,
        wave: 'sine',
        attack: 0.01,
        release: Math.min(0.14, total * 0.32),
        sustain: 0.65
      }, source);
      return;
    }

    if (definition.leadTimbre === 'bell') {
      const partials: Array<[number, number, number, number]> = [
        [1, 1, 0, 0],
        [2.01, 0.28, -0.25, 1],
        [3.03, 0.15, 0.3, 2],
        [4.47, 0.08, -0.1, 3]
      ];
      for (const [ratio, level, pan, order] of partials) {
        const partialDuration = total * (order === 0 ? 1 : order === 1 ? 0.72 : order === 2 ? 0.56 : 0.44);
        this.scheduleTone({
          when,
          frequency: frequency * ratio,
          duration: Math.max(0.11, partialDuration),
          peak: 0.125 * gain * level,
          wave: 'sine',
          attack: 0.002,
          release: Math.max(0.09, Math.min(0.42, partialDuration * 0.62)),
          sustain: 0.28,
          pan
        }, source);
      }
      return;
    }

    if (definition.leadTimbre === 'flute') {
      this.scheduleTone({
        when,
        frequency,
        duration: total,
        peak: 0.125 * gain,
        wave: 'triangle',
        attack: 0.055,
        release: Math.min(0.2, total * 0.38),
        sustain: 0.82,
        cutoff: 4200,
        cutoffEnd: 2800,
        resonance: 0.8,
        vibratoRate: 5.1,
        vibratoDepth: 3.2,
        pan: -0.08
      }, source);
      this.scheduleTone({
        when,
        frequency: frequency * 2,
        duration: total,
        peak: 0.03 * gain,
        wave: 'sine',
        attack: 0.075,
        release: Math.min(0.16, total * 0.3),
        sustain: 0.65,
        vibratoRate: 5.1,
        vibratoDepth: 5.2,
        pan: 0.12
      }, source);
      if (total > 0.24) {
        this.scheduleNoise({
          when,
          duration: Math.min(0.19, total * 0.35),
          peak: 0.016 * gain,
          filterType: 'bandpass',
          filterFrequency: Math.min(3600, frequency * 5),
          q: 0.85,
          attack: 0.02,
          pan: -0.08
        }, source);
      }
      return;
    }

    this.scheduleTone({
      when,
      frequency,
      duration: total,
      peak: 0.13 * gain,
      wave: 'triangle',
      attack: 0.003,
      release: Math.min(0.18, total * 0.38),
      sustain: 0.18,
      cutoff: 4800,
      cutoffEnd: 850,
      resonance: 0.9,
      pan: -0.1
    }, source);
    this.scheduleTone({
      when,
      frequency,
      duration: Math.max(0.08, total * 0.7),
      peak: 0.042 * gain,
      wave: 'sawtooth',
      detune: 5,
      attack: 0.002,
      release: Math.min(0.12, total * 0.3),
      sustain: 0.12,
      cutoff: 3500,
      cutoffEnd: 700,
      resonance: 1.2,
      pan: 0.14
    }, source);
  }

  private playPad(
    track: PlayingTrack,
    definition: TrackDefinition,
    notes: string[],
    when: number,
    duration: number
  ): void {
    const total = Math.max(0.8, duration);
    const frequencies = notes
      .map((note) => noteFrequency(note))
      .filter((value): value is number => value !== null)
      .sort((left, right) => left - right);
    frequencies.forEach((frequency, index) => {
      for (const direction of [-1, 1]) {
        this.scheduleTone({
          when,
          frequency,
          duration: total,
          peak: 0.03 * definition.padGain * (index === 0 ? 1 : 0.88),
          wave: 'sawtooth',
          detune: direction * (6 + index * 0.8),
          cutoff: Math.min(2200, 760 + frequency * 0.7),
          cutoffEnd: Math.min(1700, 560 + frequency * 0.5),
          resonance: 0.9,
          attack: Math.min(0.24, total * 0.16),
          release: Math.min(0.72, total * 0.32),
          sustain: 0.84,
          pan: direction * (0.42 + index * 0.03)
        }, track.padOut);
      }
      this.scheduleTone({
        when,
        frequency,
        duration: total,
        peak: 0.014 * definition.padGain,
        wave: 'sine',
        attack: Math.min(0.28, total * 0.18),
        release: Math.min(0.7, total * 0.3),
        sustain: 0.85
      }, track.padOut);
    });
  }

  private playArp(
    track: PlayingTrack,
    definition: TrackDefinition,
    frequency: number,
    when: number,
    step: number
  ): void {
    const rate = Math.max(1, Math.round(definition.arpRate));
    const duration = Math.max(0.11, track.stepDuration * rate * 0.72);
    const direction = Math.floor(step / rate) % 2 === 0 ? -1 : 1;
    const pan = direction * 0.36;
    const gain = definition.arpGain;
    this.scheduleTone({
      when,
      frequency,
      duration,
      peak: 0.068 * gain,
      wave: 'triangle',
      attack: 0.003,
      release: Math.min(0.13, duration * 0.55),
      sustain: 0.15,
      cutoff: 5200,
      cutoffEnd: 1400,
      resonance: 1.1,
      pan
    }, track.arpOut);
    this.scheduleTone({
      when,
      frequency: frequency * 2,
      duration: Math.max(0.07, duration * 0.72),
      peak: 0.022 * gain,
      wave: 'sine',
      attack: 0.003,
      release: 0.08,
      sustain: 0.08,
      pan: -pan * 0.6
    }, track.arpOut);
  }

  private playKeys(
    track: PlayingTrack,
    definition: TrackDefinition,
    notes: string[],
    when: number
  ): void {
    const duration = Math.max(0.2, track.stepDuration * 2.5);
    const gain = definition.keysGain;
    const frequencies = notes
      .map((note) => noteFrequency(note))
      .filter((value): value is number => value !== null)
      .sort((left, right) => left - right);
    frequencies.forEach((baseFrequency, index) => {
      const frequency = baseFrequency * 2 < 1800 ? baseFrequency * 2 : baseFrequency;
      const pan = (index % 2 === 0 ? -1 : 1) * 0.28;
      this.scheduleTone({
        when,
        frequency,
        duration,
        peak: 0.05 * gain,
        wave: 'triangle',
        attack: 0.004,
        release: Math.min(0.22, duration * 0.58),
        sustain: 0.22,
        cutoff: 5000,
        cutoffEnd: 1700,
        resonance: 1.2,
        pan
      }, track.keysOut);
      this.scheduleTone({
        when,
        frequency,
        duration: Math.max(0.1, duration * 0.7),
        peak: 0.016 * gain,
        wave: 'sine',
        attack: 0.004,
        release: 0.12,
        sustain: 0.15,
        pan: -pan
      }, track.keysOut);
    });
  }

  private playBass(
    track: PlayingTrack,
    definition: TrackDefinition,
    frequency: number,
    when: number,
    duration: number
  ): void {
    const total = Math.max(0.11, duration);
    const gain = definition.bassGain;
    const subFrequency = frequency >= 90 ? frequency * 0.5 : frequency;

    if (definition.bassStyle === 'drive') {
      this.scheduleTone({
        when,
        frequency,
        duration: total,
        peak: 0.085 * gain,
        wave: 'sawtooth',
        detune: -3,
        cutoff: 1900,
        cutoffEnd: 360,
        resonance: 2.1,
        attack: 0.004,
        release: Math.min(0.085, total * 0.35),
        sustain: 0.46
      }, track.bassOut);
      this.scheduleTone({
        when,
        frequency,
        duration: total,
        peak: 0.052 * gain,
        wave: 'square',
        detune: 4,
        cutoff: 1300,
        cutoffEnd: 320,
        resonance: 1.6,
        attack: 0.004,
        release: Math.min(0.08, total * 0.35),
        sustain: 0.4,
        pan: 0.08
      }, track.bassOut);
      this.scheduleTone({
        when,
        frequency: subFrequency,
        duration: total,
        peak: 0.085 * gain,
        wave: 'sine',
        attack: 0.008,
        release: Math.min(0.09, total * 0.4),
        sustain: 0.66
      }, track.bassOut);
      return;
    }

    if (definition.bassStyle === 'sub') {
      this.scheduleTone({
        when,
        frequency,
        duration: total,
        peak: 0.17 * gain,
        wave: 'sine',
        attack: 0.012,
        release: Math.min(0.13, total * 0.45),
        sustain: 0.75,
        cutoff: 240
      }, track.bassOut);
      this.scheduleTone({
        when,
        frequency,
        duration: Math.max(0.1, total * 0.86),
        peak: 0.04 * gain,
        wave: 'triangle',
        attack: 0.02,
        release: Math.min(0.12, total * 0.35),
        sustain: 0.7,
        cutoff: 320,
        pan: -0.05
      }, track.bassOut);
      return;
    }

    this.scheduleTone({
      when,
      frequency,
      duration: total,
      peak: 0.15 * gain,
      wave: 'triangle',
      attack: 0.006,
      release: Math.min(0.1, total * 0.4),
      sustain: 0.55,
      cutoff: 580,
      cutoffEnd: 240,
      resonance: 0.7
    }, track.bassOut);
    this.scheduleTone({
      when,
      frequency,
      duration: total,
      peak: 0.07 * gain,
      wave: 'sine',
      attack: 0.008,
      release: Math.min(0.09, total * 0.4),
      sustain: 0.64
    }, track.bassOut);
  }

  private playDrum(
    track: PlayingTrack,
    token: string,
    when: number,
    drumGain: number,
    step: number
  ): void {
    const out = track.drumOut;
    const gain = clamp(drumGain, 0.3, 1.25);

    switch (token) {
      case 'K':
        this.scheduleTone({
          when,
          frequency: 168,
          endFrequency: 44,
          duration: 0.34,
          peak: 0.43 * gain,
          wave: 'sine',
          attack: 0.002,
          release: 0.24,
          sustain: 0.28
        }, out);
        this.scheduleNoise({
          when,
          duration: 0.026,
          peak: 0.095 * gain,
          filterType: 'highpass',
          filterFrequency: 1700,
          q: 0.8,
          attack: 0.001
        }, out);
        break;
      case 'S':
        this.scheduleNoise({
          when,
          duration: 0.17,
          peak: 0.26 * gain,
          filterType: 'bandpass',
          filterFrequency: 1750,
          q: 0.75,
          attack: 0.001
        }, out);
        this.scheduleTone({
          when,
          frequency: 205,
          endFrequency: 132,
          duration: 0.11,
          peak: 0.11 * gain,
          wave: 'triangle',
          attack: 0.001,
          release: 0.095,
          sustain: 0.2
        }, out);
        break;
      case 'C':
        for (const offset of [0, 0.012, 0.024]) {
          this.scheduleNoise({
            when: when + offset,
            duration: 0.07,
            peak: 0.17 * gain,
            filterType: 'bandpass',
            filterFrequency: 1450,
            q: 1.25,
            attack: 0.001,
            pan: offset === 0 ? -0.12 : 0.12
          }, out);
        }
        this.scheduleNoise({
          when: when + 0.032,
          duration: 0.15,
          peak: 0.105 * gain,
          filterType: 'bandpass',
          filterFrequency: 1650,
          q: 1.05,
          attack: 0.003
        }, out);
        break;
      case 'H':
        this.scheduleNoise({
          when,
          duration: 0.042,
          peak: 0.105 * gain,
          filterType: 'highpass',
          filterFrequency: 7200,
          q: 0.6,
          attack: 0.001,
          pan: 0.1
        }, out);
        break;
      case 'O':
        this.scheduleNoise({
          when,
          duration: 0.25,
          peak: 0.12 * gain,
          filterType: 'highpass',
          filterFrequency: 6200,
          q: 0.55,
          attack: 0.002,
          pan: -0.08
        }, out);
        break;
      case 'T':
        this.scheduleTone({
          when,
          frequency: 158,
          endFrequency: 94,
          duration: 0.21,
          peak: 0.24 * gain,
          wave: 'sine',
          attack: 0.002,
          release: 0.17,
          sustain: 0.26,
          pan: step % 2 === 0 ? -0.22 : 0.22
        }, out);
        break;
      case 'R':
        this.scheduleTone({
          when,
          frequency: 1850,
          endFrequency: 1500,
          duration: 0.045,
          peak: 0.075 * gain,
          wave: 'triangle',
          attack: 0.001,
          release: 0.035,
          sustain: 0.2
        }, out);
        this.scheduleNoise({
          when,
          duration: 0.05,
          peak: 0.12 * gain,
          filterType: 'bandpass',
          filterFrequency: 2400,
          q: 2.1,
          attack: 0.001
        }, out);
        break;
      case 'Y':
        this.scheduleNoise({
          when,
          duration: 0.95,
          peak: 0.16 * gain,
          filterType: 'highpass',
          filterFrequency: 4300,
          filterEnd: 7600,
          q: 0.55,
          attack: 0.003,
          pan: -0.15,
          panTo: 0.2
        }, out);
        this.scheduleTone({
          when,
          frequency: 520,
          endFrequency: 410,
          duration: 0.52,
          peak: 0.032 * gain,
          wave: 'triangle',
          attack: 0.003,
          release: 0.45,
          sustain: 0.18,
          pan: 0.12
        }, out);
        break;
      case 'X':
        this.scheduleNoise({
          when,
          duration: 0.055,
          peak: 0.075 * gain,
          filterType: 'bandpass',
          filterFrequency: 6200,
          q: 2.4,
          attack: 0.001,
          pan: step % 4 < 2 ? -0.24 : 0.24
        }, out);
        break;
      case 'Q':
        this.scheduleNoise({
          when,
          duration: 0.18,
          peak: 0.09 * gain,
          filterType: 'bandpass',
          filterFrequency: 1200,
          filterEnd: 4800,
          q: 2.1,
          attack: 0.025
        }, out);
        this.scheduleTone({
          when,
          frequency: 145,
          endFrequency: 78,
          duration: 0.19,
          peak: 0.14 * gain,
          wave: 'sine',
          attack: 0.002,
          release: 0.16,
          sustain: 0.22
        }, out);
        break;
    }
  }

  private duckPad(track: PlayingTrack, definition: TrackDefinition, when: number): void {
    const amount = clamp(definition.pump, 0, 0.65);
    if (amount <= 0) return;
    const param = track.padPump.gain;
    param.cancelScheduledValues(when);
    param.setTargetAtTime(1 - amount, when, 0.012);
    param.setTargetAtTime(1, when + 0.075, 0.14);
  }

  private scheduleTone(options: ToneBurstOptions, target: AudioNode): void {
    const context = this.context;
    if (!context) return;
    const total = Math.max(0.02, options.duration);
    const start = Math.max(options.when, context.currentTime);
    const peak = Math.max(0.0002, options.peak);
    const attack = clamp(options.attack ?? Math.min(0.008, total * 0.25), 0.001, total * 0.45);
    const release = clamp(options.release ?? Math.min(0.12, total * 0.5), 0.006, total * 0.75);
    const attackEnd = start + attack;
    const releaseStart = Math.max(attackEnd, start + total - release);
    const sustainLevel = Math.max(0.0002, peak * clamp(options.sustain ?? 0.65, 0.02, 1));
    const decayEnd = Math.min(releaseStart, attackEnd + Math.max(0.002, (releaseStart - attackEnd) * 0.35));

    const oscillator = context.createOscillator();
    oscillator.type = options.wave ?? 'sine';
    oscillator.frequency.setValueAtTime(safeFrequency(options.frequency), start);
    if (options.endFrequency !== undefined && options.endFrequency !== options.frequency) {
      oscillator.frequency.exponentialRampToValueAtTime(safeFrequency(options.endFrequency), start + total);
    }
    if (options.detune !== undefined) oscillator.detune.setValueAtTime(options.detune, start);

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    const cutoff = safeFrequency(options.cutoff ?? 9000);
    const cutoffEnd = safeFrequency(options.cutoffEnd ?? options.cutoff ?? 9000);
    filter.frequency.setValueAtTime(cutoff, start);
    if (cutoffEnd !== cutoff) filter.frequency.exponentialRampToValueAtTime(cutoffEnd, start + total);
    filter.Q.value = options.resonance ?? 0.7;

    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(peak, attackEnd);
    if (decayEnd > attackEnd + 0.002) {
      envelope.gain.exponentialRampToValueAtTime(sustainLevel, decayEnd);
    } else {
      envelope.gain.setValueAtTime(sustainLevel, attackEnd);
    }
    if (releaseStart > decayEnd + 0.002) envelope.gain.setValueAtTime(sustainLevel, releaseStart);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + total);

    oscillator.connect(filter);
    filter.connect(envelope);

    let tail: AudioNode = envelope;
    const panStart = options.pan ?? 0;
    if (options.pan !== undefined || options.panTo !== undefined) {
      const panner = context.createStereoPanner();
      panner.pan.setValueAtTime(clamp(panStart, -1, 1), start);
      if (options.panTo !== undefined && options.panTo !== panStart) {
        panner.pan.linearRampToValueAtTime(clamp(options.panTo, -1, 1), start + total);
      }
      envelope.connect(panner);
      tail = panner;
    }
    tail.connect(target);

    let send: GainNode | null = null;
    const reverbAmount = options.reverb ?? 0;
    if (options.reverbSend && reverbAmount > 0) {
      send = context.createGain();
      send.gain.value = reverbAmount;
      tail.connect(send);
      send.connect(options.reverbSend);
    }

    let lfo: OscillatorNode | null = null;
    let lfoDepth: GainNode | null = null;
    if (options.vibratoRate && options.vibratoDepth) {
      lfo = context.createOscillator();
      lfoDepth = context.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(options.vibratoRate, start);
      lfoDepth.gain.setValueAtTime(options.vibratoDepth, start);
      lfo.connect(lfoDepth);
      lfoDepth.connect(oscillator.frequency);
      lfo.start(start);
      lfo.stop(start + total + 0.04);
    }

    oscillator.start(start);
    oscillator.stop(start + total + 0.04);
    oscillator.addEventListener('ended', () => {
      try {
        tail.disconnect();
      } catch {}
      if (send) {
        try {
          send.disconnect();
        } catch {}
      }
      if (lfo) {
        try {
          lfo.disconnect();
        } catch {}
      }
      if (lfoDepth) {
        try {
          lfoDepth.disconnect();
        } catch {}
      }
    });
  }

  private scheduleNoise(options: NoiseBurstOptions, target: AudioNode): void {
    const context = this.context;
    if (!context) return;
    const total = Math.max(0.015, options.duration);
    const start = Math.max(options.when, context.currentTime);
    const peak = Math.max(0.0002, options.peak);
    const attack = clamp(options.attack ?? 0.002, 0.0008, total * 0.45);

    const source = context.createBufferSource();
    source.buffer = this.ensureNoiseBuffer(context);

    const filter = context.createBiquadFilter();
    filter.type = options.filterType ?? 'bandpass';
    const filterFrequency = safeFrequency(options.filterFrequency);
    const filterEnd = safeFrequency(options.filterEnd ?? options.filterFrequency);
    filter.frequency.setValueAtTime(filterFrequency, start);
    if (filterEnd !== filterFrequency) filter.frequency.exponentialRampToValueAtTime(filterEnd, start + total);
    filter.Q.value = options.q ?? 0.9;

    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(peak, start + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + total);

    source.connect(filter);
    filter.connect(envelope);
    let tail: AudioNode = envelope;
    const panStart = options.pan ?? 0;
    if (options.pan !== undefined || options.panTo !== undefined) {
      const panner = context.createStereoPanner();
      panner.pan.setValueAtTime(clamp(panStart, -1, 1), start);
      if (options.panTo !== undefined && options.panTo !== panStart) {
        panner.pan.linearRampToValueAtTime(clamp(options.panTo, -1, 1), start + total);
      }
      envelope.connect(panner);
      tail = panner;
    }
    tail.connect(target);

    let send: GainNode | null = null;
    const reverbAmount = options.reverb ?? 0;
    if (options.reverbSend && reverbAmount > 0) {
      send = context.createGain();
      send.gain.value = reverbAmount;
      tail.connect(send);
      send.connect(options.reverbSend);
    }

    const offset = Math.min(1.7, Math.abs(Math.sin(options.when * 0.731 + options.filterFrequency * 0.001)) * 1.7);
    source.start(start, offset, total);
    source.stop(start + total + 0.025);
    source.addEventListener('ended', () => {
      try {
        tail.disconnect();
      } catch {}
      if (send) {
        try {
          send.disconnect();
        } catch {}
      }
    });
  }

  private sfxTone(options: SfxToneOptions): void {
    const context = this.context;
    if (!context || !this.sfxBus) return;
    this.scheduleTone({
      ...options,
      when: Math.max(options.when, context.currentTime),
      reverbSend: this.sfxReverbSend,
      reverb: options.reverb ?? 0.1
    }, this.sfxBus);
  }

  private sfxNoise(options: SfxNoiseOptions): void {
    const context = this.context;
    if (!context || !this.sfxBus) return;
    this.scheduleNoise({
      ...options,
      when: Math.max(options.when, context.currentTime),
      reverbSend: this.sfxReverbSend,
      reverb: options.reverb ?? 0.1
    }, this.sfxBus);
  }

  private sfxBell(when: number, frequency: number, duration: number, peak: number, pan = 0): void {
    this.sfxTone({
      when,
      frequency,
      duration,
      peak,
      wave: 'sine',
      attack: 0.002,
      release: Math.min(0.28, duration * 0.6),
      sustain: 0.28,
      pan,
      reverb: 0.2
    });
    this.sfxTone({
      when,
      frequency: frequency * 2.01,
      duration: Math.max(0.1, duration * 0.58),
      peak: peak * 0.24,
      wave: 'sine',
      attack: 0.002,
      release: Math.max(0.08, duration * 0.35),
      sustain: 0.2,
      pan: -pan,
      reverb: 0.16
    });
  }

  private synthesizeSfx(id: SfxId): void {
    const context = this.context;
    if (!context || !this.sfxBus) return;
    const now = context.currentTime + 0.004;

    switch (id) {
      case 'uiClick':
        this.sfxTone({
          when: now,
          frequency: 760,
          endFrequency: 620,
          duration: 0.065,
          peak: 0.14,
          wave: 'sine',
          attack: 0.001,
          release: 0.05,
          sustain: 0.22,
          pan: -0.08,
          reverb: 0.035
        });
        this.sfxNoise({
          when: now,
          duration: 0.028,
          peak: 0.036,
          filterType: 'bandpass',
          filterFrequency: 3100,
          q: 1.2,
          attack: 0.001,
          reverb: 0.025
        });
        break;
      case 'confirm':
        this.sfxBell(now, 1046.5, 0.18, 0.105, -0.15);
        this.sfxBell(now + 0.07, 1318.5, 0.24, 0.11, 0.15);
        this.sfxTone({
          when: now + 0.02,
          frequency: 523.25,
          duration: 0.18,
          peak: 0.05,
          wave: 'triangle',
          attack: 0.01,
          release: 0.12,
          sustain: 0.4,
          reverb: 0.14
        });
        break;
      case 'cancel':
        this.sfxTone({
          when: now,
          frequency: 880,
          endFrequency: 659.25,
          duration: 0.17,
          peak: 0.11,
          wave: 'triangle',
          attack: 0.003,
          release: 0.12,
          sustain: 0.35,
          reverb: 0.09
        });
        this.sfxTone({
          when: now + 0.055,
          frequency: 659.25,
          endFrequency: 440,
          duration: 0.2,
          peak: 0.085,
          wave: 'sine',
          attack: 0.004,
          release: 0.14,
          sustain: 0.28,
          reverb: 0.09
        });
        this.sfxNoise({
          when: now,
          duration: 0.05,
          peak: 0.035,
          filterType: 'lowpass',
          filterFrequency: 1200,
          q: 0.7,
          attack: 0.002,
          reverb: 0.04
        });
        break;
      case 'warning':
        [784, 622].forEach((frequency, index) => {
          const offset = index * 0.145;
          this.sfxTone({
            when: now + offset,
            frequency,
            endFrequency: frequency * 0.88,
            duration: 0.115,
            peak: 0.115,
            wave: 'triangle',
            attack: 0.004,
            release: 0.075,
            sustain: 0.45,
            reverb: 0.1
          });
        });
        this.sfxTone({
          when: now,
          frequency: 155,
          duration: 0.25,
          peak: 0.065,
          wave: 'sine',
          attack: 0.005,
          release: 0.18,
          sustain: 0.5,
          reverb: 0.05
        });
        break;
      case 'step':
        this.sfxTone({
          when: now,
          frequency: 96,
          endFrequency: 48,
          duration: 0.09,
          peak: 0.125,
          wave: 'sine',
          attack: 0.002,
          release: 0.07,
          sustain: 0.2,
          reverb: 0.03
        });
        this.sfxNoise({
          when: now,
          duration: 0.055,
          peak: 0.035,
          filterType: 'lowpass',
          filterFrequency: 620,
          q: 0.7,
          attack: 0.002,
          reverb: 0.02
        });
        break;
      case 'grass':
        this.sfxNoise({
          when: now,
          duration: 0.14,
          peak: 0.09,
          filterType: 'bandpass',
          filterFrequency: 2300,
          filterEnd: 1200,
          q: 0.8,
          attack: 0.015,
          pan: -0.12,
          panTo: 0.18,
          reverb: 0.05
        });
        this.sfxNoise({
          when: now + 0.025,
          duration: 0.09,
          peak: 0.038,
          filterType: 'highpass',
          filterFrequency: 4200,
          q: 0.7,
          attack: 0.008,
          pan: 0.2,
          reverb: 0.04
        });
        break;
      case 'bump':
        this.sfxTone({
          when: now,
          frequency: 128,
          endFrequency: 45,
          duration: 0.17,
          peak: 0.22,
          wave: 'sine',
          attack: 0.002,
          release: 0.13,
          sustain: 0.22,
          reverb: 0.07
        });
        this.sfxNoise({
          when: now,
          duration: 0.09,
          peak: 0.085,
          filterType: 'lowpass',
          filterFrequency: 480,
          filterEnd: 240,
          q: 0.7,
          attack: 0.002,
          reverb: 0.06
        });
        break;
      case 'dialogue':
        this.sfxTone({
          when: now,
          frequency: 340,
          endFrequency: 410,
          duration: 0.085,
          peak: 0.075,
          wave: 'triangle',
          attack: 0.004,
          release: 0.05,
          sustain: 0.35,
          pan: -0.06,
          reverb: 0.06
        });
        this.sfxNoise({
          when: now,
          duration: 0.035,
          peak: 0.028,
          filterType: 'highpass',
          filterFrequency: 2600,
          q: 0.6,
          attack: 0.002,
          reverb: 0.03
        });
        break;
      case 'correct':
        [783.99, 1046.5, 1318.51, 1567.98].forEach((frequency, index) => {
          this.sfxBell(now + index * 0.065, frequency, 0.24 + index * 0.035, 0.09, (index % 2 === 0 ? -1 : 1) * 0.16);
        });
        [523.25, 659.25, 783.99].forEach((frequency, index) => {
          this.sfxTone({
            when: now + index * 0.02,
            frequency,
            duration: 0.42,
            peak: 0.032,
            wave: 'triangle',
            attack: 0.02,
            release: 0.24,
            sustain: 0.6,
            pan: (index - 1) * 0.2,
            reverb: 0.1
          });
        });
        this.sfxNoise({
          when: now + 0.12,
          duration: 0.34,
          peak: 0.022,
          filterType: 'highpass',
          filterFrequency: 5200,
          filterEnd: 7800,
          q: 0.7,
          attack: 0.08,
          reverb: 0.16
        });
        break;
      case 'wrong':
        this.sfxTone({
          when: now,
          frequency: 246.94,
          endFrequency: 155.56,
          duration: 0.32,
          peak: 0.115,
          wave: 'sawtooth',
          cutoff: 1100,
          cutoffEnd: 380,
          resonance: 1.7,
          attack: 0.006,
          release: 0.22,
          sustain: 0.42,
          pan: -0.12,
          reverb: 0.09
        });
        this.sfxTone({
          when: now + 0.025,
          frequency: 233.08,
          endFrequency: 146.83,
          duration: 0.34,
          peak: 0.075,
          wave: 'triangle',
          detune: 9,
          attack: 0.008,
          release: 0.24,
          sustain: 0.4,
          pan: 0.16,
          reverb: 0.08
        });
        this.sfxNoise({
          when: now,
          duration: 0.19,
          peak: 0.055,
          filterType: 'lowpass',
          filterFrequency: 760,
          filterEnd: 220,
          q: 0.85,
          attack: 0.008,
          reverb: 0.04
        });
        break;
      case 'encounterWild':
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((frequency, index) => {
          this.sfxBell(now + index * 0.045, frequency, 0.12 + index * 0.02, 0.07, (index % 2 === 0 ? -1 : 1) * 0.25);
        });
        this.sfxNoise({
          when: now,
          duration: 0.26,
          peak: 0.085,
          filterType: 'bandpass',
          filterFrequency: 650,
          filterEnd: 5400,
          q: 1.25,
          attack: 0.16,
          pan: -0.2,
          panTo: 0.24,
          reverb: 0.14
        });
        this.sfxTone({
          when: now + 0.12,
          frequency: 98,
          endFrequency: 54,
          duration: 0.24,
          peak: 0.17,
          wave: 'sine',
          attack: 0.003,
          release: 0.17,
          sustain: 0.34,
          reverb: 0.06
        });
        break;
      case 'encounterTrainer':
        [261.63, 329.63, 392, 523.25].forEach((frequency, index) => {
          this.sfxTone({
            when: now,
            frequency,
            duration: 0.34,
            peak: 0.052,
            wave: 'sawtooth',
            detune: index % 2 === 0 ? -6 : 6,
            cutoff: 2100,
            cutoffEnd: 900,
            resonance: 1.5,
            attack: 0.008,
            release: 0.19,
            sustain: 0.68,
            pan: (index - 1.5) * 0.19,
            reverb: 0.16
          });
        });
        [0, 0.135, 0.27].forEach((offset, index) => {
          this.sfxTone({
            when: now + offset,
            frequency: index === 2 ? 164.81 : 130.81,
            endFrequency: 55,
            duration: 0.19,
            peak: 0.19,
            wave: 'sine',
            attack: 0.002,
            release: 0.15,
            sustain: 0.22,
            reverb: 0.07
          });
          this.sfxNoise({
            when: now + offset,
            duration: 0.09,
            peak: 0.07,
            filterType: 'bandpass',
            filterFrequency: 1600,
            filterEnd: 620,
            q: 0.8,
            attack: 0.002,
            reverb: 0.08
          });
        });
        this.sfxNoise({
          when: now + 0.16,
          duration: 0.48,
          peak: 0.048,
          filterType: 'highpass',
          filterFrequency: 3200,
          filterEnd: 6800,
          q: 0.65,
          attack: 0.2,
          reverb: 0.14
        });
        break;
      case 'attack':
        this.sfxNoise({
          when: now,
          duration: 0.22,
          peak: 0.13,
          filterType: 'bandpass',
          filterFrequency: 1150,
          filterEnd: 5200,
          q: 1.35,
          attack: 0.045,
          pan: -0.28,
          panTo: 0.32,
          reverb: 0.12
        });
        this.sfxTone({
          when: now + 0.02,
          frequency: 248,
          endFrequency: 640,
          duration: 0.2,
          peak: 0.105,
          wave: 'sawtooth',
          cutoff: 2300,
          cutoffEnd: 6200,
          resonance: 2.1,
          attack: 0.018,
          release: 0.13,
          sustain: 0.38,
          pan: -0.16,
          panTo: 0.25,
          reverb: 0.14
        });
        this.sfxTone({
          when: now + 0.015,
          frequency: 496,
          endFrequency: 930,
          duration: 0.18,
          peak: 0.044,
          wave: 'triangle',
          attack: 0.012,
          release: 0.12,
          sustain: 0.3,
          pan: 0.2,
          reverb: 0.12
        });
        break;
      case 'hit':
        this.sfxTone({
          when: now,
          frequency: 176,
          endFrequency: 46,
          duration: 0.22,
          peak: 0.27,
          wave: 'sine',
          attack: 0.001,
          release: 0.18,
          sustain: 0.24,
          cutoff: 620,
          reverb: 0.08
        });
        this.sfxTone({
          when: now,
          frequency: 118,
          endFrequency: 58,
          duration: 0.13,
          peak: 0.12,
          wave: 'sawtooth',
          cutoff: 780,
          cutoffEnd: 260,
          resonance: 1.6,
          attack: 0.001,
          release: 0.1,
          sustain: 0.3,
          reverb: 0.09
        });
        this.sfxNoise({
          when: now,
          duration: 0.095,
          peak: 0.18,
          filterType: 'bandpass',
          filterFrequency: 980,
          filterEnd: 410,
          q: 0.85,
          attack: 0.001,
          pan: -0.08,
          panTo: 0.12,
          reverb: 0.07
        });
        break;
      case 'superEffective':
        this.sfxTone({
          when: now,
          frequency: 205,
          endFrequency: 43,
          duration: 0.31,
          peak: 0.3,
          wave: 'sine',
          attack: 0.001,
          release: 0.25,
          sustain: 0.22,
          reverb: 0.1
        });
        this.sfxNoise({
          when: now,
          duration: 0.16,
          peak: 0.19,
          filterType: 'bandpass',
          filterFrequency: 1450,
          filterEnd: 480,
          q: 0.72,
          attack: 0.001,
          reverb: 0.08
        });
        [1046.5, 1318.51, 1567.98, 2093].forEach((frequency, index) => {
          this.sfxBell(now + 0.035 + index * 0.038, frequency, 0.26 + index * 0.03, 0.082, (index % 2 === 0 ? -1 : 1) * 0.22);
        });
        this.sfxNoise({
          when: now + 0.06,
          duration: 0.36,
          peak: 0.075,
          filterType: 'highpass',
          filterFrequency: 5200,
          filterEnd: 9200,
          q: 0.7,
          attack: 0.05,
          pan: -0.18,
          panTo: 0.22,
          reverb: 0.18
        });
        break;
      case 'faint':
        this.sfxTone({
          when: now,
          frequency: 440,
          endFrequency: 76,
          duration: 0.78,
          peak: 0.12,
          wave: 'sawtooth',
          cutoff: 2300,
          cutoffEnd: 210,
          resonance: 1.5,
          attack: 0.008,
          release: 0.56,
          sustain: 0.5,
          vibratoRate: 6.2,
          vibratoDepth: 10,
          pan: -0.1,
          panTo: 0.16,
          reverb: 0.16
        });
        this.sfxTone({
          when: now + 0.03,
          frequency: 293.66,
          endFrequency: 52,
          duration: 0.82,
          peak: 0.095,
          wave: 'triangle',
          attack: 0.014,
          release: 0.62,
          sustain: 0.48,
          pan: 0.12,
          reverb: 0.14
        });
        this.sfxNoise({
          when: now + 0.06,
          duration: 0.7,
          peak: 0.065,
          filterType: 'lowpass',
          filterFrequency: 1700,
          filterEnd: 170,
          q: 0.8,
          attack: 0.1,
          pan: 0.14,
          panTo: -0.16,
          reverb: 0.1
        });
        break;
      case 'catchThrow':
        this.sfxTone({
          when: now,
          frequency: 170,
          endFrequency: 690,
          duration: 0.29,
          peak: 0.13,
          wave: 'sine',
          attack: 0.025,
          release: 0.13,
          sustain: 0.5,
          pan: -0.42,
          panTo: 0.44,
          reverb: 0.11
        });
        this.sfxNoise({
          when: now + 0.015,
          duration: 0.3,
          peak: 0.11,
          filterType: 'bandpass',
          filterFrequency: 520,
          filterEnd: 3100,
          q: 1.05,
          attack: 0.07,
          pan: -0.38,
          panTo: 0.4,
          reverb: 0.12
        });
        this.sfxBell(now + 0.19, 1396.91, 0.18, 0.062, 0.34);
        this.sfxTone({
          when: now,
          frequency: 110,
          endFrequency: 72,
          duration: 0.12,
          peak: 0.09,
          wave: 'triangle',
          attack: 0.003,
          release: 0.09,
          sustain: 0.25,
          pan: -0.25,
          reverb: 0.05
        });
        break;
      case 'catchShake':
        this.sfxTone({
          when: now,
          frequency: 1120,
          endFrequency: 760,
          duration: 0.065,
          peak: 0.125,
          wave: 'triangle',
          attack: 0.001,
          release: 0.05,
          sustain: 0.2,
          pan: -0.06,
          reverb: 0.08
        });
        this.sfxNoise({
          when: now,
          duration: 0.05,
          peak: 0.08,
          filterType: 'bandpass',
          filterFrequency: 3300,
          filterEnd: 1900,
          q: 2.2,
          attack: 0.001,
          pan: 0.1,
          reverb: 0.07
        });
        this.sfxTone({
          when: now,
          frequency: 185,
          endFrequency: 132,
          duration: 0.085,
          peak: 0.11,
          wave: 'sine',
          attack: 0.002,
          release: 0.07,
          sustain: 0.22,
          reverb: 0.04
        });
        break;
      case 'catchSuccess':
        [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
          this.sfxTone({
            when: now + index * 0.05,
            frequency,
            duration: 0.95,
            peak: 0.038,
            wave: 'triangle',
            attack: 0.035,
            release: 0.55,
            sustain: 0.68,
            pan: (index - 1.5) * 0.18,
            reverb: 0.24
          });
        });
        [783.99, 987.77, 1174.66, 1567.98, 2093].forEach((frequency, index) => {
          this.sfxBell(now + 0.08 + index * 0.085, frequency, 0.42 + index * 0.04, 0.085, (index % 2 === 0 ? -1 : 1) * 0.2);
        });
        this.sfxTone({
          when: now,
          frequency: 261.63,
          duration: 0.86,
          peak: 0.105,
          wave: 'sine',
          attack: 0.025,
          release: 0.48,
          sustain: 0.7,
          reverb: 0.18
        });
        this.sfxNoise({
          when: now + 0.16,
          duration: 0.56,
          peak: 0.038,
          filterType: 'highpass',
          filterFrequency: 4800,
          filterEnd: 8600,
          q: 0.7,
          attack: 0.18,
          pan: -0.22,
          panTo: 0.26,
          reverb: 0.22
        });
        break;
      case 'catchFail':
        [587.33, 493.88, 392].forEach((frequency, index) => {
          this.sfxTone({
            when: now + index * 0.095,
            frequency,
            endFrequency: frequency * 0.9,
            duration: 0.24,
            peak: 0.09,
            wave: 'triangle',
            attack: 0.006,
            release: 0.16,
            sustain: 0.36,
            pan: (index - 1) * 0.16,
            reverb: 0.11
          });
        });
        this.sfxNoise({
          when: now + 0.06,
          duration: 0.34,
          peak: 0.045,
          filterType: 'lowpass',
          filterFrequency: 1150,
          filterEnd: 420,
          q: 0.8,
          attack: 0.025,
          reverb: 0.07
        });
        this.sfxTone({
          when: now + 0.2,
          frequency: 98,
          endFrequency: 58,
          duration: 0.24,
          peak: 0.1,
          wave: 'sine',
          attack: 0.005,
          release: 0.17,
          sustain: 0.3,
          reverb: 0.04
        });
        break;
      case 'heal':
        [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
          this.sfxBell(now + index * 0.075, frequency, 0.52, 0.082, (index % 2 === 0 ? -1 : 1) * 0.18);
          this.sfxTone({
            when: now + index * 0.075,
            frequency: frequency * 0.5,
            duration: 0.62,
            peak: 0.036,
            wave: 'sine',
            attack: 0.03,
            release: 0.36,
            sustain: 0.72,
            pan: (index - 2) * 0.1,
            reverb: 0.24
          });
        });
        this.sfxNoise({
          when: now + 0.06,
          duration: 0.68,
          peak: 0.034,
          filterType: 'highpass',
          filterFrequency: 5400,
          filterEnd: 8800,
          q: 0.65,
          attack: 0.2,
          pan: 0.1,
          panTo: -0.12,
          reverb: 0.26
        });
        break;
      case 'purchase':
        this.sfxBell(now, 1567.98, 0.23, 0.095, -0.2);
        this.sfxBell(now + 0.085, 2093, 0.34, 0.105, 0.2);
        this.sfxBell(now + 0.16, 2637.02, 0.3, 0.052, 0.06);
        [523.25, 783.99].forEach((frequency, index) => {
          this.sfxTone({
            when: now + index * 0.045,
            frequency,
            duration: 0.3,
            peak: 0.05,
            wave: 'triangle',
            attack: 0.004,
            release: 0.2,
            sustain: 0.24,
            pan: index === 0 ? -0.12 : 0.12,
            reverb: 0.14
          });
        });
        this.sfxNoise({
          when: now,
          duration: 0.045,
          peak: 0.065,
          filterType: 'bandpass',
          filterFrequency: 4200,
          q: 2,
          attack: 0.001,
          reverb: 0.05
        });
        break;
      case 'levelUp':
        [261.63, 329.63, 392, 493.88].forEach((frequency, index) => {
          this.sfxTone({
            when: now,
            frequency,
            duration: 0.78,
            peak: 0.045,
            wave: 'sawtooth',
            detune: index % 2 === 0 ? -5 : 5,
            cutoff: 2400,
            cutoffEnd: 1300,
            resonance: 1.1,
            attack: 0.04,
            release: 0.42,
            sustain: 0.72,
            pan: (index - 1.5) * 0.2,
            reverb: 0.2
          });
        });
        [783.99, 987.77, 1174.66, 1567.98, 2093].forEach((frequency, index) => {
          this.sfxBell(now + 0.06 + index * 0.07, frequency, 0.38 + index * 0.04, 0.082, (index % 2 === 0 ? -1 : 1) * 0.2);
        });
        this.sfxNoise({
          when: now + 0.12,
          duration: 0.56,
          peak: 0.04,
          filterType: 'highpass',
          filterFrequency: 5000,
          filterEnd: 9000,
          q: 0.65,
          attack: 0.16,
          pan: -0.15,
          panTo: 0.2,
          reverb: 0.24
        });
        this.sfxTone({
          when: now,
          frequency: 196,
          duration: 0.42,
          peak: 0.11,
          wave: 'sine',
          attack: 0.02,
          release: 0.3,
          sustain: 0.46,
          reverb: 0.12
        });
        break;
      case 'victory':
        [
          { offset: 0, notes: [261.63, 329.63, 392] },
          { offset: 0.19, notes: [349.23, 440, 523.25] },
          { offset: 0.38, notes: [392, 493.88, 587.33] },
          { offset: 0.57, notes: [261.63, 329.63, 392, 523.25] }
        ].forEach(({ offset, notes }, chordIndex) => {
          notes.forEach((frequency, index) => {
            this.sfxTone({
              when: now + offset,
              frequency,
              duration: chordIndex === 3 ? 0.88 : 0.42,
              peak: chordIndex === 3 ? 0.052 : 0.042,
              wave: chordIndex === 3 ? 'sawtooth' : 'triangle',
              detune: index % 2 === 0 ? -5 : 5,
              cutoff: 2600,
              cutoffEnd: 1250,
              resonance: 1.2,
              attack: 0.008,
              release: chordIndex === 3 ? 0.46 : 0.2,
              sustain: 0.66,
              pan: (index - (notes.length - 1) / 2) * 0.18,
              reverb: 0.2
            });
          });
        });
        [1046.5, 1318.51, 1567.98, 2093].forEach((frequency, index) => {
          this.sfxBell(now + 0.16 + index * 0.115, frequency, 0.48, 0.086, (index % 2 === 0 ? -1 : 1) * 0.22);
        });
        [0, 0.57].forEach((offset, index) => {
          this.sfxTone({
            when: now + offset,
            frequency: index === 0 ? 142 : 130.81,
            endFrequency: 52,
            duration: 0.34,
            peak: 0.2,
            wave: 'sine',
            attack: 0.002,
            release: 0.27,
            sustain: 0.22,
            reverb: 0.1
          });
        });
        this.sfxNoise({
          when: now + 0.58,
          duration: 0.72,
          peak: 0.052,
          filterType: 'highpass',
          filterFrequency: 4800,
          filterEnd: 9000,
          q: 0.65,
          attack: 0.12,
          pan: -0.24,
          panTo: 0.28,
          reverb: 0.24
        });
        break;
      case 'defeat':
        [
          [220, 261.63, 329.63],
          [174.61, 220, 261.63],
          [146.83, 174.61, 220]
        ].forEach((notes, chordIndex) => {
          const offset = chordIndex * 0.26;
          notes.forEach((frequency, index) => {
            this.sfxTone({
              when: now + offset,
              frequency,
              duration: 0.72,
              peak: 0.058,
              wave: 'sawtooth',
              detune: index % 2 === 0 ? -7 : 5,
              cutoff: 1250,
              cutoffEnd: 280,
              resonance: 1.4,
              attack: 0.035,
              release: 0.46,
              sustain: 0.64,
              pan: (index - 1) * 0.2,
              reverb: 0.19
            });
          });
        });
        this.sfxTone({
          when: now + 0.1,
          frequency: 174.61,
          endFrequency: 43.65,
          duration: 1.05,
          peak: 0.16,
          wave: 'sine',
          attack: 0.03,
          release: 0.78,
          sustain: 0.56,
          reverb: 0.13
        });
        this.sfxNoise({
          when: now + 0.12,
          duration: 1.02,
          peak: 0.065,
          filterType: 'lowpass',
          filterFrequency: 1350,
          filterEnd: 160,
          q: 0.8,
          attack: 0.18,
          pan: 0.16,
          panTo: -0.18,
          reverb: 0.13
        });
        break;
      case 'run':
        this.sfxNoise({
          when: now,
          duration: 0.32,
          peak: 0.13,
          filterType: 'bandpass',
          filterFrequency: 2600,
          filterEnd: 520,
          q: 1.15,
          attack: 0.03,
          pan: 0.42,
          panTo: -0.44,
          reverb: 0.11
        });
        this.sfxTone({
          when: now + 0.02,
          frequency: 680,
          endFrequency: 210,
          duration: 0.25,
          peak: 0.095,
          wave: 'triangle',
          cutoff: 3200,
          cutoffEnd: 950,
          resonance: 1.3,
          attack: 0.012,
          release: 0.16,
          sustain: 0.34,
          pan: 0.34,
          panTo: -0.4,
          reverb: 0.11
        });
        this.sfxNoise({
          when: now + 0.035,
          duration: 0.16,
          peak: 0.05,
          filterType: 'highpass',
          filterFrequency: 4200,
          q: 0.7,
          attack: 0.02,
          pan: 0.18,
          panTo: -0.24,
          reverb: 0.06
        });
        this.sfxTone({
          when: now,
          frequency: 124,
          endFrequency: 62,
          duration: 0.14,
          peak: 0.09,
          wave: 'sine',
          attack: 0.002,
          release: 0.1,
          sustain: 0.22,
          reverb: 0.04
        });
        break;
    }
  }
}

export const audio = new AudioManager();
