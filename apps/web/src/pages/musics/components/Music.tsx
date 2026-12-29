import type { Mesh } from 'three';
import { TextureLoader } from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { useFrame, useLoader } from '@react-three/fiber';
import { useLayoutEffect, useRef } from 'react';
import type { Music } from 'api/contract';
import { dampFrame, stepFrame } from '@/shared/utils/frameMotion';

type MeshAxis = {
  x: number;
  y: number;
  z: number;
};

type YAxis = Pick<MeshAxis, 'y'>;

const RADIAN = Math.PI / 180;
const LERP_FACTOR = 0.05;

type Props = {
  music: Music;
  index: number;
  selectedIdx: number;
  onToggle: (id: string) => void;
};

const MusicAlbum = ({ music, index, selectedIdx, onToggle }: Props) => {
  const originalPosition = -index * 1.5;
  const initialRotation = RADIAN * 5 * index;
  const rotationRef = useRef(initialRotation);
  const meshRef = useRef<Mesh>(null!);
  const cover = useLoader(TextureLoader, music.albumCover);
  const texture = useLoader(TextureLoader, '/images/cdtexture.jpg');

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

  const resetRotationToIdle = (delta: number) => {
    meshRef.current.rotation.x = dampFrame(meshRef.current.rotation.x, 0, LERP_FACTOR, delta);
    meshRef.current.rotation.y = rotationRef.current;
    meshRef.current.rotation.z = dampFrame(meshRef.current.rotation.z, 0, LERP_FACTOR, delta);
  };

  const resetToOriginalState = (delta: number) => {
    resetRotationToIdle(delta);
    updatePosition({ y: originalPosition }, delta);
  };

  const adjustPositionRelativeToSelected = (delta: number) => {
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

  const handleFrameUpdate = (delta: number) => {
    rotationRef.current = (rotationRef.current + stepFrame(RADIAN * 0.4, delta)) % (Math.PI * 2);
    if (selectedIdx === -1) return resetToOriginalState(delta);

    if (selectedIdx === index) {
      centerSelectedAlbum(delta);
    } else {
      resetRotationToIdle(delta);
      adjustPositionRelativeToSelected(delta);
    }
  };

  useFrame((_, delta) => {
    handleFrameUpdate(delta);
  });

  const selectAlbum = (e: ThreeEvent<MouseEvent>) => {
    onToggle(music.id);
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
