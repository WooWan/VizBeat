import { queryOptions } from '@tanstack/react-query';
import type { Music } from 'api/contract';
import { musicKey } from '@/queries/musicKey';
import { fetchMusic } from '@/service/musics';
import type { AudioType } from '@/types/instrument';
import { fetchAndStoreMusic } from '@/utils/fetchMusicIdb';

export const musicQueryOptions = (id: string) =>
  queryOptions({
    queryKey: musicKey.detail(id),
    queryFn: () => fetchMusic(id)
  });

export const audioTracksQueryOptions = (music: Music) =>
  queryOptions({
    queryKey: ['audio-tracks', music.id],
    queryFn: async (): Promise<Record<AudioType, Blob>> => {
      const [vocal, drum, guitar, bass, piano, other] = await Promise.all(
        [music.vocalUrl, music.drumUrl, music.guitarUrl, music.bassUrl, music.pianoUrl, music.otherUrl].map(
          fetchAndStoreMusic
        )
      );
      return { vocal, drum, guitar, bass, piano, other };
    }
  });
