import React from 'react';
import AudioPlayer from '@/components/audio-player/AudioPlayer';
import { cn } from '@/lib/utils';
import { useMusicStore } from '@/store/music';
import { useMutation, useQuery } from '@tanstack/react-query';
import { deleteMusicMutationOptions } from '@/queries/musics/mutationOptions';
import { musicsQueryOptions } from '@/queries/musics/queryOptions';
import MusicUploadModal from '@/components/modal/MusicUploadModal';
import { Button } from '@/components/ui/button';
import { Link, useNavigate, useRouter } from '@tanstack/react-router';
import { LoaderCircleIcon } from 'lucide-react';
import type { Music } from 'api/contract';

const MusicsNavbar = () => {
  const { data: musics } = useQuery(musicsQueryOptions());
  const router = useRouter();
  const navigate = useNavigate();
  const deleteSelectedMusic = useMutation(deleteMusicMutationOptions());
  const api = useMusicStore((state) => state.api);
  const musicInfo = useMusicStore((state) => state.musicInfo);
  const selectedMusic = musics?.find((music) => music.id === musicInfo?.id);

  const redirectToStage = () => {
    api.stopAudio();
    navigate({ to: '/stage/$slug', params: { slug: musicInfo!.id } });
  };

  const selectAlbum = (music: Music) => {
    api.selectAudio(music);
    router.preloadRoute({ to: '/stage/$slug', params: { slug: music.id } });
  };

  const deleteMusic = (selectedMusic: Music) => {
    deleteSelectedMusic.mutate(selectedMusic);
    api.clear();
  };

  return (
    <nav className={'hidden flex-col bg-white/90 px-6 lg:flex'}>
      <Link to="/">
        <h2 className={'pt-3 text-xl font-semibold'}>Vizbeat</h2>
      </Link>
      <AudioPlayer musics={musics} />
      <ul
        className={
          'flex max-h-[160px] snap-y snap-mandatory scrollbar-thin scrollbar-thumb-gray-900 flex-col items-center overflow-y-scroll bg-white/90 py-4'
        }
      >
        {musics?.map((music, index) => (
          <li
            key={index}
            className={cn(
              'flex w-full cursor-pointer snap-center items-center justify-between border-b border-y-slate-700 px-4 py-2 hover:bg-slate-100',
              {
                'bg-slate-100': musicInfo === music
              }
            )}
            onClick={() => selectAlbum(music)}
          >
            <span className="flex items-center">
              {music.title}
              {!music.vocalUrl && <LoaderCircleIcon className="ml-1.5 h-4 w-4 animate-spin" />}
            </span>
            <span className="text-sm">{music.artist}</span>
          </li>
        ))}
      </ul>
      <MusicUploadModal />
      {selectedMusic?.vocalUrl && (
        <section className="flex justify-center gap-x-2 pt-2">
          {selectedMusic.isOwner && (
            <Button className="w-full" onClick={() => deleteMusic(selectedMusic)}>
              Delete
            </Button>
          )}
          <Button className="w-full" onClick={redirectToStage}>
            Go to Stage
          </Button>
        </section>
      )}
    </nav>
  );
};

export default MusicsNavbar;
