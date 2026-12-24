import StageCanvas from '@/components/canvas/StageCanvas';
import MultitrackController from '@/components/MultitrackController';
import { MODEL_URLS } from '@/constants/models';
import { audioTracksQueryOptions, musicQueryOptions } from '@/queries/stage/queryOptions';
import { useStageStore } from '@/store/stage';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect } from 'react';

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
  const { data: blobs } = useQuery(audioTracksQueryOptions(music));
  const audios = blobs?.map((blob) => new Audio(URL.createObjectURL(blob)));
  const api = useStageStore((state) => state.api);

  useEffect(() => {
    document.title = music.title;
    return () => {
      document.title = 'Vizbeat';
    };
  }, [music.title]);

  useEffect(() => () => api.reset(), [api]);

  return (
    <>
      <StageCanvas audios={audios} />
      <MultitrackController audios={audios} />
    </>
  );
}
