import type { AudioSession } from '@/pages/stage/hooks/useAudioSession';
import { AUDIO_TYPES } from '@/pages/stage/constants/instruments';
import type { AudioType } from '@/pages/stage/types/instrument';
import { type RefObject, useEffect, useRef, useState } from 'react';
import Multitrack from 'wavesurfer-multitrack';

type Props = {
  containerRef: RefObject<HTMLDivElement>;
  session?: AudioSession;
  mutedTracks: ReadonlySet<AudioType>;
};

const TRACK_HEIGHT = 80;
const INITIAL_VOLUME = 0.5;

const createVolumes = (volume: number) =>
  Object.fromEntries(AUDIO_TYPES.map((type) => [type, volume])) as Record<AudioType, number>;

export function useMultitrackPlayer({ containerRef, session, mutedTracks }: Props) {
  const [wavesurfer, setWavesurfer] = useState<Multitrack | null>(null);
  const playbackRequest = useRef<symbol | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volumes, setVolumes] = useState(() => createVolumes(INITIAL_VOLUME));

  useEffect(() => {
    if (!session) return;
    const { tracks, resume } = session;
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

    const unsubscribe = multitrack.once('canplay', async () => {
      setWavesurfer(multitrack);

      const request = Symbol('autoplay');
      playbackRequest.current = request;
      try {
        await resume();
        if (request !== playbackRequest.current) return;
        await Promise.all(trackAudios.map((audio) => audio.play()));
        if (request !== playbackRequest.current) return;
        multitrack.play();
        setIsPlaying(true);
      } catch {
        if (request !== playbackRequest.current) return;
        trackAudios.forEach((audio) => audio.pause());
        setIsPlaying(false);
      }
    });

    return () => {
      unsubscribe();
      playbackRequest.current = null;
      multitrack.destroy();
      setWavesurfer(null);
      setIsPlaying(false);
    };
  }, [containerRef, session]);

  useEffect(() => {
    if (!wavesurfer) return;
    AUDIO_TYPES.forEach((type, index) => {
      wavesurfer.setTrackVolume(index, mutedTracks.has(type) ? 0 : volumes[type]);
    });
  }, [wavesurfer, volumes, mutedTracks]);

  const isReady = session !== undefined && wavesurfer !== null;

  const togglePlay = async () => {
    if (!isReady) return;

    const request = Symbol('toggle');
    playbackRequest.current = request;
    if (isPlaying) {
      wavesurfer.pause();
      setIsPlaying(false);
      return;
    }

    setIsPlaying(true);
    try {
      await session.resume();
      if (request === playbackRequest.current) wavesurfer.play();
    } catch {
      if (request === playbackRequest.current) setIsPlaying(false);
    }
  };

  const setTrackVolume = (type: AudioType, volume: number) => {
    setVolumes((prev) => ({ ...prev, [type]: volume }));
  };

  const setMasterVolume = (volume: number) => {
    setVolumes(createVolumes(volume));
  };

  return { isReady, isPlaying, volumes, togglePlay, setTrackVolume, setMasterVolume };
}
