import AudioMergeTooltip from '@/components/AudioMergeTooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/components/ui/use-toast';
import { audioTracks } from '@/constants/music';
import { useClickAway } from '@/hooks/useOutsideClick';
import { AudioType, DownloadType } from '@/types/instrument';
import { downloadBlob } from '@/utils/downloadBlob';
import { fetchAndStoreMusic } from '@/utils/fetchMusicIdb';
import { mergeAudios } from '@/utils/ffmpeg';
import type { Music } from 'api/contract';
import { DownloadIcon } from 'lucide-react';
import type { MultitrackPlayer } from 'multitrack';
import { useRef, useState } from 'react';

type Props = {
  music: Music;
  player: MultitrackPlayer<AudioType>;
};

function AudioDropdown({ music, player }: Props) {
  const [isMusicDownloading, setIsMusicDownloading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const ref = useClickAway<HTMLDivElement>(() => setMenuOpen(false));
  const messageRef = useRef<HTMLParagraphElement>(null!);
  const { toast } = useToast();

  const musicMap: Record<DownloadType, string | null | undefined> = {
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

    const { tracks } = player.getSnapshot();
    const audibleUrls = audioTracks
      .filter((audio) => tracks[audio.type].audible)
      .map((audio) => musicMap[audio.type])
      .filter((url): url is string => Boolean(url));

    if (!audibleUrls.length) {
      toast({
        description: 'Please unmute at least one track',
        variant: 'destructive'
      });
      return;
    }
    setIsMusicDownloading(true);

    const audioPromises = audibleUrls.map((url) => fetchAndStoreMusic(url));
    const settledResults = await Promise.allSettled(audioPromises);
    const results: Array<Blob> = [];

    settledResults.forEach((result) => {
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

    const blob = await fetchAndStoreMusic(url);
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
        {audioTracks.map((audio) => {
          const title = audio.type;
          return (
            <DropdownMenuItem className="flex justify-between" key={title}>
              <span>{title.charAt(0).toUpperCase() + title.slice(1)}</span>
              <DownloadIcon onClick={() => downloadSingleTrack(title)} className="h-3.5 w-3.5 cursor-pointer" />
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default AudioDropdown;
