import { audioTracks } from '@/constants/music';
import { AudioType } from '@/types/instrument';

export const calculateIsSolo = (audioType: AudioType, mutedTracks: ReadonlySet<AudioType>) =>
  !mutedTracks.has(audioType) && mutedTracks.size === audioTracks.length - 1;

export const toggleMutedTrack = (mutedTracks: ReadonlySet<AudioType>, type: AudioType): ReadonlySet<AudioType> => {
  const next = new Set(mutedTracks);
  if (next.has(type)) next.delete(type);
  else next.add(type);
  return next;
};
