import { audioTracks } from '@/constants/music';
import { cn } from '@/lib/utils';
import { AudioType } from '@/types/instrument';
import { formatTime } from '@/utils/time';
import type { MultitrackPlayer } from 'multitrack';
import { shallowEqual, useMultitrack } from 'multitrack/react';
import React, { useEffect, useMemo, useRef } from 'react';

type Props = {
  player: MultitrackPlayer<AudioType>;
};

const BAR_COUNT = 96;

/** Deterministic pseudo-waveform silhouette per track so lanes render immediately without pre-decoding full files. */
function buildTrackWaveform(trackIndex: number): number[] {
  const bars: number[] = [];
  for (let i = 0; i < BAR_COUNT; i++) {
    const t = i / BAR_COUNT;
    const waveA = Math.sin((t * 14 + trackIndex * 1.7) * Math.PI);
    const waveB = Math.cos((t * 31 + trackIndex * 2.3) * Math.PI) * 0.5;
    const envelope = Math.sin(t * Math.PI);
    const amp = Math.min(1, Math.max(0.16, (0.45 + Math.abs(waveA * 0.35 + waveB * 0.25)) * (0.55 + envelope * 0.45)));
    bars.push(amp);
  }
  return bars;
}

export default function MultitrackTimeline({ player }: Props) {
  const { duration, status, tracks } = useMultitrack(
    player,
    (snapshot) => ({
      duration: snapshot.duration,
      status: snapshot.status,
      tracks: snapshot.tracks
    }),
    shallowEqual
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const elapsedRef = useRef<HTMLSpanElement>(null);
  const progressMaskRefs = useRef<(HTMLDivElement | null)[]>([]);
  const draggingRef = useRef(false);

  const waveforms = useMemo(() => audioTracks.map((_, idx) => buildTrackWaveform(idx)), []);

  // Poll player.currentTime at 60fps via rAF without triggering React re-renders
  useEffect(() => {
    let rafId = 0;

    const update = () => {
      const current = player.currentTime;
      const ratio = duration > 0 ? Math.min(1, Math.max(0, current / duration)) : 0;
      const pct = `${(ratio * 100).toFixed(3)}%`;

      if (cursorRef.current) {
        cursorRef.current.style.left = pct;
      }
      if (elapsedRef.current) {
        elapsedRef.current.textContent = formatTime(current);
      }
      for (const mask of progressMaskRefs.current) {
        if (mask) {
          mask.style.width = pct;
        }
      }

      rafId = requestAnimationFrame(update);
    };

    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, [player, duration]);

  const seekFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el || duration <= 0) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    player.seek(ratio * duration);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    seekFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    seekFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (duration <= 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      player.seek(Math.min(duration, player.currentTime + 5));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      player.seek(Math.max(0, player.currentTime - 5));
    }
  };

  return (
    <div className="flex w-full flex-col pr-5">
      <div className="mb-1 flex items-center justify-between text-xs text-zinc-300">
        <div className="flex items-center gap-x-2 tabular-nums">
          <span ref={elapsedRef}>00:00</span>
          <span className="text-zinc-500">/</span>
          <span>{formatTime(duration)}</span>
        </div>
        {status === 'loading' && <span className="text-amber-400">Loading tracks…</span>}
        {status === 'buffering' && <span className="text-amber-400">Buffering…</span>}
        {status === 'error' && <span className="text-red-400">Failed to load audio</span>}
      </div>

      <div
        ref={containerRef}
        role="slider"
        tabIndex={0}
        aria-label="Audio timeline"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(player.currentTime)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className="relative w-full cursor-pointer overflow-hidden rounded-md border border-zinc-800 bg-zinc-950/70 select-none"
      >
        {audioTracks.map((audio, index) => {
          const track = tracks[audio.type];
          const bars = waveforms[index];
          const isDimmed = !track.audible || track.status === 'error';

          return (
            <div
              key={audio.type}
              className={cn(
                'relative flex h-[82px] w-full items-center border-b border-zinc-800/80 px-1 last:border-b-0',
                { 'opacity-35': isDimmed }
              )}
            >
              {/* Base waveform layer */}
              <div className="flex h-14 w-full items-center gap-[2px]">
                {bars.map((amp, barIdx) => (
                  <div
                    key={barIdx}
                    className="flex-1 rounded-full bg-amber-400/80"
                    style={{ height: `${Math.round(amp * 100)}%` }}
                  />
                ))}
              </div>

              {/* Elapsed progress overlay */}
              <div
                ref={(el) => {
                  progressMaskRefs.current[index] = el;
                }}
                className="pointer-events-none absolute inset-y-0 left-0 overflow-hidden bg-amber-950/55"
                style={{ width: '0%' }}
              />

              {track.status === 'error' && (
                <span className="pointer-events-none absolute right-2 rounded bg-red-950/90 px-2 py-0.5 text-xs text-red-300">
                  Unavailable
                </span>
              )}
            </div>
          );
        })}

        {/* Shared playhead cursor */}
        <div ref={cursorRef} className="pointer-events-none absolute inset-y-0 left-0 z-10 w-[2px] bg-[#D72F21]" />
      </div>
    </div>
  );
}
