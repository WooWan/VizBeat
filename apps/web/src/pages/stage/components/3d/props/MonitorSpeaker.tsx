import { useGLTF } from '@react-three/drei';
import { STAGE_PROP_URLS } from '@/pages/stage/constants/models';

export default function MonitorSpeaker(props) {
  const { nodes, materials } = useGLTF(STAGE_PROP_URLS.monitorSpeaker);
  return (
    <group {...props} dispose={null}>
      <mesh geometry={nodes.defaultMaterial.geometry} material={materials.floor_speaker_1001} />
    </group>
  );
}
