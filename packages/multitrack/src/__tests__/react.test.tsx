import { act, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createMultitrack } from '../create-multitrack';
import { shallowEqual, useMultitrack } from '../react';
import { createMemoryTrackSource } from '../sources/memory';
import { createMockAudioBuffer, MockAudioContext } from './mock-audio';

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
  it('subscribes to primitive slices and avoids re-rendering on unrelated updates', () => {
    const player = makePlayer();
    let renders = 0;

    function StatusView() {
      renders++;
      const playing = useMultitrack(player, (s) => s.playing);
      return <div data-testid="playing">{playing ? 'yes' : 'no'}</div>;
    }

    render(<StatusView />);
    expect(screen.getByTestId('playing').textContent).toBe('no');
    const initialRenders = renders;

    // Unrelated update (drum volume) should NOT re-render StatusView
    act(() => {
      player.setTrack('drum', { volume: 0.2 });
    });
    expect(renders).toBe(initialRenders);

    player.destroy();
  });

  it('memoizes derived object selectors safely without infinite loops', () => {
    const player = makePlayer();
    let renders = 0;

    function MixSummary() {
      renders++;
      const summary = useMultitrack(
        player,
        (s) => ({
          volume: s.tracks.vocal.volume,
          audible: s.tracks.vocal.audible
        }),
        shallowEqual
      );
      return <div data-testid="summary">{`${summary.volume}:${summary.audible}`}</div>;
    }

    render(<MixSummary />);
    expect(screen.getByTestId('summary').textContent).toBe('0.8:true');
    const afterMount = renders;

    // Changing drum volume does not change vocal summary -> shallowEqual skips re-render
    act(() => {
      player.setTrack('drum', { volume: 0.1 });
    });
    expect(renders).toBe(afterMount);

    // Soloing drum makes vocal inaudible -> re-renders once
    act(() => {
      player.setTrack('drum', { solo: true });
    });
    expect(screen.getByTestId('summary').textContent).toBe('0.8:false');
    expect(renders).toBe(afterMount + 1);

    player.destroy();
  });

  it('supports SSR via renderToString without throwing', () => {
    const player = makePlayer();

    function SsrView() {
      const status = useMultitrack(player, (s) => s.status);
      const trackCount = useMultitrack(player, (s) => Object.keys(s.tracks).length);
      return <span>{`${status}:${trackCount}`}</span>;
    }

    const html = renderToString(<SsrView />);
    expect(html).toContain('idle:2');

    player.destroy();
  });

  it('re-subscribes cleanly when the player prop changes', () => {
    const playerA = makePlayer();
    const playerB = makePlayer();
    playerB.setVolume(0.3);

    function MasterVol({ player }: { player: ReturnType<typeof makePlayer> }) {
      const volume = useMultitrack(player, (s) => s.volume);
      return <div data-testid="vol">{volume}</div>;
    }

    const { rerender } = render(<MasterVol player={playerA} />);
    expect(screen.getByTestId('vol').textContent).toBe('1');

    rerender(<MasterVol player={playerB} />);
    expect(screen.getByTestId('vol').textContent).toBe('0.3');

    act(() => {
      playerB.setVolume(0.6);
    });
    expect(screen.getByTestId('vol').textContent).toBe('0.6');

    playerA.destroy();
    playerB.destroy();
  });
});
