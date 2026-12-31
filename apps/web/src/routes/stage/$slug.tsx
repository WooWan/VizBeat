import { StageError, StagePage } from '@/pages/stage/StagePage';
import { DRACO_PRELOAD_URLS, MODEL_URLS } from '@/pages/stage/constants/models';
import { musicQueryOptions } from '@/pages/stage/queries/queryOptions';
import { createFileRoute } from '@tanstack/react-router';
import { preload } from 'react-dom';

export const Route = createFileRoute('/stage/$slug')({
  loader: ({ context, params }) => {
    DRACO_PRELOAD_URLS.forEach((url) => preload(url, { as: 'fetch', crossOrigin: 'anonymous' }));
    MODEL_URLS.forEach((url) => preload(url, { as: 'fetch', crossOrigin: 'anonymous', fetchPriority: 'low' }));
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
  component: StageRoute
});

function StageRoute() {
  const music = Route.useLoaderData();
  return <StagePage key={music.id} music={music} />;
}
