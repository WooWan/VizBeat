import Instrument from '@/pages/stage/components/3d/Instrument';
import Rig from '@/pages/stage/components/3d/Rig';
import StageGround from '@/pages/stage/components/3d/StageGround';
import MusicAnalyzer from '@/pages/stage/components/MusicAnalyzer';
import { instruments } from '@/pages/stage/constants/instruments';
import { MODEL_URLS } from '@/pages/stage/constants/models';
import { useTrackAnalyser } from '@/pages/stage/hooks/useTrackAnalyser';
import type { AudioType, InstrumentData } from '@/pages/stage/types/instrument';
import { OrbitControls, useGLTF } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import type { MultitrackPlayer } from 'multitrack';
import { shallowEqual, useMultitrack } from 'multitrack/react';
import { Fragment, Suspense } from 'react';

type Props = {
  player: MultitrackPlayer<AudioType>;
};

function ConnectedInstrument({
  instrument,
  player
}: {
  instrument: InstrumentData;
  player: MultitrackPlayer<AudioType>;
}) {
  const { muted, audible } = useMultitrack(
    player,
    (snapshot) => ({
      muted: snapshot.tracks[instrument.type].muted,
      audible: snapshot.tracks[instrument.type].audible
    }),
    shallowEqual
  );

  return (
    <Instrument
      {...instrument}
      audible={audible}
      onToggleMute={() => player.setTrack(instrument.type, { muted: !muted })}
    />
  );
}

function TrackAnalyzer({
  player,
  trackId,
  fftSize,
  centerPos,
  radius
}: {
  player: MultitrackPlayer<AudioType>;
  trackId: AudioType;
  fftSize: number;
  centerPos: readonly [number, number, number];
  radius: number;
}) {
  const analyser = useTrackAnalyser(player, trackId, fftSize);
  return <MusicAnalyzer analyser={analyser} fftSize={fftSize} centerPos={centerPos} radius={radius} />;
}

export default function StageCanvas({ player }: Props) {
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
      <Suspense>
        <Rig>
          <StageGround />
          {instruments.map((instrument) => (
            <Fragment key={instrument.type}>
              <ConnectedInstrument instrument={instrument} player={player} />
              <TrackAnalyzer
                player={player}
                trackId={instrument.type}
                fftSize={128}
                centerPos={instrument.analyzer.centerPos}
                radius={instrument.analyzer.radius}
              />
            </Fragment>
          ))}
        </Rig>
      </Suspense>
      <OrbitControls enableZoom={false} enablePan={false} enableRotate={false} />
      <ambientLight intensity={0.4 * Math.PI} />
    </Canvas>
  );
}
