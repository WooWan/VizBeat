import { MusicAction, MusicState } from '@/store/types';
import type { Music } from 'api/contract';
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export const useMusicStore = create<MusicState & MusicAction>()(
  devtools((set, get) => ({
    isAudioPlaying: false,
    api: {
      playAudio() {
        const audio = get().audio;
        audio?.play();
        set({ isAudioPlaying: true });
      },
      selectAudio(updatedMusic: Music) {
        const { musicInfo: music, api } = get();
        if (music?.id === updatedMusic.id) {
          api.stopAudio();
        } else {
          api.clear();
          const audio = new Audio(updatedMusic.musicUrl);
          set({
            audio,
            musicInfo: updatedMusic
          });
          api.playAudio();
        }
      },
      stopAudio() {
        const audio = get().audio;
        audio?.pause();
        set({ isAudioPlaying: false });
      },
      clear() {
        const { audio } = get();
        audio?.pause();
        set({
          musicInfo: undefined,
          audio: undefined,
          isAudioPlaying: false
        });
      }
    }
  }))
);
