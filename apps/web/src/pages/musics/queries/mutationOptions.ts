import { mutationOptions } from '@tanstack/react-query';
import { toast } from '@/shared/components/ui/use-toast';
import { musicKey } from '@/shared/queries/musicKey';
import { separateMusic } from '@/pages/musics/api/musics';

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
