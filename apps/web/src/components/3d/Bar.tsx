import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, Mesh, Vector3 } from 'three';

const RADIAN = Math.PI / 180;
const MAX_DELTA = 0.1;
// 60Hz 기준 프레임당 계수(0.4, 1°, 0.02, 0.03)를 초당 감쇠/각속도로 환산
const HEIGHT_DECAY_SPEED = 30;
const ANGULAR_SPEED = RADIAN * 60;
const HORIZONTAL_DAMP_SPEED = 1.2;
const VERTICAL_DAMP_SPEED = 1.8;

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
    const dt = Math.min(delta, MAX_DELTA);
    const mean = meanRef.current / 128 - 2;
    const frequency = dataArrayRef.current?.[index] / 128 - 1;
    const height = heightRef.current;

    if (frequency > height) {
      heightRef.current = frequency;
    } else {
      heightRef.current = MathUtils.damp(height, 0, HEIGHT_DECAY_SPEED, dt);
    }
    const power = mean < 0 ? 0 : mean * 10;
    angleRef.current = (angleRef.current + ANGULAR_SPEED * dt) % (Math.PI * 2);
    const nx = centerPos[0] + (radius + Math.round(power * 5) * 8) * Math.cos(angleRef.current);
    const ny = centerPos[1] + Math.log(1 + heightRef.current * 200) * 10;
    const nz = centerPos[2] + (radius + Math.round(power * 5) * 8) * Math.sin(angleRef.current);

    barRef.current.position.x = MathUtils.damp(barRef.current.position.x, nx, HORIZONTAL_DAMP_SPEED, dt);
    barRef.current.position.y = MathUtils.damp(barRef.current.position.y, ny, VERTICAL_DAMP_SPEED, dt);
    barRef.current.position.z = MathUtils.damp(barRef.current.position.z, nz, HORIZONTAL_DAMP_SPEED, dt);
  });
  return (
    <mesh ref={barRef} position={position}>
      <boxGeometry args={[0.2, 50, 0.2]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}
