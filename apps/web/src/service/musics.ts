import { apiClient } from '@/service/apiClient';
import { MusicUpload, YoutubeMusic } from '@/types/music';
import { isUploadWithFile, isUploadWithYoutube } from '@/utils/typeGuards';
import type { Music, MusicListItem } from 'api/contract';
import axios from 'axios';

export const fetchMusics = async (): Promise<MusicListItem[]> => {
  const response = await apiClient.get('/musics');
  return response.data;
};

export const fetchMusic = async (id: string): Promise<Music> => {
  const response = await apiClient.get(`/musics/${id}`);
  return response.data;
};

export async function fetchMusicAudioFile(url: string): Promise<ArrayBuffer> {
  const response = await axios.get(url, {
    responseType: 'arraybuffer'
  });
  return response.data;
}

export const fetchMusicFromYoutube = async ({
  keyword,
  limit = 20
}: {
  keyword: string;
  limit?: number;
}): Promise<YoutubeMusic[]> => {
  const response = await apiClient.get('/youtube/search', {
    params: { query: keyword, limit }
  });
  return response.data;
};

export const separateMusic = (music: MusicUpload) => {
  const config = {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  };
  const formData = new FormData();
  formData.append('title', music.title);
  formData.append('artist', music.artist);
  formData.append('albumCover', music.albumCover);

  if (isUploadWithFile(music)) {
    formData.append('audio', music.audioFile);
  } else if (isUploadWithYoutube(music)) {
    formData.append('videoId', music.id);
  }

  return axios.post(`${process.env.NEXT_PUBLIC_API_SERVER_URL}/music-separation`, formData, config);
};

export const deleteMusic = (music: Music) => {
  return apiClient.delete(`/musics/${music.id}`);
};
