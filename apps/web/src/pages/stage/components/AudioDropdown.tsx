import { AUDIO_TYPES } from '@/pages/stage/constants/instruments';
import { audioFileQueryOptions } from '@/pages/stage/queries/queryOptions';
import type { DownloadType } from '@/pages/stage/types/instrument';
import { downloadBlob } from '@/pages/stage/utils/downloadBlob';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/shared/components/ui/dropdown-menu';
import { useToast } from '@/shared/components/ui/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import type { Music } from 'api/contract';
import { DownloadIcon, Loader2Icon } from 'lucide-react';
import { useState } from 'react';

type Props = {
  music: Music;
};

function AudioDropdown({ music }: Props) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [downloadingTrack, setDownloadingTrack] = useState<DownloadType | null>(null);

  const musicMap: Record<DownloadType, string | null> = {
    original: music.musicUrl,
    bass: music.bassUrl,
    drum: music.drumUrl,
    piano: music.pianoUrl,
    vocal: music.vocalUrl,
    guitar: music.guitarUrl,
    other: music.otherUrl
  };

  const downloadSingleTrack = async (type: DownloadType) => {
    const url = musicMap[type];
    if (!url || downloadingTrack !== null) return;

    setDownloadingTrack(type);
    try {
      const blob = await queryClient.fetchQuery(audioFileQueryOptions(url));
      downloadBlob(blob, `${music.title}-${type}.m4a`);
    } catch (error) {
      console.error(error);
      toast({
        description: `Failed to download ${type} track`,
        variant: 'destructive'
      });
    } finally {
      setDownloadingTrack(null);
    }
  };

  const isDownloading = downloadingTrack !== null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Download audio">
        <DownloadIcon className="h-6 w-6 text-zinc-100" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem
          className="flex cursor-pointer justify-between"
          disabled={!musicMap.original || isDownloading}
          onSelect={() => {
            void downloadSingleTrack('original');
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
            disabled={!musicMap[type] || isDownloading}
            onSelect={() => {
              void downloadSingleTrack(type);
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
