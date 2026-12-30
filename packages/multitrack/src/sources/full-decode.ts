import { createAbortError, type AudioChunk, type TrackSource } from '../types';

export interface FullDecodeTrackSourceOptions {
  /** Duration of each yielded AudioBuffer slice in seconds. Defaults to 2s. */
  chunkDuration?: number;
  /** Custom fetch implementation. Defaults to global fetch. */
  fetchFn?: typeof fetch;
}

export class FullDecodeTrackSource implements TrackSource {
  private readonly src: string | Blob;
  private readonly context: AudioContext;
  private readonly chunkDuration: number;
  private readonly fetchFn: typeof fetch;
  private decodedBuffer: AudioBuffer | null = null;
  private closed = false;

  constructor(src: string | Blob, context: AudioContext, options: FullDecodeTrackSourceOptions = {}) {
    this.src = src;
    this.context = context;
    this.chunkDuration = options.chunkDuration ?? 2;
    this.fetchFn = options.fetchFn ?? globalThis.fetch.bind(globalThis);
  }

  async open(signal: AbortSignal): Promise<{ duration: number }> {
    if (signal.aborted) throw createAbortError();

    let arrayBuffer: ArrayBuffer;
    if (typeof this.src === 'string') {
      const response = await this.fetchFn(this.src, { signal });
      if (!response.ok) {
        throw new Error(`Failed to fetch audio (${response.status} ${response.statusText}): ${this.src}`);
      }
      arrayBuffer = await response.arrayBuffer();
    } else {
      arrayBuffer = await this.src.arrayBuffer();
    }

    if (signal.aborted || this.closed) {
      throw createAbortError();
    }

    // decodeAudioData detaches the input ArrayBuffer; pass a copy if needed.
    const buffer = await this.context.decodeAudioData(arrayBuffer.slice(0));

    if (signal.aborted || this.closed) {
      throw createAbortError();
    }

    this.decodedBuffer = buffer;
    return { duration: buffer.duration };
  }

  async *read(from: number, signal: AbortSignal): AsyncIterable<AudioChunk> {
    const buffer = this.decodedBuffer;
    if (!buffer || this.closed || signal.aborted) return;

    const sampleRate = buffer.sampleRate;
    const totalSamples = buffer.length;
    const chunkSamples = Math.max(1, Math.round(this.chunkDuration * sampleRate));
    let sampleCursor = Math.max(0, Math.min(totalSamples, Math.floor(from * sampleRate)));

    while (sampleCursor < totalSamples && !this.closed && !signal.aborted) {
      const nextCursor = Math.min(totalSamples, sampleCursor + chunkSamples);
      const sliceLength = nextCursor - sampleCursor;
      const chunkBuffer = this.context.createBuffer(buffer.numberOfChannels, sliceLength, sampleRate);

      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const channelSlice = buffer.getChannelData(ch).subarray(sampleCursor, nextCursor);
        chunkBuffer.getChannelData(ch).set(channelSlice);
      }

      const chunkTime = sampleCursor / sampleRate;
      sampleCursor = nextCursor;

      yield { time: chunkTime, buffer: chunkBuffer };
    }
  }

  close(): void {
    this.closed = true;
    this.decodedBuffer = null;
  }
}
