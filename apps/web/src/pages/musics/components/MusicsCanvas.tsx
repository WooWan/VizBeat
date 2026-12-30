import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { ScrollControls } from '@react-three/drei';
import MusicList from '@/pages/musics/components/MusicList';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { mediaQuery } from '@/shared/utils/mediaQuery';
import { isStageReady } from '@/shared/utils/music';
import { useQuery } from '@tanstack/react-query';
import { musicsQueryOptions } from '@/pages/musics/queries/queryOptions';
import { Link } from '@tanstack/react-router';

type Props = {
  selectedId: string | null;
  onToggle: (id: string) => void;
  onClear: () => void;
};

export default function MusicsCanvas({ selectedId, onToggle, onClear }: Props) {
  const matches = useMediaQuery(mediaQuery.LG);

  return (
    <section className="relative flex justify-center bg-gradient-to-b from-[#d8d3e6] via-[#c7bbc9] to-[#8f7982]">
      <StageRedirectButton selectedId={selectedId} />
      <Canvas
        className="scrollbar-hide"
        camera={{
          zoom: matches ? 1 : 0.5,
          position: [10, 0, 0],
          fov: 100
        }}
      >
        <ScrollControls damping={0}>
          <Suspense fallback={null}>
            <MusicList selectedId={selectedId} onToggle={onToggle} onClear={onClear} />
          </Suspense>
        </ScrollControls>
      </Canvas>
    </section>
  );
}

function StageRedirectButton({ selectedId }: { selectedId: string | null }) {
  const { data: musics } = useQuery(musicsQueryOptions());
  const selectedMusic = musics?.find((music) => music.id === selectedId);

  if (!selectedMusic || !isStageReady(selectedMusic)) return null;

  return (
    <Link
      key={selectedMusic.id}
      to="/stage/$slug"
      params={{ slug: selectedMusic.id }}
      className="absolute top-1/2 left-1/2 z-50 flex h-12 w-12 translate-x-16 translate-y-12 animate-in items-center justify-center rounded-full border-2 border-slate-300/30 bg-zinc-950/85 p-2 delay-400 duration-900 fill-mode-both fade-in lg:h-36 lg:w-36"
      onClick={(e) => e.stopPropagation()}
    >
      <span className="text-md text-center font-bold text-white">Go to Stage</span>
    </Link>
  );
}
