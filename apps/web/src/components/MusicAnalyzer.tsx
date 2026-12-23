import { AudioType } from '@/types/instrument';
import { useFrame } from '@react-three/fiber';
import type { MultitrackPlayer } from 'multitrack';
import { useEffect, useMemo, useRef } from 'react';
import { Vector3 } from 'three';
import Bar from './3d/Bar';

type Props = {
  fftSize: number;
  centerPos: number[];
  radius: number;
  player: MultitrackPlayer<AudioType>;
  trackId: AudioType;
};

export default function MusicAnalyzer({ fftSize, centerPos, radius, player, trackId }: Props) {
  const analyzerRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const meanRef = useRef(0);
  const newData = useMemo(() => new Uint8Array(fftSize), [fftSize]);

  const bars = useMemo(() => {
    const items = [];
    for (let i = 0; i < fftSize; i++) {
      const theta = (i / fftSize) * 2 * Math.PI;
      const x = centerPos[0] + radius * Math.cos(theta);
      const y = centerPos[1];
      const z = centerPos[2] + radius * Math.sin(theta);
      const hue = (i / fftSize) * 360;
      const color = `hsl(${hue}, 100%, 50%)`;
      items.push({ position: new Vector3(x, y, z), theta, color });
    }
    return items;
  }, [centerPos, fftSize, radius]);

  useEffect(() => {
    const outputNode = player.output(trackId);
    const analyzerNode = player.context.createAnalyser();
    analyzerNode.fftSize = fftSize;

    // Tap the track's post-gain output without reconnecting to destination
    outputNode.connect(analyzerNode);
    analyzerRef.current = analyzerNode;

    return () => {
      analyzerRef.current = null;
      try {
        outputNode.disconnect(analyzerNode);
      } catch {
        // Ignore if already disconnected on player destroy
      }
    };
  }, [player, trackId, fftSize]);

  useFrame(() => {
    const analyzerNode = analyzerRef.current;
    if (!analyzerNode) return;

    analyzerNode.getByteTimeDomainData(newData);
    meanRef.current = newData.reduce((a, b) => a + b / newData.length);
    dataArrayRef.current = newData;
  });

  return (
    <group>
      {bars.map((item, index) => (
        <Bar
          key={index}
          index={index}
          radius={radius}
          centerPos={centerPos}
          dataArrayRef={dataArrayRef}
          meanRef={meanRef}
          position={item.position}
          theta={item.theta}
          color={item.color}
        />
      ))}
    </group>
  );
}
