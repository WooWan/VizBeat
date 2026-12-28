import { useEffect, useMemo, useRef } from 'react';
import { useScroll } from '@react-three/drei';
import MusicAlbum from '@/components/Music';
import { useFrame } from '@react-three/fiber';
import { Group, Mesh } from 'three';
import { useMusicStore } from '@/store/music';
import { useQuery } from '@tanstack/react-query';
import { musicsQueryOptions } from '@/queries/musics/queryOptions';
import { dampFrame, stepFrame } from '@/utils/frameMotion';

const RADIAN = Math.PI / 180;
const TWO_PI = Math.PI * 2;
const LERP_FACTOR = 0.05;
const SELECTED_ROT_X = Math.PI + RADIAN * 90;
const SELECTED_ROT_Y = Math.PI;
const SELECTED_ROT_Z = Math.PI + RADIAN * -90;

const MusicList = () => {
  const { data: musics } = useQuery(musicsQueryOptions());
  const groupRef = useRef<Group>(null);
  const meshRefs = useRef<(Mesh | null)[]>([]);
  const rotationsRef = useRef<Float32Array>(new Float32Array(0));
  const prevScrollRef = useRef(-1);
  const scroll = useScroll();
  const selectedMusicId = useMusicStore((state) => state.musicInfo?.id);
  const api = useMusicStore((state) => state.api);

  const count = musics?.length ?? 0;

  useEffect(() => {
    meshRefs.current.length = count;
    const prev = rotationsRef.current;
    if (prev.length !== count) {
      const next = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        next[i] = i < prev.length ? prev[i] : RADIAN * 5 * i;
      }
      rotationsRef.current = next;
    }
  }, [count]);

  const selectedIdx = useMemo(() => {
    if (!musics || !selectedMusicId) return -1;
    return musics.findIndex((music) => music.id === selectedMusicId);
  }, [musics, selectedMusicId]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group || !musics || musics.length === 0) return;

    if (scroll.offset !== prevScrollRef.current && selectedMusicId) {
      api.clear();
    }
    prevScrollRef.current = scroll.offset;

    if (selectedIdx !== -1) {
      group.position.y = dampFrame(group.position.y, selectedIdx * 1.5, LERP_FACTOR, delta);
    } else {
      group.position.y = scroll.offset * (musics.length - 1) * 1.5;
    }

    const meshes = meshRefs.current;
    const rotations = rotationsRef.current;
    const rotStep = stepFrame(RADIAN * 0.4, delta);

    for (let i = 0; i < musics.length; i++) {
      const mesh = meshes[i];
      if (!mesh) continue;

      const nextRotation = (rotations[i] + rotStep) % TWO_PI;
      rotations[i] = nextRotation;
      const originalPosition = -i * 1.5;

      if (selectedIdx === -1) {
        mesh.rotation.y = nextRotation;
        mesh.position.y = dampFrame(mesh.position.y, originalPosition, LERP_FACTOR, delta);
      } else if (i === selectedIdx) {
        mesh.position.y = dampFrame(mesh.position.y, originalPosition, LERP_FACTOR, delta);
        mesh.rotation.x = dampFrame(mesh.rotation.x, SELECTED_ROT_X, LERP_FACTOR, delta);
        mesh.rotation.y = dampFrame(mesh.rotation.y, SELECTED_ROT_Y, LERP_FACTOR, delta);
        mesh.rotation.z = dampFrame(mesh.rotation.z, SELECTED_ROT_Z, LERP_FACTOR, delta);
      } else {
        mesh.rotation.y = nextRotation;
        const targetY = originalPosition + (i < selectedIdx ? 5 : -5);
        mesh.position.y = dampFrame(mesh.position.y, targetY, LERP_FACTOR, delta);
      }
    }
  });

  return (
    <group ref={groupRef}>
      {musics?.map((music, index) => (
        <MusicAlbum key={music.id} music={music} index={index} meshRefs={meshRefs} />
      ))}
    </group>
  );
};

export default MusicList;
