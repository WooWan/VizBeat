import { queryOptions, useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { musicKey } from '@/hooks/queries/music/queryKeys';
import { fetchMusicFromYoutube, fetchMusics, separateMusic, fetchMusic, deleteMusic } from '@/service/musics';
import { useToast } from '@/components/ui/use-toast';

export const musicsQuery = queryOptions({
  queryKey: musicKey.all,
  queryFn: fetchMusics,
  refetchOnWindowFocus: true
});

export const musicQuery = (id: string) =>
  queryOptions({
    queryKey: musicKey.detail(id),
    queryFn: () => fetchMusic(id)
  });

export const useMusics = () => {
  return useQuery(musicsQuery);
};

export const useDeleteMusic = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteMusic,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: musicKey.all });
    }
  });
};

export const useSeparateMusic = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: separateMusic,
    onSuccess: () => {
      toast({
        variant: 'success',
        description: 'Your music is now live 🎸'
      });
      queryClient.invalidateQueries({ queryKey: musicKey.all });
    },
    onError: () => {
      toast({
        variant: 'destructive',
        description: 'Failed to upload music'
      });
    }
  });
};

export const useMusicSearch = (keyword: string) => {
  const trimmed = keyword.trim();
  return useSuspenseQuery({
    queryKey: ['spotify-music', trimmed],
    queryFn: () => (trimmed ? fetchMusicFromYoutube({ keyword: trimmed }) : []),
    retry: 0
  });
};
