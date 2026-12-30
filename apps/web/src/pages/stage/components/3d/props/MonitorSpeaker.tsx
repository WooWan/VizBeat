import type { ThreeElements } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { STAGE_PROP_URLS } from '@/pages/stage/constants/models';

export default function MonitorSpeaker(props: ThreeElements['group']) {
  const { meshes, materials } = useGLTF(STAGE_PROP_URLS.monitorSpeaker);
  return (
    <group {...props} dispose={null}>
      <mesh geometry={meshes.defaultMaterial.geometry} material={materials.floor_speaker_1001} />
    </group>
  );
}
