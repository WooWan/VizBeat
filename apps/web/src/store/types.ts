import type { Music } from 'api/contract';

export type MusicState = {
  musicInfo?: Music;
  audio?: HTMLAudioElement;
  isAudioPlaying: boolean;
};

export type MusicAction = {
  api: {
    selectAudio: (music: Music) => void;
    clear: () => void;
    playAudio: () => void;
    stopAudio: () => void;
  };
};
