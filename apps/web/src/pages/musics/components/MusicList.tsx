import { useMemo, useRef } from 'react';
import { useScroll } from '@react-three/drei';
import MusicAlbum from '@/pages/musics/components/Music';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { useQuery } from '@tanstack/react-query';
import { musicsQueryOptions } from '@/pages/musics/queries/queryOptions';
import { dampFrame } from '@/shared/utils/frameMotion';

type Props = {
  selectedId: string | null;
  onToggle: (id: string) => void;
  onClear: () => void;
};

const MusicList = ({ selectedId, onToggle, onClear }: Props) => {
  const { data: musics } = useQuery(musicsQueryOptions());
  const groupRef = useRef<Group>(null!);
  const prevScrollRef = useRef<number | null>(null);
  const scroll = useScroll();
  const length = musics?.length;

  const selectedIdx = useMemo(
    () => (musics && selectedId ? musics.findIndex((music) => music.id === selectedId) : -1),
    [musics, selectedId]
  );

  useFrame((_, delta) => {
    if (!musics) return;

    if (prevScrollRef.current !== null && scroll.offset !== prevScrollRef.current && selectedId) {
      onClear();
    }
    prevScrollRef.current = scroll.offset;

    if (selectedIdx !== -1) {
      groupRef.current.position.y = dampFrame(groupRef.current.position.y, selectedIdx * 1.5, 0.05, delta);
    } else {
      groupRef.current.position.y = scroll.offset * (musics.length - 1) * 1.5;
    }
  });

  return (
    <group ref={groupRef} key={length}>
      {musics?.map((music, index) => (
        <MusicAlbum key={music.id} music={music} index={index} selectedIdx={selectedIdx} onToggle={onToggle} />
      ))}
    </group>
  );
};

export default MusicList;
