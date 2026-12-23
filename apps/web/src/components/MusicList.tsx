import React, { useLayoutEffect, useRef } from 'react';
import { useScroll } from '@react-three/drei';
import MusicAlbum from '@/components/Music';
import { useFrame } from '@react-three/fiber';
import { Group } from 'three';
import { useMusicStore } from '@/store/music';
import { lerp } from 'three/src/math/MathUtils.js';
import { useQuery } from '@tanstack/react-query';
import { musicsQueryOptions } from '@/queries/musics/queryOptions';

// ScrollControls가 초기화하면서 스스로 1px 스크롤하므로 그 이동은 무시한다.
const SCROLL_TOLERANCE_PX = 2;

const MusicList = () => {
  const { data: musics } = useQuery(musicsQueryOptions());
  const groupRef = useRef<Group>(null!);
  const scroll = useScroll();
  const selectedMusic = useMusicStore((state) => state.musicInfo);
  const api = useMusicStore((state) => state.api);
  const selectedOffsetRef = useRef(0);
  const length = musics?.length;

  useLayoutEffect(() => {
    selectedOffsetRef.current = scroll.offset;
  }, [selectedMusic?.id, scroll]);

  useFrame(() => {
    if (!selectedMusic) return;
    const { scrollHeight, clientHeight } = scroll.el;
    const scrolledPx = Math.abs(scroll.offset - selectedOffsetRef.current) * (scrollHeight - clientHeight);
    if (scrolledPx > SCROLL_TOLERANCE_PX) api.clear();
  });

  useFrame(() => {
    if (musics) {
      const selectedIdx = musics.findIndex((music) => music.id === selectedMusic?.id);
      if (selectedIdx !== -1) {
        groupRef.current.position.y = lerp(groupRef.current.position.y, selectedIdx * 1.5, 0.05);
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
