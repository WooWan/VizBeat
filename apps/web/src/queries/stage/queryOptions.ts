import { queryOptions } from '@tanstack/react-query';
import type { Music } from 'api/contract';
import { musicKey } from '@/queries/musicKey';
import { fetchMusic } from '@/service/musics';
import { fetchAndStoreMusic } from '@/utils/fetchMusicIdb';

export const musicQueryOptions = (id: string) =>
  queryOptions({
    queryKey: musicKey.detail(id),
    queryFn: () => fetchMusic(id)
  });

export const audioTracksQueryOptions = (music: Music) =>
  queryOptions({
    queryKey: ['audio-tracks', music.id],
    queryFn: () =>
      Promise.all(
        [music.vocalUrl, music.drumUrl, music.guitarUrl, music.bassUrl, music.pianoUrl, music.otherUrl].map(
          fetchAndStoreMusic
        )
      )
  });
