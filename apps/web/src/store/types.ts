import type { Music } from 'api/contract';

export type MusicState = {
  musicInfo?: Music;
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
