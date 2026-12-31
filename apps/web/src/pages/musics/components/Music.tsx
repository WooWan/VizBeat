import type { Mesh } from 'three';
import { TextureLoader } from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { useFrame, useLoader } from '@react-three/fiber';
import { useRef } from 'react';
import type { Music } from 'api/contract';
import { dampFrame, stepFrame } from '@/shared/utils/frameMotion';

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
  const meshRef = useRef<Mesh>(null);
  const cover = useLoader(TextureLoader, music.albumCover);
  const texture = useLoader(TextureLoader, '/images/cdtexture.jpg');

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    rotationRef.current = (rotationRef.current + stepFrame(RADIAN * 0.4, delta)) % (Math.PI * 2);
    const selected = index === selectedIdx;
    const offset = selectedIdx === -1 || selected ? 0 : index < selectedIdx ? 5 : -5;
    mesh.position.y = dampFrame(mesh.position.y, originalPosition + offset, LERP_FACTOR, delta);

    if (!selected) {
      mesh.rotation.y = rotationRef.current;
      return;
    }
    mesh.rotation.x = dampFrame(mesh.rotation.x, Math.PI * 1.5, LERP_FACTOR, delta);
    mesh.rotation.y = dampFrame(mesh.rotation.y, Math.PI, LERP_FACTOR, delta);
    mesh.rotation.z = dampFrame(mesh.rotation.z, Math.PI / 2, LERP_FACTOR, delta);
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
      <mesh position={[0, originalPosition, 0]} rotation={[0, initialRotation, 0]} ref={meshRef} onClick={selectAlbum}>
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
