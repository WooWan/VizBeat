import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import type { Group } from 'three';
import { MathUtils } from 'three';
import type { InstrumentData } from '@/pages/stage/types/instrument';
import { useHoverCursor } from '@/shared/hooks/useHoverCursor';

const HOVER_SCALE = 1.1;
const DAMP_SPEED = 12;

type Props = Pick<InstrumentData, 'position' | 'rotation' | 'url' | 'scale'> & {
  onToggleMute: () => void;
};

export default function Instrument({ position, rotation, url, scale, onToggleMute }: Props) {
  const result = useGLTF(url);
  const groupRef = useRef<Group>(null);
  const [isHovered, setIsHovered] = useHoverCursor();

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;
    group.scale.setScalar(MathUtils.damp(group.scale.x, isHovered ? HOVER_SCALE : 1, DAMP_SPEED, delta));
  });

  return (
    <group
      ref={groupRef}
      onPointerOver={() => setIsHovered(true)}
      onPointerOut={() => setIsHovered(false)}
      onClick={onToggleMute}
    >
      <primitive scale={scale} rotation={rotation} position={position} object={result.scene} />
    </group>
  );
}
