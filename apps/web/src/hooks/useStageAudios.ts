import { useEffect, useState } from 'react';

export function useStageAudios(blobs?: Blob[]) {
  const [audios, setAudios] = useState<HTMLAudioElement[]>();

  useEffect(() => {
    if (!blobs) return;

    const urls = blobs.map((blob) => URL.createObjectURL(blob));
    const elements = urls.map((url) => new Audio(url));
    setAudios(elements);

    return () => {
      elements.forEach((audio) => {
        audio.pause();
        audio.src = '';
      });
      urls.forEach((url) => URL.revokeObjectURL(url));
      setAudios(undefined);
    };
  }, [blobs]);

  return audios;
}
