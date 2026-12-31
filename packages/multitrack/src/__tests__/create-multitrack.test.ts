import { describe, expect, it, vi } from 'vitest';
import { createMultitrack } from '../create-multitrack';
import { createMemoryTrackSource } from '../sources/memory';
import { createMockAudioBuffer, MockAudioContext } from './mock-audio';

describe('createMultitrack', () => {
  it('syncs all tracks on one AudioContext clock and tracks currentTime across pause', async () => {
    const ctx = new MockAudioContext();
    const player = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      lookahead: 2,
      scheduleInterval: 50,
      tracks: {
        vocal: {
          src: createMemoryTrackSource({ buffer: createMockAudioBuffer(6), chunkDuration: 2, chunkDelayMs: 5 })
        },
        drum: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(6), chunkDuration: 2, chunkDelayMs: 25 }) }
      }
    });

    await player.play();

    expect(player.getSnapshot().playing).toBe(true);
    expect(ctx.sourceNodes.length).toBeGreaterThanOrEqual(2);
    expect(ctx.sourceNodes[0].started?.when).toBe(ctx.sourceNodes[1].started?.when);

    ctx.currentTime = ctx.sourceNodes[0].started!.when + 1.5;
    expect(player.currentTime).toBeCloseTo(1.5, 4);

    player.pause();
    expect(player.getSnapshot().playing).toBe(false);
    expect(player.currentTime).toBeCloseTo(1.5, 4);

    player.destroy();
  });

  it('stays ready on autoplay block and recovers after transient load errors', async () => {
    const ctx = new MockAudioContext();
    ctx.state = 'suspended';
    ctx.resumeBlocked = true;

    let shouldFail = true;
    const player = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      tracks: {
        vocal: {
          src: {
            async open() {
              if (shouldFail) throw new Error('Temporary network error');
              return { duration: 4 };
            },
            async *read() {
              yield { time: 0, buffer: createMockAudioBuffer(4) };
            },
            close() {}
          }
        }
      }
    });

    await expect(player.load()).rejects.toThrow('Temporary network error');
    expect(player.getSnapshot().status).toBe('error');

    shouldFail = false;
    await expect(player.play()).rejects.toThrow(/autoplay/i);
    expect(player.getSnapshot().status).toBe('ready');
    expect(player.getSnapshot().playing).toBe(false);

    ctx.resumeBlocked = false;
    await player.play();
    expect(player.getSnapshot().playing).toBe(true);

    player.destroy();
  });

  it('cancels pending playback if pause() is called while play() is awaiting load()', async () => {
    const ctx = new MockAudioContext();
    const player = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      tracks: {
        vocal: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(4), openDelayMs: 30 }) }
      }
    });

    const playPromise = player.play();
    player.pause();
    await playPromise;

    expect(player.getSnapshot().status).toBe('ready');
    expect(player.getSnapshot().playing).toBe(false);
    expect(ctx.sourceNodes.length).toBe(0);

    player.destroy();
  });

  it('preserves muted state across solo toggles and keeps muted tracks scheduled', async () => {
    const ctx = new MockAudioContext();
    const player = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      lookahead: 2,
      tracks: {
        vocal: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(4), chunkDuration: 2 }) },
        drum: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(4), chunkDuration: 2 }), muted: true },
        bass: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(4), chunkDuration: 2 }) }
      }
    });

    await player.play();
    expect(ctx.sourceNodes.length).toBe(3);

    player.setTrack('vocal', { solo: true });
    expect(player.getSnapshot().tracks.vocal.audible).toBe(true);
    expect(player.getSnapshot().tracks.drum.audible).toBe(false);
    expect(player.getSnapshot().tracks.bass.audible).toBe(false);

    player.setTrack('vocal', { solo: false });
    expect(player.getSnapshot().tracks.drum.audible).toBe(false);
    expect(player.getSnapshot().tracks.bass.audible).toBe(true);

    player.destroy();
  });

  it('isolates partial track failure and enters error state only when all tracks fail', async () => {
    const ctx = new MockAudioContext();
    const err = new Error('404 Not Found');

    const partial = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      tracks: {
        vocal: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(4) }) },
        drum: { src: createMemoryTrackSource({ failOnOpen: err }) }
      }
    });

    await partial.play();
    expect(partial.getSnapshot().status).toBe('ready');
    expect(partial.getSnapshot().tracks.drum.status).toBe('error');
    partial.destroy();

    const failed = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      tracks: { vocal: { src: createMemoryTrackSource({ failOnOpen: err }) } }
    });

    await expect(failed.load()).rejects.toThrow('404 Not Found');
    expect(failed.getSnapshot().status).toBe('error');
    failed.destroy();
  });

  it('plays from the latest seek and stops at the end of the song', async () => {
    const ctx = new MockAudioContext();
    const player = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      lookahead: 3,
      scheduleInterval: 50,
      tracks: {
        vocal: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(10), chunkDuration: 1 }) }
      }
    });

    await player.load();
    player.seek(1);
    player.seek(3);
    await player.play();

    expect(ctx.sourceNodes.length).toBeGreaterThanOrEqual(3);
    const firstWhen = ctx.sourceNodes[0].started!.when;
    expect(ctx.sourceNodes[1].started!.when - firstWhen).toBeCloseTo(1.0, 4);

    ctx.currentTime = firstWhen + 1.5;
    expect(player.currentTime).toBeCloseTo(4.5, 4);

    ctx.currentTime = firstWhen + 7;
    await vi.waitFor(() => expect(player.getSnapshot().playing).toBe(false));
    expect(player.currentTime).toBe(10);

    player.destroy();
  });

  it('aborts in-flight loading and closes all sources on destroy()', async () => {
    const ctx = new MockAudioContext();
    const source = createMemoryTrackSource({ buffer: createMockAudioBuffer(5), openDelayMs: 100 });
    const closeSpy = vi.spyOn(source, 'close');

    const player = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      tracks: { vocal: { src: source } }
    });

    const loadPromise = player.load();
    player.destroy();

    await expect(loadPromise).rejects.toThrow();
    expect(closeSpy).toHaveBeenCalledTimes(1);
  });
});
