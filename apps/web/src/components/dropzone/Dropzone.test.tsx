import Dropzone from '@/components/dropzone/Dropzone';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MusicUploadForm from '@/components/form/MusicUploadForm';
import prepareReactQueryWrapper from '@/__test__/prepareReactQueryWrapper';
import React from 'react';
import { generateMockTrack } from '@/__test__/mock';

vi.mock('music-metadata', () => ({
  parseBlob: vi.fn().mockResolvedValue({
    common: {
      title: 'Mock Title',
      artist: 'Mock Artist',
      picture: [
        {
          format: 'image/png',
          data: new Uint8Array([1, 2, 3, 4])
        }
      ]
    }
  })
}));

describe('Dropzone', () => {
  //react query setup
  const setSelectedTrack = vi.fn();
  const setImagePreview = vi.fn();
  global.URL.createObjectURL = vi.fn().mockReturnValue('mocked-url');

  const setUp = () => {
    const Wrapper = prepareReactQueryWrapper();
    const closeModal = vi.fn();
    const mockTrack = generateMockTrack();
    render(<Dropzone setSelectedTrack={setSelectedTrack} setImagePreview={setImagePreview} />);
    render(
      <Wrapper>
        <MusicUploadForm closeModal={closeModal} selectedTrack={mockTrack} />
      </Wrapper>
    );
  };

  it('Dropzone processes dropped file and updates state', async () => {
    setUp();
    const dropzone = screen.getByLabelText('dropzone');

    // Prepare a fake File object
    const file = new File(['audio-content'], 'sample.mp3', { type: 'audio/mp3' });

    await userEvent.upload(dropzone!, file);

    await waitFor(() => {
      expect(setSelectedTrack).toBeCalledWith({
        id: '',
        title: 'Mock Title',
        artist: 'Mock Artist',
        albumCover: new Blob([new Uint8Array([1, 2, 3, 4])]),
        audioFile: file
      });

      expect(setImagePreview).toBeCalledWith('mocked-url');
    });
  });
});
