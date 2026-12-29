import { audioTracks } from '@/constants/music';
import { AudioType } from '@/types/instrument';

export const calculateIsSolo = (audioType: AudioType, mutedTracks: ReadonlySet<AudioType>) =>
  !mutedTracks.has(audioType) && mutedTracks.size === audioTracks.length - 1;
