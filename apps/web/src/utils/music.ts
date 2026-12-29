import { AUDIO_TYPES } from '@/constants/music';
import type { AudioType } from '@/types/instrument';

export const calculateIsSolo = (audioType: AudioType, mutedTracks: ReadonlySet<AudioType>) =>
  !mutedTracks.has(audioType) && mutedTracks.size === AUDIO_TYPES.length - 1;

export const toggleMutedTrack = (mutedTracks: ReadonlySet<AudioType>, type: AudioType): ReadonlySet<AudioType> => {
  const next = new Set(mutedTracks);
  if (next.has(type)) next.delete(type);
  else next.add(type);
  return next;
};
