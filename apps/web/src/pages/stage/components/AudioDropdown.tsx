import AudioMergeTooltip from '@/pages/stage/components/AudioMergeTooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/shared/components/ui/dropdown-menu';
import { useToast } from '@/shared/components/ui/use-toast';
import { AUDIO_TYPES } from '@/pages/stage/constants/instruments';
import { useClickAway } from '@/shared/hooks/useOutsideClick';
import { fetchMusicAudioFile } from '@/pages/stage/api/stage';
import type { AudioType, DownloadType } from '@/pages/stage/types/instrument';
import { downloadBlob } from '@/pages/stage/utils/downloadBlob';
import { mergeAudios } from '@/pages/stage/utils/ffmpeg';
import type { Music } from 'api/contract';
import { DownloadIcon } from 'lucide-react';
import { useRef, useState } from 'react';

type Props = {
  music: Music;
  mutedTracks: ReadonlySet<AudioType>;
};
function AudioDropdown({ music, mutedTracks }: Props) {
  const [isMusicDownloading, setIsMusicDownloading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const ref = useClickAway<HTMLDivElement>(() => setMenuOpen(false));
  const messageRef = useRef<HTMLParagraphElement>(null!);
  const { toast } = useToast();

  const musicMap = {
    original: music.musicUrl,
    bass: music.bassUrl,
    drum: music.drumUrl,
    piano: music.pianoUrl,
    vocal: music.vocalUrl,
    guitar: music.guitarUrl,
    other: music.otherUrl
  };

  const downloadMixedTrack = async () => {
    if (!music) return;

    const unmutedMusicUrls = AUDIO_TYPES.filter((type) => !mutedTracks.has(type))
      .map((type) => musicMap[type])
      .filter((url) => url !== null);

    if (!unmutedMusicUrls.length) {
      toast({
        description: 'Please unmute at least one track',
        variant: 'destructive'
      });
      return;
    }
    setIsMusicDownloading(true);

    const audioPromises = unmutedMusicUrls.map((url) => fetchMusicAudioFile(url));
    const setteledReesult = await Promise.allSettled(audioPromises);
    const results: Array<Blob> = [];

    setteledReesult.forEach((result) => {
      if (result.status === 'rejected') {
        console.error(result.reason);
        return;
      }
      results.push(result.value);
    });

    const buffer = await mergeAudios(results, onProgress);
    downloadBlob(new Blob([buffer as BlobPart], { type: 'audio/mp4' }), `${music?.title}.m4a`);

    setIsMusicDownloading(false);
  };

  const downloadSingleTrack = async (type: DownloadType) => {
    const url = musicMap[type];
    if (!url) return;

    const blob = await fetchMusicAudioFile(url);
    downloadBlob(blob, `${music?.title}-${type}.m4a`);
  };

  const onProgress = (progress: number) => {
    messageRef.current.innerText = `${progress.toFixed(0)}%`;
  };

  return (
    <DropdownMenu open={menuOpen}>
      <DropdownMenuTrigger onClick={() => setMenuOpen(true)}>
        <DownloadIcon className="h-6 w-6 text-zinc-100" />
      </DropdownMenuTrigger>
      <DropdownMenuContent ref={ref}>
        <DropdownMenuItem className="flex justify-between">
          <span>Original</span>
          <DownloadIcon className="h-3.5 w-3.5" onClick={() => downloadSingleTrack('original')} />
        </DropdownMenuItem>
        <DropdownMenuItem className="flex justify-between">
          <div className="flex items-center gap-x-1">
            <p>Mixed</p>
            <AudioMergeTooltip />
          </div>
          {isMusicDownloading ? (
            <div className="flex items-center gap-x-1">
              <p ref={messageRef} className="text-xs text-gray-400">
                0%
              </p>
              <span className="animate-bounce">🎸</span>
            </div>
          ) : (
            <DownloadIcon onClick={downloadMixedTrack} className="h-3.5 w-3.5 cursor-pointer" />
          )}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {AUDIO_TYPES.map((type) => (
          <DropdownMenuItem className="flex justify-between" key={type}>
            <span>{type.charAt(0).toUpperCase() + type.slice(1)}</span>
            <DownloadIcon onClick={() => downloadSingleTrack(type)} className="h-3.5 w-3.5 cursor-pointer" />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default AudioDropdown;
