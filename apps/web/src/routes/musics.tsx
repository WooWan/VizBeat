import MusicsCanvas from '@/components/canvas/MusicsCanvas';
import MusicsNavbar from '@/components/layout/MusicsNavbar';
import { musicsQueryOptions } from '@/queries/musics/queryOptions';
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/musics')({
  loader: ({ context }) => {
    void context.queryClient.query(musicsQueryOptions()).catch(() => {});
  },
  component: MusicsPage
});

function MusicsPage() {
  return (
    <div className={'grid h-screen lg:grid-cols-[480px_minmax(900px,1fr)]'}>
      <MusicsNavbar />
      <MusicsCanvas />
    </div>
  );
}
