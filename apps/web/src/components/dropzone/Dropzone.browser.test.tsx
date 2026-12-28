import { createTaggedMp3 } from '@/__test__/createTaggedMp3';
import prepareReactQueryWrapper from '@/__test__/prepareReactQueryWrapper';
import Dropzone from '@/components/dropzone/Dropzone';
import MusicUploadForm from '@/components/form/MusicUploadForm';
import type { MusicUpload } from '@/types/music';
import { useState } from 'react';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

function UploadScreen() {
  const [selectedTrack, setSelectedTrack] = useState<MusicUpload>();
  const [imagePreview, setImagePreview] = useState('');

  return (
    <>
      <Dropzone setSelectedTrack={setSelectedTrack} setImagePreview={setImagePreview} />
      {imagePreview && <img src={imagePreview} alt="cover" />}
      <MusicUploadForm selectedTrack={selectedTrack} closeModal={() => {}} />
    </>
  );
}

describe('Dropzone', () => {
  it('음원 파일을 올리면 파일에 담긴 제목, 아티스트, 커버가 채워진다', async () => {
    const coverBlob = await (await fetch('/images/vinyl_record.png')).blob();
    const cover = new Uint8Array(await coverBlob.arrayBuffer());
    const bitmap = await createImageBitmap(coverBlob);
    const expectedWidth = bitmap.width;
    bitmap.close();
    await render(<UploadScreen />, { wrapper: prepareReactQueryWrapper() });

    await page.getByLabelText('dropzone').upload(createTaggedMp3({ title: 'Yesterday', artist: 'The Beatles', cover }));

    await expect.element(page.getByLabelText('Music')).toHaveValue('Yesterday');
    await expect.element(page.getByLabelText('Artist')).toHaveValue('The Beatles');
    const image = page.getByRole('img', { name: 'cover' });
    await expect.poll(() => (image.element() as HTMLImageElement).naturalWidth).toBe(expectedWidth);
  });
});
