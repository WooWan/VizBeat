import StageCanvas from '@/components/canvas/StageCanvas';
import MultitrackController from '@/components/MultitrackController';
import { musicQuery } from '@/hooks/queries/music/useMusics';
import { useMusicStore } from '@/store/music';
import { AudioType } from '@/types/instrument';
import { createFileRoute, Link } from '@tanstack/react-router';
import { createMultitrack, type MultitrackPlayer, type TrackSource, type TrackSourceInput } from 'multitrack';
import { useEffect, useState } from 'react';

export const Route = createFileRoute('/stage/$slug')({
  loader: ({ context, params }) => context.queryClient.query({ ...musicQuery(params.slug), staleTime: 'static' }),
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: loaderData.title },
          { property: 'og:title', content: loaderData.title },
          { property: 'og:image', content: loaderData.albumCover }
        ]
      : []
  }),
  errorComponent: StageError,
  component: StagePage
});

function createMissingTrackSource(trackId: AudioType): TrackSource {
  return {
    async open() {
      throw new Error(`Missing audio URL for "${trackId}" track.`);
    },
    async *read() {
      // No audio chunks
    },
    close() {}
  };
}

function toTrackInput(trackId: AudioType, url: string | null | undefined): { src: TrackSourceInput; volume: number } {
  return {
    src: url ? url : createMissingTrackSource(trackId),
    volume: 0.5
  };
}

function StageError() {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-black text-white">
      <p>Failed to load track.</p>
      <Link to="/musics" className="underline">
        Back to musics
      </Link>
    </div>
  );
}

function StagePage() {
  const music = Route.useLoaderData();
  const api = useMusicStore((state) => state.api);
  const [player, setPlayer] = useState<MultitrackPlayer<AudioType> | null>(null);

  useEffect(() => {
    document.title = music.title;
    return () => {
      document.title = 'Vizbeat';
    };
  }, [music.title]);

  useEffect(() => {
    api.clear();
  }, [api]);

  useEffect(() => {
    const instance = createMultitrack<AudioType>({
      tracks: {
        vocal: toTrackInput('vocal', music.vocalUrl),
        drum: toTrackInput('drum', music.drumUrl),
        guitar: toTrackInput('guitar', music.guitarUrl),
        bass: toTrackInput('bass', music.bassUrl),
        piano: toTrackInput('piano', music.pianoUrl),
        other: toTrackInput('other', music.otherUrl)
      },
      volume: 1
    });

    setPlayer(instance);

    // Attempt loading and autoplay; if autoplay is blocked by browser policy,
    // player stays ready and user can start playback with the play button.
    void instance.play().catch(() => {});

    return () => {
      instance.destroy();
      setPlayer(null);
    };
  }, [music.id, music.vocalUrl, music.drumUrl, music.guitarUrl, music.bassUrl, music.pianoUrl, music.otherUrl]);

  return (
    <>
      <StageCanvas player={player} />
      {player && <MultitrackController player={player} music={music} />}
    </>
  );
}
