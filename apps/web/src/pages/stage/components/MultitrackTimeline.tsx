import { AUDIO_TYPES } from '@/pages/stage/constants/instruments';
import type { AudioType } from '@/pages/stage/types/instrument';
import { cn } from '@/shared/lib/utils';
import { formatTime } from '@/shared/utils/time';
import type { MultitrackPlayer } from 'multitrack';
import { shallowEqual, useMultitrack } from 'multitrack/react';
import { useEffect, useRef } from 'react';

type Props = {
  player: MultitrackPlayer<AudioType>;
  isOpen: boolean;
};

type WaveformBar = {
  id: number;
  amp: number;
};

type PlayheadElements = {
  cursor: HTMLDivElement | null;
  elapsed: HTMLSpanElement | null;
  range: HTMLInputElement | null;
  progressMasks: (HTMLDivElement | null)[];
};

const BAR_COUNT = 96;

/** Deterministic pseudo-waveform silhouette per track so lanes render immediately without pre-decoding full files. */
function buildTrackWaveform(trackIndex: number): WaveformBar[] {
  const bars: WaveformBar[] = [];
  for (let i = 0; i < BAR_COUNT; i++) {
    const t = i / BAR_COUNT;
    const waveA = Math.sin((t * 14 + trackIndex * 1.7) * Math.PI);
    const waveB = Math.cos((t * 31 + trackIndex * 2.3) * Math.PI) * 0.5;
    const envelope = Math.sin(t * Math.PI);
    const amp = Math.min(1, Math.max(0.16, (0.45 + Math.abs(waveA * 0.35 + waveB * 0.25)) * (0.55 + envelope * 0.45)));
    bars.push({ id: i, amp });
  }
  return bars;
}

const TRACK_WAVEFORMS: Record<AudioType, WaveformBar[]> = Object.fromEntries(
  AUDIO_TYPES.map((type, idx) => [type, buildTrackWaveform(idx)])
) as Record<AudioType, WaveformBar[]>;

function syncPlayheadDom(elements: PlayheadElements, time: number, totalDuration: number) {
  const clamped = totalDuration > 0 ? Math.min(totalDuration, Math.max(0, time)) : 0;
  const ratio = totalDuration > 0 ? clamped / totalDuration : 0;
  const pct = `${(ratio * 100).toFixed(3)}%`;

  if (elements.cursor) {
    elements.cursor.style.left = pct;
  }
  if (elements.elapsed) {
    elements.elapsed.textContent = formatTime(clamped);
  }
  if (elements.range) {
    elements.range.value = String(clamped);
  }
  for (const mask of elements.progressMasks) {
    if (mask) {
      mask.style.width = pct;
    }
  }
}

export default function MultitrackTimeline({ player, isOpen }: Props) {
  const { duration, playing, status, tracks } = useMultitrack(
    player,
    (snapshot) => ({
      duration: snapshot.duration,
      playing: snapshot.playing,
      status: snapshot.status,
      tracks: snapshot.tracks
    }),
    shallowEqual
  );

  const cursorRef = useRef<HTMLDivElement>(null);
  const elapsedRef = useRef<HTMLSpanElement>(null);
  const rangeRef = useRef<HTMLInputElement>(null);
  const progressMaskRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Poll player.currentTime via rAF only while the controller is open and playing
  useEffect(() => {
    if (!isOpen) return;

    const elements: PlayheadElements = {
      cursor: cursorRef.current,
      elapsed: elapsedRef.current,
      range: rangeRef.current,
      progressMasks: progressMaskRefs.current
    };

    syncPlayheadDom(elements, player.currentTime, duration);
    if (!playing) return;

    let rafId = 0;
    const update = () => {
      syncPlayheadDom(elements, player.currentTime, duration);
      rafId = requestAnimationFrame(update);
    };

    rafId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(rafId);
  }, [player, duration, isOpen, playing]);

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (duration <= 0) return;
    const targetTime = Number(e.currentTarget.value);
    player.seek(targetTime);
    syncPlayheadDom(
      {
        cursor: cursorRef.current,
        elapsed: elapsedRef.current,
        range: rangeRef.current,
        progressMasks: progressMaskRefs.current
      },
      targetTime,
      duration
    );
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

      <div className="relative w-full overflow-hidden rounded-md border border-zinc-800 bg-zinc-950/70 select-none">
        {AUDIO_TYPES.map((type, index) => {
          const track = tracks[type];
          const bars = TRACK_WAVEFORMS[type];
          const isDimmed = !track.audible || track.status === 'error';

          return (
            <div
              key={type}
              className={cn(
                'relative flex h-[82px] w-full items-center border-b border-zinc-800/80 px-1 last:border-b-0',
                { 'opacity-35': isDimmed }
              )}
            >
              {/* Base waveform layer */}
              <div className="flex h-14 w-full items-center gap-[2px]">
                {bars.map((bar) => (
                  <div
                    key={bar.id}
                    className="flex-1 rounded-full bg-amber-400/80"
                    style={{ height: `${Math.round(bar.amp * 100)}%` }}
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

        {/* Native accessible scrubber overlay */}
        <input
          ref={rangeRef}
          type="range"
          aria-label="Audio timeline"
          min={0}
          max={duration > 0 ? duration : 0}
          step={0.1}
          defaultValue={0}
          disabled={duration <= 0}
          onChange={handleSeek}
          className="absolute inset-0 z-20 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
        />
      </div>
    </div>
  );
}
