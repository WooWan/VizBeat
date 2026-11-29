import { AudioType } from '@/types/instrument';
import type { Music } from 'api/contract';

export type AudioTracks = {
  [key in AudioType]: {
    isMuted: boolean;
    volume: number;
  };
};

export type MusicState = {
  musicInfo?: Music;
  audio?: HTMLAudioElement;
  audioTracks: AudioTracks;
  isAudioPlaying: boolean;
};

export type MusicAction = {
  api: {
    selectAudio: (music: Music) => void;
    clear: () => void;
    playAudio: () => void;
    stopAudio: () => void;
    muteAudio: (instrument: AudioType) => void;
    unMuteAudio: (instrument: AudioType) => void;
    updateVolume: (instrument: AudioType, volume: number) => void;
  };
};
