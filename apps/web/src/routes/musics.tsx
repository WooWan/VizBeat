import { MusicsPage } from '@/pages/musics/MusicsPage';
import { musicsQueryOptions } from '@/pages/musics/queries/queryOptions';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/musics')({
  loader: ({ context }) => {
    void context.queryClient.query(musicsQueryOptions()).catch(() => {});
  },
  component: MusicsPage
});
