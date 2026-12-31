import { AUDIO_TYPES } from '@/pages/stage/constants/instruments';
import { downloadTrackMutationOptions } from '@/pages/stage/queries/mutationOptions';
import type { DownloadType } from '@/pages/stage/types/instrument';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/shared/components/ui/dropdown-menu';
import { toast } from '@/shared/components/ui/use-toast';
import { useMutation } from '@tanstack/react-query';
import type { Music } from 'api/contract';
import { DownloadIcon, Loader2Icon } from 'lucide-react';

type Props = {
  music: Music;
};

function AudioDropdown({ music }: Props) {
  const { mutate: downloadTrack, isPending, variables } = useMutation(downloadTrackMutationOptions());
  const downloadingTrack = isPending ? variables.type : null;

  const musicMap: Record<DownloadType, string | null> = {
    original: music.musicUrl,
    bass: music.bassUrl,
    drum: music.drumUrl,
    piano: music.pianoUrl,
    vocal: music.vocalUrl,
    guitar: music.guitarUrl,
    other: music.otherUrl
  };

  const handleDownloadTrack = (type: DownloadType) => {
    const url = musicMap[type];
    if (!url || isPending) return;

    downloadTrack(
      { type, url, title: music.title },
      {
        onError: (error) => {
          console.error(error);
          toast({
            description: `Failed to download ${type} track`,
            variant: 'destructive'
          });
        }
      }
    );
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Download audio">
        <DownloadIcon className="h-6 w-6 text-zinc-100" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem
          className="flex cursor-pointer justify-between"
          disabled={!musicMap.original || isPending}
          onSelect={() => {
            handleDownloadTrack('original');
          }}
        >
          <span>Original</span>
          {downloadingTrack === 'original' ? (
            <Loader2Icon className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <DownloadIcon className="h-3.5 w-3.5" />
          )}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {AUDIO_TYPES.map((type) => (
          <DropdownMenuItem
            key={type}
            className="flex cursor-pointer justify-between"
            disabled={!musicMap[type] || isPending}
            onSelect={() => {
              handleDownloadTrack(type);
            }}
          >
            <span>{type.charAt(0).toUpperCase() + type.slice(1)}</span>
            {downloadingTrack === type ? (
              <Loader2Icon className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <DownloadIcon className="h-3.5 w-3.5" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default AudioDropdown;
