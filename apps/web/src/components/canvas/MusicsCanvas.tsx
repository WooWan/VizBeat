import React, { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, ScrollControls } from '@react-three/drei';
import MusicList from '@/components/MusicList';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { mediaQuery } from '@/utils/mediaQuery';
import { cn } from '@/lib/utils';
import { useMusicStore } from '@/store/music';
import { useQuery } from '@tanstack/react-query';
import { musicsQueryOptions } from '@/queries/musics/queryOptions';
import { useNavigate } from '@tanstack/react-router';

export default function MusicsCanvas() {
  const matches = useMediaQuery(mediaQuery.LG);

  return (
    <section className="relative flex justify-center">
      <StageRedirectButton />
      <Canvas
        className="scrollbar-hide"
        camera={{
          zoom: matches ? 1 : 0.5,
          position: [10, 0, 0],
          fov: 100
        }}
      >
        <Suspense>
          <Environment files={'/background/dawn.hdr'} background blur={0.6} />
          <ScrollControls damping={0}>
            <MusicList />
          </ScrollControls>
        </Suspense>
        <ambientLight />
      </Canvas>
    </section>
  );
}

function StageRedirectButton() {
  const { data: musics } = useQuery(musicsQueryOptions());
  const musicInfo = useMusicStore((state) => state.musicInfo);
  const selectedMusic = musics?.find((music) => music.id === musicInfo?.id);
  const [delayedMusicId, setDelayedMusicId] = useState('');
  const api = useMusicStore((state) => state.api);
  const navigate = useNavigate();

  useEffect(() => {
    if (!musicInfo) return;
    const timeout = setTimeout(() => {
      setDelayedMusicId(musicInfo.id);
    }, 400);

    return () => clearTimeout(timeout);
  }, [musicInfo]);

  if (selectedMusic?.vocalUrl) {
    return (
      <div
        className={cn(
          'duration-900 absolute left-1/2 top-1/2 z-50 flex h-12 w-12 translate-x-16 translate-y-12 cursor-pointer items-center justify-center rounded-full border-2 border-slate-300/30 bg-zinc-950/85 p-2 opacity-100 transition-opacity duration-900 lg:h-36 lg:w-36',
          {
            'opacity-0 duration-0': musicInfo?.id !== delayedMusicId
          }
        )}
        onClick={(e) => {
          navigate({ to: '/stage/$slug', params: { slug: musicInfo!.id } });
          api.stopAudio();
          e.stopPropagation();
        }}
      >
        <span className="text-md text-center font-bold text-white">Go to Stage</span>
      </div>
    );
  }

  return <></>;
}
