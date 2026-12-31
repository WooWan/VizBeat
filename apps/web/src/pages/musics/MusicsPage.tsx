import MusicsCanvas from '@/pages/musics/components/MusicsCanvas';
import MusicsNavbar from '@/pages/musics/components/MusicsNavbar';
import { Button } from '@/shared/components/ui/button';
import { useQueryErrorResetBoundary } from '@tanstack/react-query';
import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

export function MusicsError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  const queryErrorResetBoundary = useQueryErrorResetBoundary();

  useEffect(() => {
    queryErrorResetBoundary.reset();
  }, [queryErrorResetBoundary]);

  const retry = () => {
    queryErrorResetBoundary.reset();
    reset();
    void router.invalidate();
  };

  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-black text-white">
      <p>Failed to load musics.</p>
      <div className="flex items-center gap-3">
        <Button type="button" variant="outline" className="text-slate-900" onClick={retry}>
          Retry
        </Button>
        <Link to="/" className="underline">
          Back to home
        </Link>
      </div>
    </div>
  );
}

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
      <MusicsNavbar selectedId={selectedId} onSelect={selectMusic} onToggle={toggleMusic} />
      <MusicsCanvas selectedId={selectedId} onToggle={toggleMusic} onClear={clearMusic} />
    </div>
  );
}
