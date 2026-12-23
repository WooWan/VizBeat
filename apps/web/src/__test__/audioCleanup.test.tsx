import { generateMockMusic } from '@/__test__/mock';
import { server } from '@/mocks/server';
import { routeTree } from '@/routeTree.gen';
import { useMusicStore } from '@/store/music';
import { useStageStore } from '@/store/stage';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router';
import { act, render, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';

vi.mock('@/components/canvas/MusicsCanvas', () => ({ default: () => <div>musics page</div> }));
vi.mock('@/components/canvas/StageCanvas', () => ({ default: () => <div>stage page</div> }));
vi.mock('@/components/MultitrackController', () => ({ default: () => null }));
vi.mock('@/utils/fetchMusicIdb', () => ({ fetchAndStoreMusic: () => new Promise(() => {}) }));
vi.mock('@/components/canvas/StarsCanvas', () => ({ default: () => <div>home page</div> }));
vi.mock('@/components/sections', () => {
  const Empty = () => null;
  return {
    About: Empty,
    Explore: Empty,
    Footer: Empty,
    GetStarted: Empty,
    Hero: Empty,
    Navbar: Empty,
    WhatsNew: Empty
  };
});

const music = generateMockMusic();

function renderRoute(path: string) {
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

  return router;
}

describe('페이지 이탈 시 오디오 정리', () => {
  beforeEach(() => {
    useMusicStore.setState(useMusicStore.getInitialState(), true);
    useStageStore.setState(useStageStore.getInitialState(), true);
    server.use(http.get('/api/musics/:id', () => HttpResponse.json(music)));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('/musics를 떠나면 미리듣기가 정지되고 선택이 초기화된다', async () => {
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause');
    const router = renderRoute('/musics');
    await screen.findByText('musics page');
    act(() => useMusicStore.getState().api.selectAudio(music));
    pause.mockClear();

    act(() => void router.navigate({ to: '/' }));
    await screen.findByText('home page');

    expect(pause).toHaveBeenCalled();
    expect(useMusicStore.getState()).toMatchObject({ musicInfo: undefined, isAudioPlaying: false });
  });

  it('stage를 떠나면 재생 상태와 믹서 설정이 초기화된다', async () => {
    const router = renderRoute(`/stage/${music.id}`);
    await screen.findByText('stage page');
    act(() => {
      useStageStore.getState().api.setPlaying(true);
      useStageStore.getState().api.muteAudio('guitar');
      useStageStore.getState().api.updateVolume('bass', 0.1);
    });

    act(() => void router.navigate({ to: '/musics' }));
    await screen.findByText('musics page');

    expect(screen.getByLabelText('Play')).toBeInTheDocument();
    expect(useStageStore.getState()).toEqual(useStageStore.getInitialState());
  });
});
