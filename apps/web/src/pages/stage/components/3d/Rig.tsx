import { useFrame } from '@react-three/fiber';
import React, { useRef } from 'react';
import type { Group } from 'three';
import { dampFrame } from '@/shared/utils/frameMotion';

type Props = {
  children: React.ReactNode;
};

export default function Rig({ children }: Props) {
  const groupRef = useRef<Group>(null!);

  useFrame((state, delta) => {
    state.camera.position.x = dampFrame(state.camera.position.x, -state.pointer.x * 10, 0.05, delta);
    state.camera.position.y = dampFrame(state.camera.position.y, 15 + -state.pointer.y * 5, 0.05, delta);
    state.camera.position.z = dampFrame(state.camera.position.z, 65, 0.05, delta);
  });

  return <group ref={groupRef}>{children}</group>;
}
