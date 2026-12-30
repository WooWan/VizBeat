import { generateMockMusic } from '@/__test__/mock';
import * as stageApi from '@/pages/stage/api/stage';
import AudioDropdown from '@/pages/stage/components/AudioDropdown';
import * as downloadUtil from '@/pages/stage/utils/downloadBlob';
import { Toaster } from '@/shared/components/ui/toaster';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

function renderDropdown(music = generateMockMusic({ title: 'Yesterday' })) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <AudioDropdown music={music} />
      <Toaster />
    </QueryClientProvider>
  );
  return { music };
}

describe('AudioDropdown', () => {
  it('다운로드 시점의 음원을 TanStack Query로 캐싱해 재다운로드 시 중복 요청하지 않는다', async () => {
    const blob = new Blob(['audio'], { type: 'audio/mp4' });
    const fetchSpy = vi.spyOn(stageApi, 'fetchMusicAudioFile').mockResolvedValue(blob);
    const downloadSpy = vi.spyOn(downloadUtil, 'downloadBlob').mockImplementation(() => {});

    const { music } = renderDropdown();

    await userEvent.click(screen.getByRole('button', { name: 'Download audio' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Guitar' }));

    await waitFor(() => {
      expect(downloadSpy).toHaveBeenCalledWith(blob, `${music.title}-guitar.m4a`);
    });

    await userEvent.click(screen.getByRole('button', { name: 'Download audio' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Guitar' }));

    await waitFor(() => {
      expect(downloadSpy).toHaveBeenCalledTimes(2);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);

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
