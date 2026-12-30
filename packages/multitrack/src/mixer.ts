import { clamp } from './timeline';
import type { TrackInput, TrackPatch } from './types';

export const RAMP_SECONDS = 0.015;

export interface TrackMixState {
  volume: number;
  muted: boolean;
  solo: boolean;
  audible: boolean;
}

export function computeAudible<Id extends string>(
  tracks: Record<Id, Pick<TrackMixState, 'muted' | 'solo'>>
): Record<Id, boolean> {
  const ids = Object.keys(tracks) as Id[];
  const anySolo = ids.some((id) => tracks[id].solo);
  const result = {} as Record<Id, boolean>;
  for (const id of ids) {
    const track = tracks[id];
    result[id] = !track.muted && (!anySolo || track.solo);
  }
  return result;
}

function rampGain(param: AudioParam, target: number, now: number, duration = RAMP_SECONDS): void {
  if (typeof param.cancelAndHoldAtTime === 'function') {
    param.cancelAndHoldAtTime(now);
    if (typeof param.linearRampToValueAtTime === 'function') {
      param.linearRampToValueAtTime(target, now + duration);
      return;
    }
  }
  if (typeof param.cancelScheduledValues === 'function') {
    param.cancelScheduledValues(now);
  }
  if (typeof param.setValueAtTime === 'function' && typeof param.linearRampToValueAtTime === 'function') {
    param.setValueAtTime(param.value, now);
    param.linearRampToValueAtTime(target, now + duration);
  } else {
    param.value = target;
  }
}

export interface MixerOptions<Id extends string> {
  tracks: Record<Id, TrackInput>;
  audioContext?: AudioContext;
  destination?: AudioNode;
  volume?: number;
  muted?: boolean;
}

export class Mixer<Id extends string = string> {
  readonly context: AudioContext;
  private readonly ownsContext: boolean;
  private readonly masterGain: GainNode;
  private readonly playbackGain: GainNode;
  private readonly trackGains: Map<Id, GainNode>;
  private readonly trackStates: Record<Id, TrackMixState>;
  private masterVolume: number;
  private masterMuted: boolean;
  private destroyed = false;

  constructor(options: MixerOptions<Id>) {
    if (options.audioContext) {
      this.context = options.audioContext;
      this.ownsContext = false;
    } else {
      const AudioContextCtor =
        globalThis.AudioContext ??
        (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextCtor) {
        throw new Error('Web Audio API (AudioContext) is not available in this environment.');
      }
      this.context = new AudioContextCtor();
      this.ownsContext = true;
    }

    const destination = options.destination ?? this.context.destination;
    this.masterVolume = clamp(options.volume ?? 1, 0, 2);
    this.masterMuted = options.muted ?? false;

    // Graph: trackGain -> playbackGain -> masterGain -> destination
    // - output(id) taps trackGain (post track volume & mute/solo)
    // - output() taps masterGain (post master volume & mute, smoothly fades on pause)
    this.playbackGain = this.context.createGain();
    this.playbackGain.gain.value = 1;

    this.masterGain = this.context.createGain();
    this.masterGain.gain.value = this.masterMuted ? 0 : this.masterVolume;

    this.playbackGain.connect(this.masterGain);
    this.masterGain.connect(destination);

    this.trackGains = new Map();
    const initialStates = {} as Record<Id, TrackMixState>;
    const ids = Object.keys(options.tracks) as Id[];

    for (const id of ids) {
      const input = options.tracks[id];
      initialStates[id] = {
        volume: clamp(input.volume ?? 1, 0, 2),
        muted: input.muted ?? false,
        solo: input.solo ?? false,
        audible: true
      };
    }

    const audibleMap = computeAudible(initialStates);
    for (const id of ids) {
      initialStates[id].audible = audibleMap[id];
      const gainNode = this.context.createGain();
      gainNode.gain.value = initialStates[id].audible ? initialStates[id].volume : 0;
      gainNode.connect(this.playbackGain);
      this.trackGains.set(id, gainNode);
    }

    this.trackStates = initialStates;
  }

  getMasterState(): { volume: number; muted: boolean } {
    return { volume: this.masterVolume, muted: this.masterMuted };
  }

  getTrackState(id: Id): TrackMixState {
    const state = this.trackStates[id];
    if (!state) {
      throw new Error(`Unknown track id: "${String(id)}"`);
    }
    return state;
  }

