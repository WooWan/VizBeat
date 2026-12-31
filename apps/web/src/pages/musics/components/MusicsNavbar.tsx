import AudioPlayer from '@/pages/musics/components/AudioPlayer';
import { cn } from '@/shared/lib/utils';
import { useSuspenseQuery } from '@tanstack/react-query';
import { musicsQueryOptions } from '@/pages/musics/queries/queryOptions';
import MusicUploadModal from '@/pages/musics/components/MusicUploadModal';
import { Button } from '@/shared/components/ui/button';
import ApiErrorBoundary from '@/shared/components/error-boundary/ApiBoundary';
import { Link, useNavigate } from '@tanstack/react-router';
import { LoaderCircleIcon, RefreshCwIcon } from 'lucide-react';

type Props = {
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
};

const MusicsNavbar = ({ selectedId, onSelect, onToggle }: Props) => {
  return (
    <nav className={'hidden flex-col bg-white/90 px-6 lg:flex'}>
      <Link to="/">
        <h2 className={'pt-3 text-xl font-semibold'}>Vizbeat</h2>
      </Link>
      <ApiErrorBoundary
        pendingFallback={<MusicsNavbarPending />}
        renderFallback={({ reset }) => <MusicsNavbarError reset={reset} />}
      >
        <MusicsNavbarContent selectedId={selectedId} onSelect={onSelect} onToggle={onToggle} />
      </ApiErrorBoundary>
    </nav>
  );
};

function MusicsNavbarContent({ selectedId, onSelect, onToggle }: Props) {
  const { data: musics } = useSuspenseQuery(musicsQueryOptions());
  const navigate = useNavigate();
  const selectedMusic = musics.find((music) => music.id === selectedId);

  const redirectToStage = () => {
    if (!selectedMusic) return;
    navigate({ to: '/stage/$slug', params: { slug: selectedMusic.id } });
  };

  return (
    <>
      <AudioPlayer musics={musics} selectedId={selectedId} onSelect={onSelect} />
      <ul
        className={
          'flex h-[160px] snap-y snap-mandatory scrollbar-thin scrollbar-thumb-gray-900 flex-col items-center overflow-y-scroll bg-white/90 py-4'
        }
      >
        {musics.map((music) => (
          <li
            key={music.id}
            className={cn(
              'flex w-full cursor-pointer snap-center items-center justify-between border-b border-y-slate-700 px-4 py-2 hover:bg-slate-100',
              {
                'bg-slate-100': selectedId === music.id
              }
            )}
            onClick={() => onToggle(music.id)}
          >
            <span className="flex items-center">
              {music.title}
              {!music.vocalUrl && <LoaderCircleIcon className="ml-1.5 h-4 w-4 animate-spin" />}
            </span>
            <span className="text-sm">{music.artist}</span>
          </li>
        ))}
      </ul>
      <MusicUploadModal />
      {selectedMusic?.vocalUrl && (
        <section className="flex justify-center gap-x-2 pt-2">
          <Button className="w-full" onClick={redirectToStage}>
            Go to Stage
          </Button>
        </section>
      )}
    </>
  );
}

function MusicsNavbarPending() {
  return (
    <div className="flex flex-1 items-center justify-center text-slate-500">
      <LoaderCircleIcon className="h-6 w-6 animate-spin" />
    </div>
  );
}

function MusicsNavbarError({ reset }: { reset: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-y-3 text-center text-slate-600">
      <p className="text-sm">Failed to load musics.</p>
      <Button type="button" variant="outline" size="sm" onClick={reset}>
        <RefreshCwIcon className="mr-1.5 h-4 w-4" />
        Retry
      </Button>
    </div>
  );
}

export default MusicsNavbar;
