import { SpotLight } from '@react-three/drei';
import React, { useEffect, useRef } from 'react';
import type { SpotLight as SpotLightType, Vector3 } from 'three';

type Props = {
  target: Vector3;
  position: Vector3;
  color: number;
  angle: number;
  isOn?: boolean;
};

const DEFAULT_INTENSITY = 5 * Math.PI;

export default function StageSpotLight({ target, position, color, angle, isOn = true }: Props) {
  const spotLightRef = useRef<SpotLightType>(null);

  useEffect(() => {
    if (!spotLightRef.current) return;
    spotLightRef.current.target.position.copy(target).multiplyScalar(0.1);
    spotLightRef.current.target.updateMatrixWorld();
  }, [target]);

  return (
    <SpotLight
      ref={spotLightRef}
      penumbra={0.1}
      decay={0}
      angle={angle}
      distance={0}
      intensity={isOn ? DEFAULT_INTENSITY : 0}
      position={position}
      color={color}
    />
  );
}
