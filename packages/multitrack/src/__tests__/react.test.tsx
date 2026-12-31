// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { createMultitrack } from '../create-multitrack';
import { useMultitrack } from '../react';
import { createMemoryTrackSource } from '../sources/memory';
import { createMockAudioBuffer, MockAudioContext } from './mock-audio';

afterEach(cleanup);

function makePlayer() {
  const ctx = new MockAudioContext();
  return createMultitrack({
    audioContext: ctx as unknown as AudioContext,
    tracks: {
      vocal: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(4) }), volume: 0.8 },
      drum: { src: createMemoryTrackSource({ buffer: createMockAudioBuffer(4) }), volume: 0.5 }
    }
  });
}

describe('useMultitrack', () => {
  it('skips re-renders for equal derived selections and updates on relevant changes', () => {
    const player = makePlayer();
    let renders = 0;

    function MixSummary() {
      renders++;
      const summary = useMultitrack(player, (s) => ({
        volume: s.tracks.vocal.volume,
        audible: s.tracks.vocal.audible
      }));
      return <div data-testid="summary">{`${summary.volume}:${summary.audible}`}</div>;
    }

    render(<MixSummary />);
    expect(screen.getByTestId('summary').textContent).toBe('0.8:true');
    const afterMount = renders;

    act(() => {
      player.setTrack('drum', { volume: 0.1 });
    });
    expect(renders).toBe(afterMount);

    act(() => {
      player.setTrack('drum', { solo: true });
    });
    expect(screen.getByTestId('summary').textContent).toBe('0.8:false');

    player.destroy();
  });
});
