import type { AudioSession } from '@/pages/stage/hooks/useAudioSession';
import { useRef, useState } from 'react';
import MusicPlayToggleButton from './MusicPlayToggleButton';
import { Button } from '@/shared/components/ui/button';
import { AUDIO_TYPES } from '@/pages/stage/constants/instruments';
import type { AudioType } from '@/pages/stage/types/instrument';
import { Volume2Icon, VolumeXIcon } from 'lucide-react';
import { calculateIsSolo, toggleMutedTrack } from '@/pages/stage/utils/music';
import { cn } from '@/shared/lib/utils';
import { useMultitrackPlayer } from '@/pages/stage/hooks/useMultitrackPlayer';
import AudioDropdown from '@/pages/stage/components/AudioDropdown';
import { Slider } from '@/shared/components/ui/slider';
import type { Music } from 'api/contract';

type Props = {
  music: Music;
  session?: AudioSession;
  mutedTracks: ReadonlySet<AudioType>;
  onMutedTracksChange: (mutedTracks: ReadonlySet<AudioType>) => void;
};

export default function MultitrackController({ music, session, mutedTracks, onMutedTracksChange }: Props) {
  const playerRef = useRef<HTMLDivElement>(null!);
  const { isReady, isPlaying, volumes, togglePlay, setTrackVolume, setMasterVolume } = useMultitrackPlayer({
    containerRef: playerRef,
    session,
    mutedTracks
  });
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const allMuted = mutedTracks.size === AUDIO_TYPES.length;

  const toggleMute = (type: AudioType) => onMutedTracksChange(toggleMutedTrack(mutedTracks, type));
  const muteAll = () => onMutedTracksChange(new Set(AUDIO_TYPES));
  const unmuteAll = () => onMutedTracksChange(new Set());
  const soloTrack = (type: AudioType) => onMutedTracksChange(new Set(AUDIO_TYPES.filter((track) => track !== type)));

  return (
    <main>
      <div className="absolute top-4 right-5 z-10 flex items-center gap-x-1.5">
        <Button
          onClick={() => setIsPlayerOpen(!isPlayerOpen)}
          className="border border-slate-300/30 bg-zinc-950 text-base text-zinc-100"
        >
          <span>{isPlayerOpen ? 'Hide Controller' : 'Show Controller'}</span>
        </Button>
        <MusicPlayToggleButton
          disabled={!isReady}
          isPlaying={isPlaying}
          onClick={togglePlay}
          className="relative right-0"
        />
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
            <Slider className="w-32" onValueChange={(v) => setMasterVolume(v[0] / 100)} defaultValue={[50]} />
          </div>
          <section className="flex items-end gap-x-3 pb-2 pl-2">
            <button className="text-zinc-100" onClick={allMuted ? unmuteAll : muteAll}>
              {allMuted ? <VolumeXIcon className="h-6 w-6" /> : <Volume2Icon className="h-6 w-6" />}
            </button>
            <MusicPlayToggleButton
              disabled={!isReady}
              isPlaying={isPlaying}
              onClick={togglePlay}
              className="relative h-6 w-6"
            />
            <AudioDropdown music={music} />
          </section>
        </div>
        <section className="flex gap-x-4">
          <ul className="flex h-full flex-col">
            {AUDIO_TYPES.map((type) => {
              const isMuted = mutedTracks.has(type);
              const volume = volumes[type];
              const isSolo = calculateIsSolo(type, mutedTracks);
              return (
                <li className="flex h-[82px] flex-col justify-center" key={type}>
                  <div className="flex items-center justify-between gap-x-1.5 pb-1">
                    <p className="text-sm text-zinc-100">{type.charAt(0).toUpperCase() + type.slice(1)}</p>
                    <div className="flex items-center gap-x-2">
                      <button className="rounded-sm bg-gray-500 px-1" onClick={() => soloTrack(type)}>
                        <span
                          className={cn('text-sm text-zinc-100', {
                            'text-yellow-400': isSolo
                          })}
                        >
                          S
                        </span>
                      </button>
                      <button
                        aria-label={`${isMuted ? 'Unmute' : 'Mute'} ${type}`}
                        className="text-zinc-200"
                        onClick={() => toggleMute(type)}
                      >
                        {isMuted ? <VolumeXIcon className="h-5 w-5" /> : <Volume2Icon className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                  <Slider
                    className="w-32"
                    onValueChange={(v) => setTrackVolume(type, v[0] / 100)}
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
