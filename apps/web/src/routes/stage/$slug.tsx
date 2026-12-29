import { StageError, StagePage } from '@/pages/stage/StagePage';
import { MODEL_URLS } from '@/pages/stage/constants/models';
import { musicQueryOptions } from '@/pages/stage/queries/queryOptions';
import { createFileRoute } from '@tanstack/react-router';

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
  component: StageRoute
});

function StageRoute() {
  const music = Route.useLoaderData();
  return <StagePage key={music.id} music={music} />;
}
