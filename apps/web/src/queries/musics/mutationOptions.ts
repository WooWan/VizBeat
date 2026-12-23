import { mutationOptions } from '@tanstack/react-query';
import { toast } from '@/components/ui/use-toast';
import { musicKey } from '@/queries/musicKey';
import { deleteMusic, separateMusic } from '@/service/musics';

export const deleteMusicMutationOptions = () =>
  mutationOptions({
    mutationFn: deleteMusic,
    onSuccess: (_data, _variables, _onMutateResult, { client }) => {
      client.invalidateQueries({ queryKey: musicKey.all });
    }
  });

export const separateMusicMutationOptions = () =>
  mutationOptions({
    mutationFn: separateMusic,
    onSuccess: (_data, _variables, _onMutateResult, { client }) => {
      toast({
        variant: 'success',
        description: 'Your music is now live 🎸'
      });
      client.invalidateQueries({ queryKey: musicKey.all });
    },
    onError: () => {
      toast({
        variant: 'destructive',
        description: 'Failed to upload music'
      });
    }
  });
