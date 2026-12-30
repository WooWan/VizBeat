import { Mixer } from './mixer';
import { Scheduler } from './scheduler';
import { createDefaultTrackSource } from './sources/default';
import { normalizeLoop } from './timeline';
import {
  createAbortError,
  isAbortError,
  isTrackSource,
  toError,
  type LoopRange,
  type MultitrackOptions,
  type MultitrackPlayer,
  type PlayerStatus,
  type Snapshot,
  type TrackPatch,
  type TrackSnapshot,
  type TrackSource,
  type TrackStatus
} from './types';

const DEFAULT_LOOKAHEAD = 2.5;
const DEFAULT_SCHEDULE_INTERVAL = 200;

interface InternalTrackMeta {
  status: TrackStatus;
  error: Error | null;
  duration: number;
}

export function createMultitrack<Id extends string>(options: MultitrackOptions<Id>): MultitrackPlayer<Id> {
  const trackIds = Object.keys(options.tracks) as Id[];
  if (trackIds.length === 0) {
    throw new Error('createMultitrack requires at least one track.');
  }

  const mixer = new Mixer<Id>({
    tracks: options.tracks,
    audioContext: options.audioContext,
    destination: options.destination,
    volume: options.volume,
    muted: options.muted
  });

  const sourceFactory = options.createSource ?? createDefaultTrackSource;
  const sources = new Map<Id, TrackSource>();
  const trackMeta = new Map<Id, InternalTrackMeta>();

  for (const id of trackIds) {
    const input = options.tracks[id];
    const source = isTrackSource(input.src) ? input.src : sourceFactory(input.src, mixer.context);
    sources.set(id, source);
    trackMeta.set(id, { status: 'idle', error: null, duration: 0 });
  }

  let status: PlayerStatus = 'idle';
  let playing = false;
  let duration = 0;
  let loop: LoopRange | null = null;
  let playerError: Error | null = null;
  let destroyed = false;
  let playAttemptId = 0;
  let loadPromise: Promise<void> | null = null;
  let loadAbort: AbortController | null = null;

  const listeners = new Set<() => void>();

  function buildSnapshot(): Snapshot<Id> {
    const master = mixer.getMasterState();
    const tracks = {} as Record<Id, TrackSnapshot>;
    for (const id of trackIds) {
      const mix = mixer.getTrackState(id);
      const meta = trackMeta.get(id)!;
      tracks[id] = {
        status: meta.status,
        volume: mix.volume,
        muted: mix.muted,
        solo: mix.solo,
        audible: mix.audible,
        error: meta.error
      };
    }
    return {
      status,
      playing,
      duration,
      volume: master.volume,
      muted: master.muted,
      loop,
      error: playerError,
      tracks
    };
  }

  let cachedSnapshot: Snapshot<Id> = buildSnapshot();

  function emit(): void {
    if (destroyed) return;
    cachedSnapshot = buildSnapshot();
    for (const listener of Array.from(listeners)) {
      listener();
    }
  }

  const scheduler = new Scheduler<Id>({
    mixer,
    sources,
    lookahead: options.lookahead ?? DEFAULT_LOOKAHEAD,
    scheduleInterval: options.scheduleInterval ?? DEFAULT_SCHEDULE_INTERVAL,
    callbacks: {
      onBufferingChange(buffering) {
        if (destroyed || status === 'error') return;
        const nextStatus: PlayerStatus = buffering ? 'buffering' : 'ready';
        if (status !== nextStatus) {
          status = nextStatus;
          emit();
        }
      },
      onEnded() {
        if (destroyed) return;
        playing = false;
        if (status === 'buffering') {
          status = 'ready';
        }
        emit();
      },
      onTrackError(id, error) {
        if (destroyed) return;
        const meta = trackMeta.get(id);
        if (meta) {
          meta.status = 'error';
          meta.error = error;
          emit();
        }
      },
      onFatalError(error) {
        if (destroyed) return;
        playing = false;
        status = 'error';
        playerError = error;
        emit();
      }
    }
  });

  async function load(): Promise<void> {
    if (destroyed) {
      throw new Error('Cannot load a destroyed MultitrackPlayer.');
    }
    if (status === 'ready' || status === 'buffering') return;
    if (loadPromise) return loadPromise;

    status = 'loading';
    playerError = null;
    for (const id of trackIds) {
      const meta = trackMeta.get(id)!;
      meta.status = 'loading';
      meta.error = null;
    }
    emit();

    loadAbort = new AbortController();
    const signal = loadAbort.signal;

    const promise = (async () => {
      const readyTracks = new Map<Id, number>();
      let firstError: Error | null = null;

      await Promise.all(
        trackIds.map(async (id) => {
          const source = sources.get(id)!;
          const meta = trackMeta.get(id)!;
          try {
            const { duration: trackDuration } = await source.open(signal);
            if (destroyed || signal.aborted) return;
            const safeDuration = Number.isFinite(trackDuration) && trackDuration > 0 ? trackDuration : 0;
            meta.status = 'ready';
            meta.error = null;
            meta.duration = safeDuration;
            readyTracks.set(id, safeDuration);
          } catch (error) {
            if (destroyed || signal.aborted || isAbortError(error)) return;
            const err = toError(error);
            meta.status = 'error';
            meta.error = err;
            meta.duration = 0;
            if (!firstError) firstError = err;
          }
        })
      );

      if (destroyed || signal.aborted) {
        throw createAbortError();
      }

      if (readyTracks.size === 0) {
        const err = firstError ?? new Error('All tracks failed to load.');
        status = 'error';
        playerError = err;
        duration = 0;
        emit();
        throw err;
      }

      let maxDuration = 0;
      for (const d of readyTracks.values()) {
        if (d > maxDuration) maxDuration = d;
      }

      duration = maxDuration;
      loop = normalizeLoop(loop, duration);
      scheduler.configureTracks(readyTracks, duration);
      scheduler.setLoop(loop);
      status = 'ready';
      playerError = null;
      emit();
    })();

    loadPromise = promise;
    try {
      await promise;
    } finally {
      if (loadPromise === promise) {
        loadPromise = null;
      }
    }
  }

  async function play(): Promise<void> {
    if (destroyed) {
      throw new Error('Cannot play a destroyed MultitrackPlayer.');
    }

    const attemptId = ++playAttemptId;

    if (status === 'idle' || status === 'loading' || status === 'error') {
      await load();
    }

    if (destroyed) {
      throw new Error('Cannot play a destroyed MultitrackPlayer.');
    }
    if (attemptId !== playAttemptId) return;

    if (status === 'error') {
      throw playerError ?? new Error('Player is in an error state.');
    }

    // Attempt to unlock/resume AudioContext; if autoplay is blocked, reject without entering error state
    await mixer.resumeContext();

    if (destroyed) {
      throw new Error('Cannot play a destroyed MultitrackPlayer.');
    }
    if (attemptId !== playAttemptId || playing) return;

    const current = scheduler.currentTime;
    const startAt = duration > 0 && current >= duration - 1e-6 && !loop ? 0 : current;

    playing = true;
    emit();

    await scheduler.start(startAt);
  }

  function pause(): void {
    playAttemptId++;
    if (destroyed || !playing) return;
    playing = false;
    scheduler.pause();
    if (status === 'buffering') {
      status = 'ready';
    }
    emit();
  }

  function seek(time: number): void {
    if (destroyed) return;
    scheduler.seek(time);
  }

  function setLoop(nextLoop: LoopRange | null): void {
    if (destroyed) return;
    const normalized = normalizeLoop(nextLoop, duration);
    const same =
      (loop === null && normalized === null) ||
      (loop !== null && normalized !== null && loop.start === normalized.start && loop.end === normalized.end);
    if (same) return;

    loop = normalized;
    scheduler.setLoop(loop);
    emit();
  }

  function setTrack(id: Id, patch: TrackPatch): void {
    if (destroyed) return;
    if (mixer.setTrack(id, patch)) {
      emit();
    }
  }

  function setVolume(volume: number): void {
    if (destroyed) return;
    if (mixer.setVolume(volume)) {
      emit();
    }
  }

  function setMuted(muted: boolean): void {
    if (destroyed) return;
    if (mixer.setMuted(muted)) {
      emit();
    }
  }

  function output(): AudioNode;
  function output(id: Id): AudioNode;
  function output(id?: Id): AudioNode {
    return mixer.output(id);
  }

  function getSnapshot(): Snapshot<Id> {
    return cachedSnapshot;
  }

  function subscribe(listener: () => void): () => void {
    if (destroyed) return () => {};
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function destroy(): void {
    if (destroyed) return;
    destroyed = true;
    playAttemptId++;
    playing = false;

    if (loadAbort) {
      loadAbort.abort();
      loadAbort = null;
    }

    scheduler.destroy();

    for (const source of sources.values()) {
      try {
        source.close();
      } catch {
        // Ignore cleanup errors
      }
    }
    sources.clear();

    mixer.destroy();
    listeners.clear();
  }

  return {
    get context() {
      return mixer.context;
    },
    get currentTime() {
      return scheduler.currentTime;
    },
    load,
    play,
    pause,
    seek,
    setLoop,
    setTrack,
    setVolume,
    setMuted,
    output,
    getSnapshot,
    subscribe,
    destroy
  };
}
