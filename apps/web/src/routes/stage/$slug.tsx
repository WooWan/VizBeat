import StageCanvas from '@/components/canvas/StageCanvas';
import MultitrackController from '@/components/MultitrackController';
import { musicQuery, useAudioTracks } from '@/hooks/queries/music/useMusics';
import { useMusicStore } from '@/store/music';
import { createFileRoute } from '@tanstack/react-router';
import { useEffect } from 'react';

export const Route = createFileRoute('/stage/$slug')({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(musicQuery(params.slug)),
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: loaderData.title },
          { property: 'og:title', content: loaderData.title },
          { property: 'og:image', content: loaderData.albumCover }
        ]
      : []
  }),
  component: StagePage
});

function StagePage() {
  const { slug } = Route.useParams();
  const { data: blobs } = useAudioTracks(slug);
  const audios = blobs?.map((blob) => new Audio(URL.createObjectURL(blob)));
  const api = useMusicStore((state) => state.api);

  useEffect(() => {
    api.clear();
  }, []);

  return (
    <>
      <StageCanvas audios={audios} />
      <MultitrackController audios={audios} />
    </>
  );
}
