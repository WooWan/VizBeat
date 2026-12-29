import { SpotLight } from '@react-three/drei';
import React, { useEffect, useRef } from 'react';
import type { SpotLight as SpotLightType, Vector3 } from 'three';

type Props = {
  target: Vector3;
  position: Vector3;
  color: number;
  angle: number;
};

export default function StageSpotLight({ target, position, color, angle }: Props) {
  const spotLightRef = useRef<SpotLightType>(null!);

  useEffect(() => {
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
      intensity={5 * Math.PI}
      position={position}
      color={color}
    />
  );
}
