import { Mixer, RAMP_SECONDS } from './mixer';
import { alignToSampleGrid, clampTime, sliceChunkForWindow, songTimeAt, type PlaybackAnchor } from './timeline';
import { isAbortError, toError, type AudioChunk, type LoopRange, type TrackSource } from './types';

const START_LEAD_SECONDS = 0.03;
const UNDERRUN_THRESHOLD_SECONDS = 0.02;

interface TrackSegmentCursor {
  iterator: AsyncIterator<AudioChunk> | null;
  scheduledUntilSong: number;
  ended: boolean;
}

interface ActiveSegment<Id extends string> {
  startSong: number;
  endSong: number;
  startContext: number;
  endContext: number;
  cursors: Map<Id, TrackSegmentCursor>;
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
  private loop: LoopRange | null = null;

  private playing = false;
  private anchor: PlaybackAnchor | null = null;
  private position = 0;
  private sessionId = 0;
  private sessionAbort: AbortController | null = null;

  private currentSegment: ActiveSegment<Id> | null = null;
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
    if (this.playing && this.anchor) {
      const pos = songTimeAt(this.anchor, this.mixer.context.currentTime, this.duration, this.loop);
      return pos.time;
    }
    return this.position;
  }

  setLoop(loop: LoopRange | null): void {
    this.loop = loop;
    if (this.playing && !this.destroyed) {
      const resumeAt = this.currentTime;
      void this.start(resumeAt);
    }
  }

  async start(fromTime?: number): Promise<void> {
    if (this.destroyed) return;

    const targetTime = clampTime(fromTime ?? this.position, this.duration);
    this.position = targetTime;
    this.playing = true;
    this.anchor = null;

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

    // Build initial segment and pull initial chunks across ALL active tracks (sync barrier)
    const segEnd = this.computeSegmentEnd(targetTime);
    const initialHorizonSong = Math.min(segEnd, targetTime + this.lookahead);
    const stagedChunks = new Map<Id, AudioChunk[]>();
    const cursors = new Map<Id, TrackSegmentCursor>();

    for (const id of this.activeTrackIds) {
      const trackDur = this.trackDurations.get(id) ?? this.duration;
      if (targetTime >= trackDur - 1e-6) {
        cursors.set(id, { iterator: null, scheduledUntilSong: segEnd, ended: true });
        stagedChunks.set(id, []);
      } else {
        const source = this.sources.get(id);
        const iterable = source?.read(targetTime, signal);
        const iterator = iterable ? iterable[Symbol.asyncIterator]() : null;
        cursors.set(id, { iterator, scheduledUntilSong: targetTime, ended: iterator === null });
        stagedChunks.set(id, []);
      }
    }

    // Barrier: wait for every active track to buffer at least its first chunk (or reach lookahead/end)
    await Promise.all(
      Array.from(this.activeTrackIds).map(async (id) => {
        const cursor = cursors.get(id)!;
        const bucket = stagedChunks.get(id)!;
        await this.pullTrackIntoBucket(id, cursor, bucket, targetTime, initialHorizonSong, segEnd, signal);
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

    // Lock all tracks to one shared AudioContext clock anchor
    const startContext = this.mixer.context.currentTime + START_LEAD_SECONDS;
    const endContext = startContext + (segEnd - targetTime);

    this.anchor = {
      songTime: targetTime,
      contextTime: startContext
    };
    this.currentSegment = {
      startSong: targetTime,
      endSong: segEnd,
      startContext,
      endContext,
      cursors
    };
    this.allScheduledToEnd = false;

    this.mixer.fadeInPlayback(startContext, RAMP_SECONDS);

    for (const [id, chunks] of stagedChunks) {
      if (!this.activeTrackIds.has(id)) continue;
      for (const chunk of chunks) {
        this.scheduleChunkInSegment(id, chunk, this.currentSegment);
      }
    }

    this.callbacks.onBufferingChange(false);
    this.startPumpTimer(sessionId);

    // Immediately pull any remaining lookahead (e.g. if loop segment was shorter than lookahead)
    void this.pump(sessionId);
  }

  pause(): number {
    const captured = this.currentTime;
    this.position = captured;
    this.playing = false;
    this.anchor = null;
    this.beginNewSession(true);
    this.callbacks.onBufferingChange(false);
    return captured;
  }

  seek(time: number): number {
    const clamped = clampTime(time, this.duration);
    this.position = clamped;
    if (this.playing && !this.destroyed) {
      this.anchor = null;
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
    this.anchor = null;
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
    if (this.currentSegment) {
      const seg = this.currentSegment;
      this.currentSegment = null;
      void this.closeCursors(seg.cursors);
    }
    this.stopActiveNodes(fadeOut);
    this.allScheduledToEnd = false;
    this.pulling = false;

    if (!this.destroyed) {
      this.sessionAbort = new AbortController();
    }
    return this.sessionId;
  }

  private computeSegmentEnd(fromSong: number): number {
    if (this.loop && fromSong < this.loop.end) {
      return this.loop.end;
    }
    return this.duration;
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
    if (sessionId !== this.sessionId || !this.playing || !this.anchor || this.destroyed) return;

    const nowCtx = this.mixer.context.currentTime;
    const pos = songTimeAt(this.anchor, nowCtx, this.duration, this.loop);

    if (pos.ended) {
      this.position = this.duration;
      this.playing = false;
      this.anchor = null;
      this.beginNewSession(false);
      this.callbacks.onEnded();
      return;
    }

    // Check for underrun across any active non-ended track in the current segment
    if (this.currentSegment && !this.allScheduledToEnd && nowCtx >= this.currentSegment.startContext) {
      const hasUnderrun = this.detectUnderrun(this.currentSegment, nowCtx);
      if (hasUnderrun) {
        // Re-sync all tracks together at the current playhead position
        void this.start(pos.time);
        return;
      }
    }

    if (this.pulling || this.allScheduledToEnd || !this.currentSegment) return;

    const signal = this.sessionAbort?.signal;
    if (!signal || signal.aborted) return;

    this.pulling = true;
    try {
      const horizonCtx = nowCtx + this.lookahead;

      while (
        sessionId === this.sessionId &&
        this.playing &&
        !signal.aborted &&
        !this.destroyed &&
        this.currentSegment &&
        !this.allScheduledToEnd
      ) {
        const seg: ActiveSegment<Id> = this.currentSegment;
        const targetCtx = Math.min(seg.endContext, horizonCtx);
        const targetSong = seg.startSong + Math.max(0, targetCtx - seg.startContext);

        // Pull all active tracks in parallel up to targetSong
        await Promise.all(
          Array.from(this.activeTrackIds).map(async (id) => {
            const cursor = seg.cursors.get(id);
            if (!cursor || cursor.ended || cursor.scheduledUntilSong >= targetSong - 1e-6) return;
            const bucket: AudioChunk[] = [];
            await this.pullTrackIntoBucket(id, cursor, bucket, seg.startSong, targetSong, seg.endSong, signal);
            if (sessionId !== this.sessionId || signal.aborted || this.destroyed) return;
            for (const chunk of bucket) {
              this.scheduleChunkInSegment(id, chunk, seg);
            }
          })
        );

        if (sessionId !== this.sessionId || signal.aborted || this.destroyed) return;

        // Check if every active track has finished scheduling this segment
        const segmentComplete = Array.from(this.activeTrackIds).every((id) => {
          const cursor = seg.cursors.get(id);
          return !cursor || cursor.ended || cursor.scheduledUntilSong >= seg.endSong - 1e-6;
        });

        if (!segmentComplete) {
          break;
        }

        // Segment is fully scheduled: either wrap around loop or finish track
        if (this.loop && Math.abs(seg.endSong - this.loop.end) < 1e-6) {
          const nextStartSong = this.loop.start;
          const nextEndSong = this.loop.end;
          const nextStartCtx = seg.endContext;
          const nextEndCtx = nextStartCtx + (nextEndSong - nextStartSong);

          await this.closeCursors(seg.cursors);
          if (sessionId !== this.sessionId || signal.aborted || this.destroyed) return;

          const nextCursors = new Map<Id, TrackSegmentCursor>();
          for (const id of this.activeTrackIds) {
            const trackDur = this.trackDurations.get(id) ?? this.duration;
            if (nextStartSong >= trackDur - 1e-6) {
              nextCursors.set(id, { iterator: null, scheduledUntilSong: nextEndSong, ended: true });
            } else {
              const source = this.sources.get(id);
              const iterable = source?.read(nextStartSong, signal);
              const iterator = iterable ? iterable[Symbol.asyncIterator]() : null;
              nextCursors.set(id, { iterator, scheduledUntilSong: nextStartSong, ended: iterator === null });
            }
          }

          this.currentSegment = {
            startSong: nextStartSong,
            endSong: nextEndSong,
            startContext: nextStartCtx,
            endContext: nextEndCtx,
            cursors: nextCursors
          };

          if (nextStartCtx >= horizonCtx) {
            break;
          }
        } else {
          this.allScheduledToEnd = true;
          await this.closeCursors(seg.cursors);
          break;
        }
      }
    } finally {
      if (sessionId === this.sessionId) {
        this.pulling = false;
      }
    }
  }

  private detectUnderrun(seg: ActiveSegment<Id>, nowCtx: number): boolean {
    if (nowCtx >= seg.endContext) return false;
    for (const id of this.activeTrackIds) {
      const cursor = seg.cursors.get(id);
      if (!cursor || cursor.ended) continue;
      const trackDur = this.trackDurations.get(id) ?? this.duration;
      const effectiveEnd = Math.min(seg.endSong, trackDur);
      if (cursor.scheduledUntilSong >= effectiveEnd - 1e-6) continue;
      const bufferedCtx = seg.startContext + (cursor.scheduledUntilSong - seg.startSong);
      if (bufferedCtx < nowCtx + UNDERRUN_THRESHOLD_SECONDS) {
        return true;
      }
    }
    return false;
  }

  private async pullTrackIntoBucket(
    id: Id,
    cursor: TrackSegmentCursor,
    bucket: AudioChunk[],
    segmentStart: number,
    targetSong: number,
    segmentEnd: number,
    signal: AbortSignal
  ): Promise<void> {
    if (cursor.ended || !cursor.iterator) return;

    while (!cursor.ended && cursor.scheduledUntilSong < targetSong - 1e-6 && !signal.aborted) {
      try {
        const result = await cursor.iterator.next();
        if (signal.aborted) return;

        if (result.done) {
          cursor.ended = true;
          cursor.scheduledUntilSong = Math.max(cursor.scheduledUntilSong, segmentEnd);
          return;
        }

        const chunk = result.value;
        const slice = sliceChunkForWindow(chunk.time, chunk.buffer.duration, segmentStart, segmentEnd);
        if (slice) {
          bucket.push(chunk);
          cursor.scheduledUntilSong = Math.max(cursor.scheduledUntilSong, slice.songStart + slice.playDuration);
        } else if (chunk.time >= segmentEnd - 1e-6) {
          cursor.scheduledUntilSong = segmentEnd;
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
      this.anchor = null;
      this.beginNewSession(false);
      this.callbacks.onFatalError(error);
    }
  }

  private scheduleChunkInSegment(id: Id, chunk: AudioChunk, seg: ActiveSegment<Id>): void {
    const slice = sliceChunkForWindow(chunk.time, chunk.buffer.duration, seg.startSong, seg.endSong);
    if (!slice) return;

    const when = alignToSampleGrid(seg.startContext, slice.songStart - seg.startSong, chunk.buffer.sampleRate);
    const now = this.mixer.context.currentTime;

    let startWhen = when;
    let bufferOffset = slice.bufferOffset;
    let playDuration = slice.playDuration;

    // If the chunk's scheduled time is already slightly in the past, trim the missed prefix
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
      } catch {
        // Ignore already-disconnected node
      }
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
        } catch {
          // Ignore
        }
      };
      try {
        node.stop(stopAt);
      } catch {
        // Already stopped or never started
        try {
          node.disconnect();
        } catch {
          // Ignore
        }
      }
    }
  }

  private async closeCursors(cursors: Map<Id, TrackSegmentCursor>): Promise<void> {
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
