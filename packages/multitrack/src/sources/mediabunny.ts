import { AudioBufferSink, BlobSource, Input, MP3, MP4, UrlSource, type InputFormat } from 'mediabunny';
import { createAbortError, isAbortError, type AudioChunk, type TrackSource } from '../types';

const DEFAULT_FORMATS: InputFormat[] = [MP4, MP3];

export interface MediabunnyTrackSourceOptions {
  formats?: InputFormat[];
  maxCacheSize?: number;
  maxRetries?: number;
  fetchFn?: typeof fetch;
}

export function isWebCodecsAudioSupported(): boolean {
  return typeof globalThis.AudioDecoder !== 'undefined';
}

function createUrlSource(url: string, options: MediabunnyTrackSourceOptions) {
  const { maxCacheSize = 8 * 1024 * 1024, maxRetries = 2, fetchFn = fetch } = options;

  return new UrlSource(url, {
    maxCacheSize,
    async fetchFn(input, init) {
      const response = await fetchFn(input, init);
      // Mediabunny only retries fetch rejections.
      if (response.status >= 500) {
        void response.body?.cancel().catch(() => {});
        throw new Error(`Failed to fetch audio (HTTP ${response.status}).`);
      }
      return response;
    },
    getRetryDelay(attempts, error) {
      if (isAbortError(error) || attempts > maxRetries) return null;
      return 0.25 * 2 ** (attempts - 1);
    }
  });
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
    if (signal.aborted || this.closed) throw createAbortError();
    if (!isWebCodecsAudioSupported()) {
      throw new DOMException('WebCodecs AudioDecoder is not available in this environment.', 'NotSupportedError');
    }

    this.input?.dispose();
    this.sink = null;
    const source = typeof this.src === 'string' ? createUrlSource(this.src, this.options) : new BlobSource(this.src);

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
        throw new DOMException('WebCodecs cannot decode this audio track.', 'NotSupportedError');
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
