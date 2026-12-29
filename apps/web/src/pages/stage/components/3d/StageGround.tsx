import React, { useEffect, useRef } from 'react';
import Warehouse from '@/pages/stage/components/3d/props/Warehouse';
import BassAmp from '@/pages/stage/components/3d/props/BassAmp';
import Speaker from '@/pages/stage/components/3d/props/Speaker';
import MonitorSpeaker from '@/pages/stage/components/3d/props/MonitorSpeaker';
import type { SpotLight as SpotLightType } from 'three';
import { Vector3 } from 'three';
import { SpotLight } from '@react-three/drei';

export default function StageGround() {
  const rightRef = useRef<SpotLightType>(null!);
  const leftRef = useRef<SpotLightType>(null!);
  const centerRef = useRef<SpotLightType>(null!);

  useEffect(() => {
    leftRef.current.target.position.lerp(new Vector3(45, -1, 0), 1);
    rightRef.current.target.position.lerp(new Vector3(-45, -1, 0), 1);
    centerRef.current.target.position.lerp(new Vector3(0, -1, 0), 1);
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
        position={new Vector3(20, 100, 45)}
        color={0xf8e9d2}
      />
      <SpotLight
        ref={centerRef}
        penumbra={0.5}
        decay={0}
        angle={0.8}
        distance={0}
        intensity={0.5 * Math.PI}
        position={new Vector3(0, 100, 45)}
        color={0xd8e0ed}
      />
      <SpotLight
        ref={leftRef}
        penumbra={0.5}
        decay={0}
        angle={0.8}
        distance={0}
        intensity={0.5 * Math.PI}
        position={new Vector3(-20, 100, 45)}
        color={0xfcecfd}
      />
    </group>
  );
}
