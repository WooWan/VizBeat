import { MathUtils, Mesh, TextureLoader } from 'three';
import { ThreeEvent, useFrame, useLoader } from '@react-three/fiber';
import React, { useRef } from 'react';
import { MeshAxis, YAxis } from '@/types/Axis';
import type { Music } from 'api/contract';
import { useMusicStore } from '@/store/music';
import { useScroll } from '@react-three/drei';
import { useRouter } from '@tanstack/react-router';

const RADIAN = Math.PI / 180;
const MAX_DELTA = 0.1;
// 120Hz 기준 lerp(..., 0.05)와 동등한 감쇠 속도 (-120 * ln(1 - 0.05) ≈ 6.15)
const DAMP_SPEED = 6;
// 120Hz 기준 프레임당 0.4도 회전을 초당 각속도로 환산
const ROTATION_SPEED = RADIAN * 48;

type Props = {
  music: Music;
  index: number;
  musics: Music[];
};

const MusicAlbum = ({ music, index, musics }: Props) => {
  const router = useRouter();
  const originalPosition = -index * 1.5;
  const rotationRef = useRef(RADIAN * 5 * index);
  const meshRef = useRef<Mesh>(null!);
  const api = useMusicStore((state) => state.api);
  const musicInfo = useMusicStore((state) => state.musicInfo);
  const cover = useLoader(TextureLoader, music.albumCover);
  const texture = useLoader(TextureLoader, '/images/cdtexture.jpg');
  const scroll = useScroll();
  const scrollRef = useRef(-1);

  const updateRotation = ({ x, y, z }: MeshAxis, dt: number) => {
    meshRef.current.rotation.x = MathUtils.damp(meshRef.current.rotation.x, x, DAMP_SPEED, dt);
    meshRef.current.rotation.y = MathUtils.damp(meshRef.current.rotation.y, y, DAMP_SPEED, dt);
    meshRef.current.rotation.z = MathUtils.damp(meshRef.current.rotation.z, z, DAMP_SPEED, dt);
  };

  const updatePosition = ({ y }: YAxis, dt: number) => {
    meshRef.current.position.y = MathUtils.damp(meshRef.current.position.y, y, DAMP_SPEED, dt);
  };

  const resetToOriginalState = (dt: number) => {
    meshRef.current.rotation.y = rotationRef.current;
    updatePosition({ y: originalPosition }, dt);
  };

  const adjustPositionRelativeToSelected = (selectedIdx: number, dt: number) => {
    const indexGap = index - selectedIdx;
    updatePosition(
      {
        y: originalPosition + (indexGap < 0 ? 5 : -5)
      },
      dt
    );
  };

  const centerSelectedAlbum = (dt: number) => {
    updatePosition({ y: originalPosition }, dt);
    updateRotation(
      {
        x: Math.PI * 1 + RADIAN * 90,
        y: Math.PI,
        z: Math.PI * 1 + RADIAN * -90
      },
      dt
    );
  };
  const isSelectedMusic = (selctedIndex: number, index: number) => selctedIndex === index;

  const handleFrameUpdate = (dt: number) => {
    rotationRef.current = (rotationRef.current + ROTATION_SPEED * dt) % (Math.PI * 2);
    const selectedIdx = musics.findIndex((m) => m.id === musicInfo?.id);
    if (selectedIdx === -1) return resetToOriginalState(dt);

    if (isSelectedMusic(selectedIdx, index)) {
      centerSelectedAlbum(dt);
    } else {
      meshRef.current.rotation.y = rotationRef.current;
      adjustPositionRelativeToSelected(selectedIdx, dt);
    }
  };

  useFrame((_, delta) => {
    handleFrameUpdate(Math.min(delta, MAX_DELTA));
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
      <mesh
        position={[0, originalPosition, 0]}
        rotation={[0, rotationRef.current, 0]}
        ref={meshRef}
        onClick={selectAlbum}
      >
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
