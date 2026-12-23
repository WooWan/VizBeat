export interface AudioChunk {
  /** Presentation start timestamp in seconds relative to track start (0). */
  time: number;
  /** Decoded PCM audio buffer for this chunk. */
  buffer: AudioBuffer;
}

export interface TrackSource {
  open(signal: AbortSignal): Promise<{ duration: number }>;
  read(from: number, signal: AbortSignal): AsyncIterable<AudioChunk>;
  close(): void;
}

export type TrackSourceInput = string | Blob | TrackSource;

export interface TrackInput {
  src: TrackSourceInput;
  volume?: number;
  muted?: boolean;
  solo?: boolean;
}

export type PlayerStatus = 'idle' | 'loading' | 'ready' | 'buffering' | 'error';
export type TrackStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface LoopRange {
  start: number;
  end: number;
}

export interface TrackPatch {
  volume?: number;
  muted?: boolean;
  solo?: boolean;
}

export interface TrackSnapshot {
  status: TrackStatus;
  volume: number;
  muted: boolean;
  solo: boolean;
  audible: boolean;
  error: Error | null;
}

export interface Snapshot<Id extends string = string> {
  status: PlayerStatus;
  playing: boolean;
  duration: number;
  volume: number;
  muted: boolean;
  loop: LoopRange | null;
  error: Error | null;
  tracks: Record<Id, TrackSnapshot>;
}

export interface MultitrackOptions<Id extends string = string> {
  tracks: Record<Id, TrackInput>;
  audioContext?: AudioContext;
  destination?: AudioNode;
  volume?: number;
  muted?: boolean;
  /** Seconds of audio to schedule ahead of the playhead. Defaults to 2.5s (>1s background timer throttle). */
  lookahead?: number;
  /** Scheduler polling interval in milliseconds. Defaults to 200ms. */
  scheduleInterval?: number;
  /** Custom factory for creating a TrackSource from a URL or Blob. */
  createSource?: (src: string | Blob, context: AudioContext) => TrackSource;
}

export interface MultitrackPlayer<Id extends string = string> {
  readonly context: AudioContext;
  readonly currentTime: number;
  load(): Promise<void>;
  play(): Promise<void>;
  pause(): void;
  seek(time: number): void;
  setLoop(loop: LoopRange | null): void;
  setTrack(id: Id, patch: TrackPatch): void;
  setVolume(volume: number): void;
  setMuted(muted: boolean): void;
  output(): AudioNode;
  output(id: Id): AudioNode;
  getSnapshot(): Snapshot<Id>;
  subscribe(listener: () => void): () => void;
  destroy(): void;
}

export function isTrackSource(src: TrackSourceInput): src is TrackSource {
  return (
    typeof src === 'object' &&
    src !== null &&
    'open' in src &&
    typeof src.open === 'function' &&
    'read' in src &&
    typeof src.read === 'function' &&
    'close' in src &&
    typeof src.close === 'function'
  );
}

export function toError(value: unknown): Error {
  if (value instanceof Error) return value;
  return new Error(typeof value === 'string' ? value : String(value));
}

export function createAbortError(): Error {
  if (typeof DOMException !== 'undefined') {
    return new DOMException('The operation was aborted.', 'AbortError');
  }
  const error = new Error('The operation was aborted.');
  error.name = 'AbortError';
  return error;
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}
