import React, { useRef } from 'react';
import { useScroll } from '@react-three/drei';
import MusicAlbum from '@/components/Music';
import { useFrame } from '@react-three/fiber';
import { Group, MathUtils } from 'three';
import { useMusicStore } from '@/store/music';
import { useQuery } from '@tanstack/react-query';
import { musicsQueryOptions } from '@/queries/musics/queryOptions';

const MAX_DELTA = 0.1;
const DAMP_SPEED = 6;

const MusicList = () => {
  const { data: musics } = useQuery(musicsQueryOptions());
  const groupRef = useRef<Group>(null!);
  const scroll = useScroll();
  const selectedMusic = useMusicStore((state) => state.musicInfo);
  const length = musics?.length;

  useFrame((_, delta) => {
    if (musics) {
      const selectedIdx = musics.findIndex((music) => music.id === selectedMusic?.id);
      if (selectedIdx !== -1) {
        groupRef.current.position.y = MathUtils.damp(
          groupRef.current.position.y,
          selectedIdx * 1.5,
          DAMP_SPEED,
          Math.min(delta, MAX_DELTA)
        );
      } else {
        groupRef.current.position.y = scroll.offset * (musics.length - 1) * 1.5;
      }
    }
  });

  return (
    <group ref={groupRef} key={length}>
      {musics?.map((music, index) => (
        <MusicAlbum key={music.id} music={music} index={index} musics={musics} />
      ))}
    </group>
  );
};

export default MusicList;
