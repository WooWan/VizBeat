import AudioPlayer from '@/pages/musics/components/AudioPlayer';
import { cn } from '@/shared/lib/utils';
import { isStageReady } from '@/shared/utils/music';
import { useQuery } from '@tanstack/react-query';
import { musicsQueryOptions } from '@/pages/musics/queries/queryOptions';
import MusicUploadModal from '@/pages/musics/components/MusicUploadModal';
import { Button } from '@/shared/components/ui/button';
import { Link } from '@tanstack/react-router';
import { LoaderCircleIcon } from 'lucide-react';

type Props = {
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
};

const MusicsNavbar = ({ selectedId, onSelect, onToggle }: Props) => {
  const { data: musics } = useQuery(musicsQueryOptions());
  const selectedMusic = musics?.find((music) => music.id === selectedId);

  return (
    <nav className={'hidden flex-col bg-white/90 px-6 lg:flex'}>
      <Link to="/">
        <h2 className={'pt-3 text-xl font-semibold'}>Vizbeat</h2>
      </Link>
      <AudioPlayer musics={musics} selectedId={selectedId} onSelect={onSelect} />
      <ul
        className={
          'flex h-[160px] snap-y snap-mandatory scrollbar-thin scrollbar-thumb-gray-900 flex-col items-center overflow-y-scroll bg-white/90 py-4'
        }
      >
        {musics?.map((music) => (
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
              {!isStageReady(music) && <LoaderCircleIcon className="ml-1.5 h-4 w-4 animate-spin" />}
            </span>
            <span className="text-sm">{music.artist}</span>
          </li>
        ))}
      </ul>
      <MusicUploadModal />
      {selectedMusic && isStageReady(selectedMusic) && (
        <section className="flex justify-center gap-x-2 pt-2">
          <Button asChild className="w-full">
            <Link to="/stage/$slug" params={{ slug: selectedMusic.id }}>
              Go to Stage
            </Link>
          </Button>
        </section>
      )}
    </nav>
  );
};

export default MusicsNavbar;
