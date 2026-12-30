import type { AudioType } from '@/pages/stage/types/instrument';
import type { MultitrackPlayer } from 'multitrack';
import { useEffect, useMemo } from 'react';

export function useTrackAnalyser(
  player: MultitrackPlayer<AudioType>,
  trackId: AudioType,
  fftSize: number
): AnalyserNode {
  const analyser = useMemo(() => {
    const node = player.context.createAnalyser();
    node.fftSize = fftSize;
    return node;
  }, [player, fftSize]);

  useEffect(() => {
    const outputNode = player.output(trackId);
    // Tap post-gain output without reconnecting to destination
    outputNode.connect(analyser);

    return () => {
      try {
        outputNode.disconnect(analyser);
      } catch {
        // already disconnected
      }
    };
  }, [player, trackId, analyser]);

  return analyser;
}
