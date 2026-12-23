import type { LoopRange } from './types';

export interface PlaybackAnchor {
  /** Song timestamp in seconds at `contextTime`. */
  songTime: number;
  /** AudioContext.currentTime in seconds corresponding to `songTime`. */
  contextTime: number;
}

export interface SongPosition {
  time: number;
  ended: boolean;
}

export interface ChunkWindowSlice {
  /** Song timestamp where the scheduled portion starts. */
  songStart: number;
  /** Offset in seconds into the AudioBuffer. */
  bufferOffset: number;
  /** Duration in seconds to play from the AudioBuffer. */
  playDuration: number;
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

export function clampTime(time: number, duration: number): number {
  if (!Number.isFinite(time) || time <= 0) return 0;
  if (duration > 0 && time > duration) return duration;
  return time;
}

export function normalizeLoop(loop: LoopRange | null, duration: number): LoopRange | null {
  if (!loop) return null;
  if (!Number.isFinite(loop.start) || !Number.isFinite(loop.end)) return null;

  const start = Math.max(0, loop.start);
  const end = duration > 0 ? Math.min(loop.end, duration) : loop.end;

  if (end <= start) return null;
  return { start, end };
}

/**
 * Pure conversion from AudioContext clock time to song playback position.
 * Handles looping within `[loop.start, loop.end)` and natural completion at `duration`.
 */
export function songTimeAt(
  anchor: PlaybackAnchor,
  contextTime: number,
  duration: number,
  loop: LoopRange | null
): SongPosition {
  const elapsed = Math.max(0, contextTime - anchor.contextTime);
  const raw = anchor.songTime + elapsed;

  if (loop && anchor.songTime < loop.end) {
    if (raw >= loop.end) {
      const loopLength = loop.end - loop.start;
      if (loopLength > 0) {
        const wrapped = loop.start + ((raw - loop.start) % loopLength);
        return { time: wrapped, ended: false };
      }
    }
    return { time: Math.max(0, raw), ended: false };
  }

  if (duration > 0 && raw >= duration) {
    return { time: duration, ended: true };
  }

  return { time: Math.max(0, raw), ended: false };
}

/**
 * Converts a target song timestamp into its AudioContext clock timestamp
 * relative to the current segment anchor.
 */
export function contextTimeForSong(anchor: PlaybackAnchor, songTime: number): number {
  return anchor.contextTime + (songTime - anchor.songTime);
}

/**
 * Aligns a relative offset (seconds) to an integer sample boundary at `sampleRate`
 * before adding to `baseContextTime`, avoiding cumulative floating-point drift across
 * adjacent chunks and mismatched buffer/context sample rates (e.g. 44.1kHz -> 48kHz).
 */
export function alignToSampleGrid(baseContextTime: number, offsetSeconds: number, sampleRate: number): number {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0) {
    return baseContextTime + offsetSeconds;
  }
  const alignedSamples = Math.round(offsetSeconds * sampleRate);
  return baseContextTime + alignedSamples / sampleRate;
}

/**
 * Computes the overlapping slice of a decoded audio chunk within a playback window
 * `[windowStart, windowEnd]`. Returns `null` if the chunk lies outside the window.
 */
export function sliceChunkForWindow(
  chunkTime: number,
  chunkDuration: number,
  windowStart: number,
  windowEnd: number
): ChunkWindowSlice | null {
  if (chunkDuration <= 0 || windowEnd <= windowStart) return null;

  const chunkEnd = chunkTime + chunkDuration;
  const effectiveStart = Math.max(chunkTime, windowStart);
  const effectiveEnd = Math.min(chunkEnd, windowEnd);
  const playDuration = effectiveEnd - effectiveStart;

  if (playDuration <= 1e-6) return null;

  return {
    songStart: effectiveStart,
    bufferOffset: Math.max(0, effectiveStart - chunkTime),
    playDuration
  };
}
