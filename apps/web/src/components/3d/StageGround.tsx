import { memo, useEffect, useRef } from 'react';
import Warehouse from '@/components/3d/stage/Warehouse';
import BassAmp from '@/components/3d/stage/BassAmp';
import Speaker from '@/components/3d/stage/Speaker';
import MonitorSpeaker from '@/components/3d/stage/MonitorSpeaker';
import { SpotLight as SpotLightType } from 'three';
import { SpotLight } from '@react-three/drei';

type Vec3 = [number, number, number];

const WAREHOUSE_SCALE: Vec3 = [25, 25, 25];
const WAREHOUSE_POSITION: Vec3 = [-20, -70, 40];

const BASS_AMP_SCALE: Vec3 = [35, 35, 35];
const BASS_AMP_LEFT_POS: Vec3 = [-80, 1, -20];
const BASS_AMP_LEFT_ROT: Vec3 = [0, Math.PI / 6, 0];
const BASS_AMP_RIGHT_POS: Vec3 = [80, 1, -20];
const BASS_AMP_RIGHT_ROT: Vec3 = [0, -Math.PI / 6, 0];

const MONITOR_SPEAKER_SCALE: Vec3 = [0.15, 0.15, 0.15];
const MONITOR_SPEAKER_RIGHT_POS: Vec3 = [40, -7, 40];
const MONITOR_SPEAKER_LEFT_POS: Vec3 = [-40, -7, 40];
const MONITOR_SPEAKER_ROT: Vec3 = [0, -Math.PI / 2, 0];

const SPEAKER_SCALE: Vec3 = [0.15, 0.15, 0.15];
const SPEAKER_ROT: Vec3 = [0, Math.PI, 0];
const SPEAKER_POSITIONS: Vec3[] = [
  [50, -1, -55],
  [30, -1, -55],
  [-50, -1, -55],
  [-30, -1, -55]
];

const RIGHT_SPOTLIGHT_POS: Vec3 = [20, 100, 45];
const CENTER_SPOTLIGHT_POS: Vec3 = [0, 100, 45];
const LEFT_SPOTLIGHT_POS: Vec3 = [-20, 100, 45];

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
      <Warehouse scale={WAREHOUSE_SCALE} position={WAREHOUSE_POSITION} />
      <BassAmp scale={BASS_AMP_SCALE} position={BASS_AMP_LEFT_POS} rotation={BASS_AMP_LEFT_ROT} />
      <BassAmp scale={BASS_AMP_SCALE} position={BASS_AMP_RIGHT_POS} rotation={BASS_AMP_RIGHT_ROT} />
      <MonitorSpeaker
        scale={MONITOR_SPEAKER_SCALE}
        position={MONITOR_SPEAKER_RIGHT_POS}
        rotation={MONITOR_SPEAKER_ROT}
      />
      <MonitorSpeaker
        scale={MONITOR_SPEAKER_SCALE}
        position={MONITOR_SPEAKER_LEFT_POS}
        rotation={MONITOR_SPEAKER_ROT}
      />
      {SPEAKER_POSITIONS.map((position, index) => (
        <Speaker key={index} scale={SPEAKER_SCALE} position={position} rotation={SPEAKER_ROT} />
      ))}
      <SpotLight
        ref={rightRef}
        penumbra={0.5}
        decay={0}
        angle={0.8}
        distance={0}
        intensity={0.5 * Math.PI}
        position={RIGHT_SPOTLIGHT_POS}
        color={0xf8e9d2}
      />
      <SpotLight
        ref={centerRef}
        penumbra={0.5}
        decay={0}
        angle={0.8}
        distance={0}
        intensity={0.5 * Math.PI}
        position={CENTER_SPOTLIGHT_POS}
        color={0xd8e0ed}
      />
      <SpotLight
        ref={leftRef}
        penumbra={0.5}
        decay={0}
        angle={0.8}
        distance={0}
        intensity={0.5 * Math.PI}
        position={LEFT_SPOTLIGHT_POS}
        color={0xfcecfd}
      />
    </group>
  );
});

export default StageGround;
