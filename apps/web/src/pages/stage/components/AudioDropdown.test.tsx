import { generateMockMusic } from '@/__test__/mock';
import * as stageApi from '@/pages/stage/api/stage';
import AudioDropdown from '@/pages/stage/components/AudioDropdown';
import * as downloadUtil from '@/pages/stage/utils/downloadBlob';
import { Toaster } from '@/shared/components/ui/toaster';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

function renderDropdown(music = generateMockMusic({ title: 'Yesterday' })) {
  const queryClient = new QueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <AudioDropdown music={music} />
      <Toaster />
    </QueryClientProvider>
  );
  return { music };
}

describe('AudioDropdown', () => {
  it('다운로드 진행 중에는 항목을 비활성화해 중복 요청을 막고 완료 후 복구한다', async () => {
    const blob = new Blob(['audio'], { type: 'audio/mp4' });
    let resolveFetch!: (value: Blob) => void;
    const fetchSpy = vi.spyOn(stageApi, 'fetchMusicAudioFile').mockImplementation(
      () =>
        new Promise<Blob>((resolve) => {
          resolveFetch = resolve;
        })
    );
    const downloadSpy = vi.spyOn(downloadUtil, 'downloadBlob').mockImplementation(() => {});

    const { music } = renderDropdown();

    await userEvent.click(screen.getByRole('button', { name: 'Download audio' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Guitar' }));

    await userEvent.click(screen.getByRole('button', { name: 'Download audio' }));
    const guitarItem = await screen.findByRole('menuitem', { name: 'Guitar' });
    expect(guitarItem).toHaveAttribute('aria-disabled', 'true');
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    resolveFetch(blob);

    await waitFor(() => {
      expect(downloadSpy).toHaveBeenCalledWith(blob, `${music.title}-guitar.m4a`);
    });

    fetchSpy.mockRestore();
    downloadSpy.mockRestore();
  });

  it('다운로드 실패 시 에러 토스트를 띄우고 상태를 복구해 재시도할 수 있다', async () => {
    const blob = new Blob(['audio'], { type: 'audio/mp4' });
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fetchSpy = vi
      .spyOn(stageApi, 'fetchMusicAudioFile')
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce(blob);
    const downloadSpy = vi.spyOn(downloadUtil, 'downloadBlob').mockImplementation(() => {});

    const { music } = renderDropdown();

    await userEvent.click(screen.getByRole('button', { name: 'Download audio' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Vocal' }));

    expect(await screen.findByText('Failed to download vocal track')).toBeInTheDocument();
    expect(downloadSpy).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Download audio' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Vocal' }));

    await waitFor(() => {
      expect(downloadSpy).toHaveBeenCalledWith(blob, `${music.title}-vocal.m4a`);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    consoleErrorSpy.mockRestore();
    fetchSpy.mockRestore();
    downloadSpy.mockRestore();
  });
});
