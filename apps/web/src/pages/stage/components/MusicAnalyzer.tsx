import { useEffect, useLayoutEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Matrix4, SRGBColorSpace } from 'three';
import type { InstancedMesh } from 'three';
import { calculateRms, normalizeSample } from '@/pages/stage/utils/waveform';
import { dampFrame, stepFrame } from '@/shared/utils/frameMotion';

const RADIAN = Math.PI / 180;
const TWO_PI = Math.PI * 2;
const tempMatrix = new Matrix4();
const tempColor = new Color();

type Props = {
  fftSize: number;
  centerPos: readonly [number, number, number];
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
  const [centerX, centerY, centerZ] = centerPos;
  const meshRef = useRef<InstancedMesh>(null);
  const analyzerRef = useRef<AnalyserNode | null>(null);
  const rotationRef = useRef(0);
  const waveformRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const heightsRef = useRef<Float32Array | null>(null);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    waveformRef.current = new Uint8Array(fftSize);
    heightsRef.current = new Float32Array(fftSize);
    rotationRef.current = 0;

    for (let i = 0; i < fftSize; i++) {
      const theta = (i / fftSize) * TWO_PI;
      const x = centerX + radius * Math.cos(theta);
      const z = centerZ + radius * Math.sin(theta);

      mesh.setMatrixAt(i, tempMatrix.makeTranslation(x, centerY, z));
      mesh.setColorAt(i, tempColor.setHSL(i / fftSize, 1, 0.5, SRGBColorSpace));
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [fftSize, centerX, centerY, centerZ, radius]);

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

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    const analyzerNode = analyzerRef.current;
    const waveform = waveformRef.current;
    const heights = heightsRef.current;
    if (!mesh || !analyzerNode || !waveform || !heights) return;

    analyzerNode.getByteTimeDomainData(waveform);
    const rms = calculateRms(waveform);
    const targetRadius = radius + Math.round(rms * 50) * 8;
    rotationRef.current = (rotationRef.current + stepFrame(RADIAN, delta)) % TWO_PI;

    const matrices = mesh.instanceMatrix.array;
    for (let i = 0; i < fftSize; i++) {
      const amplitude = normalizeSample(waveform[i]);
      const height = amplitude > heights[i] ? amplitude : dampFrame(heights[i], 0, 0.4, delta);
      heights[i] = height;

      const angle = (i / fftSize) * TWO_PI + rotationRef.current;
      const nx = centerX + targetRadius * Math.cos(angle);
      const ny = centerY + Math.log(1 + height * 200) * 10;
      const nz = centerZ + targetRadius * Math.sin(angle);

      const offset = i * 16;
      matrices[offset + 12] = dampFrame(matrices[offset + 12], nx, 0.02, delta);
      matrices[offset + 13] = dampFrame(matrices[offset + 13], ny, 0.03, delta);
      matrices[offset + 14] = dampFrame(matrices[offset + 14], nz, 0.02, delta);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, fftSize]} frustumCulled={false}>
      <boxGeometry args={[0.2, 50, 0.2]} />
      <meshStandardMaterial />
    </instancedMesh>
  );
}
