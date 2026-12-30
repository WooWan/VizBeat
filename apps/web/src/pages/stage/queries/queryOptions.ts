import { queryOptions } from '@tanstack/react-query';
import type { Music } from 'api/contract';
import { musicKey } from '@/shared/queries/musicKey';
import { fetchMusic, fetchMusicAudioFile } from '@/pages/stage/api/stage';
import type { AudioType } from '@/pages/stage/types/instrument';

export const musicQueryOptions = (id: string) =>
  queryOptions({
    queryKey: musicKey.detail(id),
    queryFn: () => fetchMusic(id)
  });

export const audioTracksQueryOptions = (music: Music) =>
  queryOptions({
    queryKey: ['audio-tracks', music.id],
    queryFn: async ({ signal }): Promise<Record<AudioType, Blob>> => {
      const { vocalUrl, drumUrl, guitarUrl, bassUrl, pianoUrl, otherUrl } = music;
      if (!vocalUrl || !drumUrl || !guitarUrl || !bassUrl || !pianoUrl || !otherUrl) {
        throw new Error('Missing audio track url');
      }

      const [vocal, drum, guitar, bass, piano, other] = await Promise.all(
        [vocalUrl, drumUrl, guitarUrl, bassUrl, pianoUrl, otherUrl].map((url) => fetchMusicAudioFile(url, { signal }))
      );
      return { vocal, drum, guitar, bass, piano, other };
    },
    staleTime: 'static'
  });

export const audioFileQueryOptions = (url: string) =>
  queryOptions({
    queryKey: ['audio-file', url],
    queryFn: ({ signal }) => fetchMusicAudioFile(url, { signal }),
    staleTime: 'static'
  });
