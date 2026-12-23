import MusicsCanvas from '@/components/canvas/MusicsCanvas';
import MusicsNavbar from '@/components/layout/MusicsNavbar';
import { musicsQueryOptions } from '@/queries/musics/queryOptions';
import { useMusicStore } from '@/store/music';
import { createFileRoute } from '@tanstack/react-router';
import { useEffect } from 'react';

export const Route = createFileRoute('/musics')({
  loader: ({ context }) => {
    void context.queryClient.query(musicsQueryOptions()).catch(() => {});
  },
  component: MusicsPage
});

function MusicsPage() {
  const api = useMusicStore((state) => state.api);

  useEffect(() => () => api.clear(), [api]);

  return (
    <div className={'grid h-screen lg:grid-cols-[480px_minmax(900px,1fr)]'}>
      <MusicsNavbar />
      <MusicsCanvas />
    </div>
  );
}
