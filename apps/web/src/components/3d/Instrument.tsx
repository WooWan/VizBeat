import { useEffect, useLayoutEffect, useRef } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Box3, BoxGeometry, Group, MathUtils, Mesh, MeshBasicMaterial } from 'three';
import StageSpotLight from './StageSpotLight';
import { InstrumentData } from '@/types/instrument';
import { useStageStore } from '@/store/stage';

const HOVER_SCALE = 1.1;
const DAMP_SPEED = 12;
const SCALE_EPSILON = 0.0005;

const HIT_PROXY_GEOMETRY = new BoxGeometry(1, 1, 1);
const HIT_PROXY_MATERIAL = new MeshBasicMaterial({ visible: false });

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
  const groupRef = useRef<Group>(null);
  const hitProxyRef = useRef<Mesh>(null);
  const isHoveredRef = useRef(false);
  const isMuted = useStageStore((stage) => stage.audioTracks[type].isMuted);
  const { muteAudio, unMuteAudio } = useStageStore((state) => state.api);

  useLayoutEffect(() => {
    const hitProxy = hitProxyRef.current;
    if (!hitProxy) return;

    result.scene.updateMatrixWorld(true);
    const box = new Box3().setFromObject(result.scene);
    if (box.isEmpty()) return;

    box.getCenter(hitProxy.position);
    box.getSize(hitProxy.scale);
  }, [result.scene, position, rotation, scale]);

  useEffect(() => {
    return () => {
      if (isHoveredRef.current) {
        document.body.style.cursor = 'auto';
      }
    };
  }, []);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const target = isHoveredRef.current ? HOVER_SCALE : 1;
    const current = group.scale.x;
    if (Math.abs(current - target) < SCALE_EPSILON) {
      if (current !== target) group.scale.setScalar(target);
      return;
    }
    group.scale.setScalar(MathUtils.damp(current, target, DAMP_SPEED, delta));
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    isHoveredRef.current = true;
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = () => {
    isHoveredRef.current = false;
    document.body.style.cursor = 'auto';
  };

  return (
    <>
      <group ref={groupRef}>
        <primitive scale={scale} rotation={rotation} position={position} object={result.scene} />
        <mesh
          ref={hitProxyRef}
          geometry={HIT_PROXY_GEOMETRY}
          material={HIT_PROXY_MATERIAL}
          dispose={null}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
          onClick={(e) => {
            e.stopPropagation();
            isMuted ? unMuteAudio(type) : muteAudio(type);
          }}
        />
      </group>
      {!isMuted && (
        <StageSpotLight color={0xffee93} angle={spotLightAngle} target={spotLightTarget} position={spotLightPosition} />
      )}
    </>
  );
}
