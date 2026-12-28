import MusicsCanvas from '@/components/canvas/MusicsCanvas';
import MusicsNavbar from '@/components/layout/MusicsNavbar';
import { musicsQueryOptions } from '@/queries/musics/queryOptions';
import { createFileRoute, useRouter } from '@tanstack/react-router';
import { useState } from 'react';

export const Route = createFileRoute('/musics')({
  loader: ({ context }) => {
    void context.queryClient.query(musicsQueryOptions()).catch(() => {});
  },
  component: MusicsPage
});

function MusicsPage() {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selectMusic = (id: string) => {
    setSelectedId(id);
    void router.preloadRoute({ to: '/stage/$slug', params: { slug: id } });
  };

  const toggleMusic = (id: string) => {
    if (selectedId === id) setSelectedId(null);
    else selectMusic(id);
  };

  const clearMusic = () => setSelectedId(null);

  return (
    <div className={'grid h-screen lg:grid-cols-[480px_minmax(900px,1fr)]'}>
      <MusicsNavbar selectedId={selectedId} onSelect={selectMusic} onToggle={toggleMusic} />
      <MusicsCanvas selectedId={selectedId} onToggle={toggleMusic} onClear={clearMusic} />
    </div>
  );
}
