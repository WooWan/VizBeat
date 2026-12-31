import { clamp } from 'es-toolkit';

export interface PlaybackAnchor {
  songTime: number;
  contextTime: number;
}

export interface SongPosition {
  time: number;
  ended: boolean;
}

export interface ChunkWindowSlice {
  songStart: number;
  bufferOffset: number;
  playDuration: number;
}

export function clampFinite(value: number, min: number, max: number): number {
  return Number.isFinite(value) ? clamp(value, min, max) : min;
}

export function clampTime(time: number, duration: number): number {
  if (!Number.isFinite(time) || time <= 0) return 0;
  return duration > 0 ? clamp(time, 0, duration) : time;
}

export function songTimeAt(anchor: PlaybackAnchor, contextTime: number, duration: number): SongPosition {
  const elapsed = Math.max(0, contextTime - anchor.contextTime);
  const raw = anchor.songTime + elapsed;

  if (duration > 0 && raw >= duration) {
    return { time: duration, ended: true };
  }

  return { time: Math.max(0, raw), ended: false };
}

// Snap to an integer sample boundary to avoid floating-point drift across chunks/sample rates.
export function alignToSampleGrid(baseContextTime: number, offsetSeconds: number, sampleRate: number): number {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0) {
    return baseContextTime + offsetSeconds;
  }
  return baseContextTime + Math.round(offsetSeconds * sampleRate) / sampleRate;
}

export function sliceChunkForWindow(
  chunkTime: number,
  chunkDuration: number,
  windowStart: number,
  windowEnd: number
): ChunkWindowSlice | null {
  if (chunkDuration <= 0 || windowEnd <= windowStart) return null;

  const effectiveStart = Math.max(chunkTime, windowStart);
  const effectiveEnd = Math.min(chunkTime + chunkDuration, windowEnd);
  const playDuration = effectiveEnd - effectiveStart;

  if (playDuration <= 1e-6) return null;

  return {
    songStart: effectiveStart,
    bufferOffset: Math.max(0, effectiveStart - chunkTime),
    playDuration
  };
}
