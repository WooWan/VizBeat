import { AUDIO_TYPES } from '@/pages/stage/constants/instruments';
import type { AudioType } from '@/pages/stage/types/instrument';

export const calculateIsSolo = (audioType: AudioType, mutedTracks: ReadonlySet<AudioType>) =>
  !mutedTracks.has(audioType) && mutedTracks.size === AUDIO_TYPES.length - 1;

export const toggleMutedTrack = (mutedTracks: ReadonlySet<AudioType>, type: AudioType): ReadonlySet<AudioType> => {
  const next = new Set(mutedTracks);
  if (next.has(type)) next.delete(type);
  else next.add(type);
  return next;
};
