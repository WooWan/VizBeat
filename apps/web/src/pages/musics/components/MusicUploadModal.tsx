import { cn } from '@/shared/lib/utils';
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogHeader } from '@/shared/components/ui/dialog';
import { XIcon } from 'lucide-react';
import React, { useState } from 'react';
import Dropzone from '@/pages/musics/components/Dropzone';
import type { MusicUpload, YoutubeMusic } from '@/pages/musics/types/music';
import MusicUploadForm from '@/pages/musics/components/MusicUploadForm';
import { Button } from '@/shared/components/ui/button';
import MusicSearch from '@/pages/musics/components/MusicSearch';

function MusicUploadModal() {
  const [selectedTrack, setSelectedTrack] = useState<MusicUpload>();
  const [imagePreview, setImagePreview] = useState('');
  const [open, setOpen] = useState(false);

  const updateSelectedTrack = (track: YoutubeMusic) => {
    setSelectedTrack({
      id: track.id,
      title: track.parsed_title,
      artist: track.parsed_artist,
      albumCover: track.thumbnail
    });
    setImagePreview(track.thumbnail);
  };

  const closeModal = () => setOpen(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div className="mb-2 flex min-h-[40px] cursor-not-allowed items-center rounded-md bg-red-100 px-4 py-1 text-center align-middle">
        <span className="text-sm text-red-700">AI 서버 비용으로 현재는 음원 업로드가 불가능합니다.</span>
      </div>
      <DialogTrigger asChild disabled>
        <Button variant="secondary">음악 추가하기</Button>
      </DialogTrigger>
      <DialogContent
        className={cn('duration-2500 flex max-h-[820px] flex-col overflow-auto transition-all sm:max-w-[425px]')}
      >
        <DialogHeader className="pb-3">
          <DialogTitle>Upload your music 🎸</DialogTitle>
        </DialogHeader>
        {!selectedTrack && (
          <>
            <Dropzone setImagePreview={setImagePreview} setSelectedTrack={setSelectedTrack} />
            <div className="mt-6 border-t border-gray-200 text-center">
              <span className="inline-block -translate-y-3 bg-white px-2 text-gray-400">OR</span>
            </div>
          </>
        )}
        <MusicSearch updateSelectedTrack={updateSelectedTrack} selectedTrack={selectedTrack} />
        {selectedTrack && (
          <section className="px-3">
            <div className="relative mt-4 flex items-center justify-center">
              <XIcon
                className="absolute -top-2 right-0 z-10 h-5 w-5 cursor-pointer text-gray-400"
                onClick={() => setSelectedTrack(undefined)}
              />
              <img
                width={150}
                height={100}
                className={'justify-self-center rounded-md object-contain'}
                src={imagePreview}
                alt={'video-thumbnail'}
              />
            </div>
            <MusicUploadForm selectedTrack={selectedTrack} closeModal={closeModal} />
          </section>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default MusicUploadModal;
