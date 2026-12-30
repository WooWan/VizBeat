import MusicsCanvas from '@/pages/musics/components/MusicsCanvas';
import MusicsNavbar from '@/pages/musics/components/MusicsNavbar';
import { useState } from 'react';

export function MusicsPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const toggleMusic = (id: string) => {
    setSelectedId((prev) => (prev === id ? null : id));
  };

  const clearMusic = () => setSelectedId(null);

  return (
    <div className={'grid h-screen lg:grid-cols-[480px_minmax(900px,1fr)]'}>
      <MusicsNavbar selectedId={selectedId} onSelect={setSelectedId} onToggle={toggleMusic} />
      <MusicsCanvas selectedId={selectedId} onToggle={toggleMusic} onClear={clearMusic} />
    </div>
  );
}
