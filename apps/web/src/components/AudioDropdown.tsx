import AudioMergeTooltip from '@/components/AudioMergeTooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { audioTracks } from '@/constants/music';
import { useMusicStore } from '@/store/music';
import { AudioTracks } from '@/store/types';
import { DownloadType } from '@/types/instrument';
import { fetchAndStoreMusic } from '@/utils/fetchMusicIdb';
import { mergeAudios } from '@/utils/ffmpeg';
import type { Music } from 'api/contract';
import saveAs from 'file-saver';
import { DownloadIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

type Props = {
  music: Music;
};
function AudioDropdown({ music }: Props) {
  const [isMusicDownloading, setIsMusicDownloading] = useState(false);
  const messageRef = useRef<HTMLParagraphElement>(null);
  const audioStates = useMusicStore((state) => state.audioTracks);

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

    const unmutedMusicMap = Object.entries(musicMap)
      .slice(1)
      .filter(([track]) => !audioStates[track as keyof AudioTracks].isMuted)
      .map(([, url]) => url);

    if (!unmutedMusicMap.length) {
      toast.error('Please unmute at least one track');
      return;
    }
    setIsMusicDownloading(true);

    const audioPromises = unmutedMusicMap.map((url) => fetchAndStoreMusic(url));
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
    saveAs(new Blob([buffer as BlobPart], { type: 'audio/mp3' }), `${music?.title}.mp3`);

    setIsMusicDownloading(false);
  };

  const downloadSingleTrack = async (type: DownloadType) => {
    const url = musicMap[type];
    if (!url) return;

    const blob = await fetchAndStoreMusic(url);
    saveAs(blob, `${music?.title}-${type}.mp3`);
  };

  const onProgress = (progress: number) => {
    if (messageRef.current) {
      messageRef.current.innerText = `${progress.toFixed(0)}%`;
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <DownloadIcon className="h-6 w-6 text-zinc-100" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem
          closeOnClick={false}
          className="flex cursor-pointer justify-between"
          onClick={() => void downloadSingleTrack('original')}
        >
          <span>Original</span>
          <DownloadIcon className="h-3.5 w-3.5" />
        </DropdownMenuItem>
        <DropdownMenuItem
          closeOnClick={false}
          className="flex cursor-pointer justify-between"
          onClick={() => {
            if (!isMusicDownloading) void downloadMixedTrack();
          }}
        >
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
            <DownloadIcon className="h-3.5 w-3.5" />
          )}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {audioTracks.map((audio) => {
          const title = audio.type;
          return (
            <DropdownMenuItem
              closeOnClick={false}
              className="flex cursor-pointer justify-between"
              key={title}
              onClick={() => void downloadSingleTrack(title)}
            >
              <span>{title.charAt(0).toUpperCase() + title.slice(1)}</span>
              <DownloadIcon className="h-3.5 w-3.5" />
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default AudioDropdown;
