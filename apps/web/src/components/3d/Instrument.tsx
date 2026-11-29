import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { MathUtils, Mesh } from 'three';
import StageSpotLight from './StageSpotLight';
import { InstrumentData } from '@/types/instrument';
import { useMusicStore } from '@/store/music';
import { useHoverCursor } from '@/hooks/useHoverCursor';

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
  const meshRef = useRef<Mesh>(null);
  const result = useGLTF(url);
  const [isHovered, setIsHovered] = useHoverCursor();
  const isMuted = useMusicStore((stage) => stage.audioTracks[type].isMuted);
  const { muteAudio, unMuteAudio } = useMusicStore((state) => state.api);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const targetScale = isHovered ? 1.1 : 1;
    if (Math.abs(mesh.scale.x - targetScale) < 0.0005) {
      if (mesh.scale.x !== targetScale) {
        mesh.scale.setScalar(targetScale);
      }
      return;
    }
    const nextScale = MathUtils.damp(mesh.scale.x, targetScale, 10, delta);
    mesh.scale.setScalar(nextScale);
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
