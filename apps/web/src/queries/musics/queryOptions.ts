import { queryOptions } from '@tanstack/react-query';
import { musicKey } from '@/queries/musicKey';
import { fetchMusicFromYoutube, fetchMusics } from '@/service/musics';

export const musicsQueryOptions = () =>
  queryOptions({
    queryKey: musicKey.all,
    queryFn: fetchMusics,
    refetchOnWindowFocus: true
  });

export const musicSearchQueryOptions = (keyword: string) => {
  const trimmed = keyword.trim();
  return queryOptions({
    queryKey: ['spotify-music', trimmed],
    queryFn: () => (trimmed ? fetchMusicFromYoutube({ keyword: trimmed }) : []),
    retry: 0
  });
};
