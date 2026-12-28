import { useEffect, useMemo, useRef } from 'react';
import { BoxGeometry, Mesh, MeshBasicMaterial, TextureLoader } from 'three';
import { ThreeEvent, useFrame, useLoader } from '@react-three/fiber';
import type { Music } from 'api/contract';
import { useMusicStore } from '@/store/music';
import { useRouter } from '@tanstack/react-router';
import { dampFrame, stepFrame } from '@/utils/frameMotion';

const RADIAN = Math.PI / 180;
const LERP_FACTOR = 0.05;
const SELECTED_ROT_X = Math.PI + RADIAN * 90;
const SELECTED_ROT_Y = Math.PI;
const SELECTED_ROT_Z = Math.PI + RADIAN * -90;

const ALBUM_GEOMETRY = new BoxGeometry(10, 0.7, 10);

type Props = {
  music: Music;
  index: number;
  selectedIdx: number;
};

const MusicAlbum = ({ music, index, selectedIdx }: Props) => {
  const router = useRouter();
  const originalPosition = -index * 1.5;
  const rotationRef = useRef(RADIAN * 5 * index);
  const meshRef = useRef<Mesh>(null!);
  const isHoveredRef = useRef(false);
  const api = useMusicStore((state) => state.api);
  const cover = useLoader(TextureLoader, music.albumCover);
  const texture = useLoader(TextureLoader, '/images/cdtexture.jpg');

  const materials = useMemo(() => {
    const side = new MeshBasicMaterial({ map: texture });
    const face = new MeshBasicMaterial({ map: cover });
    return [side, side, face, face, side, side];
  }, [texture, cover]);

  useEffect(() => {
    return () => {
      materials[0].dispose();
      materials[2].dispose();
    };
  }, [materials]);

  useEffect(() => {
    return () => {
      if (isHoveredRef.current) document.body.style.cursor = 'auto';
    };
  }, []);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    rotationRef.current = (rotationRef.current + stepFrame(RADIAN * 0.4, delta)) % (Math.PI * 2);

    if (selectedIdx === -1) {
      mesh.rotation.y = rotationRef.current;
      mesh.position.y = dampFrame(mesh.position.y, originalPosition, LERP_FACTOR, delta);
      return;
    }

    if (selectedIdx === index) {
      mesh.position.y = dampFrame(mesh.position.y, originalPosition, LERP_FACTOR, delta);
      mesh.rotation.x = dampFrame(mesh.rotation.x, SELECTED_ROT_X, LERP_FACTOR, delta);
      mesh.rotation.y = dampFrame(mesh.rotation.y, SELECTED_ROT_Y, LERP_FACTOR, delta);
      mesh.rotation.z = dampFrame(mesh.rotation.z, SELECTED_ROT_Z, LERP_FACTOR, delta);
    } else {
      mesh.rotation.y = rotationRef.current;
      const targetY = originalPosition + (index < selectedIdx ? 5 : -5);
      mesh.position.y = dampFrame(mesh.position.y, targetY, LERP_FACTOR, delta);
    }
  });

  const selectAlbum = (e: ThreeEvent<MouseEvent>) => {
    api.clear();
    if (selectedIdx !== index) {
      api.selectAudio(music);
      void router.preloadRoute({ to: '/stage/$slug', params: { slug: music.id } });
    }
    e.stopPropagation();
  };

  return (
    <mesh
      ref={meshRef}
      position={[0, originalPosition, 0]}
      rotation={[0, rotationRef.current, 0]}
      geometry={ALBUM_GEOMETRY}
      material={materials}
      dispose={null}
      onPointerOver={(e) => {
        e.stopPropagation();
        isHoveredRef.current = true;
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        isHoveredRef.current = false;
        document.body.style.cursor = 'auto';
      }}
      onClick={selectAlbum}
    />
  );
};

export default MusicAlbum;
