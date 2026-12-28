import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Mesh, Vector3 } from 'three';
import { dampFrame, stepFrame } from '@/utils/frameMotion';

const RADIAN = Math.PI / 180;

type Props = {
  radius: number;
  index: number;
  centerPos: number[];
  position: Vector3;
  theta: number;
  color: string;
  meanRef: React.MutableRefObject<number>;
  dataArrayRef: React.MutableRefObject<Uint8Array | null>;
};

export default function Bar({ radius, index, centerPos, position, theta, color, meanRef, dataArrayRef }: Props) {
  const barRef = useRef<Mesh>(null!);
  const heightRef = useRef(0);
  const angleRef = useRef(theta);

  useFrame((_, delta) => {
    if (!dataArrayRef.current) return;
    const mean = meanRef.current / 128 - 2;
    const frequency = dataArrayRef.current?.[index] / 128 - 1;
    const height = heightRef.current;

    if (frequency > height) {
      heightRef.current = frequency;
    } else {
      heightRef.current = dampFrame(height, 0, 0.4, delta);
    }
    const power = mean < 0 ? 0 : mean * 10;
    angleRef.current = (angleRef.current + stepFrame(RADIAN, delta)) % (Math.PI * 2);
    const nx = centerPos[0] + (radius + Math.round(power * 5) * 8) * Math.cos(angleRef.current);
    const ny = centerPos[1] + Math.log(1 + heightRef.current * 200) * 10;
    const nz = centerPos[2] + (radius + Math.round(power * 5) * 8) * Math.sin(angleRef.current);

    barRef.current.position.x = dampFrame(barRef.current.position.x, nx, 0.02, delta);
    barRef.current.position.y = dampFrame(barRef.current.position.y, ny, 0.03, delta);
    barRef.current.position.z = dampFrame(barRef.current.position.z, nz, 0.02, delta);
  });
  return (
    <mesh ref={barRef} position={position}>
      <boxGeometry args={[0.2, 50, 0.2]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}
