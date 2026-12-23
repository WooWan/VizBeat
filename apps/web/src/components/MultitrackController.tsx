import AudioDropdown from '@/components/AudioDropdown';
import MultitrackTimeline from '@/components/MultitrackTimeline';
import MusicPlayToggleButton from '@/components/MusicPlayToggleButton';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { audioTracks } from '@/constants/music';
import { cn } from '@/lib/utils';
import { AudioType } from '@/types/instrument';
import type { Music } from 'api/contract';
import { Volume2Icon, VolumeXIcon } from 'lucide-react';
import type { MultitrackPlayer } from 'multitrack';
import { shallowEqual, useMultitrack } from 'multitrack/react';
import { useState } from 'react';

type Props = {
  player: MultitrackPlayer<AudioType>;
  music: Music;
};

export default function MultitrackController({ player, music }: Props) {
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);

  const { playing, masterVolume, masterMuted, tracks } = useMultitrack(
    player,
    (snapshot) => ({
      playing: snapshot.playing,
      masterVolume: snapshot.volume,
      masterMuted: snapshot.muted,
      tracks: snapshot.tracks
    }),
    shallowEqual
  );

  const pauseAndResumeAll = () => {
    if (playing) {
      player.pause();
    } else {
      void player.play().catch(() => {});
    }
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
        <MusicPlayToggleButton isPlaying={playing} onClick={pauseAndResumeAll} className="relative right-0" />
      </div>
      <div
        className={cn('fixed inset-0 bg-background/50 opacity-30 backdrop-blur-xs', {
          hidden: !isPlayerOpen
        })}
        onClick={() => setIsPlayerOpen(false)}
      />
      <section
        className={cn(
          'fixed inset-x-0 bottom-0 z-50 flex w-full flex-col overflow-y-scroll bg-zinc-900/75 pt-5 pb-4 pl-5 transition-transform duration-200 ease-in',
          {
            'translate-y-[620px]': !isPlayerOpen
          }
        )}
      >
        <div className="flex gap-x-1.5">
          <div className="flex flex-col gap-y-1 pb-2">
            <h4 className="text-base text-zinc-100">Master</h4>
            <Slider
              className="w-32"
              onValueChange={(volumes) => player.setVolume(volumes[0] / 100)}
              value={[masterVolume * 100]}
            />
          </div>
          <section className="flex items-end gap-x-3 pb-2 pl-2">
            <button
              className="text-zinc-100"
              aria-label={masterMuted ? 'Unmute master' : 'Mute master'}
              onClick={() => player.setMuted(!masterMuted)}
            >
              {masterMuted ? <VolumeXIcon className="h-6 w-6" /> : <Volume2Icon className="h-6 w-6" />}
            </button>
            <MusicPlayToggleButton isPlaying={playing} onClick={pauseAndResumeAll} className="relative h-6 w-6" />
            <AudioDropdown music={music} player={player} />
          </section>
        </div>
        <section className="flex items-end gap-x-4">
          <ul className="flex h-full flex-col">
            {audioTracks.map((audio) => {
              const track = tracks[audio.type];
              return (
                <li className="flex h-[82px] flex-col justify-center" key={audio.type}>
                  <div className="flex items-center justify-between gap-x-1.5 pb-1">
                    <p
                      className={cn('text-sm text-zinc-100', {
                        'text-zinc-500': !track.audible
                      })}
                    >
                      {audio.type.charAt(0).toUpperCase() + audio.type.slice(1)}
                    </p>
                    <div className="flex items-center gap-x-2">
                      <button
                        className="rounded-sm bg-gray-500 px-1"
                        aria-label={`Solo ${audio.type}`}
                        aria-pressed={track.solo}
                        onClick={() => player.setTrack(audio.type, { solo: !track.solo })}
                      >
                        <span
                          className={cn('text-sm text-zinc-100', {
                            'text-yellow-400': track.solo
                          })}
                        >
                          S
                        </span>
                      </button>
                      <button
                        className="text-zinc-200"
                        aria-label={track.muted ? `Unmute ${audio.type}` : `Mute ${audio.type}`}
                        onClick={() => player.setTrack(audio.type, { muted: !track.muted })}
                      >
                        {track.muted ? <VolumeXIcon className="h-5 w-5" /> : <Volume2Icon className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>
                  <Slider
                    className="w-32"
                    onValueChange={(v) => player.setTrack(audio.type, { volume: v[0] / 100 })}
                    value={[track.volume * 100]}
                  />
                </li>
              );
            })}
          </ul>
          <MultitrackTimeline player={player} />
        </section>
      </section>
    </main>
  );
}
