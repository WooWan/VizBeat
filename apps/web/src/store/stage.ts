import { AudioType } from '@/types/instrument';
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

type AudioTrackState = {
  isMuted: boolean;
  volume: number;
};

export type AudioTracks = Record<AudioType, AudioTrackState>;

type StageState = {
  audioTracks: AudioTracks;
};

type StageAction = {
  api: {
    muteAudio: (instrument: AudioType) => void;
    unMuteAudio: (instrument: AudioType) => void;
    updateVolume: (instrument: AudioType, volume: number) => void;
    reset: () => void;
  };
};

const initialTrack: AudioTrackState = { isMuted: false, volume: 0.5 };

const initialState: StageState = {
  audioTracks: {
    bass: initialTrack,
    guitar: initialTrack,
    piano: initialTrack,
    drum: initialTrack,
    vocal: initialTrack,
    other: initialTrack
  }
};

export const useStageStore = create<StageState & StageAction>()(
  devtools((set) => {
    const updateTrack = (key: AudioType, patch: Partial<AudioTrackState>) =>
      set(({ audioTracks }) => ({
        audioTracks: { ...audioTracks, [key]: { ...audioTracks[key], ...patch } }
      }));

    return {
      ...initialState,
      api: {
        muteAudio: (key) => updateTrack(key, { isMuted: true }),
        unMuteAudio: (key) => updateTrack(key, { isMuted: false }),
        updateVolume: (key, volume) => updateTrack(key, { volume }),
        reset: () => set(initialState)
      }
    };
  })
);
