import MusicsCanvas from '@/pages/musics/components/MusicsCanvas';
import MusicsNavbar from '@/pages/musics/components/MusicsNavbar';
import { useRouter } from '@tanstack/react-router';
import { Suspense, useState } from 'react';

export function MusicsPage() {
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
      <Suspense fallback={<nav className="hidden bg-white/90 lg:flex" />}>
        <MusicsNavbar selectedId={selectedId} onSelect={selectMusic} onToggle={toggleMusic} />
      </Suspense>
      <MusicsCanvas selectedId={selectedId} onToggle={toggleMusic} onClear={clearMusic} />
    </div>
  );
}
