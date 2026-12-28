import { memo, RefObject, useCallback, useEffect, useMemo, useRef } from 'react';
import { BoxGeometry, Mesh, MeshBasicMaterial, Texture, TextureLoader } from 'three';
import { ThreeEvent, useLoader } from '@react-three/fiber';
import type { Music } from 'api/contract';
import { useMusicStore } from '@/store/music';
import { useRouter } from '@tanstack/react-router';

const RADIAN = Math.PI / 180;
const ALBUM_GEOMETRY = new BoxGeometry(10, 0.7, 10);
const sideMaterialCache = new WeakMap<Texture, MeshBasicMaterial>();

let activeAlbumHovers = 0;

function getSharedSideMaterial(texture: Texture) {
  let material = sideMaterialCache.get(texture);
  if (!material) {
    material = new MeshBasicMaterial({ map: texture });
    sideMaterialCache.set(texture, material);
  }
  return material;
}

type Props = {
  music: Music;
  index: number;
  meshRefs: RefObject<(Mesh | null)[]>;
};

const MusicAlbum = memo(function MusicAlbum({ music, index, meshRefs }: Props) {
  const router = useRouter();
  const isHoveredRef = useRef(false);
  const api = useMusicStore((state) => state.api);
  const cover = useLoader(TextureLoader, music.albumCover);
  const texture = useLoader(TextureLoader, '/images/cdtexture.jpg');

  const coverMaterial = useMemo(() => new MeshBasicMaterial({ map: cover }), [cover]);
  const materials = useMemo(() => {
    const sideMaterial = getSharedSideMaterial(texture);
    return [sideMaterial, sideMaterial, coverMaterial, coverMaterial, sideMaterial, sideMaterial];
  }, [texture, coverMaterial]);

  const initialPosition = useMemo<[number, number, number]>(() => [0, -index * 1.5, 0], [index]);
  const initialRotation = useMemo<[number, number, number]>(() => [0, RADIAN * 5 * index, 0], [index]);

  const setMeshRef = useCallback(
    (node: Mesh | null) => {
      meshRefs.current[index] = node;
    },
    [index, meshRefs]
  );

  useEffect(() => {
    return () => {
      coverMaterial.dispose();
    };
  }, [coverMaterial]);

  useEffect(() => {
    return () => {
      if (isHoveredRef.current) {
        isHoveredRef.current = false;
        activeAlbumHovers = Math.max(0, activeAlbumHovers - 1);
        if (activeAlbumHovers === 0) {
          document.body.style.cursor = 'auto';
        }
      }
    };
  }, []);

  const handlePointerOver = useCallback((e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (!isHoveredRef.current) {
      isHoveredRef.current = true;
      activeAlbumHovers++;
      document.body.style.cursor = 'pointer';
    }
  }, []);

  const handlePointerOut = useCallback(() => {
    if (isHoveredRef.current) {
      isHoveredRef.current = false;
      activeAlbumHovers = Math.max(0, activeAlbumHovers - 1);
      if (activeAlbumHovers === 0) {
        document.body.style.cursor = 'auto';
      }
    }
  }, []);

  const selectAlbum = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      const currentSelectedId = useMusicStore.getState().musicInfo?.id;
      api.clear();
      if (currentSelectedId !== music.id) {
        api.selectAudio(music);
        void router.preloadRoute({ to: '/stage/$slug', params: { slug: music.id } });
      }
      e.stopPropagation();
    },
    [api, music, router]
  );

  return (
    <mesh
      ref={setMeshRef}
      position={initialPosition}
      rotation={initialRotation}
      geometry={ALBUM_GEOMETRY}
      material={materials}
      dispose={null}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={selectAlbum}
    />
  );
});

export default MusicAlbum;
