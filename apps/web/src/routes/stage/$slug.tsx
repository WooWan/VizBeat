import StageCanvas from '@/components/canvas/StageCanvas';
import MultitrackController from '@/components/MultitrackController';
import { MODEL_URLS } from '@/constants/models';
import { audioTracks } from '@/constants/music';
import { useStageAudios } from '@/hooks/useStageAudios';
import { audioTracksQueryOptions, musicQueryOptions } from '@/queries/stage/queryOptions';
import type { AudioType } from '@/types/instrument';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import type { Music } from 'api/contract';
import { useState } from 'react';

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
  return <StageContent key={music.id} music={music} />;
}

function StageContent({ music }: { music: Music }) {
  const { data: blobs } = useQuery(audioTracksQueryOptions(music));
  const audios = useStageAudios(blobs);
  const [mutedTracks, setMutedTracks] = useState<ReadonlySet<AudioType>>(() => new Set());

  const toggleMute = (type: AudioType) => {
    setMutedTracks((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  const muteAll = () => setMutedTracks(new Set(audioTracks.map((track) => track.type)));
  const unmuteAll = () => setMutedTracks(new Set());
  const soloTrack = (type: AudioType) =>
    setMutedTracks(new Set(audioTracks.map((track) => track.type).filter((trackType) => trackType !== type)));

  return (
    <>
      <StageCanvas audios={audios} mutedTracks={mutedTracks} onToggleMute={toggleMute} />
      <MultitrackController
        audios={audios}
        mutedTracks={mutedTracks}
        onToggleMute={toggleMute}
        onMuteAll={muteAll}
        onUnmuteAll={unmuteAll}
        onSoloTrack={soloTrack}
      />
    </>
  );
}
