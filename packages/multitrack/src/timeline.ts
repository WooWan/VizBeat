import { clamp } from 'es-toolkit';
import type { LoopRange } from './types';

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

export function normalizeLoop(loop: LoopRange | null, duration: number): LoopRange | null {
  if (!loop || !Number.isFinite(loop.start) || !Number.isFinite(loop.end)) return null;

  const start = Math.max(0, loop.start);
  const end = duration > 0 ? Math.min(loop.end, duration) : loop.end;

  return end > start ? { start, end } : null;
}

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
        return { time: loop.start + ((raw - loop.start) % loopLength), ended: false };
      }
    }
    return { time: Math.max(0, raw), ended: false };
  }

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
