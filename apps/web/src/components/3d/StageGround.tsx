import { memo, useEffect, useRef } from 'react';
import Warehouse from '@/components/3d/stage/Warehouse';
import BassAmp from '@/components/3d/stage/BassAmp';
import Speaker from '@/components/3d/stage/Speaker';
import MonitorSpeaker from '@/components/3d/stage/MonitorSpeaker';
import { SpotLight as SpotLightType } from 'three';
import { SpotLight } from '@react-three/drei';

const StageGround = memo(function StageGround() {
  const rightRef = useRef<SpotLightType>(null!);
  const leftRef = useRef<SpotLightType>(null!);
  const centerRef = useRef<SpotLightType>(null!);

  useEffect(() => {
    leftRef.current.target.position.set(45, -1, 0);
    leftRef.current.target.updateMatrixWorld();
    rightRef.current.target.position.set(-45, -1, 0);
    rightRef.current.target.updateMatrixWorld();
    centerRef.current.target.position.set(0, -1, 0);
    centerRef.current.target.updateMatrixWorld();
  }, []);

  return (
    <group>
      <Warehouse scale={[25, 25, 25]} position={[-20, -70, 40]} />
      <BassAmp scale={[35, 35, 35]} position={[-80, 1, -20]} rotation={[0, Math.PI / 6, 0]} />
      <BassAmp scale={[35, 35, 35]} position={[80, 1, -20]} rotation={[0, -Math.PI / 6, 0]} />
      <MonitorSpeaker scale={[0.15, 0.15, 0.15]} position={[40, -7, 40]} rotation={[0, -Math.PI / 2, 0]} />
      <MonitorSpeaker scale={[0.15, 0.15, 0.15]} position={[-40, -7, 40]} rotation={[0, -Math.PI / 2, 0]} />
      <Speaker scale={[0.15, 0.15, 0.15]} position={[50, -1, -55]} rotation={[0, Math.PI, 0]} />
      <Speaker scale={[0.15, 0.15, 0.15]} position={[30, -1, -55]} rotation={[0, Math.PI, 0]} />
      <Speaker scale={[0.15, 0.15, 0.15]} position={[-50, -1, -55]} rotation={[0, Math.PI, 0]} />
      <Speaker scale={[0.15, 0.15, 0.15]} position={[-30, -1, -55]} rotation={[0, Math.PI, 0]} />
      <SpotLight
        ref={rightRef}
        penumbra={0.5}
        decay={0}
        angle={0.8}
        distance={0}
        intensity={0.5 * Math.PI}
        position={[20, 100, 45]}
        color={0xf8e9d2}
      />
      <SpotLight
        ref={centerRef}
        penumbra={0.5}
        decay={0}
        angle={0.8}
        distance={0}
        intensity={0.5 * Math.PI}
        position={[0, 100, 45]}
        color={0xd8e0ed}
      />
      <SpotLight
        ref={leftRef}
        penumbra={0.5}
        decay={0}
        angle={0.8}
        distance={0}
        intensity={0.5 * Math.PI}
        position={[-20, 100, 45]}
        color={0xfcecfd}
      />
    </group>
  );
});

export default StageGround;
