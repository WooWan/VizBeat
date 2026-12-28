import { useFrame } from '@react-three/fiber';
import React, { useRef } from 'react';
import { Group, MathUtils } from 'three';

type Props = {
  children: React.ReactNode;
};

const MAX_DELTA = 0.1;
const CAMERA_DAMP_SPEED = 4;

export default function Rig({ children }: Props) {
  const groupRef = useRef<Group>(null!);

  useFrame((state, delta) => {
    const dt = Math.min(delta, MAX_DELTA);
    state.camera.position.x = MathUtils.damp(state.camera.position.x, -state.mouse.x * 10, CAMERA_DAMP_SPEED, dt);
    state.camera.position.y = MathUtils.damp(state.camera.position.y, 15 + -state.mouse.y * 5, CAMERA_DAMP_SPEED, dt);
    state.camera.position.z = MathUtils.damp(state.camera.position.z, 65, CAMERA_DAMP_SPEED, dt);
  });

  return <group ref={groupRef}>{children}</group>;
}
