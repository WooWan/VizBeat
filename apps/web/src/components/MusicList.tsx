import { useMemo, useRef } from 'react';
import { useScroll } from '@react-three/drei';
import MusicAlbum from '@/components/Music';
import { useFrame } from '@react-three/fiber';
import { Group } from 'three';
import { useMusicStore } from '@/store/music';
import { useQuery } from '@tanstack/react-query';
import { musicsQueryOptions } from '@/queries/musics/queryOptions';
import { dampFrame } from '@/utils/frameMotion';

const MusicList = () => {
  const { data: musics } = useQuery(musicsQueryOptions());
  const groupRef = useRef<Group>(null!);
  const prevScrollRef = useRef(-1);
  const scroll = useScroll();
  const selectedMusicId = useMusicStore((state) => state.musicInfo?.id);
  const api = useMusicStore((state) => state.api);

  const selectedIdx = useMemo(
    () => (musics && selectedMusicId ? musics.findIndex((music) => music.id === selectedMusicId) : -1),
    [musics, selectedMusicId]
  );

  useFrame((_, delta) => {
    if (!musics) return;

    if (scroll.offset !== prevScrollRef.current && selectedMusicId) {
      api.clear();
    }
    prevScrollRef.current = scroll.offset;

    if (selectedIdx !== -1) {
      groupRef.current.position.y = dampFrame(groupRef.current.position.y, selectedIdx * 1.5, 0.05, delta);
    } else {
      groupRef.current.position.y = scroll.offset * (musics.length - 1) * 1.5;
    }
  });

  return (
    <group ref={groupRef}>
      {musics?.map((music, index) => (
        <MusicAlbum key={music.id} music={music} index={index} selectedIdx={selectedIdx} />
      ))}
    </group>
  );
};

export default MusicList;
