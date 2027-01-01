import { AUDIO_TYPES } from '@/pages/stage/constants/instruments';
import { audioTracksQueryOptions } from '@/pages/stage/queries/queryOptions';
import type { AudioType } from '@/pages/stage/types/instrument';
import { useQuery } from '@tanstack/react-query';
import type { Music } from 'api/contract';
import { useEffect, useState } from 'react';

const FFT_SIZE = 128;

export type AudioTrack = {
  audio: HTMLAudioElement;
  readonly fftSize: number;
  readonly analyser: AnalyserNode | null;
};

export type AudioTracks = Record<AudioType, AudioTrack>;

function createAudioTrack(blob: Blob, type: AudioType) {
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  let source: MediaElementAudioSourceNode | null = null;
  let analyser: AnalyserNode | null = null;
  let context: AudioContext | null = null;

  const connect = () => {
    if (!context) {
      context = new AudioContext();
      source = context.createMediaElementSource(audio);
      analyser = context.createAnalyser();
      analyser.fftSize = track.fftSize;
      source.connect(analyser);
      source.connect(context.destination);
    }
    if (context.state === 'suspended') void context.resume();
  };

  if (type !== 'other') audio.addEventListener('play', connect);

  const track: AudioTrack = {
    audio,
    fftSize: FFT_SIZE,
    get analyser() {
      return analyser;
    }
  };

  const dispose = () => {
    audio.removeEventListener('play', connect);
    audio.pause();
    source?.disconnect();
    analyser?.disconnect();
    void context?.close();
    audio.src = '';
    URL.revokeObjectURL(url);
  };

  return { track, dispose };
}

export function useAudioTracks(music: Music) {
  const { data: trackBlobs } = useQuery(audioTracksQueryOptions(music));
  const [tracks, setTracks] = useState<AudioTracks>();

  useEffect(() => {
    if (!trackBlobs) return;

    const elements = {} as AudioTracks;
    const cleanups: (() => void)[] = [];

    for (const type of AUDIO_TYPES) {
      const { track, dispose } = createAudioTrack(trackBlobs[type], type);
      elements[type] = track;
      cleanups.push(dispose);
    }

    setTracks(elements);

    return () => {
      cleanups.forEach((cleanup) => cleanup());
      setTracks(undefined);
    };
  }, [trackBlobs]);

  return tracks;
}
