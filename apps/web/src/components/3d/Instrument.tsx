import { useEffect, useMemo, useRef } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  Box3,
  BoxGeometry,
  Euler,
  Group,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Quaternion,
  Vector3
} from 'three';
import StageSpotLight from './StageSpotLight';
import { InstrumentData } from '@/types/instrument';
import { useStageStore } from '@/store/stage';

const HOVER_SCALE = 1.1;
const DAMP_SPEED = 12;
const SCALE_EPSILON = 0.0005;

const HIT_PROXY_GEOMETRY = new BoxGeometry(1, 1, 1);
const HIT_PROXY_MATERIAL = new MeshBasicMaterial({ visible: false });

let activeInstrumentHovers = 0;

function computeHitBox(
  scene: Object3D,
  position: [number, number, number],
  rotation: [number, number, number],
  scale: [number, number, number]
) {
  const rootMatrix = new Matrix4().compose(
    new Vector3(position[0], position[1], position[2]),
    new Quaternion().setFromEuler(new Euler(rotation[0], rotation[1], rotation[2])),
    new Vector3(scale[0], scale[1], scale[2])
  );
  const totalBox = new Box3();
  const childBox = new Box3();

  const accumulate = (node: Object3D, parentMatrix: Matrix4) => {
    node.updateMatrix();
    const worldMatrix = parentMatrix.clone().multiply(node.matrix);
    if ((node as Mesh).isMesh) {
      const mesh = node as Mesh;
      if (mesh.geometry) {
        if (!mesh.geometry.boundingBox) {
          mesh.geometry.computeBoundingBox();
        }
        if (mesh.geometry.boundingBox) {
          childBox.copy(mesh.geometry.boundingBox).applyMatrix4(worldMatrix);
          totalBox.union(childBox);
        }
      }
    }
    for (let i = 0; i < node.children.length; i++) {
      accumulate(node.children[i], worldMatrix);
    }
  };

  for (let i = 0; i < scene.children.length; i++) {
    accumulate(scene.children[i], rootMatrix);
  }

  if (totalBox.isEmpty()) {
    return {
      center: position,
      size: [1, 1, 1] as [number, number, number]
    };
  }

  const center = new Vector3();
  const size = new Vector3();
  totalBox.getCenter(center);
  totalBox.getSize(size);

  return {
    center: [center.x, center.y, center.z] as [number, number, number],
    size: [Math.max(size.x, 0.5), Math.max(size.y, 0.5), Math.max(size.z, 0.5)] as [number, number, number]
  };
}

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
  const isHoveredRef = useRef(false);
  const isMuted = useStageStore((stage) => stage.audioTracks[type].isMuted);
  const { muteAudio, unMuteAudio } = useStageStore((state) => state.api);

  const hitBox = useMemo(
    () => computeHitBox(result.scene, position, rotation, scale),
    [result.scene, position, rotation, scale]
  );

  useEffect(() => {
    return () => {
      if (isHoveredRef.current) {
        isHoveredRef.current = false;
        activeInstrumentHovers = Math.max(0, activeInstrumentHovers - 1);
        if (activeInstrumentHovers === 0) {
          document.body.style.cursor = 'auto';
        }
      }
    };
  }, []);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const target = isHoveredRef.current ? HOVER_SCALE : 1;
    const current = group.scale.x;
    if (Math.abs(current - target) < SCALE_EPSILON) {
      if (current !== target) {
        group.scale.setScalar(target);
      }
      return;
    }
    group.scale.setScalar(MathUtils.damp(current, target, DAMP_SPEED, delta));
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (!isHoveredRef.current) {
      isHoveredRef.current = true;
      activeInstrumentHovers++;
      document.body.style.cursor = 'pointer';
    }
  };

  const handlePointerOut = () => {
    if (isHoveredRef.current) {
      isHoveredRef.current = false;
      activeInstrumentHovers = Math.max(0, activeInstrumentHovers - 1);
      if (activeInstrumentHovers === 0) {
        document.body.style.cursor = 'auto';
      }
    }
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    isMuted ? unMuteAudio(type) : muteAudio(type);
  };

  return (
    <>
      <group ref={groupRef}>
        <primitive scale={scale} rotation={rotation} position={position} object={result.scene} />
        <mesh
          position={hitBox.center}
          scale={hitBox.size}
          geometry={HIT_PROXY_GEOMETRY}
          material={HIT_PROXY_MATERIAL}
          dispose={null}
          onPointerOver={handlePointerOver}
          onPointerOut={handlePointerOut}
          onClick={handleClick}
        />
      </group>
      {!isMuted && (
        <StageSpotLight color={0xffee93} angle={spotLightAngle} target={spotLightTarget} position={spotLightPosition} />
      )}
    </>
  );
}
