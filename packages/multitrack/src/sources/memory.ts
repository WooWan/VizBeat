import { createAbortError, type AudioChunk, type TrackSource } from '../types';

export interface MemoryTrackSourceOptions {
  /** Pre-built chunks or a full AudioBuffer to slice into chunks. */
  chunks?: AudioChunk[];
  buffer?: AudioBuffer;
  /** Chunk duration in seconds when slicing `buffer`. Defaults to 1.0s. */
  chunkDuration?: number;
  /** Explicit track duration override in seconds. */
  duration?: number;
  /** Optional simulated delay in ms on `open()`. */
  openDelayMs?: number;
  /** Optional simulated delay in ms per yielded chunk on `read()`. */
  chunkDelayMs?: number;
  /** If set, `open()` rejects with this error. */
  failOnOpen?: Error;
  /** If set, `read()` throws this error on the N-th chunk (default 0). */
  failOnRead?: { error: Error; afterChunks?: number };
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  if (ms <= 0) {
    if (signal.aborted) return Promise.reject(createAbortError());
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(createAbortError());
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(createAbortError());
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function sliceAudioBuffer(buffer: AudioBuffer, startSample: number, endSample: number): AudioBuffer {
  const length = Math.max(1, endSample - startSample);
  const channels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;

  const channelData: Float32Array[] = [];
  for (let ch = 0; ch < channels; ch++) {
    const src = buffer.getChannelData(ch);
    channelData.push(src.slice(startSample, endSample));
  }

  return {
    sampleRate,
    length,
    duration: length / sampleRate,
    numberOfChannels: channels,
    getChannelData(channel: number) {
      return channelData[channel];
    },
    copyFromChannel(destination: Float32Array, channelNumber: number, bufferOffset = 0) {
      destination.set(channelData[channelNumber].subarray(bufferOffset, bufferOffset + destination.length));
    },
    copyToChannel(source: Float32Array, channelNumber: number, bufferOffset = 0) {
      channelData[channelNumber].set(source, bufferOffset);
    }
  } as AudioBuffer;
}

export class MemoryTrackSource implements TrackSource {
  private readonly chunks: AudioChunk[];
  private readonly duration: number;
  private readonly openDelayMs: number;
  private readonly chunkDelayMs: number;
  private readonly failOnOpen?: Error;
  private readonly failOnRead?: { error: Error; afterChunks?: number };
  private closed = false;

  constructor(options: MemoryTrackSourceOptions) {
    this.openDelayMs = options.openDelayMs ?? 0;
    this.chunkDelayMs = options.chunkDelayMs ?? 0;
    this.failOnOpen = options.failOnOpen;
    this.failOnRead = options.failOnRead;

    if (options.chunks) {
      this.chunks = [...options.chunks].sort((a, b) => a.time - b.time);
    } else if (options.buffer) {
      const chunkDuration = options.chunkDuration ?? 1;
      const chunkSamples = Math.max(1, Math.round(chunkDuration * options.buffer.sampleRate));
      const chunks: AudioChunk[] = [];
      for (let start = 0; start < options.buffer.length; start += chunkSamples) {
        const end = Math.min(options.buffer.length, start + chunkSamples);
        chunks.push({
          time: start / options.buffer.sampleRate,
          buffer: sliceAudioBuffer(options.buffer, start, end)
        });
      }
      this.chunks = chunks;
    } else {
      this.chunks = [];
    }

    if (options.duration !== undefined) {
      this.duration = options.duration;
    } else if (options.buffer) {
      this.duration = options.buffer.duration;
    } else {
      const last = this.chunks[this.chunks.length - 1];
      this.duration = last ? last.time + last.buffer.duration : 0;
    }
  }

  async open(signal: AbortSignal): Promise<{ duration: number }> {
    if (signal.aborted) throw createAbortError();
    if (this.openDelayMs > 0) {
      await sleep(this.openDelayMs, signal);
    }
    if (signal.aborted) throw createAbortError();
    if (this.failOnOpen) throw this.failOnOpen;
    return { duration: this.duration };
  }

  async *read(from: number, signal: AbortSignal): AsyncIterable<AudioChunk> {
    let yielded = 0;
    for (const chunk of this.chunks) {
      if (this.closed || signal.aborted) return;
      const chunkEnd = chunk.time + chunk.buffer.duration;
      if (chunkEnd <= from + 1e-6) continue;

      if (this.failOnRead && yielded >= (this.failOnRead.afterChunks ?? 0)) {
        throw this.failOnRead.error;
      }

      if (this.chunkDelayMs > 0) {
        await sleep(this.chunkDelayMs, signal);
      }
      if (this.closed || signal.aborted) return;

      yielded++;
      yield chunk;
    }
  }

  close(): void {
    this.closed = true;
  }
}

export function createMemoryTrackSource(options: MemoryTrackSourceOptions): MemoryTrackSource {
  return new MemoryTrackSource(options);
}
