import { fetchMusic } from '@/pages/stage/api/stage';
import { musicKey } from '@/shared/queries/musicKey';
import { queryOptions } from '@tanstack/react-query';

export const musicQueryOptions = (id: string) =>
  queryOptions({
    queryKey: musicKey.detail(id),
    queryFn: () => fetchMusic(id)
  });
