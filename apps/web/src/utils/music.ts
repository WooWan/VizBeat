import { AudioType } from '@/types/instrument';

export const calculateIsSolo = (audioType: AudioType, muted: Record<AudioType, boolean>) => {
  if (muted[audioType]) return false;

  return Object.entries(muted).every(([type, isMuted]) => audioType === type || isMuted);
};
