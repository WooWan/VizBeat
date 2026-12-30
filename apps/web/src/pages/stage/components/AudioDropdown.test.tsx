import { generateMockMusic } from '@/__test__/mock';
import * as stageApi from '@/pages/stage/api/stage';
import AudioDropdown from '@/pages/stage/components/AudioDropdown';
import * as downloadBlobModule from '@/pages/stage/utils/downloadBlob';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

describe('AudioDropdown', () => {
  it('Original 및 개별 트랙 다운로드 항목만 표시하고 Mixed 항목은 표시하지 않는다.', async () => {
    const user = userEvent.setup();
    const music = generateMockMusic({ title: 'Yesterday' });

    render(<AudioDropdown music={music} />);
    await user.click(screen.getByRole('button', { name: 'Download audio' }));

    expect(screen.getByRole('menuitem', { name: 'Original' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /Mixed/i })).not.toBeInTheDocument();
    for (const label of ['Bass', 'Drum', 'Piano', 'Vocal', 'Guitar', 'Other']) {
      expect(screen.getByRole('menuitem', { name: label })).toBeInTheDocument();
    }
  });

  it('Original 및 개별 트랙 선택 시 해당 음원을 받아 다운로드한다.', async () => {
    const user = userEvent.setup();
    const originalBlob = new Blob(['original-audio'], { type: 'audio/mp4' });
    const bassBlob = new Blob(['bass-audio'], { type: 'audio/mp4' });
    const music = generateMockMusic({
      title: 'Yesterday',
      musicUrl: 'https://cdn.example/original.m4a',
      bassUrl: 'https://cdn.example/bass.m4a'
    });

    using fetchSpy = vi
      .spyOn(stageApi, 'fetchMusicAudioFile')
      .mockResolvedValueOnce(originalBlob)
      .mockResolvedValueOnce(bassBlob);
    using downloadSpy = vi.spyOn(downloadBlobModule, 'downloadBlob').mockImplementation(() => {});

    render(<AudioDropdown music={music} />);

    await user.click(screen.getByRole('button', { name: 'Download audio' }));
    await user.click(screen.getByRole('menuitem', { name: 'Original' }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith('https://cdn.example/original.m4a');
      expect(downloadSpy).toHaveBeenCalledWith(originalBlob, 'Yesterday-original.m4a');
    });

    await user.click(screen.getByRole('button', { name: 'Download audio' }));
    await user.click(screen.getByRole('menuitem', { name: 'Bass' }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith('https://cdn.example/bass.m4a');
      expect(downloadSpy).toHaveBeenCalledWith(bassBlob, 'Yesterday-bass.m4a');
    });
  });

  it('트랙 URL이 없으면 해당 메뉴 항목을 비활성화한다.', async () => {
    const user = userEvent.setup();
    const music = generateMockMusic({ title: 'Yesterday', pianoUrl: null });

    using fetchSpy = vi.spyOn(stageApi, 'fetchMusicAudioFile');

    render(<AudioDropdown music={music} />);
    await user.click(screen.getByRole('button', { name: 'Download audio' }));

    const pianoItem = screen.getByRole('menuitem', { name: 'Piano' });
    expect(pianoItem).toHaveAttribute('aria-disabled', 'true');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
