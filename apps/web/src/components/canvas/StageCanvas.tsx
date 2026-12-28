import { instruments } from '@/constants/music';
import { MODEL_URLS } from '@/constants/models';
import { useGLTF } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense, useEffect } from 'react';
import Instrument from '../3d/Instrument';
import MusicAnalyzer from '../MusicAnalyzer';
import Rig from '../3d/Rig';
import StageGround from '../3d/StageGround';

const CAMERA_CONFIG = {
  position: [0, 15, 65] as [number, number, number],
  fov: 90,
  near: 0.1,
  far: 1000,
  zoom: 0.95
};

const CANVAS_STYLE = { width: '100vw', height: '100vh' } as const;
const BACKGROUND_ARGS: [string] = ['black'];

const ANALYZER_CONFIGS = [
  { fftSize: 128, centerPos: [0, -37, 30] as const, radius: 8 },
  { fftSize: 128, centerPos: [32.5, -37, -16.5] as const, radius: 18 },
  { fftSize: 128, centerPos: [75, -37, 10] as const, radius: 8 },
  { fftSize: 128, centerPos: [-75, -37, 10] as const, radius: 0 },
  { fftSize: 128, centerPos: [-32.5, -37, -16.5] as const, radius: 18 }
] as const;

let hasPreloadedModels = false;

type Props = {
  audios?: HTMLAudioElement[];
};

export default function StageCanvas({ audios }: Props) {
  useEffect(() => {
    if (hasPreloadedModels) return;
    hasPreloadedModels = true;
    MODEL_URLS.forEach((url) => useGLTF.preload(url));
  }, []);

  return (
    <Canvas camera={CAMERA_CONFIG} style={CANVAS_STYLE}>
      <color attach="background" args={BACKGROUND_ARGS} />
      <Suspense>
        <Rig>
          <StageGround />
          {instruments.map((instrument) => (
            <Instrument key={instrument.type} {...instrument} />
          ))}
          {audios &&
            ANALYZER_CONFIGS.map((config, index) => (
              <MusicAnalyzer
                key={index}
                audio={audios[index]}
                fftSize={config.fftSize}
                centerPos={config.centerPos}
                radius={config.radius}
              />
            ))}
        </Rig>
      </Suspense>
      <ambientLight intensity={0.4 * Math.PI} />
    </Canvas>
  );
}
