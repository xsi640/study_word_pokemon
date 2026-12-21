import { state } from './game-state';
import type { MapId } from '../types';
import {
  TRACKS,
  musicTrackForBattle,
  musicTrackForMap,
  type MusicTrackId
} from './audio-tracks';

export { musicTrackForBattle, musicTrackForMap };
export type { MusicTrackId };

export type AmbienceRegion = 'town' | 'route' | 'forest' | 'cave' | 'indoor' | 'gym';

export function ambienceRegionForMap(mapId: MapId): AmbienceRegion {
  const track = musicTrackForMap(mapId);
  switch (track) {
    case 'route':
    case 'forest':
    case 'cave':
    case 'indoor':
    case 'gym':
      return track;
    case 'town':
    case 'title':
    case 'battle':
    case 'battle-trainer':
    case 'battle-rocket':
    case 'battle-gym':
    case 'battle-boss':
    case 'catch':
    default:
      return 'town';
  }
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

interface PlayingMusic {
  id: MusicTrackId;
  element: HTMLAudioElement;
  gain: GainNode;
  source: MediaElementAudioSourceNode;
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

const TIMER_INTERVAL_MS = 70;
const SPEECH_DUCKING = 0.28;
type ReverbSpace = 'title' | 'hall' | 'chamber' | 'forest' | 'cavern' | 'arena';

interface ReverbProfile {
  seconds: number;
  decay: number;
  damping: number;
  seed: number;
  reflections: Array<[number, number]>;
}

const REVERB_PROFILES: Record<ReverbSpace, ReverbProfile> = {
  title: {
    seconds: 3.4,
    decay: 2.05,
    damping: 0.22,
    seed: 0x51f7a1,
    reflections: [[0.032, 0.25], [0.073, -0.17], [0.128, 0.12], [0.214, -0.08]]
  },
  hall: {
    seconds: 2.65,
    decay: 2.3,
    damping: 0.26,
    seed: 0x2cbe72,
    reflections: [[0.024, 0.28], [0.054, -0.18], [0.097, 0.13], [0.163, -0.08]]
  },
  chamber: {
    seconds: 1.1,
    decay: 3.05,
    damping: 0.34,
    seed: 0x7a45d3,
    reflections: [[0.012, 0.3], [0.028, -0.21], [0.049, 0.14]]
  },
  forest: {
    seconds: 1.55,
    decay: 2.75,
    damping: 0.16,
    seed: 0x194e8b,
    reflections: [[0.041, 0.17], [0.086, -0.12], [0.147, 0.08]]
  },
  cavern: {
    seconds: 3.9,
    decay: 1.72,
    damping: 0.1,
    seed: 0x63d19c,
    reflections: [[0.068, 0.32], [0.159, -0.25], [0.291, 0.18], [0.463, -0.11]]
  },
  arena: {
    seconds: 2.35,
    decay: 2.35,
    damping: 0.3,
    seed: 0x3f8a5e,
    reflections: [[0.019, 0.31], [0.044, -0.2], [0.082, 0.15], [0.141, -0.09]]
  }
};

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
  private reverbBuffers = new Map<ReverbSpace, AudioBuffer>();
  private current: PlayingMusic | null = null;
  private readonly music = new Map<MusicTrackId, PlayingMusic>();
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
    if (!enabled) {
      this.pauseMusic();
      return;
    }
    if (this.targetTrack) this.play(this.targetTrack);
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
    this.pauseMusic();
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
      if (this.context.state === 'running' && this.enabled && this.targetTrack) {
        this.startTrack(this.targetTrack);
      }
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
      playing: Boolean(
        this.current &&
        this.context?.state === 'running' &&
        !this.current.element.paused &&
        !this.current.element.ended
      ),
      contextState: this.context?.state ?? 'not-created',
      sfxEnabled: this.sfxEnabled,
      sfxVolume: this.sfxVolume,
      lastSfx: this.lastSfx,
      recentSfx: [...this.recentSfx],
      ambience: this.targetAmbience,
      ambiencePlaying: Boolean(this.currentAmbience)
    };
  }

  private getOrCreateMusic(track: MusicTrackId): PlayingMusic | null {
    const cached = this.music.get(track);
    if (cached) return cached;
    const context = this.context;
    const master = this.master;
    if (!context || !master) return null;
    try {
      const element = new Audio();
      element.loop = true;
      element.preload = 'auto';
      element.src = new URL(TRACKS[track].file, document.baseURI).href;
      const source = context.createMediaElementSource(element);
      const gain = context.createGain();
      gain.gain.value = TRACKS[track].gain;
      source.connect(gain);
      gain.connect(master);
      const playing: PlayingMusic = { id: track, element, gain, source };
      this.music.set(track, playing);
      return playing;
    } catch {
      return null;
    }
  }

  private startTrack(track: MusicTrackId): void {
    if (this.context?.state !== 'running' || !this.master) return;
    if (this.current?.id === track) {
      if (this.current.element.paused) {
        void this.current.element.play().catch(() => {});
      }
      return;
    }
    if (this.current) {
      this.current.element.pause();
      try {
        this.current.element.currentTime = 0;
      } catch {
        // Some browsers disallow seeking before metadata is available.
      }
    }
    const next = this.getOrCreateMusic(track);
    if (!next) {
      this.current = null;
      return;
    }
    this.current = next;
    try {
      next.element.currentTime = 0;
    } catch {
      // Some browsers disallow seeking before metadata is available.
    }
    void next.element.play().catch(() => {});
  }

  private pauseMusic(): void {
    if (!this.current) return;
    this.current.element.pause();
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
      sfxReverb.buffer = this.ensureReverbBuffer(context, 'chamber');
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

  private ensureReverbBuffer(context: AudioContext, space: ReverbSpace): AudioBuffer {
    const cached = this.reverbBuffers.get(space);
    if (cached && cached.sampleRate === context.sampleRate) return cached;
    const profile = REVERB_PROFILES[space];
    const seconds = profile.seconds;
    const frames = Math.floor(context.sampleRate * seconds);
    const buffer = context.createBuffer(2, frames, context.sampleRate);
    let seed = profile.seed;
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
        smoothed += (random() - smoothed) * (profile.damping + channel * 0.045);
        const diffusion = 0.67 + Math.sin(progress * Math.PI) * 0.12;
        data[index] = smoothed * Math.pow(1 - progress, profile.decay) * diffusion;
      }
      for (const [offsetSeconds, amplitude] of profile.reflections) {
        const offset = offsetSeconds + (channel === 0 ? -0.003 : 0.004);
        const index = Math.max(1, Math.floor(offset * context.sampleRate));
        if (index < frames) data[index] += amplitude * (channel === 0 ? 1 : -1);
      }
    }
    this.reverbBuffers.set(space, buffer);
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

  private sfxPluck(
    when: number,
    frequency: number,
    duration: number,
    peak: number,
    pan = 0,
    reverb = 0.18
  ): void {
    this.sfxTone({
      when,
      frequency,
      duration,
      peak,
      wave: 'triangle',
      cutoff: Math.min(5200, frequency * 4),
      cutoffEnd: Math.max(620, frequency * 1.6),
      resonance: 0.7,
      attack: 0.004,
      release: Math.min(0.26, duration * 0.55),
      sustain: 0.28,
      pan,
      reverb
    });
    this.sfxTone({
      when: when + 0.002,
      frequency: frequency * 2.004,
      duration: Math.max(0.09, duration * 0.62),
      peak: peak * 0.3,
      wave: 'sine',
      attack: 0.003,
      release: Math.min(0.2, duration * 0.4),
      sustain: 0.2,
      pan: -pan * 0.6,
      reverb: reverb * 0.8
    });
    this.sfxNoise({
      when,
      duration: 0.018,
      peak: peak * 0.22,
      filterType: 'bandpass',
      filterFrequency: Math.min(4200, frequency * 2.4),
      q: 1.6,
      attack: 0.001,
      pan,
      reverb: reverb * 0.4
    });
  }

  private sfxString(
    when: number,
    frequency: number,
    duration: number,
    peak: number,
    pan = 0,
    reverb = 0.2
  ): void {
    this.sfxTone({
      when,
      frequency,
      duration,
      peak,
      wave: 'sawtooth',
      detune: -5,
      cutoff: 1600,
      cutoffEnd: 720,
      resonance: 0.8,
      attack: Math.min(0.06, duration * 0.25),
      release: Math.min(0.28, duration * 0.4),
      sustain: 0.7,
      pan,
      reverb
    });
    this.sfxTone({
      when: when + 0.006,
      frequency,
      duration: Math.max(0.08, duration * 0.94),
      peak: peak * 0.5,
      wave: 'sawtooth',
      detune: 6,
      cutoff: 1200,
      cutoffEnd: 620,
      resonance: 0.7,
      attack: Math.min(0.07, duration * 0.28),
      release: Math.min(0.26, duration * 0.4),
      sustain: 0.66,
      pan: pan - 0.1,
      reverb
    });
  }

  private sfxHorn(
    when: number,
    frequency: number,
    duration: number,
    peak: number,
    pan = 0,
    reverb = 0.22
  ): void {
    this.sfxTone({
      when,
      frequency,
      duration,
      peak,
      wave: 'sawtooth',
      cutoff: 1350,
      cutoffEnd: 580,
      resonance: 1.05,
      attack: Math.min(0.045, duration * 0.22),
      release: Math.min(0.18, duration * 0.32),
      sustain: 0.72,
      pan,
      reverb
    });
    this.sfxTone({
      when,
      frequency,
      duration,
      peak: peak * 0.55,
      wave: 'sine',
      attack: 0.03,
      release: Math.min(0.16, duration * 0.3),
      sustain: 0.78,
      pan,
      reverb: reverb * 0.7
    });
  }

  private sfxChoir(
    when: number,
    frequency: number,
    duration: number,
    peak: number,
    pan = 0,
    reverb = 0.26
  ): void {
    this.sfxTone({
      when,
      frequency,
      duration,
      peak,
      wave: 'triangle',
      cutoff: 2200,
      cutoffEnd: 1400,
      attack: Math.min(0.09, duration * 0.3),
      release: Math.min(0.32, duration * 0.4),
      sustain: 0.78,
      vibratoRate: 5.1,
      vibratoDepth: 2.6,
      pan,
      reverb
    });
    this.sfxTone({
      when: when + 0.008,
      frequency: frequency * 2,
      duration: Math.max(0.12, duration * 0.9),
      peak: peak * 0.28,
      wave: 'sine',
      attack: 0.08,
      release: Math.min(0.28, duration * 0.35),
      sustain: 0.72,
      vibratoRate: 5.3,
      vibratoDepth: 3.2,
      pan: -pan,
      reverb: reverb * 0.9
    });
    this.sfxNoise({
      when,
      duration: Math.min(0.4, duration * 0.6),
      peak: peak * 0.18,
      filterType: 'bandpass',
      filterFrequency: 1150,
      filterEnd: 900,
      q: 0.7,
      attack: 0.08,
      pan,
      reverb
    });
  }

  private sfxWood(when: number, frequency: number, duration: number, peak: number, pan = 0): void {
    this.sfxTone({
      when,
      frequency,
      endFrequency: frequency * 0.78,
      duration,
      peak,
      wave: 'sine',
      attack: 0.001,
      release: Math.min(0.08, duration * 0.7),
      sustain: 0.12,
      cutoff: Math.min(6500, frequency * 5),
      pan,
      reverb: 0.08
    });
    this.sfxTone({
      when,
      frequency: frequency * 2.42,
      duration: Math.max(0.03, duration * 0.5),
      peak: peak * 0.3,
      wave: 'triangle',
      attack: 0.001,
      release: Math.max(0.02, duration * 0.35),
      sustain: 0.08,
      pan: -pan * 0.5,
      reverb: 0.06
    });
    this.sfxNoise({
      when,
      duration: Math.min(0.05, duration),
      peak: peak * 0.65,
      filterType: 'bandpass',
      filterFrequency: Math.min(5200, frequency * 2.3),
      q: 2.2,
      attack: 0.001,
      pan,
      reverb: 0.05
    });
  }

  private sfxTimpani(
    when: number,
    frequency: number,
    duration: number,
    peak: number,
    pan = 0
  ): void {
    this.sfxTone({
      when,
      frequency,
      endFrequency: Math.max(38, frequency * 0.62),
      duration,
      peak,
      wave: 'sine',
      attack: 0.004,
      release: duration * 0.76,
      sustain: 0.2,
      cutoff: 420,
      pan,
      reverb: 0.16
    });
    this.sfxNoise({
      when,
      duration: Math.min(0.16, duration * 0.5),
      peak: peak * 0.35,
      filterType: 'lowpass',
      filterFrequency: 360,
      filterEnd: 160,
      q: 0.8,
      attack: 0.004,
      pan,
      reverb: 0.1
    });
    this.sfxNoise({
      when,
      duration: 0.022,
      peak: peak * 0.2,
      filterType: 'bandpass',
      filterFrequency: 860,
      q: 1.6,
      attack: 0.001,
      pan,
      reverb: 0.06
    });
  }

  private sfxLeather(
    when: number,
    duration: number,
    peak: number,
    filterFrequency = 900,
    pan = 0
  ): void {
    this.sfxNoise({
      when,
      duration,
      peak,
      filterType: 'bandpass',
      filterFrequency,
      filterEnd: filterFrequency * 0.62,
      q: 0.95,
      attack: 0.002,
      pan,
      reverb: 0.1
    });
    this.sfxTone({
      when,
      frequency: filterFrequency * 0.24,
      endFrequency: filterFrequency * 0.14,
      duration: Math.max(0.05, Math.min(0.14, duration * 0.7)),
      peak: peak * 0.5,
      wave: 'triangle',
      attack: 0.002,
      release: Math.max(0.04, Math.min(0.11, duration * 0.5)),
      sustain: 0.16,
      pan,
      reverb: 0.07
    });
  }

  private sfxCymbal(
    when: number,
    duration: number,
    peak: number,
    pan = 0,
    bright = 5200
  ): void {
    this.sfxNoise({
      when,
      duration,
      peak,
      filterType: 'bandpass',
      filterFrequency: bright,
      filterEnd: bright * 1.45,
      q: 0.7,
      attack: Math.min(0.08, duration * 0.2),
      pan,
      reverb: 0.26
    });
    this.sfxNoise({
      when: when + 0.01,
      duration: Math.max(0.08, duration * 0.72),
      peak: peak * 0.5,
      filterType: 'highpass',
      filterFrequency: bright * 0.95,
      q: 0.6,
      attack: 0.02,
      pan: -pan,
      reverb: 0.24
    });
    this.sfxTone({
      when,
      frequency: bright * 0.56,
      duration: Math.max(0.1, duration * 0.8),
      peak: peak * 0.25,
      wave: 'triangle',
      attack: 0.004,
      release: Math.max(0.08, duration * 0.7),
      sustain: 0.1,
      pan: pan * 0.5,
      reverb: 0.2
    });
  }

  private sfxWind(
    when: number,
    duration: number,
    peak: number,
    startFrequency: number,
    endFrequency: number,
    pan = 0,
    panTo = 0,
    filterType: BiquadFilterType = 'bandpass',
    q = 0.9,
    reverb = 0.14
  ): void {
    this.sfxNoise({
      when,
      duration,
      peak,
      filterType,
      filterFrequency: startFrequency,
      filterEnd: endFrequency,
      q,
      attack: Math.min(0.24, duration * 0.42),
      pan,
      panTo,
      reverb
    });
  }

  private synthesizeSfx(id: SfxId): void {
    const context = this.context;
    if (!context || !this.sfxBus) return;
    const now = context.currentTime + 0.004;

    switch (id) {
      case 'uiClick':
        this.sfxWood(now, 920, 0.06, 0.085, -0.08);
        this.sfxNoise({
          when: now,
          duration: 0.024,
          peak: 0.03,
          filterType: 'highpass',
          filterFrequency: 3200,
          q: 0.7,
          attack: 0.001,
          reverb: 0.05
        });
        break;
      case 'confirm':
        this.sfxPluck(now, 783.99, 0.26, 0.085, -0.14, 0.2);
        this.sfxPluck(now + 0.075, 1174.66, 0.34, 0.09, 0.14, 0.22);
        this.sfxString(now, 392, 0.36, 0.036, 0, 0.18);
        break;
      case 'cancel':
        this.sfxPluck(now, 523.25, 0.16, 0.07, 0.05, 0.14);
        this.sfxPluck(now + 0.055, 392, 0.24, 0.065, -0.04, 0.15);
        this.sfxNoise({
          when: now,
          duration: 0.07,
          peak: 0.03,
          filterType: 'lowpass',
          filterFrequency: 1100,
          filterEnd: 600,
          q: 0.7,
          attack: 0.004,
          reverb: 0.06
        });
        break;
      case 'warning':
        this.sfxHorn(now, 392, 0.24, 0.062, -0.08, 0.22);
        this.sfxHorn(now + 0.16, 311.13, 0.34, 0.065, 0.08, 0.24);
        this.sfxTimpani(now, 110, 0.38, 0.11, 0);
        break;
      case 'step':
        this.sfxTone({
          when: now,
          frequency: 98,
          endFrequency: 50,
          duration: 0.085,
          peak: 0.085,
          wave: 'sine',
          attack: 0.002,
          release: 0.07,
          sustain: 0.2,
          cutoff: 320,
          reverb: 0.05
        });
        this.sfxNoise({
          when: now,
          duration: 0.075,
          peak: 0.045,
          filterType: 'bandpass',
          filterFrequency: 440,
          filterEnd: 260,
          q: 0.85,
          attack: 0.002,
          reverb: 0.05
        });
        break;
      case 'grass':
        this.sfxNoise({
          when: now,
          duration: 0.18,
          peak: 0.075,
          filterType: 'bandpass',
          filterFrequency: 2100,
          filterEnd: 950,
          q: 0.75,
          attack: 0.022,
          pan: -0.12,
          panTo: 0.18,
          reverb: 0.08
        });
        this.sfxNoise({
          when: now + 0.04,
          duration: 0.11,
          peak: 0.032,
          filterType: 'highpass',
          filterFrequency: 3900,
          filterEnd: 5600,
          q: 0.65,
          attack: 0.012,
          pan: 0.2,
          reverb: 0.07
        });
        break;
      case 'bump':
        this.sfxTone({
          when: now,
          frequency: 118,
          endFrequency: 46,
          duration: 0.18,
          peak: 0.17,
          wave: 'sine',
          attack: 0.002,
          release: 0.13,
          sustain: 0.22,
          cutoff: 380,
          reverb: 0.09
        });
        this.sfxNoise({
          when: now,
          duration: 0.12,
          peak: 0.075,
          filterType: 'bandpass',
          filterFrequency: 520,
          filterEnd: 220,
          q: 0.85,
          attack: 0.002,
          reverb: 0.08
        });
        break;
      case 'dialogue':
        this.sfxPluck(now, 349.23, 0.12, 0.045, -0.06, 0.1);
        this.sfxNoise({
          when: now,
          duration: 0.04,
          peak: 0.022,
          filterType: 'highpass',
          filterFrequency: 2400,
          q: 0.6,
          attack: 0.004,
          reverb: 0.05
        });
        break;
      case 'correct':
        [587.33, 783.99, 987.77, 1174.66].forEach((frequency, index) => {
          this.sfxPluck(now + index * 0.07, frequency, 0.34 + index * 0.04, 0.075, (index % 2 === 0 ? -1 : 1) * 0.16, 0.22);
        });
        [293.66, 392, 493.88].forEach((frequency, index) => {
          this.sfxString(now, frequency, 0.56, 0.026, (index - 1) * 0.16, 0.2);
        });
        this.sfxBell(now + 0.2, 1567.98, 0.3, 0.034, 0.12);
        break;
      case 'wrong':
        this.sfxTone({
          when: now,
          frequency: 246.94,
          endFrequency: 174.61,
          duration: 0.3,
          peak: 0.08,
          wave: 'triangle',
          cutoff: 920,
          cutoffEnd: 360,
          resonance: 0.8,
          attack: 0.012,
          release: 0.22,
          sustain: 0.42,
          pan: -0.12,
          reverb: 0.12
        });
        this.sfxTone({
          when: now + 0.03,
          frequency: 233.08,
          endFrequency: 164.81,
          duration: 0.32,
          peak: 0.05,
          wave: 'sine',
          detune: 9,
          attack: 0.016,
          release: 0.24,
          sustain: 0.4,
          pan: 0.16,
          reverb: 0.12
        });
        this.sfxWood(now, 210, 0.08, 0.07, -0.04);
        this.sfxNoise({
          when: now,
          duration: 0.18,
          peak: 0.038,
          filterType: 'lowpass',
          filterFrequency: 640,
          filterEnd: 200,
          q: 0.8,
          attack: 0.012,
          reverb: 0.08
        });
        break;
      case 'encounterWild':
        this.sfxWind(now, 0.38, 0.075, 480, 3200, -0.24, 0.26, 'bandpass', 1.1, 0.16);
        [587.33, 783.99, 987.77, 1174.66].forEach((frequency, index) => {
          this.sfxPluck(now + 0.02 + index * 0.05, frequency, 0.2 + index * 0.03, 0.06, (index % 2 === 0 ? -1 : 1) * 0.22, 0.2);
        });
        this.sfxTimpani(now + 0.14, 98, 0.36, 0.13, 0);
        this.sfxCymbal(now + 0.18, 0.4, 0.03, 0.1, 4600);
        break;
      case 'encounterTrainer':
        [261.63, 329.63, 392].forEach((frequency, index) => {
          this.sfxHorn(now, frequency, 0.4, 0.05, (index - 1) * 0.2, 0.24);
        });
        this.sfxHorn(now + 0.2, 523.25, 0.46, 0.055, 0.08, 0.26);
        this.sfxHorn(now + 0.2, 392, 0.46, 0.045, -0.12, 0.24);
        [0, 0.13, 0.26, 0.42].forEach((offset, index) => {
          this.sfxTimpani(now + offset, index === 3 ? 164.81 : 130.81, 0.3, 0.11 + (index === 3 ? 0.04 : 0), index % 2 === 0 ? -0.14 : 0.14);
          this.sfxLeather(now + offset, 0.1, 0.065, 880, 0.06);
        });
        this.sfxCymbal(now + 0.24, 0.5, 0.032, 0.08, 4800);
        break;
      case 'attack':
        this.sfxWind(now, 0.24, 0.105, 900, 3800, -0.28, 0.32, 'bandpass', 1.25, 0.14);
        this.sfxTone({
          when: now + 0.02,
          frequency: 196,
          endFrequency: 392,
          duration: 0.22,
          peak: 0.07,
          wave: 'sawtooth',
          cutoff: 1800,
          cutoffEnd: 760,
          resonance: 0.9,
          attack: 0.024,
          release: 0.14,
          sustain: 0.36,
          pan: -0.16,
          panTo: 0.25,
          reverb: 0.16
        });
        this.sfxLeather(now + 0.06, 0.12, 0.06, 820, 0.12);
        this.sfxNoise({
          when: now,
          duration: 0.09,
          peak: 0.028,
          filterType: 'highpass',
          filterFrequency: 4500,
          q: 0.6,
          attack: 0.03,
          pan: -0.18,
          panTo: 0.22,
          reverb: 0.1
        });
        break;
      case 'hit':
        this.sfxTimpani(now, 176, 0.28, 0.2, 0);
        this.sfxLeather(now, 0.12, 0.16, 880, -0.08);
        this.sfxWood(now, 520, 0.06, 0.055, 0.14);
        this.sfxNoise({
          when: now + 0.008,
          duration: 0.12,
          peak: 0.07,
          filterType: 'bandpass',
          filterFrequency: 1050,
          filterEnd: 420,
          q: 0.8,
          attack: 0.002,
          pan: -0.08,
          panTo: 0.14,
          reverb: 0.08
        });
        break;
      case 'superEffective':
        this.sfxTimpani(now, 205, 0.42, 0.24, 0);
        this.sfxLeather(now, 0.18, 0.17, 1200, -0.06);
        [392, 523.25, 659.25].forEach((frequency, index) => {
          this.sfxHorn(now + 0.02, frequency, 0.44, 0.045, (index - 1) * 0.2, 0.24);
        });
        [783.99, 1046.5, 1318.51, 1567.98].forEach((frequency, index) => {
          this.sfxPluck(now + 0.07 + index * 0.045, frequency, 0.34 + index * 0.03, 0.062, (index % 2 === 0 ? -1 : 1) * 0.22, 0.24);
        });
        this.sfxCymbal(now + 0.08, 0.55, 0.05, 0.08, 5400);
        break;
      case 'faint':
        this.sfxTone({
          when: now,
          frequency: 440,
          endFrequency: 110,
          duration: 0.82,
          peak: 0.075,
          wave: 'triangle',
          cutoff: 1400,
          cutoffEnd: 380,
          resonance: 0.7,
          attack: 0.02,
          release: 0.58,
          sustain: 0.5,
          vibratoRate: 5.2,
          vibratoDepth: 8,
          pan: -0.1,
          panTo: 0.16,
          reverb: 0.24
        });
        this.sfxChoir(now + 0.04, 293.66, 0.84, 0.04, 0.1, 0.24);
        this.sfxTone({
          when: now + 0.04,
          frequency: 293.66,
          endFrequency: 73.42,
          duration: 0.86,
          peak: 0.06,
          wave: 'sine',
          attack: 0.03,
          release: 0.64,
          sustain: 0.45,
          pan: 0.12,
          reverb: 0.2
        });
        this.sfxWind(now + 0.04, 0.74, 0.045, 1200, 180, 0.14, -0.16, 'lowpass', 0.8, 0.14);
        break;
      case 'catchThrow':
        this.sfxWind(now + 0.015, 0.3, 0.1, 520, 3100, -0.38, 0.4, 'bandpass', 1.05, 0.14);
        this.sfxLeather(now, 0.11, 0.075, 360, -0.25);
        this.sfxPluck(now + 0.19, 1396.91, 0.24, 0.055, 0.34, 0.22);
        this.sfxTone({
          when: now + 0.02,
          frequency: 138,
          endFrequency: 196,
          duration: 0.26,
          peak: 0.045,
          wave: 'triangle',
          attack: 0.03,
          release: 0.13,
          sustain: 0.4,
          pan: -0.32,
          panTo: 0.34,
          reverb: 0.12
        });
        break;
      case 'catchShake':
        this.sfxLeather(now, 0.075, 0.085, 980, 0.06);
        this.sfxWood(now, 760, 0.055, 0.06, -0.06);
        this.sfxTone({
          when: now,
          frequency: 185,
          endFrequency: 132,
          duration: 0.09,
          peak: 0.085,
          wave: 'sine',
          attack: 0.002,
          release: 0.07,
          sustain: 0.2,
          reverb: 0.05
        });
        this.sfxNoise({
          when: now + 0.004,
          duration: 0.055,
          peak: 0.045,
          filterType: 'bandpass',
          filterFrequency: 3200,
          filterEnd: 1800,
          q: 2.4,
          attack: 0.001,
          pan: 0.1,
          reverb: 0.08
        });
        this.sfxPluck(now + 0.006, 1760, 0.12, 0.026, 0.08, 0.14);
        break;
      case 'catchSuccess':
        [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
          this.sfxPluck(now + index * 0.075, frequency, 0.7 + index * 0.06, 0.068, (index - 1.5) * 0.18, 0.26);
        });
        [261.63, 329.63, 392].forEach((frequency, index) => {
          this.sfxString(now + 0.04, frequency, 1.05, 0.032, (index - 1) * 0.16, 0.26);
        });
        this.sfxChoir(now + 0.08, 523.25, 1.0, 0.028, 0.04, 0.28);
        [1046.5, 1318.51, 1567.98, 2093].forEach((frequency, index) => {
          this.sfxBell(now + 0.2 + index * 0.09, frequency, 0.42, 0.045, (index % 2 === 0 ? -1 : 1) * 0.22);
        });
        this.sfxCymbal(now + 0.22, 0.72, 0.032, 0.08, 5200);
        break;
      case 'catchFail':
        [587.33, 493.88, 392].forEach((frequency, index) => {
          this.sfxTone({
            when: now + index * 0.1,
            frequency,
            endFrequency: frequency * 0.9,
            duration: 0.3,
            peak: 0.065,
            wave: 'triangle',
            attack: 0.012,
            release: 0.2,
            sustain: 0.38,
            pan: (index - 1) * 0.16,
            reverb: 0.16
          });
        });
        this.sfxHorn(now + 0.05, 196, 0.42, 0.036, -0.06, 0.18);
        this.sfxTimpani(now + 0.2, 104, 0.34, 0.1, 0);
        this.sfxWind(now + 0.06, 0.36, 0.035, 1100, 420, 0, 0, 'lowpass', 0.8, 0.1);
        break;
      case 'heal':
        [523.25, 587.33, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
          this.sfxPluck(now + index * 0.08, frequency, 0.62, 0.066, (index % 2 === 0 ? -1 : 1) * 0.18, 0.26);
        });
        [261.63, 329.63, 392].forEach((frequency, index) => {
          this.sfxChoir(now + index * 0.04, frequency, 0.95, 0.03, (index - 1) * 0.18, 0.28);
        });
        this.sfxBell(now + 0.3, 1567.98, 0.5, 0.04, 0.1);
        this.sfxCymbal(now + 0.12, 0.66, 0.026, 0.08, 5800);
        break;
      case 'purchase':
        this.sfxPluck(now, 1567.98, 0.26, 0.065, -0.2, 0.2);
        this.sfxPluck(now + 0.085, 2093, 0.36, 0.07, 0.2, 0.22);
        this.sfxLeather(now, 0.085, 0.055, 760, 0.04);
        this.sfxWood(now + 0.004, 980, 0.045, 0.045, -0.1);
        this.sfxBell(now + 0.16, 2637.02, 0.3, 0.036, 0.06);
        break;
      case 'levelUp':
        [261.63, 329.63, 392, 493.88].forEach((frequency, index) => {
          this.sfxHorn(now + index * 0.03, frequency, 0.86, 0.04, (index - 1.5) * 0.2, 0.24);
        });
        [783.99, 987.77, 1174.66, 1567.98, 2093].forEach((frequency, index) => {
          this.sfxPluck(now + 0.08 + index * 0.07, frequency, 0.44 + index * 0.04, 0.06, (index % 2 === 0 ? -1 : 1) * 0.2, 0.24);
        });
        this.sfxTimpani(now, 130.81, 0.5, 0.12, 0);
        this.sfxChoir(now + 0.06, 392, 0.86, 0.026, 0.04, 0.28);
        this.sfxCymbal(now + 0.16, 0.62, 0.035, 0.08, 5200);
        break;
      case 'victory':
        [
          { offset: 0, notes: [261.63, 329.63, 392] },
          { offset: 0.2, notes: [349.23, 440, 523.25] },
          { offset: 0.4, notes: [392, 493.88, 587.33] },
          { offset: 0.64, notes: [261.63, 329.63, 392, 523.25] }
        ].forEach(({ offset, notes }, chordIndex) => {
          notes.forEach((frequency, index) => {
            this.sfxHorn(now + offset, frequency, chordIndex === 3 ? 1.15 : 0.42, chordIndex === 3 ? 0.044 : 0.036, (index - (notes.length - 1) / 2) * 0.18, 0.28);
          });
        });
        [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((frequency, index) => {
          this.sfxPluck(now + 0.66 + index * 0.065, frequency, 0.46, 0.055, (index % 2 === 0 ? -1 : 1) * 0.2, 0.26);
        });
        this.sfxTimpani(now, 130.81, 0.42, 0.14, 0);
        this.sfxTimpani(now + 0.64, 130.81, 0.68, 0.16, 0);
        this.sfxCymbal(now + 0.66, 0.95, 0.05, 0.08, 5200);
        break;
      case 'defeat':
        [
          [220, 261.63, 329.63],
          [174.61, 220, 261.63],
          [146.83, 174.61, 220]
        ].forEach((notes, chordIndex) => {
          const offset = chordIndex * 0.3;
          notes.forEach((frequency, index) => {
            this.sfxString(now + offset, frequency, 0.78, 0.038, (index - 1) * 0.2, 0.24);
          });
        });
        this.sfxChoir(now + 0.06, 174.61, 1.12, 0.032, -0.06, 0.3);
        this.sfxTimpani(now + 0.12, 104, 0.68, 0.14, 0);
        this.sfxWind(now + 0.12, 1.02, 0.05, 1200, 160, 0.16, -0.18, 'lowpass', 0.8, 0.16);
        break;
      case 'run':
        this.sfxWind(now, 0.32, 0.105, 2400, 520, 0.42, -0.44, 'bandpass', 1.1, 0.14);
        this.sfxPluck(now + 0.02, 392, 0.24, 0.05, 0.3, 0.14);
        this.sfxLeather(now, 0.13, 0.075, 700, 0.16);
        this.sfxTone({
          when: now,
          frequency: 112,
          endFrequency: 58,
          duration: 0.14,
          peak: 0.07,
          wave: 'sine',
          attack: 0.002,
          release: 0.1,
          sustain: 0.22,
          reverb: 0.05
        });
        this.sfxNoise({
          when: now + 0.035,
          duration: 0.16,
          peak: 0.04,
          filterType: 'highpass',
          filterFrequency: 3900,
          q: 0.7,
          attack: 0.024,
          pan: 0.18,
          panTo: -0.24,
          reverb: 0.08
        });
        break;
    }
  }
}

export const audio = new AudioManager();
