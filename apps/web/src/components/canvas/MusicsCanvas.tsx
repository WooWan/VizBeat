import { useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, ScrollControls } from '@react-three/drei';
import MusicList from '@/components/MusicList';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { mediaQuery } from '@/utils/mediaQuery';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { musicsQueryOptions } from '@/queries/musics/queryOptions';
import { useNavigate } from '@tanstack/react-router';

type Props = {
  selectedId: string | null;
  onToggle: (id: string) => void;
  onClear: () => void;
};

export default function MusicsCanvas({ selectedId, onToggle, onClear }: Props) {
  const matches = useMediaQuery(mediaQuery.LG);

  return (
    <section className="relative flex justify-center">
      <StageRedirectButton selectedId={selectedId} />
      <Canvas
        className="scrollbar-hide"
        camera={{
          zoom: matches ? 1 : 0.5,
          position: [10, 0, 0],
          fov: 100
        }}
      >
        <Environment files={'/background/dawn.hdr'} background blur={0.6} />
        <ScrollControls damping={0}>
          <MusicList selectedId={selectedId} onToggle={onToggle} onClear={onClear} />
        </ScrollControls>
        <ambientLight />
      </Canvas>
    </section>
  );
}

function StageRedirectButton({ selectedId }: { selectedId: string | null }) {
  const { data: musics } = useQuery(musicsQueryOptions());
  const selectedMusic = musics?.find((music) => music.id === selectedId);
  const [delayedMusicId, setDelayedMusicId] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!selectedId) return;
    const timeout = setTimeout(() => {
      setDelayedMusicId(selectedId);
    }, 400);

    return () => clearTimeout(timeout);
  }, [selectedId]);

  if (selectedMusic?.vocalUrl) {
    return (
      <div
        className={cn(
          'duration-900 absolute left-1/2 top-1/2 z-50 flex h-12 w-12 translate-x-16 translate-y-12 cursor-pointer items-center justify-center rounded-full border-2 border-slate-300/30 bg-zinc-950/85 p-2 opacity-100 transition-opacity duration-900 lg:h-36 lg:w-36',
          {
            'opacity-0 duration-0': selectedId !== delayedMusicId
          }
        )}
        onClick={(e) => {
          navigate({ to: '/stage/$slug', params: { slug: selectedMusic.id } });
          e.stopPropagation();
        }}
      >
        <span className="text-md text-center font-bold text-white">Go to Stage</span>
      </div>
    );
  }

  return <></>;
}
