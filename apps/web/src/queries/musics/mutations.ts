import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/components/ui/use-toast';
import { musicKey } from '@/queries/musicKey';
import { deleteMusic, separateMusic } from '@/service/musics';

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
