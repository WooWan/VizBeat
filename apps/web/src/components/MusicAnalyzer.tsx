import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { BoxGeometry, Color, InstancedMesh, MeshStandardMaterial, SRGBColorSpace } from 'three';
import { useStageStore } from '@/store/stage';
import { stepFrame } from '@/utils/frameMotion';

const RADIAN = Math.PI / 180;
const TWO_PI = Math.PI * 2;
const REFERENCE_FPS = 60;
const MAX_DELTA = 0.1;

const BAR_GEOMETRY = new BoxGeometry(0.2, 50, 0.2);
const BAR_MATERIAL = new MeshStandardMaterial();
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

  const buffers = useMemo(
    () => ({
      data: new Uint8Array(fftSize),
      heights: new Float32Array(fftSize),
      angles: new Float32Array(fftSize),
      posX: new Float32Array(fftSize),
      posY: new Float32Array(fftSize),
      posZ: new Float32Array(fftSize)
    }),
    [fftSize]
  );

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const { heights, angles, posX, posY, posZ } = buffers;
    const matArray = mesh.instanceMatrix.array as Float32Array;

    for (let i = 0; i < fftSize; i++) {
      const theta = (i / fftSize) * TWO_PI;
      const x = cx + radius * Math.cos(theta);
      const y = cy;
      const z = cz + radius * Math.sin(theta);

      heights[i] = 0;
      angles[i] = theta;
      posX[i] = x;
      posY[i] = y;
      posZ[i] = z;

      const offset = i * 16;
      matArray[offset] = 1;
      matArray[offset + 1] = 0;
      matArray[offset + 2] = 0;
      matArray[offset + 3] = 0;
      matArray[offset + 4] = 0;
      matArray[offset + 5] = 1;
      matArray[offset + 6] = 0;
      matArray[offset + 7] = 0;
      matArray[offset + 8] = 0;
      matArray[offset + 9] = 0;
      matArray[offset + 10] = 1;
      matArray[offset + 11] = 0;
      matArray[offset + 12] = x;
      matArray[offset + 13] = y;
      matArray[offset + 14] = z;
      matArray[offset + 15] = 1;

      TEMP_COLOR.setHSL(i / fftSize, 1, 0.5, SRGBColorSpace);
      mesh.setColorAt(i, TEMP_COLOR);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
  }, [buffers, cx, cy, cz, fftSize, radius]);

  useEffect(() => {
    if (!isMusicPlay) {
      return;
    }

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

    const { data, heights, angles, posX, posY, posZ } = buffers;
    analyzerNode.getByteTimeDomainData(data);

    let acc = data[0];
    const invLen = 1 / fftSize;
    for (let i = 1; i < fftSize; i++) {
      acc += data[i] * invLen;
    }

    const mean = acc / 128 - 2;
    const power = mean < 0 ? 0 : mean * 10;
    const targetRadius = radius + Math.round(power * 5) * 8;

    const refFrames = Math.min(delta, MAX_DELTA) * REFERENCE_FPS;
    const angleStep = stepFrame(RADIAN, delta);
    const heightDecay = 0.6 ** refFrames;
    const tXZ = 1 - 0.98 ** refFrames;
    const tY = 1 - 0.97 ** refFrames;

    const matArray = mesh.instanceMatrix.array as Float32Array;

    for (let i = 0; i < fftSize; i++) {
      const frequency = data[i] / 128 - 1;
      const nextHeight = frequency > heights[i] ? frequency : heights[i] * heightDecay;
      heights[i] = nextHeight;

      const nextAngle = (angles[i] + angleStep) % TWO_PI;
      angles[i] = nextAngle;

      const nx = cx + targetRadius * Math.cos(nextAngle);
      const ny = cy + Math.log(1 + nextHeight * 200) * 10;
      const nz = cz + targetRadius * Math.sin(nextAngle);

      const x = posX[i] + (nx - posX[i]) * tXZ;
      const y = posY[i] + (ny - posY[i]) * tY;
      const z = posZ[i] + (nz - posZ[i]) * tXZ;

      posX[i] = x;
      posY[i] = y;
      posZ[i] = z;

      const offset = i * 16;
      matArray[offset + 12] = x;
      matArray[offset + 13] = y;
      matArray[offset + 14] = z;
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[BAR_GEOMETRY, BAR_MATERIAL, fftSize]} frustumCulled={false} dispose={null} />
  );
}
