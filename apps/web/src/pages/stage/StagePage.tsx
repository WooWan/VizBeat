import MultitrackController from '@/pages/stage/components/MultitrackController';
import StageCanvas from '@/pages/stage/components/StageCanvas';
import { useAudioSession } from '@/pages/stage/hooks/useAudioSession';
import type { AudioType } from '@/pages/stage/types/instrument';
import { toggleMutedTrack } from '@/pages/stage/utils/music';
import { Link } from '@tanstack/react-router';
import type { Music } from 'api/contract';
import { useState } from 'react';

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
  const session = useAudioSession(music);
  const [mutedTracks, setMutedTracks] = useState<ReadonlySet<AudioType>>(() => new Set());

  const toggleMute = (type: AudioType) => setMutedTracks((prev) => toggleMutedTrack(prev, type));

  return (
    <>
      <StageCanvas tracks={session?.tracks} mutedTracks={mutedTracks} onToggleMute={toggleMute} />
      <MultitrackController
        music={music}
        session={session}
        mutedTracks={mutedTracks}
        onMutedTracksChange={setMutedTracks}
      />
    </>
  );
}
