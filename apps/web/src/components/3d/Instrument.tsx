import { useHoverCursor } from '@/hooks/useHoverCursor';
import { AudioType, InstrumentData } from '@/types/instrument';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import type { MultitrackPlayer } from 'multitrack';
import { shallowEqual, useMultitrack } from 'multitrack/react';
import { useRef } from 'react';
import { Group, MathUtils } from 'three';
import StageSpotLight from './StageSpotLight';

const HOVER_SCALE = 1.1;
const DAMP_SPEED = 12;

type Props = InstrumentData & {
  player: MultitrackPlayer<AudioType> | null;
};

type InteractiveProps = InstrumentData & {
  player: MultitrackPlayer<AudioType>;
};

function InstrumentMesh({
  position,
  rotation,
  url,
  scale,
  onClick
}: Pick<InstrumentData, 'position' | 'rotation' | 'url' | 'scale'> & { onClick?: () => void }) {
  const result = useGLTF(url);
  const groupRef = useRef<Group>(null);
  const [isHovered, setIsHovered] = useHoverCursor();

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;
    group.scale.setScalar(MathUtils.damp(group.scale.x, isHovered ? HOVER_SCALE : 1, DAMP_SPEED, delta));
  });

  return (
    <group
      ref={groupRef}
      onPointerOver={() => setIsHovered(true)}
      onPointerOut={() => setIsHovered(false)}
      onClick={onClick}
    >
      <primitive scale={scale} rotation={rotation} position={position} object={result.scene} />
    </group>
  );
}

function InteractiveInstrument({
  position,
  rotation,
  spotLightAngle,
  spotLightPosition,
  spotLightTarget,
  url,
  scale,
  type,
  player
}: InteractiveProps) {
  const { audible, muted } = useMultitrack(
    player,
    (snapshot) => ({
      audible: snapshot.tracks[type].audible,
      muted: snapshot.tracks[type].muted
    }),
    shallowEqual
  );

  return (
    <>
      <InstrumentMesh
        position={position}
        rotation={rotation}
        url={url}
        scale={scale}
        onClick={() => player.setTrack(type, { muted: !muted })}
      />
      {audible && (
        <StageSpotLight color={0xffee93} angle={spotLightAngle} target={spotLightTarget} position={spotLightPosition} />
      )}
    </>
  );
}

export default function Instrument({ player, ...instrument }: Props) {
  if (!player) {
    return (
      <InstrumentMesh
        position={instrument.position}
        rotation={instrument.rotation}
        url={instrument.url}
        scale={instrument.scale}
      />
    );
  }

  return <InteractiveInstrument {...instrument} player={player} />;
}

useGLTF.preload('/gltf/microphone/model.glb');
useGLTF.preload('/gltf/drum/model.glb');
useGLTF.preload('/gltf/guitar/model.glb');
useGLTF.preload('/gltf/piano/model.glb');
useGLTF.preload('/gltf/bass/model.glb');
