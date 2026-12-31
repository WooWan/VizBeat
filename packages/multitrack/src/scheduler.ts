import { Mixer, RAMP_SECONDS } from './mixer';
import { alignToSampleGrid, clampTime, sliceChunkForWindow, songTimeAt, type PlaybackAnchor } from './timeline';
import { isAbortError, toError, type AudioChunk, type TrackSource } from './types';

const START_LEAD_SECONDS = 0.03;
const UNDERRUN_THRESHOLD_SECONDS = 0.02;

interface TrackCursor {
  iterator: AsyncIterator<AudioChunk> | null;
  scheduledUntilSong: number;
  ended: boolean;
}

interface Playback<Id extends string> extends PlaybackAnchor {
  cursors: Map<Id, TrackCursor>;
}

export interface SchedulerCallbacks<Id extends string> {
  onBufferingChange: (buffering: boolean) => void;
  onEnded: () => void;
  onTrackError: (id: Id, error: Error) => void;
  onFatalError: (error: Error) => void;
}

export interface SchedulerOptions<Id extends string> {
  mixer: Mixer<Id>;
  sources: Map<Id, TrackSource>;
  lookahead: number;
  scheduleInterval: number;
  callbacks: SchedulerCallbacks<Id>;
}

export class Scheduler<Id extends string = string> {
  private readonly mixer: Mixer<Id>;
  private readonly sources: Map<Id, TrackSource>;
  private readonly lookahead: number;
  private readonly scheduleInterval: number;
  private readonly callbacks: SchedulerCallbacks<Id>;

  private activeTrackIds = new Set<Id>();
  private trackDurations = new Map<Id, number>();
  private duration = 0;

  private playing = false;
  private playback: Playback<Id> | null = null;
  private position = 0;
  private sessionId = 0;
  private sessionAbort: AbortController | null = null;

  private allScheduledToEnd = false;
  private pulling = false;
  private pumpTimer: ReturnType<typeof setInterval> | null = null;
  private activeNodes = new Set<AudioBufferSourceNode>();
  private destroyed = false;

  constructor(options: SchedulerOptions<Id>) {
    this.mixer = options.mixer;
    this.sources = options.sources;
    this.lookahead = Math.max(0.25, options.lookahead);
    this.scheduleInterval = Math.max(25, options.scheduleInterval);
    this.callbacks = options.callbacks;
  }

  configureTracks(readyTracks: Map<Id, number>, totalDuration: number): void {
    this.activeTrackIds = new Set(readyTracks.keys());
    this.trackDurations = new Map(readyTracks);
    this.duration = totalDuration;
    this.position = clampTime(this.position, this.duration);
  }

  get currentTime(): number {
    if (this.playing && this.playback) {
      const pos = songTimeAt(this.playback, this.mixer.context.currentTime, this.duration);
      return pos.time;
    }
    return this.position;
  }

  async start(fromTime?: number): Promise<void> {
    if (this.destroyed) return;

    const targetTime = clampTime(fromTime ?? this.position, this.duration);
    this.position = targetTime;
    this.playing = true;

    const sessionId = this.beginNewSession(true);
    const signal = this.sessionAbort!.signal;

    if (this.activeTrackIds.size === 0 || this.duration <= 0) {
      this.callbacks.onBufferingChange(false);
      if (this.duration <= 0) {
        this.playing = false;
        this.callbacks.onEnded();
      }
      return;
    }

    this.callbacks.onBufferingChange(true);

    const initialHorizonSong = Math.min(this.duration, targetTime + this.lookahead);
    const stagedChunks = new Map<Id, AudioChunk[]>();
    const cursors = new Map<Id, TrackCursor>();

    for (const id of this.activeTrackIds) {
      const trackDur = this.trackDurations.get(id) ?? this.duration;
      if (targetTime >= trackDur - 1e-6) {
        cursors.set(id, { iterator: null, scheduledUntilSong: this.duration, ended: true });
        stagedChunks.set(id, []);
      } else {
        const source = this.sources.get(id);
        const iterable = source?.read(targetTime, signal);
        const iterator = iterable ? iterable[Symbol.asyncIterator]() : null;
        cursors.set(id, { iterator, scheduledUntilSong: targetTime, ended: iterator === null });
        stagedChunks.set(id, []);
      }
    }

    // Sync barrier: wait for every active track to buffer initial chunks before locking to one clock anchor
    await Promise.all(
      Array.from(this.activeTrackIds).map(async (id) => {
        const cursor = cursors.get(id)!;
        const bucket = stagedChunks.get(id)!;
        await this.pullTrackIntoBucket(id, cursor, bucket, targetTime, initialHorizonSong, signal);
      })
    );

    if (sessionId !== this.sessionId || signal.aborted || this.destroyed || !this.playing) {
      await this.closeCursors(cursors);
      return;
    }

    if (this.activeTrackIds.size === 0) {
      await this.closeCursors(cursors);
      return;
    }

    const startContext = this.mixer.context.currentTime + START_LEAD_SECONDS;
    this.playback = { songTime: targetTime, contextTime: startContext, cursors };
    this.allScheduledToEnd = false;

    this.mixer.fadeInPlayback(startContext, RAMP_SECONDS);

    for (const [id, chunks] of stagedChunks) {
      if (!this.activeTrackIds.has(id)) continue;
      for (const chunk of chunks) {
        this.scheduleChunk(id, chunk, this.playback);
      }
    }

    this.callbacks.onBufferingChange(false);
    this.startPumpTimer(sessionId);

    void this.pump(sessionId);
  }

