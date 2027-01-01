import type { AudioTracks } from '@/pages/stage/hooks/useAudioSession';
import { instruments } from '@/pages/stage/constants/instruments';
import { DRACO_PATH, MODEL_URLS } from '@/pages/stage/constants/models';
import type { AudioType } from '@/pages/stage/types/instrument';
import { OrbitControls, useGLTF } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Fragment, Suspense, useState } from 'react';
import Instrument from '@/pages/stage/components/3d/Instrument';
import MusicAnalyzer from './MusicAnalyzer';
import Rig from '@/pages/stage/components/3d/Rig';
import type { Group } from 'three';
import StageLights from './3d/StageLights';
import StageSpotLight from './3d/StageSpotLight';
import StageGround from '@/pages/stage/components/3d/StageGround';

useGLTF.setDecoderPath(DRACO_PATH);

type Props = {
  tracks?: AudioTracks;
  mutedTracks: ReadonlySet<AudioType>;
  onToggleMute: (type: AudioType) => void;
};

export default function StageCanvas({ tracks, mutedTracks, onToggleMute }: Props) {
  const [ground, setGround] = useState<Group | null>(null);
  const [band, setBand] = useState<Group | null>(null);
  const isReady = Boolean(ground && band);

  // 모듈 최상단에서 부르면 라우트를 미리 로드할 때 디코딩까지 실행된다.
  MODEL_URLS.forEach((url) => useGLTF.preload(url));

  return (
    <div className="bg-black">
      <Canvas
        className="motion-safe:transition-opacity motion-safe:duration-300 motion-safe:ease-out"
        camera={{
          position: [0, 15, 65],
          fov: 90,
          near: 0.1,
          far: 1000,
          zoom: 0.95
        }}
        style={{ width: '100vw', height: '100vh', opacity: isReady ? 1 : 0, pointerEvents: isReady ? 'auto' : 'none' }}
      >
        <color attach="background" args={['black']} />
        <Rig>
          <StageLights />
          {instruments.map(({ type, spotLightAngle, spotLightPosition, spotLightTarget }) => (
            <StageSpotLight
              key={type}
              isOn={!mutedTracks.has(type)}
              color={0xffee93}
              angle={spotLightAngle}
              target={spotLightTarget}
              position={spotLightPosition}
            />
          ))}
          <Suspense>
            <group ref={setGround}>
              <StageGround />
            </group>
          </Suspense>
          <Suspense>
            <group ref={setBand}>
              {instruments.map((instrument) => (
                <Fragment key={instrument.type}>
                  <Instrument {...instrument} onToggleMute={() => onToggleMute(instrument.type)} />
                  {tracks && (
                    <MusicAnalyzer
                      analyser={tracks[instrument.type].analyser}
                      centerPos={instrument.analyzer.centerPos}
                      radius={instrument.analyzer.radius}
                    />
                  )}
                </Fragment>
              ))}
            </group>
          </Suspense>
        </Rig>
        <OrbitControls enableZoom={false} enablePan={false} enableRotate={false} />
        <ambientLight intensity={0.4 * Math.PI} />
      </Canvas>
    </div>
  );
}
