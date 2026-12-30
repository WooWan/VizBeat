import type { ThreeElements } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { STAGE_PROP_URLS } from '@/pages/stage/constants/models';

export default function Warehouse(props: Omit<ThreeElements['primitive'], 'object'>) {
  const model = useGLTF(STAGE_PROP_URLS.warehouse);
  return <primitive object={model.scene} {...props} />;
}
