import Dropzone from '@/pages/musics/components/Dropzone';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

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
  const setSelectedTrack = vi.fn();
  const setImagePreview = vi.fn();
  global.URL.createObjectURL = vi.fn().mockReturnValue('mocked-url');

  it('Dropzone processes dropped file and updates state', async () => {
    render(<Dropzone setSelectedTrack={setSelectedTrack} setImagePreview={setImagePreview} />);
    const dropzone = screen.getByLabelText('dropzone');

    const file = new File(['audio-content'], 'sample.mp3', { type: 'audio/mp3' });

    await userEvent.upload(dropzone, file);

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
