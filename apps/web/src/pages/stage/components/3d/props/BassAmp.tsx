import type { ThreeElements } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { STAGE_PROP_URLS } from '@/pages/stage/constants/models';

export default function BassAmp(props: ThreeElements['group']) {
  const { meshes, materials } = useGLTF(STAGE_PROP_URLS.bassAmp);
  return (
    <group {...props} dispose={null}>
      <mesh
        geometry={meshes.Cab_FenderAmpCabinet_0.geometry}
        material={materials.FenderAmpCabinet}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[0.802, 0.587, 0.979]}
      />
      <mesh
        geometry={meshes.Head_FenderAmpHead_0.geometry}
        material={materials.FenderAmpHead}
        position={[0, 0.337, 0.028]}
        rotation={[-Math.PI / 2, 0, -Math.PI]}
        scale={0.096}
      />
    </group>
  );
}
