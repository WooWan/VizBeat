import { apiClient } from '@/shared/api/apiClient';
import type { Music } from 'api/contract';
import ky from 'ky';

export const fetchMusic = async (id: string): Promise<Music> => {
  return apiClient.get(`/musics/${id}`).json<Music>();
};

export async function fetchMusicAudioFile(url: string, options?: { signal?: AbortSignal }): Promise<Blob> {
  return ky.get(url, { timeout: false, retry: 0, signal: options?.signal }).blob();
}
