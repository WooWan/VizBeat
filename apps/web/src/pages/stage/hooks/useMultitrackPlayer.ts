import type { AudioTracks } from '@/pages/stage/hooks/useAudioTracks';
import { AUDIO_TYPES } from '@/pages/stage/constants/instruments';
import type { AudioType } from '@/pages/stage/types/instrument';
import { type RefObject, useEffect, useState } from 'react';
import Multitrack from 'wavesurfer-multitrack';

type Props = {
  containerRef: RefObject<HTMLDivElement>;
  tracks?: AudioTracks;
  mutedTracks: ReadonlySet<AudioType>;
};

const TRACK_HEIGHT = 80;
const INITIAL_VOLUME = 0.5;

const createVolumes = (volume: number) =>
  Object.fromEntries(AUDIO_TYPES.map((type) => [type, volume])) as Record<AudioType, number>;

export function useMultitrackPlayer({ containerRef, tracks, mutedTracks }: Props) {
  const [wavesurfer, setWavesurfer] = useState<Multitrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volumes, setVolumes] = useState(() => createVolumes(INITIAL_VOLUME));

  useEffect(() => {
    if (!tracks) return;
    const trackAudios = AUDIO_TYPES.map((type) => tracks[type].audio);
    const multitrack = Multitrack.create(
      trackAudios.map((audio, index) => ({
        id: index,
        volume: INITIAL_VOLUME,
        startPosition: 0,
        options: {
          media: audio,
          height: TRACK_HEIGHT,
          waveColor: 'hsl(46, 87%, 49%)',
          progressColor: 'hsl(46, 87%, 20%)'
        }
      })),
      {
        container: containerRef.current, // required!
        minPxPerSec: 5, // zoom level
        rightButtonDrag: true, // drag tracks with the right mouse button
        cursorWidth: 2,
        cursorColor: '#D72F21', // 진행 바 색상
        trackBorderColor: 'black',
        envelopeOptions: {
          lineWidth: '0',
          dragPointSize: 0
        }
      }
    );

    let cancelled = false;

    multitrack.once('canplay', async () => {
      if (cancelled) return;
      setWavesurfer(multitrack);

      const played = await Promise.all(trackAudios.map((audio) => audio.play())).then(
        () => true,
        () => false
      );
      if (cancelled) return;
      if (!played) {
        trackAudios.forEach((audio) => audio.pause());
        return;
      }
      setIsPlaying(true);
      multitrack.play();
    });

    return () => {
      cancelled = true;
      multitrack.destroy();
      setWavesurfer(null);
      setIsPlaying(false);
    };
  }, [containerRef, tracks]);

  useEffect(() => {
    if (!wavesurfer) return;
    AUDIO_TYPES.forEach((type, index) => {
      wavesurfer.setTrackVolume(index, mutedTracks.has(type) ? 0 : volumes[type]);
    });
  }, [wavesurfer, volumes, mutedTracks]);

  const togglePlay = () => {
    if (isPlaying) {
      wavesurfer?.pause();
      setIsPlaying(false);
    } else {
      wavesurfer?.play();
      setIsPlaying(true);
    }
  };

  const setTrackVolume = (type: AudioType, volume: number) => {
    setVolumes((prev) => ({ ...prev, [type]: volume }));
  };

  const setMasterVolume = (volume: number) => {
    setVolumes(createVolumes(volume));
  };

  return { isPlaying, volumes, togglePlay, setTrackVolume, setMasterVolume };
}
