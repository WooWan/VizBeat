import type { MusicUpload, YoutubeMusic } from '@/pages/musics/types/music';
import { isUploadWithFile, isUploadWithYoutube } from '@/pages/musics/utils/typeGuards';
import { apiClient } from '@/shared/api/apiClient';
import type { Music } from 'api/contract';
import ky from 'ky';

export const fetchMusics = async (): Promise<Music[]> => {
  return apiClient.get('/musics').json<Music[]>();
};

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
