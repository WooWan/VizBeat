import { describe, expect, it, vi } from 'vitest';
import { createMultitrack } from '../create-multitrack';
import { FallbackTrackSource } from '../sources/default';
import { FullDecodeTrackSource } from '../sources/full-decode';
import { createMemoryTrackSource } from '../sources/memory';
import { createMockAudioBuffer, MockAudioContext } from './mock-audio';

describe('createMultitrack', () => {
  it('loads, plays, synchronizes all tracks on one clock, pauses, and tracks currentTime', async () => {
    const ctx = new MockAudioContext();
    const vocalSource = createMemoryTrackSource({
      buffer: createMockAudioBuffer(6, 48000),
      chunkDuration: 2,
      chunkDelayMs: 5
    });
    const drumSource = createMemoryTrackSource({
      buffer: createMockAudioBuffer(6, 48000),
      chunkDuration: 2,
      chunkDelayMs: 25 // Deliberately slower track to verify sync barrier
    });

    const player = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      lookahead: 2,
      scheduleInterval: 50,
      tracks: {
        vocal: { src: vocalSource },
        drum: { src: drumSource, volume: 0.5 }
      }
    });

    expect(player.context).toBe(ctx);
    expect(player.getSnapshot().status).toBe('idle');
    expect(player.getSnapshot()).toBe(player.getSnapshot()); // Reference stability

    await player.load();
    const afterLoad = player.getSnapshot();
    expect(afterLoad.status).toBe('ready');
    expect(afterLoad.duration).toBeCloseTo(6, 5);
    expect(afterLoad.tracks.vocal.status).toBe('ready');
    expect(afterLoad.tracks.drum.status).toBe('ready');

    await player.play();
    expect(player.getSnapshot().playing).toBe(true);
    expect(player.getSnapshot().status).toBe('ready');

    // Sync barrier: both tracks' first chunks must be scheduled at the exact same AudioContext start time
    expect(ctx.sourceNodes.length).toBeGreaterThanOrEqual(2);
    const startTimes = ctx.sourceNodes.map((n) => n.started?.when);
    expect(startTimes[0]).toBe(startTimes[1]);

    // Advance AudioContext clock by 1.5s past anchor
    const anchorTime = startTimes[0]!;
    ctx.currentTime = anchorTime + 1.5;
    expect(player.currentTime).toBeCloseTo(1.5, 4);

    player.pause();
    expect(player.getSnapshot().playing).toBe(false);
    expect(player.currentTime).toBeCloseTo(1.5, 4);

    player.destroy();
  });

  it('auto-loads when play() is called without load() and rejects cleanly on autoplay block', async () => {
    const ctx = new MockAudioContext();
    ctx.state = 'suspended';
    ctx.resumeBlocked = true;

    const player = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      tracks: {
        vocal: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(4) }) }
      }
    });

    await expect(player.play()).rejects.toThrow(/autoplay/i);

    // Must remain ready (not error) with playing = false when autoplay is blocked
    const snap = player.getSnapshot();
    expect(snap.status).toBe('ready');
    expect(snap.playing).toBe(false);
    expect(snap.error).toBeNull();

    // Once user gesture allows resume, play succeeds
    ctx.resumeBlocked = false;
    await player.play();
    expect(player.getSnapshot().playing).toBe(true);

    player.destroy();
  });

  it('preloads muted tracks so unmuting is instantaneous without lag', async () => {
    const ctx = new MockAudioContext();
    const player = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      lookahead: 2,
      tracks: {
        vocal: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(4), chunkDuration: 2 }) },
        drum: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(4), chunkDuration: 2 }), muted: true }
      }
    });

    await player.play();

    // Both vocal AND muted drum must have scheduled source nodes
    expect(ctx.sourceNodes.length).toBe(2);
    expect(player.getSnapshot().tracks.drum.audible).toBe(false);

    player.setTrack('drum', { muted: false });
    expect(player.getSnapshot().tracks.drum.audible).toBe(true);

    player.destroy();
  });

  it('allows partial failure when one track fails, and enters error state only when all tracks fail', async () => {
    const ctx = new MockAudioContext();
    const brokenErr = new Error('404 Not Found');

    const partialPlayer = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      tracks: {
        vocal: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(5) }) },
        drum: { src: createMemoryTrackSource({ failOnOpen: brokenErr }) }
      }
    });

    await partialPlayer.load();
    const snap = partialPlayer.getSnapshot();
    expect(snap.status).toBe('ready');
    expect(snap.tracks.vocal.status).toBe('ready');
    expect(snap.tracks.drum.status).toBe('error');
    expect(snap.tracks.drum.error).toBe(brokenErr);

    await partialPlayer.play();
    expect(partialPlayer.getSnapshot().playing).toBe(true);
    partialPlayer.destroy();

    // All tracks fail -> player enters error state
    const failedPlayer = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      tracks: {
        vocal: { src: createMemoryTrackSource({ failOnOpen: brokenErr }) }
      }
    });

    await expect(failedPlayer.load()).rejects.toThrow('404 Not Found');
    expect(failedPlayer.getSnapshot().status).toBe('error');
    expect(failedPlayer.getSnapshot().error).toBe(brokenErr);
    failedPlayer.destroy();
  });

  it('handles tracks with different durations (longest sets duration, shorter stays silent)', async () => {
    const ctx = new MockAudioContext();
    const player = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      lookahead: 3,
      tracks: {
        short: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(2), chunkDuration: 1 }) },
        long: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(6), chunkDuration: 2 }) }
      }
    });

    await player.load();
    expect(player.getSnapshot().duration).toBeCloseTo(6, 5);

    // Seeking past short track's duration still plays long track cleanly
    player.seek(4);
    await player.play();
    expect(player.currentTime).toBeCloseTo(4, 4);
    expect(player.getSnapshot().playing).toBe(true);
    expect(ctx.sourceNodes.length).toBe(1); // Only long track schedules at t=4s

    player.destroy();
  });

  it('cancels rapid seeks so only the final target is applied and currentTime updates immediately', async () => {
    const ctx = new MockAudioContext();
    const player = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      lookahead: 1,
      tracks: {
        vocal: {
          src: createMemoryTrackSource({
            buffer: createMockAudioBuffer(20),
            chunkDuration: 1,
            chunkDelayMs: 15
          })
        }
      }
    });

    await player.play();
    const initialNodes = ctx.sourceNodes.length;

    // Rapid consecutive seeks
    player.seek(3);
    player.seek(8);
    player.seek(12);

    // Immediately reflects latest seek target even while buffering
    expect(player.currentTime).toBeCloseTo(12, 4);

    // Wait for async read of final seek to complete
    await new Promise((r) => setTimeout(r, 50));

    expect(player.currentTime).toBeCloseTo(12, 4);
    // Earlier nodes must have been stopped
    for (let i = 0; i < initialNodes; i++) {
      expect(ctx.sourceNodes[i].stoppedAt).not.toBeNull();
    }

    player.destroy();
  });

  it('schedules seamless loop wrap-around at loop.end -> loop.start', async () => {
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
    player.setLoop({ start: 2, end: 4 });
    expect(player.getSnapshot().loop).toEqual({ start: 2, end: 4 });

    player.seek(3);
    await player.play();

    // Wait for lookahead pump to schedule across the loop boundary (3->4 then 2->4)
    await new Promise((r) => setTimeout(r, 30));

    // Lookahead is 3s from t=3s: should schedule [3,4] (1s) AND wrapped [2,4] (2s)
    expect(ctx.sourceNodes.length).toBeGreaterThanOrEqual(3);
    const firstWhen = ctx.sourceNodes[0].started!.when;
    const wrappedWhen = ctx.sourceNodes[1].started!.when;
    expect(wrappedWhen - firstWhen).toBeCloseTo(1.0, 4);

    // Advancing clock by 1.5s from t=3s wraps into loop at 2.5s
    ctx.currentTime = firstWhen + 1.5;
    expect(player.currentTime).toBeCloseTo(2.5, 4);

    player.destroy();
  });

  it('stops naturally at duration and restarts from 0 on subsequent play()', async () => {
    vi.useFakeTimers();
    try {
      const ctx = new MockAudioContext();
      const player = createMultitrack({
        audioContext: ctx as unknown as AudioContext,
        lookahead: 2,
        scheduleInterval: 50,
        tracks: {
          vocal: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(2), chunkDuration: 2 }) }
        }
      });

      await player.play();
      const anchor = ctx.sourceNodes[0].started!.when;

      // Advance clock past duration
      ctx.currentTime = anchor + 2.1;
      await vi.advanceTimersByTimeAsync(60);

      expect(player.getSnapshot().playing).toBe(false);
      expect(player.currentTime).toBeCloseTo(2, 4);

      // Calling play() again restarts from 0
      await player.play();
      expect(player.getSnapshot().playing).toBe(true);
      expect(player.currentTime).toBeCloseTo(0, 4);

      player.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('aborts in-flight loading and closes all sources on destroy()', async () => {
    const ctx = new MockAudioContext();
    const source = createMemoryTrackSource({
      buffer: createMockAudioBuffer(5),
      openDelayMs: 100
    });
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

  it('falls back from primary TrackSource to FullDecodeTrackSource cleanly', async () => {
    const ctx = new MockAudioContext();
    const fakeBlob = new Blob([new Uint8Array(4000)], { type: 'audio/mp4' });
    // jsdom Blob may not implement arrayBuffer cleanly in some versions; ensure it works
    if (!fakeBlob.arrayBuffer) {
      Object.defineProperty(fakeBlob, 'arrayBuffer', {
        value: async () => new Uint8Array(4000).buffer
      });
    }

    const fallback = new FallbackTrackSource(
      () => createMemoryTrackSource({ failOnOpen: new Error('WebCodecs unsupported') }),
      () => new FullDecodeTrackSource(fakeBlob, ctx as unknown as AudioContext, { chunkDuration: 2 })
    );

    const player = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      tracks: { vocal: { src: fallback } }
    });

    await player.load();
    expect(player.getSnapshot().status).toBe('ready');
    expect(player.getSnapshot().duration).toBeGreaterThan(0);

    await player.play();
    expect(ctx.sourceNodes.length).toBeGreaterThanOrEqual(1);

    player.destroy();
  });

  it('isolates a runtime read error to the failing track while keeping other tracks playing', async () => {
    const ctx = new MockAudioContext();
    const decodeErr = new Error('Corrupt frame');

    const player = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      lookahead: 2,
      tracks: {
        vocal: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(4), chunkDuration: 2 }) },
        drum: {
          src: createMemoryTrackSource({
            buffer: createMockAudioBuffer(4),
            chunkDuration: 2,
            failOnRead: { error: decodeErr, afterChunks: 0 }
          })
        }
      }
    });

    await player.load();
    await player.play();

    const snap = player.getSnapshot();
    expect(snap.status).toBe('ready');
    expect(snap.playing).toBe(true);
    expect(snap.tracks.vocal.status).toBe('ready');
    expect(snap.tracks.drum.status).toBe('error');
    expect(snap.tracks.drum.error).toBe(decodeErr);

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

  it('recovers when load() is retried after a transient error', async () => {
    const ctx = new MockAudioContext();
    let shouldFail = true;
    const flakySource = {
      async open() {
        if (shouldFail) throw new Error('Temporary network error');
        return { duration: 4 };
      },
      async *read() {
        yield { time: 0, buffer: createMockAudioBuffer(4) };
      },
      close() {}
    };

    const player = createMultitrack({
      audioContext: ctx as unknown as AudioContext,
      tracks: { vocal: { src: flakySource } }
    });

    await expect(player.load()).rejects.toThrow('Temporary network error');
    expect(player.getSnapshot().status).toBe('error');

    shouldFail = false;
    await player.play();

    expect(player.getSnapshot().status).toBe('ready');
    expect(player.getSnapshot().playing).toBe(true);
    expect(player.getSnapshot().error).toBeNull();

    player.destroy();
  });
});
