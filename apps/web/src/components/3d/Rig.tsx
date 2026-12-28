import { useFrame } from '@react-three/fiber';
import React from 'react';
import { dampFrame } from '@/utils/frameMotion';

type Props = {
  children: React.ReactNode;
};

export default function Rig({ children }: Props) {
  useFrame((state, delta) => {
    state.camera.position.x = dampFrame(state.camera.position.x, -state.pointer.x * 10, 0.05, delta);
    state.camera.position.y = dampFrame(state.camera.position.y, 15 + -state.pointer.y * 5, 0.05, delta);
    state.camera.position.z = dampFrame(state.camera.position.z, 65, 0.05, delta);
    state.camera.lookAt(0, 0, 0);
  });

  return <group>{children}</group>;
}
