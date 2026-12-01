import type { Music } from 'api/contract';
import { MusicAction, MusicState } from '@/store/types';
import { AudioType } from '@/types/instrument';
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export const useMusicStore = create<MusicState & MusicAction>()(
  devtools((set, get) => ({
    audioTracks: {
      bass: {
        isMuted: false,
        volume: 0.5
      },
      guitar: {
        isMuted: false,
        volume: 0.5
      },
      piano: {
        isMuted: false,
        volume: 0.5
      },
      drum: {
        isMuted: false,
        volume: 0.5
      },
      vocal: {
        isMuted: false,
        volume: 0.5
      },
      other: {
        isMuted: false,
        volume: 0.5
      }
    },
    isAudioPlaying: false,
    api: {
      muteAudio(key: AudioType) {
        set((state) => ({
          audioTracks: {
            ...state.audioTracks,
            [key]: {
              ...state.audioTracks[key],
              isMuted: true
            }
          }
        }));
      },
      unMuteAudio(key: AudioType) {
        set((state) => ({
          audioTracks: {
            ...state.audioTracks,
            [key]: {
              ...state.audioTracks[key],
              isMuted: false
            }
          }
        }));
      },
      updateVolume(key: AudioType, volume: number) {
        set((state) => ({
          audioTracks: {
            ...state.audioTracks,
            [key]: {
              ...state.audioTracks[key],
              volume
            }
          }
        }));
      },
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
