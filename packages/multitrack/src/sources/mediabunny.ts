import { AudioBufferSink, BlobSource, Input, MP3, MP4, UrlSource, type InputFormat } from 'mediabunny';
import { createAbortError, type AudioChunk, type TrackSource } from '../types';

const DEFAULT_FORMATS: InputFormat[] = [MP4, MP3];

export interface MediabunnyTrackSourceOptions {
  /** Container formats enabled for demuxing. Defaults to `[MP4, MP3]`. */
  formats?: InputFormat[];
  /** Max byte cache per track in bytes. Defaults to 8 MiB. */
  maxCacheSize?: number;
  /** Max network retry attempts for UrlSource. Defaults to 2. */
  maxRetries?: number;
  /** Custom fetch function passed to UrlSource. */
  fetchFn?: typeof fetch;
}

export function isWebCodecsAudioSupported(): boolean {
  return typeof globalThis.AudioDecoder !== 'undefined';
}

export class MediabunnyTrackSource implements TrackSource {
  private readonly src: string | Blob;
  private readonly options: MediabunnyTrackSourceOptions;
  private input: Input | null = null;
  private sink: AudioBufferSink | null = null;
  private closed = false;

  constructor(src: string | Blob, options: MediabunnyTrackSourceOptions = {}) {
    this.src = src;
    this.options = options;
  }

  async open(signal: AbortSignal): Promise<{ duration: number }> {
    if (signal.aborted) throw createAbortError();
    if (!isWebCodecsAudioSupported()) {
      throw new Error('WebCodecs AudioDecoder is not available in this environment.');
    }

    const maxCacheSize = this.options.maxCacheSize ?? 8 * 1024 * 1024;
    const maxRetries = this.options.maxRetries ?? 2;

    const source =
      typeof this.src === 'string'
        ? new UrlSource(this.src, {
            maxCacheSize,
            fetchFn: this.options.fetchFn,
            getRetryDelay: (attempts) => (attempts < maxRetries ? 250 * 2 ** attempts : null)
          })
        : new BlobSource(this.src);

    const input = new Input({
      formats: this.options.formats ?? DEFAULT_FORMATS,
      source
    });
    this.input = input;

    const onAbort = () => {
      input.dispose();
    };
    signal.addEventListener('abort', onAbort, { once: true });

    try {
      const audioTrack = await input.getPrimaryAudioTrack();
      if (signal.aborted || this.closed) throw createAbortError();
      if (!audioTrack) {
        throw new Error('No audio track found in media source.');
      }

      const decodable = await audioTrack.canDecode();
      if (signal.aborted || this.closed) throw createAbortError();
      if (!decodable) {
        throw new Error('Audio track codec cannot be decoded by WebCodecs AudioDecoder.');
      }

      const metadataDuration = await input.getDurationFromMetadata([audioTrack]);
      const duration =
        metadataDuration !== null && Number.isFinite(metadataDuration) && metadataDuration > 0
          ? metadataDuration
          : await input.computeDuration([audioTrack]);

      if (signal.aborted || this.closed) throw createAbortError();

      this.sink = new AudioBufferSink(audioTrack);
      return { duration: Number.isFinite(duration) && duration > 0 ? duration : 0 };
    } catch (error) {
      input.dispose();
      this.input = null;
      this.sink = null;
      if (signal.aborted) throw createAbortError();
      throw error;
    } finally {
      signal.removeEventListener('abort', onAbort);
    }
  }

  async *read(from: number, signal: AbortSignal): AsyncIterable<AudioChunk> {
    const sink = this.sink;
    if (!sink || this.closed || signal.aborted) return;

    const generator = sink.buffers(Math.max(0, from));
    const onAbort = () => {
      void generator.return(undefined).catch(() => {});
    };
    signal.addEventListener('abort', onAbort, { once: true });

    try {
      for await (const wrapped of generator) {
        if (this.closed || signal.aborted) break;
        yield {
          time: wrapped.timestamp,
          buffer: wrapped.buffer
        };
      }
    } catch (error) {
      if (this.closed || signal.aborted) return;
      throw error;
    } finally {
      signal.removeEventListener('abort', onAbort);
      await generator.return(undefined).catch(() => {});
    }
  }

  close(): void {
    this.closed = true;
    this.sink = null;
    if (this.input) {
      this.input.dispose();
      this.input = null;
    }
  }
}
