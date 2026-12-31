import { fetchMusicAudioFile } from '@/pages/stage/api/stage';
import type { DownloadType } from '@/pages/stage/types/instrument';
import { downloadBlob } from '@/pages/stage/utils/downloadBlob';
import { mutationOptions } from '@tanstack/react-query';

type DownloadTrackVariables = {
  type: DownloadType;
  url: string;
  title: string;
};

export const downloadTrackMutationOptions = () =>
  mutationOptions({
    mutationFn: async ({ type, url, title }: DownloadTrackVariables) => {
      const blob = await fetchMusicAudioFile(url);
      downloadBlob(blob, `${title}-${type}.m4a`);
    }
  });
