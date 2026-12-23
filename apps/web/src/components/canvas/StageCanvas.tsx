import { instruments } from '@/constants/music';
import { AudioType } from '@/types/instrument';
import { OrbitControls } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import type { MultitrackPlayer } from 'multitrack';
import { Suspense } from 'react';
import Instrument from '../3d/Instrument';
import Rig from '../3d/Rig';
import StageGround from '../3d/StageGround';
import MusicAnalyzer from '../MusicAnalyzer';

type Props = {
  player: MultitrackPlayer<AudioType> | null;
};

export default function StageCanvas({ player }: Props) {
  return (
    <Canvas
      camera={{
        position: [0, 15, 65],
        fov: 90,
        near: 0.1,
        far: 1000,
        zoom: 0.95
      }}
      style={{ width: '100vw', height: '100vh' }}
    >
      <color attach="background" args={['black']} />
      <Suspense>
        <Rig>
          <StageGround />
          {instruments.map((instrument) => (
            <Instrument key={instrument.type} {...instrument} player={player} />
          ))}
          {player && (
            <>
              <MusicAnalyzer player={player} trackId="vocal" fftSize={128} centerPos={[0, -37, 30]} radius={8} />
              <MusicAnalyzer player={player} trackId="drum" fftSize={128} centerPos={[32.5, -37, -16.5]} radius={18} />
              <MusicAnalyzer player={player} trackId="guitar" fftSize={128} centerPos={[75, -37, 10]} radius={8} />
              <MusicAnalyzer player={player} trackId="bass" fftSize={128} centerPos={[-75, -37, 10]} radius={0} />
              <MusicAnalyzer
                player={player}
                trackId="piano"
                fftSize={128}
                centerPos={[-32.5, -37, -16.5]}
                radius={18}
              />
            </>
          )}
        </Rig>
      </Suspense>
      <OrbitControls enableZoom={false} enablePan={false} enableRotate={false} />
      <ambientLight intensity={0.4} />
    </Canvas>
  );
}
