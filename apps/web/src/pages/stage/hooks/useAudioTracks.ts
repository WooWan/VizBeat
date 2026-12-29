import { AUDIO_TYPES } from '@/pages/stage/constants/instruments';
import { audioTracksQueryOptions } from '@/pages/stage/queries/queryOptions';
import type { AudioType } from '@/pages/stage/types/instrument';
import { useQuery } from '@tanstack/react-query';
import type { Music } from 'api/contract';
import { useEffect, useState } from 'react';

export function useAudioTracks(music: Music) {
  const { data: trackBlobs } = useQuery(audioTracksQueryOptions(music));
  const [audios, setAudios] = useState<Record<AudioType, HTMLAudioElement>>();

  useEffect(() => {
    if (!trackBlobs) return;

    const urls: string[] = [];
    const elements = {} as Record<AudioType, HTMLAudioElement>;

    for (const type of AUDIO_TYPES) {
      const url = URL.createObjectURL(trackBlobs[type]);
      urls.push(url);
      elements[type] = new Audio(url);
    }

    setAudios(elements);

    return () => {
      Object.values(elements).forEach((audio) => {
        audio.pause();
        audio.src = '';
      });
      urls.forEach((url) => URL.revokeObjectURL(url));
      setAudios(undefined);
    };
  }, [trackBlobs]);

  return audios;
}
