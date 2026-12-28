import { useStageStore } from '@/store/stage';
import React, { useEffect, useEffectEvent, useRef, useState } from 'react';
import MusicPlayToggleButton from './MusicPlayToggleButton';
import { Button } from './ui/button';
import { audioTracks } from '@/constants/music';
import { AudioTrack, AudioType } from '@/types/instrument';
import { Volume2Icon, VolumeXIcon } from 'lucide-react';
import { calculateIsSolo } from '@/utils/music';
import { cn } from '@/lib/utils';
import useWavesurfer from '@/hooks/useWavesurfer';
import { useQuery } from '@tanstack/react-query';
import { musicQueryOptions } from '@/queries/stage/queryOptions';
import { useParams } from '@tanstack/react-router';
import AudioDropdown from '@/components/AudioDropdown';
import { Slider } from '@/components/ui/slider';

type Props = {
  audios?: HTMLAudioElement[];
};

export default function MultitrackController({ audios }: Props) {
  const { slug } = useParams({ from: '/stage/$slug' });
  const { data: music } = useQuery(musicQueryOptions(slug));
  const playerRef = useRef<HTMLDivElement>(null!);
  const audioStates = useStageStore((state) => state.audioTracks);
  const api = useStageStore((state) => state.api);
  const wavesurfer = useWavesurfer({
    containerRef: playerRef,
    audios
  });
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const allMuted = Object.values(audioStates).every((audio) => audio.isMuted);

  const syncTrackVolumes = useEffectEvent(() => {
    if (!wavesurfer) return;
    for (const instrument of audioTracks) muteToggle(instrument);
  });

  useEffect(() => {
    syncTrackVolumes();
  }, [audioStates, wavesurfer]);

  const updateMasterVolume = (volumes: number[]) => {
    const volume = volumes[0] / 100;
    audioTracks.forEach((audio, index) => {
      api.updateVolume(audio.type, volume);
      wavesurfer.setTrackVolume(index, volume);
    });
  };

  const pauseAndResumeAll = () => {
    if (wavesurfer?.isPlaying()) {
      api.setPlaying(false);
      wavesurfer.pause();
    } else {
      api.setPlaying(true);
      wavesurfer?.play();
    }
  };

  const muteAll = () => {
    audioTracks.forEach((audio, index) => {
      api.muteAudio(audio.type);
      wavesurfer.setTrackVolume(index, 0);
    });
  };

  const unmuteAll = () => {
    audioTracks.forEach((audio, index) => {
      api.unMuteAudio(audio.type);
      wavesurfer.setTrackVolume(index, audioStates[audio.type].volume);
    });
  };

  const updateTrackVolume = (type: AudioType, volume: number) => {
    const audioIndex = audioTracks.findIndex((audio) => audio.type === type);
    api.updateVolume(type, volume);
    wavesurfer.setTrackVolume(audioIndex, volume);
  };

  const muteToggle = (track: AudioTrack) => {
    const isMuted = audioStates[track.type].isMuted;
    const instrumentIndex = audioTracks.findIndex((audio) => audio.type === track.type);
    const instrument = audioStates[track.type];
    wavesurfer.setTrackVolume(instrumentIndex, isMuted ? 0 : instrument.volume);
  };

  const soloTrack = (type: string) => {
    audioTracks.forEach((audio, index) => {
      if (audio.type === type) {
        api.unMuteAudio(audio.type);
        wavesurfer.setTrackVolume(index, audioStates[audio.type].volume);
      } else {
        api.muteAudio(audio.type);
        wavesurfer.setTrackVolume(index, 0);
      }
    });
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
        <MusicPlayToggleButton onClick={pauseAndResumeAll} className="relative right-0" />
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
            <button className="text-zinc-100" onClick={allMuted ? unmuteAll : muteAll}>
              {allMuted ? <VolumeXIcon className="h-6 w-6" /> : <Volume2Icon className="h-6 w-6" />}
            </button>
            <MusicPlayToggleButton onClick={pauseAndResumeAll} className="relative h-6 w-6" />
            {music && <AudioDropdown music={music} />}
          </section>
        </div>
        <section className="flex gap-x-4">
          <ul className="flex h-full flex-col">
            {audioTracks.map((audio) => {
              const { isMuted, volume } = audioStates[audio.type];
              const isSolo = calculateIsSolo(audio.type, audioStates);
              return (
                <li className="flex h-[82px] flex-col justify-center" key={audio.type}>
                  <div className="flex items-center justify-between gap-x-1.5 pb-1">
                    <p className="text-sm text-zinc-100">{audio.type.charAt(0).toUpperCase() + audio.type.slice(1)}</p>
                    <div className="flex items-center gap-x-2">
                      <button className="rounded-sm bg-gray-500 px-1" onClick={() => soloTrack(audio.type)}>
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
                        onClick={() => (isMuted ? api.unMuteAudio(audio.type) : api.muteAudio(audio.type))}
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
