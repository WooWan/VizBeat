import { type RefObject, useEffect, useState } from 'react';
import Multitrack from 'wavesurfer-multitrack';

type Props = {
  containerRef: RefObject<HTMLDivElement>;
  audios?: HTMLAudioElement[];
};

const TRACK_HEIGHT = 80;

function useWavesurfer({ containerRef, audios }: Props) {
  const [wavesurfer, setWavesurfer] = useState<Multitrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!audios) return;
    const multitrack = Multitrack.create(
      audios.map((audio, index) => ({
        id: index,
        volume: 0.5,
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

      const played = await Promise.all(audios.map((audio) => audio.play())).then(
        () => true,
        () => false
      );
      if (cancelled) return;
      if (!played) {
        audios.forEach((audio) => audio.pause());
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

  const togglePlay = () => {
    if (isPlaying) {
      wavesurfer?.pause();
      setIsPlaying(false);
    } else {
      wavesurfer?.play();
      setIsPlaying(true);
    }
  };

  return { wavesurfer, isPlaying, togglePlay };
}

export default useWavesurfer;
