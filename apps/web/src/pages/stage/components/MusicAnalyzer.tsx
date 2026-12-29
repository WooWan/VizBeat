import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import Bar from '@/pages/stage/components/3d/Bar';
import { Vector3 } from 'three';

type Props = {
  fftSize: number;
  centerPos: number[];
  radius: number;
  audio: HTMLAudioElement;
};

type AudioNodes = {
  audioContext: AudioContext;
  sourceNode: MediaElementAudioSourceNode;
  analyzerNode: AnalyserNode;
};

const audioNodeCache = new WeakMap<HTMLAudioElement, AudioNodes>();

export default function MusicAnalyzer({ fftSize, centerPos, radius, audio }: Props) {
  const analyzerRef = useRef<AnalyserNode | null>(null);
  const dataArrayRef = useRef<Uint8Array | null>(null);
  const meanRef = useRef(0);
  const newData = useMemo(() => new Uint8Array(fftSize), [fftSize]);

  const bars = useMemo(() => {
    const bars = [];
    for (let i = 0; i < fftSize; i++) {
      const theta = (i / fftSize) * 2 * Math.PI;
      const x = centerPos[0] + radius * Math.cos(theta);
      const y = centerPos[1];
      const z = centerPos[2] + radius * Math.sin(theta);
      const hue = (i / fftSize) * 360; // Vary hue based on position in array
      const color = `hsl(${hue}, 100%, 50%)`; //
      bars.push({ position: new Vector3(x, y, z), theta: theta, color: color });
    }
    return bars;
  }, [fftSize, radius, centerPos]);

  useEffect(() => {
    const connect = () => {
      let nodes = audioNodeCache.get(audio);
      if (!nodes) {
        const audioContext = new AudioContext();
        const sourceNode = audioContext.createMediaElementSource(audio);
        const analyzerNode = audioContext.createAnalyser();

        sourceNode.connect(analyzerNode);
        sourceNode.connect(audioContext.destination);

        nodes = { audioContext, sourceNode, analyzerNode };
        audioNodeCache.set(audio, nodes);
      }

      nodes.analyzerNode.fftSize = fftSize;
      if (nodes.audioContext.state === 'suspended') {
        void nodes.audioContext.resume();
      }

      analyzerRef.current = nodes.analyzerNode;
    };

    if (!audio.paused) {
      connect();
    }

    audio.addEventListener('play', connect);
    return () => {
      audio.removeEventListener('play', connect);
      analyzerRef.current = null;
    };
  }, [audio, fftSize]);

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
