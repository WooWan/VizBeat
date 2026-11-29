import { apiClient } from '@/service/apiClient';
import { MusicUpload, YoutubeMusic } from '@/types/music';
import { isUploadWithFile, isUploadWithYoutube } from '@/utils/typeGuards';
import type { Music, MusicListItem } from 'api/contract';
import ky from 'ky';

export const fetchMusics = async (): Promise<MusicListItem[]> => {
  return apiClient.get('/musics').json<MusicListItem[]>();
};

export const fetchMusic = async (id: string): Promise<Music> => {
  return apiClient.get(`/musics/${id}`).json<Music>();
};

export async function fetchMusicAudioFile(url: string): Promise<ArrayBuffer> {
  return ky.get(url, { timeout: false, retry: 0 }).arrayBuffer();
}

export const fetchMusicFromYoutube = async ({
  keyword,
  limit = 20
}: {
  keyword: string;
  limit?: number;
}): Promise<YoutubeMusic[]> => {
  return apiClient
    .get('/youtube/search', {
      searchParams: { query: keyword, limit }
    })
    .json<YoutubeMusic[]>();
};

export const separateMusic = (music: MusicUpload) => {
  const formData = new FormData();
  formData.append('title', music.title);
  formData.append('artist', music.artist);
  formData.append('albumCover', music.albumCover);

  if (isUploadWithFile(music)) {
    formData.append('audio', music.audioFile);
  } else if (isUploadWithYoutube(music)) {
    formData.append('videoId', music.id);
  }

  return ky.post(`${import.meta.env.VITE_API_SERVER_URL}/music-separation`, {
    body: formData,
    timeout: false,
    retry: 0
  });
};

export const deleteMusic = (music: Music) => {
  return apiClient.delete(`/musics/${music.id}`);
};
