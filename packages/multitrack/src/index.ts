export { createMultitrack } from './create-multitrack';
export {
  isWebCodecsAudioSupported,
  MediabunnyTrackSource,
  type MediabunnyTrackSourceOptions
} from './sources/mediabunny';
export { createMemoryTrackSource, MemoryTrackSource, type MemoryTrackSourceOptions } from './sources/memory';
export {
  isTrackSource,
  type AudioChunk,
  type LoopRange,
  type MultitrackOptions,
  type MultitrackPlayer,
  type PlayerStatus,
  type Snapshot,
  type TrackInput,
  type TrackPatch,
  type TrackSnapshot,
  type TrackSource,
  type TrackSourceInput,
  type TrackStatus
} from './types';
