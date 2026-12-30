import { useGLTF } from '@react-three/drei';
import { STAGE_PROP_URLS } from '@/pages/stage/constants/models';

export default function Speker(props) {
  const { nodes, materials } = useGLTF(STAGE_PROP_URLS.speaker);

  return (
    <group {...props} dispose={null}>
      <mesh geometry={nodes.defaultMaterial.geometry} material={materials.small_speaker_1_1001} />
    </group>
  );
}
