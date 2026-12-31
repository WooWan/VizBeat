import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMultitrack, MediabunnyTrackSource } from '../index';
import { MockAudioContext } from './mock-audio';

const url = 'https://audio.test/vocal.m4a';

function createPlayer() {
  return createMultitrack({
    audioContext: new MockAudioContext() as unknown as AudioContext,
    tracks: { vocal: { src: url } }
  });
}

describe('Mediabunny streaming', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('rejects unsupported WebCodecs without downloading the file', async () => {
    vi.stubGlobal('AudioDecoder', undefined);
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const player = createPlayer();

    await expect(player.load()).rejects.toMatchObject({ name: 'NotSupportedError' });
    expect(fetch).not.toHaveBeenCalled();
    player.destroy();
  });

  it('does not retry a missing stem or request the complete file', async () => {
    vi.stubGlobal('AudioDecoder', class {});
    const fetch = vi.fn(async () => new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetch);
    const player = createPlayer();

    await expect(player.load()).rejects.toThrow('404');
    expect(fetch).toHaveBeenCalledTimes(1);
    player.destroy();
  });

  it('does not retry an aborted request', async () => {
    vi.stubGlobal('AudioDecoder', class {});
    const fetchFn = vi.fn().mockRejectedValue(new DOMException('Cancelled', 'AbortError'));
    const source = new MediabunnyTrackSource(url, { fetchFn });

    await expect(source.open(new AbortController().signal)).rejects.toMatchObject({ name: 'AbortError' });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    source.close();
  });

  it('retries transient failures after 250 ms and 500 ms and then stops', async () => {
    vi.stubGlobal('AudioDecoder', class {});
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const start = Date.now();
    const requests: number[] = [];
    const fetchFn = async () => {
      requests.push(Date.now() - start);
      if (requests.length === 1) throw new TypeError('Network down');
      return new Response(null, { status: 503 });
    };
    const source = new MediabunnyTrackSource(url, { fetchFn });

    const failed = expect(source.open(new AbortController().signal)).rejects.toThrow('503');
    await vi.runAllTimersAsync();
    await failed;
    expect(requests).toEqual([0, 250, 750]);
    source.close();
  });
});
