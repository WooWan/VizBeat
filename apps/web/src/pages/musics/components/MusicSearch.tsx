import { useSuspenseQuery } from '@tanstack/react-query';
import { musicSearchQueryOptions } from '@/pages/musics/queries/queryOptions';
import { cn } from '@/shared/lib/utils';
import type { MusicUpload, YoutubeMusic } from '@/pages/musics/types/music';
import { XIcon } from 'lucide-react';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { useState } from 'react';
import { Input } from '@/shared/components/ui/input';
import { SearchFallback } from '@/pages/musics/components/SearchFallback';
import ApiErrorBoundary from '@/shared/components/error-boundary/ApiBoundary';

type Props = {
  updateSelectedTrack: (track: YoutubeMusic) => void;
  selectedTrack?: MusicUpload;
};

function MusicSearch({ updateSelectedTrack, selectedTrack }: Props) {
  const [musicKeyword, setMusicKeyword] = useState('');
  const debouncedKeyword = useDebounce(musicKeyword, 200);

  const handleSearchMusic = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMusicKeyword(e.target.value);
  };

  return (
    <section>
      <div className="relative">
        <Input
          type="text"
          placeholder="Search Music"
          value={musicKeyword}
          onChange={handleSearchMusic}
          className="mb-3 rounded-lg bg-gray-100 p-1.5 placeholder:text-gray-400"
        />
        {musicKeyword && (
          <button
            type="button"
            aria-label="Clear search"
            className="absolute top-3 right-4"
            onClick={() => setMusicKeyword('')}
          >
            <XIcon className="h-4 w-4 text-zinc-500" />
          </button>
        )}
      </div>
      <ApiErrorBoundary renderFallback={SearchFallback} resetKeys={[debouncedKeyword]}>
        <MusicList updateSelectedTrack={updateSelectedTrack} selectedTrack={selectedTrack} keyword={debouncedKeyword} />
      </ApiErrorBoundary>
    </section>
  );
}

type MusicSearchProps = Props & {
  keyword: string;
};

function MusicList({ updateSelectedTrack, selectedTrack, keyword }: MusicSearchProps) {
  const { data } = useSuspenseQuery(musicSearchQueryOptions(keyword));

  return (
    <ul
      className={cn('flex max-h-[175px] flex-col overflow-y-scroll  border-zinc-300', {
        'border-b': data?.length
      })}
    >
      {data?.map((track) => (
        <li key={track.id}>
          <button
            type="button"
            aria-pressed={selectedTrack?.id === track.id}
            onClick={() => updateSelectedTrack(track)}
            className={cn('flex w-full text-left h-[70px] gap-x-3.5 rounded-sm border-b py-3 pl-3 hover:bg-gray-200', {
              'bg-gray-200': selectedTrack?.id === track.id
            })}
          >
            <img
              className="rounded-md object-contain"
              width={50}
              height={50}
              src={track.thumbnail}
              alt="album-cover"
              loading="lazy"
            />
            <span className="break-keep">
              <span className="block text-sm font-semibold">{track.parsed_artist}</span>
              <span className="line-clamp-1 text-sm">{track.parsed_title}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default MusicSearch;
