import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshStandardMaterial, SRGBColorSpace } from 'three';
import { useStageStore } from '@/store/stage';
import { dampFrame, stepFrame } from '@/utils/frameMotion';

const RADIAN = Math.PI / 180;
const TWO_PI = Math.PI * 2;

const BAR_GEOMETRY = new BoxGeometry(0.2, 50, 0.2);
const BAR_MATERIAL = new MeshStandardMaterial();
const TEMP_MATRIX = new Matrix4();
const TEMP_COLOR = new Color();

type Props = {
  fftSize: number;
  centerPos: readonly [number, number, number];
  radius: number;
  audio: HTMLAudioElement;
};

type AudioNode = {
  audioContext: AudioContext;
  sourceNode: MediaElementAudioSourceNode;
  analyzerNode: AnalyserNode;
};

const audioNodeCache = new WeakMap<HTMLAudioElement, AudioNode>();

export default function MusicAnalyzer({ fftSize, centerPos, radius, audio }: Props) {
  const [cx, cy, cz] = centerPos;
  const [audioMap, setAudioMap] = useState<AudioNode | null>(null);
  const meshRef = useRef<InstancedMesh>(null);
  const isMusicPlay = useStageStore((state) => state.isPlaying);

  const dataArray = useMemo(() => new Uint8Array(fftSize), [fftSize]);
  const bars = useMemo(
    () =>
      Array.from({ length: fftSize }, (_, i) => {
        const theta = (i / fftSize) * TWO_PI;
        return {
          x: cx + radius * Math.cos(theta),
          y: cy,
          z: cz + radius * Math.sin(theta),
          angle: theta,
          height: 0
        };
      }),
    [cx, cy, cz, fftSize, radius]
  );

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    for (let i = 0; i < bars.length; i++) {
      const bar = bars[i];
      TEMP_MATRIX.makeTranslation(bar.x, bar.y, bar.z);
      mesh.setMatrixAt(i, TEMP_MATRIX);

      TEMP_COLOR.setHSL(i / fftSize, 1, 0.5, SRGBColorSpace);
      mesh.setColorAt(i, TEMP_COLOR);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [bars, fftSize]);

  useEffect(() => {
    if (!isMusicPlay) return;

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

    setAudioMap(nodes);
  }, [audio, fftSize, isMusicPlay]);

  useFrame((_, delta) => {
    const analyzerNode = audioMap?.analyzerNode;
    const mesh = meshRef.current;
    if (!analyzerNode || !mesh) return;

    analyzerNode.getByteTimeDomainData(dataArray);

    let acc = dataArray[0];
    for (let i = 1; i < fftSize; i++) {
      acc += dataArray[i] / fftSize;
    }

    const mean = acc / 128 - 2;
    const power = mean < 0 ? 0 : mean * 10;
    const targetRadius = radius + Math.round(power * 5) * 8;
    const angleStep = stepFrame(RADIAN, delta);

    for (let i = 0; i < bars.length; i++) {
      const bar = bars[i];
      const frequency = dataArray[i] / 128 - 1;
      bar.height = frequency > bar.height ? frequency : dampFrame(bar.height, 0, 0.4, delta);
      bar.angle = (bar.angle + angleStep) % TWO_PI;

      const nx = cx + targetRadius * Math.cos(bar.angle);
      const ny = cy + Math.log(1 + bar.height * 200) * 10;
      const nz = cz + targetRadius * Math.sin(bar.angle);

      bar.x = dampFrame(bar.x, nx, 0.02, delta);
      bar.y = dampFrame(bar.y, ny, 0.03, delta);
      bar.z = dampFrame(bar.z, nz, 0.02, delta);

      TEMP_MATRIX.makeTranslation(bar.x, bar.y, bar.z);
      mesh.setMatrixAt(i, TEMP_MATRIX);
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[BAR_GEOMETRY, BAR_MATERIAL, fftSize]} frustumCulled={false} dispose={null} />
  );
}
