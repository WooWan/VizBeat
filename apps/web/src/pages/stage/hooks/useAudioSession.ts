import { AUDIO_TYPES } from '@/pages/stage/constants/instruments';
import { audioTracksQueryOptions } from '@/pages/stage/queries/queryOptions';
import type { AudioType } from '@/pages/stage/types/instrument';
import { useQuery } from '@tanstack/react-query';
import type { Music } from 'api/contract';
import { useEffect, useState } from 'react';

const FFT_SIZE = 128;

type AudioTrack = {
  readonly audio: HTMLAudioElement;
  readonly analyser: AnalyserNode;
};

export type AudioTracks = Record<AudioType, AudioTrack>;

export type AudioSession = {
  tracks: AudioTracks;
  resume: () => Promise<void>;
};

function createAudioTrack(blob: Blob, context: AudioContext) {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  const source = context.createMediaElementSource(audio);
  const analyser = context.createAnalyser();
  analyser.fftSize = FFT_SIZE;
  source.connect(analyser);
  source.connect(context.destination);

  const dispose = () => {
    audio.pause();
    source.disconnect();
    analyser.disconnect();
    audio.src = '';
    URL.revokeObjectURL(url);
  };

  return { track: { audio, analyser }, dispose };
}

export function useAudioSession(music: Music) {
  const { data: trackBlobs } = useQuery(audioTracksQueryOptions(music));
  const [session, setSession] = useState<AudioSession>();

  useEffect(() => {
    if (!trackBlobs) return;

    const context = new AudioContext();
    const tracks = {} as AudioTracks;
    const cleanups: (() => void)[] = [];

    for (const type of AUDIO_TYPES) {
      const { track, dispose } = createAudioTrack(trackBlobs[type], context);
      tracks[type] = track;
      cleanups.push(dispose);
    }

    const resume = async () => {
      if (context.state === 'suspended') await context.resume();
    };

    setSession({ tracks, resume });

    return () => {
      cleanups.forEach((cleanup) => cleanup());
      void context.close();
      setSession(undefined);
    };
  }, [trackBlobs]);

  return session;
}
