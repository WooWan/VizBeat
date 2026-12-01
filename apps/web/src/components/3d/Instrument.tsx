import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { MathUtils, Mesh } from 'three';
import StageSpotLight from './StageSpotLight';
import { InstrumentData } from '@/types/instrument';
import { useMusicStore } from '@/store/music';
import { useHoverCursor } from '@/hooks/useHoverCursor';

const HOVER_SCALE = 1.1;
const DAMP_SPEED = 12;

export default function Instrument({
  position,
  rotation,
  spotLightAngle,
  spotLightPosition,
  spotLightTarget,
  url,
  scale,
  type
}: InstrumentData) {
  const result = useGLTF(url);
  const meshRef = useRef<Mesh>(null);
  const [isHovered, setIsHovered] = useHoverCursor();
  const isMuted = useMusicStore((stage) => stage.audioTracks[type].isMuted);
  const { muteAudio, unMuteAudio } = useMusicStore((state) => state.api);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    mesh.scale.setScalar(MathUtils.damp(mesh.scale.x, isHovered ? HOVER_SCALE : 1, DAMP_SPEED, delta));
  });

  return (
    <>
      <mesh
        ref={meshRef}
        onPointerOver={() => setIsHovered(true)}
        onPointerOut={() => setIsHovered(false)}
        onClick={() => {
          isMuted ? unMuteAudio(type) : muteAudio(type);
        }}
      >
        <primitive scale={scale} rotation={rotation} position={position} object={result.scene} />
      </mesh>
      {!isMuted && (
        <StageSpotLight color={0xffee93} angle={spotLightAngle} target={spotLightTarget} position={spotLightPosition} />
      )}
    </>
  );
}

useGLTF.preload('/gltf/microphone/model.glb');
useGLTF.preload('/gltf/drum/model.glb');
useGLTF.preload('/gltf/guitar/model.glb');
useGLTF.preload('/gltf/piano/model.glb');
useGLTF.preload('/gltf/bass/model.glb');
