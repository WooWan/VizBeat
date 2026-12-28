import { Mesh, TextureLoader } from 'three';
import { ThreeEvent, useFrame, useLoader } from '@react-three/fiber';
import React, { useLayoutEffect, useRef } from 'react';
import { MeshAxis, YAxis } from '@/types/Axis';
import type { Music } from 'api/contract';
import { useMusicStore } from '@/store/music';
import { useScroll } from '@react-three/drei';
import { useRouter } from '@tanstack/react-router';
import { dampFrame, stepFrame } from '@/utils/frameMotion';

const RADIAN = Math.PI / 180;
const LERP_FACTOR = 0.05;

type Props = {
  music: Music;
  index: number;
  musics: Music[];
};

const MusicAlbum = ({ music, index, musics }: Props) => {
  const router = useRouter();
  const originalPosition = -index * 1.5;
  const initialRotation = RADIAN * 5 * index;
  const rotationRef = useRef(initialRotation);
  const meshRef = useRef<Mesh>(null!);
  const api = useMusicStore((state) => state.api);
  const musicInfo = useMusicStore((state) => state.musicInfo);
  const cover = useLoader(TextureLoader, music.albumCover);
  const texture = useLoader(TextureLoader, '/images/cdtexture.jpg');
  const scroll = useScroll();
  const scrollRef = useRef(-1);

  useLayoutEffect(() => {
    meshRef.current.position.set(0, originalPosition, 0);
    meshRef.current.rotation.set(0, initialRotation, 0);
  }, [originalPosition, initialRotation]);

  const updateRotation = ({ x, y, z }: MeshAxis, delta: number) => {
    meshRef.current.rotation.x = dampFrame(meshRef.current.rotation.x, x, LERP_FACTOR, delta);
    meshRef.current.rotation.y = dampFrame(meshRef.current.rotation.y, y, LERP_FACTOR, delta);
    meshRef.current.rotation.z = dampFrame(meshRef.current.rotation.z, z, LERP_FACTOR, delta);
  };

  const updatePosition = ({ y }: YAxis, delta: number) => {
    meshRef.current.position.y = dampFrame(meshRef.current.position.y, y, LERP_FACTOR, delta);
  };

  const resetToOriginalState = (delta: number) => {
    meshRef.current.rotation.y = rotationRef.current;
    updatePosition({ y: originalPosition }, delta);
  };

  const adjustPositionRelativeToSelected = (selectedIdx: number, delta: number) => {
    const indexGap = index - selectedIdx;
    updatePosition(
      {
        y: originalPosition + (indexGap < 0 ? 5 : -5)
      },
      delta
    );
  };

  const centerSelectedAlbum = (delta: number) => {
    updatePosition({ y: originalPosition }, delta);
    updateRotation(
      {
        x: Math.PI * 1 + RADIAN * 90,
        y: Math.PI,
        z: Math.PI * 1 + RADIAN * -90
      },
      delta
    );
  };
  const isSelectedMusic = (selctedIndex: number, index: number) => selctedIndex === index;

  const handleFrameUpdate = (delta: number) => {
    rotationRef.current = (rotationRef.current + stepFrame(RADIAN * 0.4, delta)) % (Math.PI * 2);
    const selectedIdx = musics.findIndex((m) => m.id === musicInfo?.id);
    if (selectedIdx === -1) return resetToOriginalState(delta);

    if (isSelectedMusic(selectedIdx, index)) {
      centerSelectedAlbum(delta);
    } else {
      meshRef.current.rotation.y = rotationRef.current;
      adjustPositionRelativeToSelected(selectedIdx, delta);
    }
  };

  useFrame((_, delta) => {
    handleFrameUpdate(delta);
  });

  useFrame(() => {
    if (scroll.offset !== scrollRef.current && musicInfo) {
      api.clear();
    }
    scrollRef.current = scroll.offset;
  });

  const selectAlbum = (e: ThreeEvent<MouseEvent>) => {
    const selectedIdx = musics.findIndex((music) => music.id === musicInfo?.id);
    api.clear();
    if (selectedIdx !== index) {
      api.selectAudio(music);
      router.preloadRoute({ to: '/stage/$slug', params: { slug: music.id } });
    }
    e.stopPropagation();
  };

  return (
    <group
      onPointerOver={() => (document.body.style.cursor = 'pointer')}
      onPointerOut={() => (document.body.style.cursor = 'auto')}
    >
      <mesh ref={meshRef} onClick={selectAlbum}>
        <boxGeometry args={[10, 0.7, 10]} />
        <meshBasicMaterial attach="material-0" map={texture} />
        <meshBasicMaterial attach="material-1" map={texture} />
        <meshBasicMaterial attach="material-2" map={cover} />
        <meshBasicMaterial attach="material-3" map={cover} />
        <meshBasicMaterial attach="material-4" map={texture} />
        <meshBasicMaterial attach="material-5" map={texture} />
      </mesh>
    </group>
  );
};
export default MusicAlbum;
