import { instruments } from '@/pages/stage/constants/instruments';
import { DRACO_PATH, MODEL_URLS } from '@/pages/stage/constants/models';
import type { AudioType } from '@/pages/stage/types/instrument';
import { OrbitControls, useGLTF } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Fragment, Suspense } from 'react';
import Instrument from '@/pages/stage/components/3d/Instrument';
import MusicAnalyzer from './MusicAnalyzer';
import Rig from '@/pages/stage/components/3d/Rig';
import StageGround from '@/pages/stage/components/3d/StageGround';

useGLTF.setDecoderPath(DRACO_PATH);

type Props = {
  audios?: Record<AudioType, HTMLAudioElement>;
  mutedTracks: ReadonlySet<AudioType>;
  onToggleMute: (type: AudioType) => void;
};

export default function StageCanvas({ audios, mutedTracks, onToggleMute }: Props) {
  // 모듈 최상단에서 부르면 라우트를 미리 로드할 때 디코딩까지 실행된다.
  MODEL_URLS.forEach((url) => useGLTF.preload(url));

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
      <Rig>
        <Suspense>
          <StageGround />
        </Suspense>
        <Suspense>
          {instruments.map((instrument) => (
            <Fragment key={instrument.type}>
              <Instrument
                {...instrument}
                isMuted={mutedTracks.has(instrument.type)}
                onToggleMute={() => onToggleMute(instrument.type)}
              />
              {audios && (
                <MusicAnalyzer
                  audio={audios[instrument.type]}
                  fftSize={128}
                  centerPos={instrument.analyzer.centerPos}
                  radius={instrument.analyzer.radius}
                />
              )}
            </Fragment>
          ))}
        </Suspense>
      </Rig>
      <OrbitControls enableZoom={false} enablePan={false} enableRotate={false} />
      <ambientLight intensity={0.4 * Math.PI} />
    </Canvas>
  );
}
