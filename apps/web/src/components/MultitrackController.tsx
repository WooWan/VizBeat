import { useEffect, useRef, useState } from 'react';
import MusicPlayToggleButton from './MusicPlayToggleButton';
import { Button } from './ui/button';
import { audioTracks } from '@/constants/music';
import { AudioType } from '@/types/instrument';
import { Volume2Icon, VolumeXIcon } from 'lucide-react';
import { calculateIsSolo } from '@/utils/music';
import { cn } from '@/lib/utils';
import useWavesurfer from '@/hooks/useWavesurfer';
import AudioDropdown from '@/components/AudioDropdown';
import { Slider } from '@/components/ui/slider';
import type { Music } from 'api/contract';

const DEFAULT_VOLUME = 0.5;

const initialVolumes: Record<AudioType, number> = {
  vocal: DEFAULT_VOLUME,
  drum: DEFAULT_VOLUME,
  guitar: DEFAULT_VOLUME,
  bass: DEFAULT_VOLUME,
  piano: DEFAULT_VOLUME,
  other: DEFAULT_VOLUME
};

type Props = {
  music: Music;
  audios?: HTMLAudioElement[];
  muted: Record<AudioType, boolean>;
  onToggleMute: (type: AudioType) => void;
  onMuteAll: () => void;
  onUnmuteAll: () => void;
  onSoloTrack: (type: AudioType) => void;
};

export default function MultitrackController({
  music,
  audios,
  muted,
  onToggleMute,
  onMuteAll,
  onUnmuteAll,
  onSoloTrack
}: Props) {
  const playerRef = useRef<HTMLDivElement>(null!);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volumes, setVolumes] = useState<Record<AudioType, number>>(initialVolumes);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const wavesurfer = useWavesurfer({
    containerRef: playerRef,
    audios,
    onAutoplay: () => setIsPlaying(true)
  });
  const allMuted = Object.values(muted).every(Boolean);

  useEffect(() => {
    if (!wavesurfer) return;
    audioTracks.forEach((track, index) => {
      wavesurfer.setTrackVolume(index, muted[track.type] ? 0 : volumes[track.type]);
    });
  }, [muted, volumes, wavesurfer]);

  const updateMasterVolume = (nextVolumes: number[]) => {
    const volume = nextVolumes[0] / 100;
    setVolumes({
      vocal: volume,
      drum: volume,
      guitar: volume,
      bass: volume,
      piano: volume,
      other: volume
    });
  };

  const pauseAndResumeAll = () => {
    if (!wavesurfer) {
      setIsPlaying((prev) => !prev);
      return;
    }

    if (wavesurfer.isPlaying()) {
      setIsPlaying(false);
      wavesurfer.pause();
    } else {
      setIsPlaying(true);
      wavesurfer.play();
    }
  };

  const updateTrackVolume = (type: AudioType, volume: number) => {
    setVolumes((prev) => ({ ...prev, [type]: volume }));
  };

  return (
    <main>
      <div className="absolute top-4 right-5 z-10 flex items-center gap-x-1.5">
        <Button
          onClick={() => setIsPlayerOpen(!isPlayerOpen)}
          className="border border-slate-300/30 bg-zinc-950 text-base text-zinc-100"
        >
          <span>{isPlayerOpen ? 'Hide Controller' : 'Show Controller'}</span>
        </Button>
        <MusicPlayToggleButton isPlaying={isPlaying} onClick={pauseAndResumeAll} className="relative right-0" />
      </div>
      <div
        className={cn('fixed inset-0 bg-background/50 opacity-30 backdrop-blur-xs', {
          hidden: !isPlayerOpen
        })}
        onClick={() => setIsPlayerOpen(false)}
      />
      <section
        className={cn(
          'fixed inset-x-0 bottom-0 z-50 flex w-full flex-col overflow-y-scroll bg-zinc-900/75 pl-5 pt-5 transition-transform duration-200 ease-in',
          {
            'translate-y-[620px]': !isPlayerOpen
          }
        )}
      >
        <div className="flex gap-x-1.5">
          <div className="flex flex-col gap-y-1 pb-2">
            <h4 className="text-base text-zinc-100">Master</h4>
            <Slider className="w-32" onValueChange={updateMasterVolume} defaultValue={[50]} />
          </div>
          <section className="flex items-end gap-x-3 pb-2 pl-2">
            <button className="text-zinc-100" onClick={allMuted ? onUnmuteAll : onMuteAll}>
              {allMuted ? <VolumeXIcon className="h-6 w-6" /> : <Volume2Icon className="h-6 w-6" />}
            </button>
            <MusicPlayToggleButton isPlaying={isPlaying} onClick={pauseAndResumeAll} className="relative h-6 w-6" />
            <AudioDropdown music={music} muted={muted} />
          </section>
        </div>
        <section className="flex gap-x-4">
          <ul className="flex h-full flex-col">
            {audioTracks.map((audio) => {
              const isMuted = muted[audio.type];
              const volume = volumes[audio.type];
              const isSolo = calculateIsSolo(audio.type, muted);
              return (
                <li className="flex h-[82px] flex-col justify-center" key={audio.type}>
                  <div className="flex items-center justify-between gap-x-1.5 pb-1">
                    <p className="text-sm text-zinc-100">{audio.type.charAt(0).toUpperCase() + audio.type.slice(1)}</p>
                    <div className="flex items-center gap-x-2">
                      <button className="rounded-sm bg-gray-500 px-1" onClick={() => onSoloTrack(audio.type)}>
                        <span
                          className={cn('text-sm text-zinc-100', {
                            'text-yellow-400': isSolo
                          })}
                        >
                          S
                        </span>
                      </button>
                      <button
                        aria-label={`${isMuted ? 'Unmute' : 'Mute'} ${audio.type}`}
                        className="text-zinc-200"
                        onClick={() => onToggleMute(audio.type)}
                      >
                        {isMuted ? <VolumeXIcon className="h-5 w-5" /> : <Volume2Icon className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                  <Slider
                    className="w-32"
                    onValueChange={(v) => updateTrackVolume(audio.type, v[0] / 100)}
                    value={[volume * 100]}
                  />
                </li>
              );
            })}
          </ul>
          <div className="w-full pt-2.5" ref={playerRef} />
        </section>
      </section>
    </main>
  );
}
