import Warehouse from '@/pages/stage/components/3d/props/Warehouse';
import BassAmp from '@/pages/stage/components/3d/props/BassAmp';
import Speaker from '@/pages/stage/components/3d/props/Speaker';
import MonitorSpeaker from '@/pages/stage/components/3d/props/MonitorSpeaker';

export default function StageGround() {
  return (
    <group>
      <Warehouse scale={[25, 25, 25]} position={[-20, -70, 40]} />
      <BassAmp scale={[35, 35, 35]} position={[-80, 1, -20]} rotation={[0, Math.PI / 6, 0]} />
      <BassAmp scale={[35, 35, 35]} position={[80, 1, -20]} rotation={[0, -Math.PI / 6, 0]} />
      <MonitorSpeaker scale={[0.15, 0.15, 0.15]} position={[40, -7, 40]} rotation={[0, -Math.PI / 2, 0]} />
      <MonitorSpeaker scale={[0.15, 0.15, 0.15]} position={[-40, -7, 40]} rotation={[0, -Math.PI / 2, 0]} />
      <Speaker scale={[0.15, 0.15, 0.15]} position={[50, -1, -55]} rotation={[0, Math.PI, 0]} />
      <Speaker scale={[0.15, 0.15, 0.15]} position={[30, -1, -55]} rotation={[0, Math.PI, 0]} />
      <Speaker scale={[0.15, 0.15, 0.15]} position={[-50, -1, -55]} rotation={[0, Math.PI, 0]} />
      <Speaker scale={[0.15, 0.15, 0.15]} position={[-30, -1, -55]} rotation={[0, Math.PI, 0]} />
    </group>
  );
}
