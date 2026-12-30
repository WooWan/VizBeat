import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/shared/components/ui/dropdown-menu';
import { AUDIO_TYPES } from '@/pages/stage/constants/instruments';
import { fetchMusicAudioFile } from '@/pages/stage/api/stage';
import type { DownloadType } from '@/pages/stage/types/instrument';
import { downloadBlob } from '@/pages/stage/utils/downloadBlob';
import type { Music } from 'api/contract';
import { DownloadIcon } from 'lucide-react';

type Props = {
  music: Music;
};

function AudioDropdown({ music }: Props) {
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
    if (!url) return;

    try {
      const blob = await fetchMusicAudioFile(url);
      downloadBlob(blob, `${music.title}-${type}.m4a`);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Download audio">
        <DownloadIcon className="h-6 w-6 text-zinc-100" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem
          className="flex cursor-pointer justify-between"
          onSelect={() => {
            void downloadSingleTrack('original');
          }}
        >
          <span>Original</span>
          <DownloadIcon className="h-3.5 w-3.5" />
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {AUDIO_TYPES.map((type) => (
          <DropdownMenuItem
            key={type}
            className="flex cursor-pointer justify-between"
            disabled={!musicMap[type]}
            onSelect={() => {
              void downloadSingleTrack(type);
            }}
          >
            <span>{type.charAt(0).toUpperCase() + type.slice(1)}</span>
            <DownloadIcon className="h-3.5 w-3.5" />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default AudioDropdown;