  pause(): number {
    const captured = this.currentTime;
    this.position = captured;
    this.playing = false;
    this.beginNewSession(true);
    this.callbacks.onBufferingChange(false);
    return captured;
  }

  seek(time: number): number {
    const clamped = clampTime(time, this.duration);
    this.position = clamped;
    if (this.playing && !this.destroyed) {
      void this.start(clamped);
    } else {
      this.beginNewSession(false);
    }
    return clamped;
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.playing = false;
    this.beginNewSession(false);
    this.activeTrackIds.clear();
    this.trackDurations.clear();
  }

  private beginNewSession(fadeOut: boolean): number {
    this.sessionId++;
    if (this.pumpTimer !== null) {
      clearInterval(this.pumpTimer);
      this.pumpTimer = null;
    }
    if (this.sessionAbort) {
      this.sessionAbort.abort();
      this.sessionAbort = null;
    }
    if (this.playback) {
      const playback = this.playback;
      this.playback = null;
      void this.closeCursors(playback.cursors);
    }
    this.stopActiveNodes(fadeOut);
    this.allScheduledToEnd = false;
    this.pulling = false;

    if (!this.destroyed) {
      this.sessionAbort = new AbortController();
    }
    return this.sessionId;
  }

  private startPumpTimer(sessionId: number): void {
    if (this.pumpTimer !== null) {
      clearInterval(this.pumpTimer);
    }
    this.pumpTimer = setInterval(() => {
      void this.pump(sessionId);
    }, this.scheduleInterval);
  }

  private async pump(sessionId: number): Promise<void> {
    if (sessionId !== this.sessionId || !this.playing || !this.playback || this.destroyed) return;

    const nowCtx = this.mixer.context.currentTime;
    const pos = songTimeAt(this.playback, nowCtx, this.duration);

    if (pos.ended) {
      this.position = this.duration;
      this.playing = false;
      this.beginNewSession(false);
      this.callbacks.onEnded();
      return;
    }

    const playback = this.playback;
    if (this.allScheduledToEnd) return;
    if (nowCtx >= playback.contextTime && this.detectUnderrun(playback, nowCtx)) {
      void this.start(pos.time);
      return;
    }

    if (this.pulling) return;

    const signal = this.sessionAbort?.signal;
    if (!signal || signal.aborted) return;

    this.pulling = true;
    try {
      const targetSong = Math.min(
        this.duration,
        playback.songTime + Math.max(0, nowCtx + this.lookahead - playback.contextTime)
      );

      await Promise.all(
        Array.from(this.activeTrackIds).map(async (id) => {
          const cursor = playback.cursors.get(id);
          if (!cursor || cursor.ended || cursor.scheduledUntilSong >= targetSong - 1e-6) return;
          const bucket: AudioChunk[] = [];
          await this.pullTrackIntoBucket(id, cursor, bucket, playback.songTime, targetSong, signal);
          if (sessionId !== this.sessionId || signal.aborted || this.destroyed) return;
          for (const chunk of bucket) {
            this.scheduleChunk(id, chunk, playback);
          }
        })
      );

      if (sessionId !== this.sessionId || signal.aborted || this.destroyed) return;

      const complete = Array.from(this.activeTrackIds).every((id) => {
        const cursor = playback.cursors.get(id);
        return !cursor || cursor.ended || cursor.scheduledUntilSong >= this.duration - 1e-6;
      });

      if (complete) {
        this.allScheduledToEnd = true;
        await this.closeCursors(playback.cursors);
      }
    } finally {
      if (sessionId === this.sessionId) {
        this.pulling = false;
      }
    }
  }

