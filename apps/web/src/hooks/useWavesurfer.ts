import { audioTracks } from '@/constants/music';
import type { AudioType } from '@/types/instrument';
import { type RefObject, useEffect, useState } from 'react';
import Multitrack from 'wavesurfer-multitrack';

type Props = {
  containerRef: RefObject<HTMLDivElement>;
  audios?: Record<AudioType, HTMLAudioElement>;
  mutedTracks: ReadonlySet<AudioType>;
};

const TRACK_HEIGHT = 80;
const INITIAL_VOLUME = 0.5;

const createVolumes = (volume: number): Record<AudioType, number> => ({
  vocal: volume,
  drum: volume,
  guitar: volume,
  bass: volume,
  piano: volume,
  other: volume
});

function useWavesurfer({ containerRef, audios, mutedTracks }: Props) {
  const [wavesurfer, setWavesurfer] = useState<Multitrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volumes, setVolumes] = useState(() => createVolumes(INITIAL_VOLUME));

  useEffect(() => {
    if (!audios) return;
    const trackAudios = audioTracks.map((track) => audios[track.type]);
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
  }, [containerRef, audios]);

  useEffect(() => {
    if (!wavesurfer) return;
    audioTracks.forEach((track, index) => {
      wavesurfer.setTrackVolume(index, mutedTracks.has(track.type) ? 0 : volumes[track.type]);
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

export default useWavesurfer;
