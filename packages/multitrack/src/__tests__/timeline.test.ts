import { describe, expect, it } from 'vitest';
import {
  alignToSampleGrid,
  clampFinite,
  clampTime,
  contextTimeForSong,
  normalizeLoop,
  sliceChunkForWindow,
  songTimeAt
} from '../timeline';

describe('timeline', () => {
  it('clamps generic values and timestamps safely', () => {
    expect(clampFinite(0.5, 0, 1)).toBe(0.5);
    expect(clampFinite(-2, 0, 1)).toBe(0);
    expect(clampFinite(5, 0, 1)).toBe(1);
    expect(clampFinite(Number.NaN, 0, 1)).toBe(0);

    expect(clampTime(-3, 60)).toBe(0);
    expect(clampTime(25, 60)).toBe(25);
    expect(clampTime(90, 60)).toBe(60);
    expect(clampTime(15, 0)).toBe(15);
  });

  it('normalizes loop bounds against duration', () => {
    expect(normalizeLoop(null, 60)).toBeNull();
    expect(normalizeLoop({ start: 20, end: 10 }, 60)).toBeNull();
    expect(normalizeLoop({ start: 10, end: 10 }, 60)).toBeNull();
    expect(normalizeLoop({ start: -5, end: 90 }, 60)).toEqual({ start: 0, end: 60 });
    expect(normalizeLoop({ start: 10, end: 25 }, 60)).toEqual({ start: 10, end: 25 });
    expect(normalizeLoop({ start: 10, end: 25 }, 0)).toEqual({ start: 10, end: 25 });
  });

  it('converts between AudioContext time and song time without loop', () => {
    const anchor = { songTime: 10, contextTime: 2 };
    expect(songTimeAt(anchor, 2, 30, null)).toEqual({ time: 10, ended: false });
    expect(songTimeAt(anchor, 7.5, 30, null)).toEqual({ time: 15.5, ended: false });
    expect(songTimeAt(anchor, 25, 30, null)).toEqual({ time: 30, ended: true });
    expect(contextTimeForSong(anchor, 15.5)).toBe(7.5);
  });

  it('wraps song time cleanly across multiple loop cycles', () => {
    const anchor = { songTime: 18, contextTime: 1 };
    const loop = { start: 10, end: 20 };

    // Before loop.end
    expect(songTimeAt(anchor, 2.5, 60, loop)).toEqual({ time: 19.5, ended: false });
    // Exactly at loop.end -> wraps to loop.start
    expect(songTimeAt(anchor, 3, 60, loop)).toEqual({ time: 10, ended: false });
    // After 2 full loop cycles + 3.5s
    expect(songTimeAt(anchor, 26.5, 60, loop)).toEqual({ time: 13.5, ended: false });
  });

  it('aligns offsets to integer sample frames to avoid drift across sample rates', () => {
    const sampleRate = 44100;
    const base = 1.0;
    const aligned = alignToSampleGrid(base, 1024 / 44100, sampleRate);
    expect(aligned).toBeCloseTo(1.0 + 1024 / 44100, 12);

    // Subtle floating-point jitter within half a sample snaps back to the exact sample grid
    const jittered = alignToSampleGrid(base, 1024 / 44100 + 1e-7, sampleRate);
    expect(jittered).toBe(aligned);
  });

  it('slices audio chunks accurately against segment boundaries', () => {
    // Chunk [0, 2] within window [0.5, 1.5] -> trimmed on both sides
    expect(sliceChunkForWindow(0, 2, 0.5, 1.5)).toEqual({
      songStart: 0.5,
      bufferOffset: 0.5,
      playDuration: 1
    });

    // Chunk outside window returns null
    expect(sliceChunkForWindow(0, 1, 2, 4)).toBeNull();
    expect(sliceChunkForWindow(5, 1, 2, 4)).toBeNull();
  });
});
