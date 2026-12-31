import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { formatTime } from '@/shared/utils/time';
import type { Music } from 'api/contract';

type Props = {
  musics: Music[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

type PlaybackState = {
  trackId: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
};

const createPlayback = (trackId: string | null): PlaybackState => ({
  trackId,
  isPlaying: trackId !== null,
  currentTime: 0,
  duration: 0
});

const AudioPlayer = ({ musics, selectedId, onSelect }: Props) => {
  const [playback, setPlayback] = useState(() => createPlayback(selectedId));
  const [seekProgress, setSeekProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  if (playback.trackId !== selectedId) {
    setPlayback(createPlayback(selectedId));
  }

  const { isPlaying, currentTime, duration } = playback;
  const setPlaying = (playing: boolean) => setPlayback((prev) => ({ ...prev, isPlaying: playing }));
  const selectedMusic = musics.find((music) => music.id === selectedId);
  const trackId = selectedMusic?.id;
  const progress = duration > 0 ? (currentTime * 100) / duration : 0;

  useEffect(() => {
    const audio = audioRef.current;
    if (trackId === undefined || !audio || !isPlaying) return;

    let cancelled = false;
    audio.play().catch(() => {
      if (!cancelled) setPlayback((prev) => ({ ...prev, isPlaying: false }));
    });

    return () => {
      cancelled = true;
      audio.pause();
    };
  }, [trackId, isPlaying]);

  const syncAudioData = ({ currentTarget }: React.SyntheticEvent<HTMLAudioElement>) => {
    const { duration: trackDuration, currentTime: time } = currentTarget;
    setPlayback((prev) => ({ ...prev, duration: trackDuration, currentTime: time }));
  };

  // play/pause 이벤트는 늦게 도착할 수 있어 이벤트 종류 대신 현재 paused 값을 따른다.
  const syncPlaying = ({ currentTarget }: React.SyntheticEvent<HTMLAudioElement>) => {
    setPlaying(!currentTarget.paused);
  };

  const skipToNextMusic = () => {
    if (musics.length === 0) return;
    const index = musics.findIndex((music) => music.id === selectedId);
    const nextIndex = index === musics.length - 1 ? 0 : index + 1;
    onSelect(musics[nextIndex].id);
    setPlaying(true);
  };

  const skipToPrevMusic = () => {
    if (musics.length === 0) return;
    const index = musics.findIndex((music) => music.id === selectedId);
    const prevIndex = index <= 0 ? musics.length - 1 : index - 1;
    onSelect(musics[prevIndex].id);
    setPlaying(true);
  };

  const toggleMusic = () => {
    if (musics.length === 0) return;
    if (isPlaying) {
      setPlaying(false);
      return;
    }

    if (selectedMusic) {
      setPlaying(true);
    } else {
      onSelect(musics[0].id);
    }
  };

  const seekHover = (event: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
    setSeekProgress((event.nativeEvent.offsetX * 100) / event.currentTarget.offsetWidth);
  };

  const seekMouseLeave = () => {
    setSeekProgress(0);
  };

  return (
    <div className={'relative mt-36 mb-6 min-h-[100px] min-w-[430px]'}>
      {selectedMusic && (
        <audio
          ref={audioRef}
          src={selectedMusic.musicUrl}
          onLoadedData={syncAudioData}
          onTimeUpdate={({ currentTarget }) => {
            const time = currentTarget.currentTime;
            setPlayback((prev) => ({ ...prev, currentTime: time }));
          }}
          onPlay={syncPlaying}
          onPause={syncPlaying}
          onEnded={() => setPlaying(false)}
        />
      )}
      <div className={'relative z-10 h-full'}>
        <section
          className={cn(
            'absolute left-[15px] right-[5px] top-0 z-10 h-24 rounded-t-xl bg-[#fff7f7] py-4 pl-56 pr-4 transition-transform duration-700',
            {
              '-translate-y-24': selectedMusic
            }
          )}
        >
          <div className="flex flex-col gap-y-0.5 pb-2">
            <h2 className={'font-med line-clamp-1 text-sm text-primary-black'}>{selectedMusic?.title}</h2>
            <span className="line-clamp-1 text-xs text-slate-400">{selectedMusic?.artist}</span>
          </div>
          <div className={'flex justify-between pb-1 text-slate-500'}>
            <div className={'text-xs'}>{formatTime(currentTime)}</div>
            <div className={'text-xs'}>{formatTime(duration)}</div>
          </div>
          <div
            onMouseMove={seekHover}
            onMouseLeave={seekMouseLeave}
            className={'group relative h-1 cursor-pointer rounded-md bg-[#ffe8ee] focus-within:ring-2'}
          >
            <input
              type="range"
              aria-label="Seek"
              min={0}
              max={duration}
              step="any"
              value={currentTime}
              disabled={!duration}
              className="absolute inset-0 z-20 h-full w-full cursor-pointer opacity-0"
              onChange={(event) => {
                const audio = audioRef.current;
                if (!audio) return;
                const time = event.currentTarget.valueAsNumber;
                audio.currentTime = time;
                setPlayback((prev) => ({ ...prev, currentTime: time }));
              }}
            />
            <div
              className={'absolute top-0 bottom-0 left-0 z-10 bg-[#3b3d50] opacity-20'}
              style={{ width: `${seekProgress}%` }}
            />
            <div className={'absolute inset-0 bg-[#fd6d94] group-hover:opacity-40'} style={{ width: `${progress}%` }} />
          </div>
        </section>
        <div
          className={'relative z-10 flex h-full items-center justify-end rounded-xl border border-gray-200 bg-white'}
        >
          <div className={'absolute -top-8 left-1 ml-10 h-28 w-28 overflow-hidden rounded-full'}>
            <img
              src={selectedMusic?.albumCover || '/images/vinyl_record.png'}
              alt={'album_cover'}
              className={cn('absolute inset-0 -z-10 h-full w-full animate-spin-slow object-cover', {
                'z-10': !isPlaying
              })}
            />
          </div>
          <div className={'flex items-center gap-x-8 justify-self-end px-10'}>
            <button
              type="button"
              aria-label="Skip Back"
              className={'group flex h-8 w-8 items-center justify-center rounded-md hover:bg-gray-300'}
              onClick={skipToPrevMusic}
            >
              <SkipBack size={24} className={'fill-current text-black group-hover:text-white'} />
            </button>
            {isPlaying ? (
              <button
                type="button"
                aria-label="Pause"
                className={'group flex h-8 w-8 items-center justify-center rounded-md hover:bg-gray-300'}
                onClick={toggleMusic}
              >
                <Pause size={24} className={'fill-current text-black group-hover:text-white'} />
              </button>
            ) : (
              <button
                type="button"
                aria-label="Play"
                className={'group flex h-8 w-8 items-center justify-center rounded-md hover:bg-gray-300'}
                onClick={toggleMusic}
              >
                <Play size={24} className={'fill-current text-black group-hover:text-white'} />
              </button>
            )}
            <button
              type="button"
              aria-label="Skip Forward"
              className={'group flex h-8 w-8 items-center justify-center rounded-md hover:bg-gray-300'}
              onClick={skipToNextMusic}
            >
              <SkipForward
                size={24}
                className={'fill-current text-black transition-[text-color] duration-700 group-hover:text-white'}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AudioPlayer;
