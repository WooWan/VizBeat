import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { ScrollControls } from '@react-three/drei';
import MusicList from '@/pages/musics/components/MusicList';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { mediaQuery } from '@/shared/utils/mediaQuery';
import { useQuery } from '@tanstack/react-query';
import { musicsQueryOptions } from '@/pages/musics/queries/queryOptions';
import { useNavigate } from '@tanstack/react-router';

type Props = {
  selectedId: string | null;
  onToggle: (id: string) => void;
  onClear: () => void;
};

export default function MusicsCanvas({ selectedId, onToggle, onClear }: Props) {
  const matches = useMediaQuery(mediaQuery.LG);

  return (
    <section className="musics-dawn-bg relative flex justify-center">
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
  const navigate = useNavigate();

  if (!selectedMusic?.vocalUrl) return null;

  return (
    <button
      type="button"
      key={selectedMusic.id}
      className="absolute top-1/2 left-1/2 z-50 flex h-12 w-12 translate-x-16 translate-y-12 animate-in cursor-pointer items-center justify-center rounded-full border-2 border-slate-300/30 bg-zinc-950/85 p-2 delay-400 duration-900 fill-mode-both fade-in lg:h-36 lg:w-36"
      onClick={(e) => {
        navigate({ to: '/stage/$slug', params: { slug: selectedMusic.id } });
        e.stopPropagation();
      }}
    >
      <span className="text-md text-center font-bold text-white">Go to Stage</span>
    </button>
  );
}
