import { audioTracks } from '@/constants/music';
import { audioTracksQueryOptions } from '@/queries/stage/queryOptions';
import type { AudioType } from '@/types/instrument';
import { useQuery } from '@tanstack/react-query';
import type { Music } from 'api/contract';
import { useEffect, useState } from 'react';

export function useStageAudios(music: Music) {
  const { data: trackBlobs } = useQuery(audioTracksQueryOptions(music));
  const [audios, setAudios] = useState<Record<AudioType, HTMLAudioElement>>();

  useEffect(() => {
    if (!trackBlobs) return;

    const urls: string[] = [];
    const elements = {} as Record<AudioType, HTMLAudioElement>;

    for (const { type } of audioTracks) {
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