  private detectUnderrun(playback: Playback<Id>, nowCtx: number): boolean {
    for (const id of this.activeTrackIds) {
      const cursor = playback.cursors.get(id);
      if (!cursor || cursor.ended) continue;
      const trackDur = this.trackDurations.get(id) ?? this.duration;
      const effectiveEnd = Math.min(this.duration, trackDur);
      if (cursor.scheduledUntilSong >= effectiveEnd - 1e-6) continue;
      const bufferedCtx = playback.contextTime + (cursor.scheduledUntilSong - playback.songTime);
      if (bufferedCtx < nowCtx + UNDERRUN_THRESHOLD_SECONDS) {
        return true;
      }
    }
    return false;
  }

  private async pullTrackIntoBucket(
    id: Id,
    cursor: TrackCursor,
    bucket: AudioChunk[],
    startTime: number,
    targetSong: number,
    signal: AbortSignal
  ): Promise<void> {
    if (cursor.ended || !cursor.iterator) return;

    while (!cursor.ended && cursor.scheduledUntilSong < targetSong - 1e-6 && !signal.aborted) {
      try {
        const result = await cursor.iterator.next();
        if (signal.aborted) return;

        if (result.done) {
          cursor.ended = true;
          cursor.scheduledUntilSong = Math.max(cursor.scheduledUntilSong, this.duration);
          return;
        }

        const chunk = result.value;
        const slice = sliceChunkForWindow(chunk.time, chunk.buffer.duration, startTime, this.duration);
        if (slice) {
          bucket.push(chunk);
          cursor.scheduledUntilSong = Math.max(cursor.scheduledUntilSong, slice.songStart + slice.playDuration);
        } else if (chunk.time >= this.duration - 1e-6) {
          cursor.scheduledUntilSong = this.duration;
          return;
        }
      } catch (error) {
        if (signal.aborted || isAbortError(error)) return;
        cursor.ended = true;
        this.handleTrackRuntimeError(id, toError(error));
        return;
      }
    }
  }

  private handleTrackRuntimeError(id: Id, error: Error): void {
    this.activeTrackIds.delete(id);
    this.callbacks.onTrackError(id, error);

    if (this.activeTrackIds.size === 0) {
      this.playing = false;
      this.beginNewSession(false);
      this.callbacks.onFatalError(error);
    }
  }

  private scheduleChunk(id: Id, chunk: AudioChunk, playback: PlaybackAnchor): void {
    const slice = sliceChunkForWindow(chunk.time, chunk.buffer.duration, playback.songTime, this.duration);
    if (!slice) return;

    const when = alignToSampleGrid(playback.contextTime, slice.songStart - playback.songTime, chunk.buffer.sampleRate);
    const now = this.mixer.context.currentTime;

    let startWhen = when;
    let bufferOffset = slice.bufferOffset;
    let playDuration = slice.playDuration;

    if (startWhen < now) {
      const missed = now - startWhen;
      if (missed >= playDuration) return;
      startWhen = now;
      bufferOffset += missed;
      playDuration -= missed;
    }

    const sourceNode = this.mixer.context.createBufferSource();
    sourceNode.buffer = chunk.buffer;
    sourceNode.connect(this.mixer.getTrackInput(id));

    this.activeNodes.add(sourceNode);
    sourceNode.onended = () => {
      this.activeNodes.delete(sourceNode);
      try {
        sourceNode.disconnect();
      } catch {}
    };

    sourceNode.start(startWhen, bufferOffset, playDuration);
  }

  private stopActiveNodes(fadeOut: boolean): void {
    const nodes = Array.from(this.activeNodes);
    this.activeNodes.clear();

    if (nodes.length === 0) return;

    const now = this.mixer.context.currentTime;
    const useFade = fadeOut && this.mixer.context.state === 'running';
    if (useFade) {
      this.mixer.fadeOutPlayback(RAMP_SECONDS);
    }
    const stopAt = useFade ? now + RAMP_SECONDS : now;

    for (const node of nodes) {
      node.onended = () => {
        try {
          node.disconnect();
        } catch {}
      };
      try {
        node.stop(stopAt);
      } catch {
        try {
          node.disconnect();
        } catch {}
      }
    }
  }

  private async closeCursors(cursors: Map<Id, TrackCursor>): Promise<void> {
    const closing: Promise<unknown>[] = [];
    for (const cursor of cursors.values()) {
      if (cursor.iterator?.return) {
        closing.push(cursor.iterator.return().catch(() => {}));
      }
      cursor.iterator = null;
    }
    if (closing.length > 0) {
      await Promise.all(closing);
    }
  }
}
