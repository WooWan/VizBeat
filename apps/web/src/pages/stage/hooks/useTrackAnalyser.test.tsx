import { useTrackAnalyser } from '@/pages/stage/hooks/useTrackAnalyser';
import type { AudioType } from '@/pages/stage/types/instrument';
import { renderHook } from '@testing-library/react';
import type { MultitrackPlayer } from 'multitrack';

describe('useTrackAnalyser', () => {
  it('트랙 output에 AnalyserNode를 연결하고 언마운트 시 해제한다', () => {
    const analyserNode = { fftSize: 2048 } as AnalyserNode;
    const outputNode = {
      connect: vi.fn(),
      disconnect: vi.fn()
    };
    const createAnalyser = vi.fn(() => analyserNode);
    const output = vi.fn(() => outputNode);

    const player = {
      context: { createAnalyser },
      output
    } as unknown as MultitrackPlayer<AudioType>;

    const { result, unmount } = renderHook(() => useTrackAnalyser(player, 'guitar', 128));

    expect(createAnalyser).toHaveBeenCalledTimes(1);
    expect(result.current).toBe(analyserNode);
    expect(result.current.fftSize).toBe(128);
    expect(output).toHaveBeenCalledWith('guitar');
    expect(outputNode.connect).toHaveBeenCalledWith(analyserNode);

    unmount();

    expect(outputNode.disconnect).toHaveBeenCalledWith(analyserNode);
  });
});