  getTrackInput(id: Id): GainNode {
    const node = this.trackGains.get(id);
    if (!node) {
      throw new Error(`Unknown track id: "${String(id)}"`);
    }
    return node;
  }

  output(id?: Id): AudioNode {
    if (id === undefined) {
      return this.masterGain;
    }
    return this.getTrackInput(id);
  }

  setTrack(id: Id, patch: TrackPatch): boolean {
    if (this.destroyed) return false;
    const current = this.getTrackState(id);
    const nextVolume = patch.volume !== undefined ? clamp(patch.volume, 0, 2) : current.volume;
    const nextMuted = patch.muted !== undefined ? patch.muted : current.muted;
    const nextSolo = patch.solo !== undefined ? patch.solo : current.solo;

    if (nextVolume === current.volume && nextMuted === current.muted && nextSolo === current.solo) {
      return false;
    }

    current.volume = nextVolume;
    current.muted = nextMuted;
    current.solo = nextSolo;

    const audibleMap = computeAudible(this.trackStates);
    const now = this.context.currentTime;

    for (const trackId of Object.keys(this.trackStates) as Id[]) {
      const state = this.trackStates[trackId];
      state.audible = audibleMap[trackId];
      const gainNode = this.trackGains.get(trackId);
      if (gainNode) {
        const target = state.audible ? state.volume : 0;
        rampGain(gainNode.gain, target, now);
      }
    }

    return true;
  }

  setVolume(volume: number): boolean {
    if (this.destroyed) return false;
    const next = clamp(volume, 0, 2);
    if (next === this.masterVolume) return false;
    this.masterVolume = next;
    const target = this.masterMuted ? 0 : this.masterVolume;
    rampGain(this.masterGain.gain, target, this.context.currentTime);
    return true;
  }

  setMuted(muted: boolean): boolean {
    if (this.destroyed) return false;
    if (muted === this.masterMuted) return false;
    this.masterMuted = muted;
    const target = this.masterMuted ? 0 : this.masterVolume;
    rampGain(this.masterGain.gain, target, this.context.currentTime);
    return true;
  }

  /** Smoothly ramps playback bus to 0 before stopping sources (prevents clicks). */
  fadeOutPlayback(duration = RAMP_SECONDS): void {
    if (this.destroyed) return;
    rampGain(this.playbackGain.gain, 0, this.context.currentTime, duration);
  }

  /** Restores playback bus to unity gain smoothly when playback starts/resumes. */
  fadeInPlayback(atContextTime?: number, duration = RAMP_SECONDS): void {
    if (this.destroyed) return;
    const start = atContextTime ?? this.context.currentTime;
    const param = this.playbackGain.gain;
    if (typeof param.cancelScheduledValues === 'function') {
      param.cancelScheduledValues(start);
    }
    if (typeof param.setValueAtTime === 'function' && typeof param.linearRampToValueAtTime === 'function') {
      param.setValueAtTime(0, start);
      param.linearRampToValueAtTime(1, start + duration);
    } else {
      param.value = 1;
    }
  }

  /**
   * Resumes a suspended or Safari-interrupted AudioContext.
   * Rejects if the browser autoplay policy keeps the context non-running.
   */
  async resumeContext(): Promise<void> {
    if (this.destroyed) {
      throw new Error('Cannot play a destroyed MultitrackPlayer.');
    }
    const state = this.context.state as AudioContextState | 'interrupted';
    if (state === 'running') return;
    if (state === 'closed') {
      throw new Error('AudioContext is closed.');
    }

    await this.context.resume();

    const afterState = this.context.state as AudioContextState | 'interrupted';
    if (afterState !== 'running') {
      throw new Error(
        `AudioContext could not start (state: "${afterState}"). Playback may be blocked by autoplay policy.`
      );
    }
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;

    for (const gainNode of this.trackGains.values()) {
      try {
        gainNode.disconnect();
      } catch {
        // Ignore already-disconnected nodes
      }
    }
    this.trackGains.clear();

    try {
      this.playbackGain.disconnect();
      this.masterGain.disconnect();
    } catch {
      // Ignore already-disconnected nodes
    }

    if (this.ownsContext && this.context.state !== 'closed') {
      void this.context.close().catch(() => {});
    }
  }
}
