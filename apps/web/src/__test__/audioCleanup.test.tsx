import { generateMockMusic } from '@/__test__/mock';
import { playingSources } from '@/__test__/mockMedia';
import { server } from '@/mocks/server';
import { routeTree } from '@/routeTree.gen';
import type * as StageApi from '@/pages/stage/api/stage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

vi.mock('@/pages/musics/components/MusicsCanvas', () => ({ default: () => null }));
vi.mock('@/pages/stage/components/StageCanvas', () => ({ default: () => null }));
vi.mock('@/pages/home/components/StarsCanvas', () => ({ default: () => null }));
vi.mock('@/pages/stage/api/stage', async (importOriginal) => ({
  ...(await importOriginal<typeof StageApi>()),
  fetchMusicAudioFile: () => new Promise(() => {})
}));

const music = generateMockMusic({ title: 'Yesterday', musicUrl: 'http://audio.test/yesterday.m4a' });

function visit(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] })
  });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>
  );

  return { goBack: () => act(() => router.history.back()) };
}

const selectMusic = async () => userEvent.click(await screen.findByRole('listitem'));

describe('페이지를 옮겨 다니며 음악 듣기', () => {
  beforeEach(() => {
    server.use(
      http.get('/api/musics', () => HttpResponse.json([music])),
      http.get('/api/musics/:id', () => HttpResponse.json(music))
    );
  });

  it('미리듣기 중에 같은 곡을 다시 클릭하면 멈추고, 한 번 더 클릭하면 다시 재생된다', async () => {
    visit('/musics');
    await selectMusic();
    expect(playingSources()).toEqual([music.musicUrl]);

    await selectMusic();
    expect(playingSources()).toEqual([]);
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();

    await selectMusic();
    expect(playingSources()).toEqual([music.musicUrl]);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  });

  it('미리듣기 중에 홈으로 나가면 음악이 멈춘다', async () => {
    visit('/musics');
    await selectMusic();
    expect(playingSources()).toEqual([music.musicUrl]);

    await userEvent.click(screen.getByRole('link', { name: 'Vizbeat' }));

    expect(await screen.findByRole('link', { name: '시작하기' })).toBeInTheDocument();
    expect(playingSources()).toEqual([]);
  });

  it('미리듣기 중에 홈으로 나갔다가 뒤로 오면 선택한 곡 없이 처음 상태로 보인다', async () => {
    const { goBack } = visit('/musics');
    await selectMusic();
    expect(screen.getByRole('button', { name: 'Go to Stage' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('link', { name: 'Vizbeat' }));
    await screen.findByRole('link', { name: '시작하기' });
    goBack();

    expect(await screen.findByRole('button', { name: 'Play' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Go to Stage' })).not.toBeInTheDocument();
  });

  it('미리듣기 중에 스테이지로 가면 미리듣기가 멈춘다', async () => {
    visit('/musics');
    await selectMusic();

    await userEvent.click(screen.getByRole('button', { name: 'Go to Stage' }));

    expect(await screen.findByRole('button', { name: 'Show Controller' })).toBeInTheDocument();
    expect(playingSources()).toEqual([]);
  });

  it('스테이지 로딩 중에는 재생할 수 없고 뒤로 오면 플레이 버튼 한 번으로 미리듣기가 재생된다', async () => {
    const { goBack } = visit('/musics');
    await selectMusic();
    await userEvent.click(screen.getByRole('button', { name: 'Go to Stage' }));
    await screen.findByRole('button', { name: 'Show Controller' });
    const playButtons = screen.getAllByRole('button', { name: 'Play' });
    expect(playButtons).toHaveLength(2);
    playButtons.forEach((button) => expect(button).toBeDisabled());

    goBack();
    await userEvent.click(await screen.findByRole('button', { name: 'Play' }));

    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
    expect(playingSources()).toEqual([music.musicUrl]);
  });

  it('스테이지에서 음소거한 악기는 다시 들어오면 음소거가 풀려 있다', async () => {
    const { goBack } = visit('/musics');
    await selectMusic();
    await userEvent.click(screen.getByRole('button', { name: 'Go to Stage' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Mute guitar' }));
    expect(screen.getByRole('button', { name: 'Unmute guitar' })).toBeInTheDocument();

    goBack();
    await selectMusic();
    await userEvent.click(screen.getByRole('button', { name: 'Go to Stage' }));

    expect(await screen.findByRole('button', { name: 'Mute guitar' })).toBeInTheDocument();
  });
});
