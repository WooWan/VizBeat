import { useGLTF } from '@react-three/drei';
import { STAGE_PROP_URLS } from '@/pages/stage/constants/models';

function Warehouse(props) {
  const model = useGLTF(STAGE_PROP_URLS.warehouse);
  return <primitive object={model.scene} {...props} />;
}

export default Warehouse;
