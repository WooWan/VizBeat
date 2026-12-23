import type { Music } from 'api/contract';
import { MusicAction, MusicState } from '@/store/types';
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export const useMusicStore = create<MusicState & MusicAction>()(
  devtools((set, get) => ({
    isAudioPlaying: false,
    api: {
      playAudio() {
        set({ isAudioPlaying: true });
      },
      selectAudio(updatedMusic: Music) {
        const { musicInfo: music, api } = get();
        if (music?.id === updatedMusic.id) {
          api.stopAudio();
        } else {
          set({ musicInfo: updatedMusic, isAudioPlaying: true });
        }
      },
      stopAudio() {
        set({ isAudioPlaying: false });
      },
      clear() {
        set({ musicInfo: undefined, isAudioPlaying: false });
      }
    }
  }))
);
