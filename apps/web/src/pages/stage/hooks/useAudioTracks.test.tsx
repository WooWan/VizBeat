import { generateMockMusic } from '@/__test__/mock';
import { playingSources } from '@/__test__/mockMedia';
import { AUDIO_TYPES } from '@/pages/stage/constants/instruments';
import { audioTracksQueryOptions } from '@/pages/stage/queries/queryOptions';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { useAudioTracks } from './useAudioTracks';

it('곡 변경과 언마운트 시 이전 트랙을 멈추고 URL을 해제한다', async () => {
  const client = new QueryClient();
  const first = generateMockMusic();
  const second = generateMockMusic();
  const tracks = {
    vocal: new Blob(),
    drum: new Blob(),
    guitar: new Blob(),
    bass: new Blob(),
    piano: new Blob(),
    other: new Blob()
  };
  client.setQueryData(audioTracksQueryOptions(first).queryKey, tracks);
  client.setQueryData(audioTracksQueryOptions(second).queryKey, { ...tracks });
  const revoke = vi.fn();
  let id = 0;
  class MockURL extends URL {
    static createObjectURL = () => `blob:track-${id++}`;
    static revokeObjectURL = revoke;
  }
  vi.stubGlobal('URL', MockURL);
  try {
    const { result, rerender, unmount } = renderHook(useAudioTracks, {
      initialProps: first,
      wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
    });
    const vocal = result.current?.vocal;
    expect(vocal?.src).toMatch(/^blob:track-/);
    await vocal?.play();
    expect(playingSources()).toHaveLength(1);
    rerender(second);
    expect(playingSources()).toEqual([]);
    expect(revoke).toHaveBeenCalledTimes(AUDIO_TYPES.length);
    expect(result.current?.vocal).not.toBe(vocal);
    unmount();
    expect(revoke).toHaveBeenCalledTimes(AUDIO_TYPES.length * 2);
  } finally {
    vi.unstubAllGlobals();
    client.clear();
  }
});
