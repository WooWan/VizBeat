import { SpotLight } from '@react-three/drei';

const lights = [
  { x: 20, targetX: -45, color: 0xf8e9d2 },
  { x: 0, targetX: 0, color: 0xd8e0ed },
  { x: -20, targetX: 45, color: 0xfcecfd }
];

export default function StageLights() {
  return lights.map(({ x, targetX, color }) => (
    <SpotLight
      key={x}
      penumbra={0.5}
      decay={0}
      angle={0.8}
      distance={0}
      intensity={0.5 * Math.PI}
      position={[x, 100, 45]}
      target-position={[targetX, -1, 0]}
      color={color}
    />
  ));
}
