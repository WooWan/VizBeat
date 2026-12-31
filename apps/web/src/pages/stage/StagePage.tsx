import MultitrackController from '@/pages/stage/components/MultitrackController';
import StageCanvas from '@/pages/stage/components/StageCanvas';
import type { AudioType } from '@/pages/stage/types/instrument';
import { Link } from '@tanstack/react-router';
import type { Music } from 'api/contract';
import { createMultitrack, type TrackSource, type TrackSourceInput } from 'multitrack';
import { useEffect, useRef, useState } from 'react';

const INITIAL_TRACK_VOLUME = 0.5;

function createMissingTrackSource(trackId: AudioType): TrackSource {
  return {
    async open() {
      throw new Error(`Missing audio URL for "${trackId}" track.`);
    },
    async *read() {
      // No audio chunks
    },
    close() {}
  };
}

function toTrackInput(trackId: AudioType, url: string | null | undefined): { src: TrackSourceInput; volume: number } {
  return {
    src: url ? url : createMissingTrackSource(trackId),
    volume: INITIAL_TRACK_VOLUME
  };
}

function createStagePlayer(music: Music) {
  return createMultitrack<AudioType>({
    tracks: {
      vocal: toTrackInput('vocal', music.vocalUrl),
      drum: toTrackInput('drum', music.drumUrl),
      guitar: toTrackInput('guitar', music.guitarUrl),
      bass: toTrackInput('bass', music.bassUrl),
      piano: toTrackInput('piano', music.pianoUrl),
      other: toTrackInput('other', music.otherUrl)
    },
    volume: 1
  });
}

export function StageError() {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-black text-white">
      <p>Failed to load track.</p>
      <Link to="/musics" className="underline">
        Back to musics
      </Link>
    </div>
  );
}

export function StagePage({ music }: { music: Music }) {
  const [player] = useState(() => createStagePlayer(music));
  const pendingDestroyRef = useRef(false);

  useEffect(() => {
    pendingDestroyRef.current = false;

    // Attempt loading and autoplay; if autoplay is blocked by browser policy,
    // player stays ready and user can start playback with the play button.
    void player.play().catch(() => {});

    return () => {
      player.pause();
      pendingDestroyRef.current = true;
      queueMicrotask(() => {
        if (pendingDestroyRef.current) {
          player.destroy();
        }
      });
    };
  }, [player]);

  return (
    <>
      <StageCanvas player={player} />
      <MultitrackController music={music} player={player} />
    </>
  );
}
