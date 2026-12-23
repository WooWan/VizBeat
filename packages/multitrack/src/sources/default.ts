import { createAbortError, isAbortError, type AudioChunk, type TrackSource } from '../types';
import { FullDecodeTrackSource } from './full-decode';
import { isWebCodecsAudioSupported, MediabunnyTrackSource } from './mediabunny';

/**
 * Tries streaming demux+decode via Mediabunny (WebCodecs) first, and seamlessly
 * falls back to full-buffer `AudioContext.decodeAudioData()` if WebCodecs, codec,
 * Range requests, or streaming demux fails.
 */
export class FallbackTrackSource implements TrackSource {
  private readonly primaryFactory: () => TrackSource;
  private readonly fallbackFactory: () => TrackSource;
  private activeSource: TrackSource | null = null;
  private closed = false;

  constructor(primaryFactory: () => TrackSource, fallbackFactory: () => TrackSource) {
    this.primaryFactory = primaryFactory;
    this.fallbackFactory = fallbackFactory;
  }

  async open(signal: AbortSignal): Promise<{ duration: number }> {
    if (signal.aborted || this.closed) throw createAbortError();

    if (isWebCodecsAudioSupported()) {
      const primary = this.primaryFactory();
      try {
        const result = await primary.open(signal);
        if (signal.aborted || this.closed) {
          primary.close();
          throw createAbortError();
        }
        this.activeSource = primary;
        return result;
      } catch (error) {
        primary.close();
        if (signal.aborted || this.closed || isAbortError(error)) {
          throw createAbortError();
        }
        // Fall through to FullDecodeTrackSource
      }
    }

    const fallback = this.fallbackFactory();
    try {
      const result = await fallback.open(signal);
      if (signal.aborted || this.closed) {
        fallback.close();
        throw createAbortError();
      }
      this.activeSource = fallback;
      return result;
    } catch (error) {
      fallback.close();
      throw error;
    }
  }

  read(from: number, signal: AbortSignal): AsyncIterable<AudioChunk> {
    const source = this.activeSource;
    if (!source || this.closed || signal.aborted) {
      return {
        async *[Symbol.asyncIterator]() {
          // Empty stream
        }
      };
    }
    return source.read(from, signal);
  }

  close(): void {
    this.closed = true;
    if (this.activeSource) {
      this.activeSource.close();
      this.activeSource = null;
    }
  }
}

export function createDefaultTrackSource(src: string | Blob, context: AudioContext): TrackSource {
  return new FallbackTrackSource(
    () => new MediabunnyTrackSource(src),
    () => new FullDecodeTrackSource(src, context)
  );
}
