import type { SetStateAction } from 'react';
import React, { useCallback, useRef, useState } from 'react';
import { CloudUploadIcon } from 'lucide-react';
import type { MusicUpload } from '@/pages/musics/types/music';

type Props = {
  setSelectedTrack: React.Dispatch<SetStateAction<MusicUpload | undefined>>;
  setImagePreview: React.Dispatch<SetStateAction<string>>;
};

type DragState = 'idle' | 'accept' | 'reject';

const getDraggedFileCount = (dataTransfer: DataTransfer) => {
  if (dataTransfer.items?.length) {
    return Array.from(dataTransfer.items).filter((item) => item.kind === 'file').length;
  }
  return dataTransfer.files.length;
};

const Dropzone = ({ setSelectedTrack, setImagePreview }: Props) => {
  const [dragState, setDragState] = useState<DragState>('idle');
  const dragDepthRef = useRef(0);

  const processMusicFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;

      const { parseBlob } = await import('music-metadata');
      const audio = await parseBlob(file);
      const cover = audio.common.picture?.[0];

      setSelectedTrack({
        id: '',
        title: audio.common.title ?? '',
        artist: audio.common.artist ?? '',
        albumCover: new Blob([(cover?.data ?? '') as BlobPart]),
        audioFile: file
      });
      setImagePreview(
        URL.createObjectURL(
          new Blob([(cover?.data ?? '') as BlobPart], {
            type: cover?.format
          })
        )
      );
    },
    [setSelectedTrack, setImagePreview]
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    void processMusicFile(file);
  };

  const updateDragState = (dataTransfer: DataTransfer) => {
    const count = getDraggedFileCount(dataTransfer);
    if (count === 0) return;
    setDragState(count === 1 ? 'accept' : 'reject');
  };

  const handleDragEnter = (e: React.DragEvent<HTMLInputElement>) => {
    e.preventDefault();
    dragDepthRef.current += 1;
    updateDragState(e.dataTransfer);
  };

  const handleDragOver = (e: React.DragEvent<HTMLInputElement>) => {
    e.preventDefault();
    updateDragState(e.dataTransfer);
  };

  const handleDragLeave = () => {
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setDragState('idle');
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLInputElement>) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setDragState('idle');
    if (e.dataTransfer.files.length !== 1) return;
    void processMusicFile(e.dataTransfer.files[0]);
  };

  const style = {
    ...baseStyle,
    ...(dragState === 'accept' ? acceptStyle : {}),
    ...(dragState === 'reject' ? rejectStyle : {})
  };

  return (
    <div className="relative focus-within:ring-2" style={style}>
      <input
        aria-label="dropzone"
        type="file"
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        onChange={handleInputChange}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      />
      <CloudUploadIcon className="mb-2 h-10 w-10" />
      <p>Drag and drop an audio file</p>
    </div>
  );
};

export default Dropzone;

const baseStyle = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '20px',
  borderWidth: 2,
  borderRadius: 6,
  borderColor: '#eeeeee',
  borderStyle: 'dashed',
  backgroundColor: '#fafafa',
  color: '#bdbdbd',
  outline: 'none',
  transition: 'border .24s ease-in-out',
  cursor: 'pointer',
  maxHeight: '120px'
} as const;

const acceptStyle = {
  borderColor: '#2196f3'
};

const rejectStyle = {
  borderColor: '#ff1744'
};
