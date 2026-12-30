import { StageError, StagePage } from '@/pages/stage/StagePage';
import { MODEL_URLS } from '@/pages/stage/constants/models';
import { musicQueryOptions } from '@/pages/stage/queries/queryOptions';
import { musicKey } from '@/shared/queries/musicKey';
import { isStageReady } from '@/shared/utils/music';
import { createFileRoute } from '@tanstack/react-router';
import type { Music } from 'api/contract';

const preloadedModelUrls = new Set<string>();

function preloadStageModels() {
  for (const url of MODEL_URLS) {
    if (preloadedModelUrls.has(url)) continue;
    preloadedModelUrls.add(url);
    void fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to preload model: ${res.status}`);
        return res.arrayBuffer();
      })
      .catch(() => {
        preloadedModelUrls.delete(url);
      });
  }
}

export const Route = createFileRoute('/stage/$slug')({
  loader: ({ context, params, preload }) => {
    if (preload) {
      preloadStageModels();
    }

    const cached = context.queryClient.getQueryData<Music[]>(musicKey.all)?.find((music) => music.id === params.slug);
    if (cached && (preload || isStageReady(cached))) {
      if (isStageReady(cached)) {
        context.queryClient.setQueryData(musicKey.detail(params.slug), cached);
      }
      return cached;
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
