import type { ThreeElements } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { STAGE_PROP_URLS } from '@/pages/stage/constants/models';

export default function Speaker(props: ThreeElements['group']) {
  const { meshes, materials } = useGLTF(STAGE_PROP_URLS.speaker);

  return (
    <group {...props} dispose={null}>
      <mesh geometry={meshes.defaultMaterial.geometry} material={materials.small_speaker_1_1001} />
    </group>
  );
}
