import { AUDIO_TYPES } from '@/pages/stage/constants/instruments';
import { audioTracksQueryOptions } from '@/pages/stage/queries/queryOptions';
import type { AudioType } from '@/pages/stage/types/instrument';
import { useQuery } from '@tanstack/react-query';
import type { Music } from 'api/contract';
import { useLayoutEffect, useMemo } from 'react';

export function useAudioTracks(music: Music) {
  const { data: trackBlobs } = useQuery(audioTracksQueryOptions(music));
  const audios = useMemo(() => {
    if (!trackBlobs) return;
    const elements = {} as Record<AudioType, HTMLAudioElement>;
    for (const type of AUDIO_TYPES) elements[type] = new Audio();
    return elements;
  }, [trackBlobs]);

  useLayoutEffect(() => {
    if (!trackBlobs || !audios) return;

    const urls = AUDIO_TYPES.map((type) => {
      const url = URL.createObjectURL(trackBlobs[type]);
      audios[type].src = url;
      return url;
    });

    return () => {
      Object.values(audios).forEach((audio) => {
        audio.pause();
        audio.removeAttribute('src');
      });
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [trackBlobs, audios]);

  return audios;
}
