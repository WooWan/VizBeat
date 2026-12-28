import StageCanvas from '@/components/canvas/StageCanvas';
import MultitrackController from '@/components/MultitrackController';
import { MODEL_URLS } from '@/constants/models';
import { audioTracksQueryOptions, musicQueryOptions } from '@/queries/stage/queryOptions';
import type { AudioType } from '@/types/instrument';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import type { Music } from 'api/contract';
import { useEffect, useMemo, useState } from 'react';

const initialMuted: Record<AudioType, boolean> = {
  vocal: false,
  drum: false,
  guitar: false,
  bass: false,
  piano: false,
  other: false
};

const allMutedState: Record<AudioType, boolean> = {
  vocal: true,
  drum: true,
  guitar: true,
  bass: true,
  piano: true,
  other: true
};

export const Route = createFileRoute('/stage/$slug')({
  loader: ({ context, params, preload }) => {
    if (preload) {
      MODEL_URLS.forEach((url) =>
        fetch(url)
          .then((res) => res.arrayBuffer())
          .catch(() => {})
      );
    }
    return context.queryClient.query({ ...musicQueryOptions(params.slug), staleTime: 'static' });
  },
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
  return <StageView key={music.id} music={music} />;
}

function StageView({ music }: { music: Music }) {
  const { data: blobs } = useQuery(audioTracksQueryOptions(music));
  const [muted, setMuted] = useState<Record<AudioType, boolean>>(initialMuted);

  const audios = useMemo(() => {
    if (!blobs) return undefined;
    return blobs.map((blob) => new Audio(URL.createObjectURL(blob)));
  }, [blobs]);

  useEffect(() => {
    if (!audios) return;
    return () => {
      audios.forEach((audio) => {
        audio.pause();
        URL.revokeObjectURL(audio.src);
      });
    };
  }, [audios]);

  const toggleMute = (type: AudioType) => {
    setMuted((prev) => ({ ...prev, [type]: !prev[type] }));
  };

  const muteAll = () => setMuted(allMutedState);

  const unmuteAll = () => setMuted(initialMuted);

  const soloTrack = (type: AudioType) => {
    setMuted({ ...allMutedState, [type]: false });
  };

  return (
    <>
      <StageCanvas audios={audios} muted={muted} onToggleMute={toggleMute} />
      <MultitrackController
        music={music}
        audios={audios}
        muted={muted}
        onToggleMute={toggleMute}
        onMuteAll={muteAll}
        onUnmuteAll={unmuteAll}
        onSoloTrack={soloTrack}
      />
    </>
  );
}
