import { generateMockMusic } from '@/__test__/mock';
import { server } from '@/mocks/server';
import type * as StageApi from '@/pages/stage/api/stage';
import { MODEL_URLS } from '@/pages/stage/constants/models';
import { routeTree } from '@/routeTree.gen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

vi.mock('@/pages/musics/components/MusicsCanvas', () => ({ default: () => null }));
vi.mock('@/pages/stage/components/StageCanvas', () => ({ default: () => null }));
vi.mock('@/pages/stage/api/stage', async (importOriginal) => ({
  ...(await importOriginal<typeof StageApi>()),
  fetchMusicAudioFile: () => new Promise(() => {})
}));

const firstTrack = generateMockMusic({ id: 'track-1', title: 'First Track' });
const secondTrack = generateMockMusic({ id: 'track-2', title: 'Second Track' });

function visit(path: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createRouter({
    routeTree,
    context: { queryClient },
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    history: createMemoryHistory({ initialEntries: [path] })
  });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>
  );
}

describe('스테이지 프리로드 및 상세 캐시 재사용', () => {
  it('곡 선택만으로는 GLB나 상세 API를 요청하지 않고, Go to Stage 호버 시 GLB를 한 번만 프리로드한다', async () => {
    const requestedModels: string[] = [];
    const requestedDetails: string[] = [];

    server.use(
      http.get('/api/musics', () => HttpResponse.json([firstTrack, secondTrack])),
      http.get('/api/musics/:id', ({ params }) => {
        requestedDetails.push(String(params.id));
        const found = [firstTrack, secondTrack].find((m) => m.id === params.id);
        return found ? HttpResponse.json(found) : new HttpResponse(null, { status: 404 });
      }),
      http.get('/gltf/:dir/model.glb', ({ request }) => {
        requestedModels.push(new URL(request.url).pathname);
        return new HttpResponse(new Uint8Array([1, 2, 3]), { status: 200 });
      })
    );

    visit('/musics');
    const items = await screen.findAllByRole('listitem');

    // 곡을 번갈아 선택해도 미리듣기 단계에서는 GLB·상세 API를 호출하지 않는다
    await userEvent.click(items[0]);
    await userEvent.click(items[1]);
    expect(requestedModels).toEqual([]);
    expect(requestedDetails).toEqual([]);

    // Go to Stage에 호버하면 9개 GLB가 1회 프리로드되고 상세 API는 목록 캐시로 대체된다
    await userEvent.hover(screen.getByRole('link', { name: 'Go to Stage' }));
    await waitFor(() => {
      expect(requestedModels).toHaveLength(MODEL_URLS.length);
    });
    expect(new Set(requestedModels)).toEqual(new Set(MODEL_URLS));
    expect(requestedDetails).toEqual([]);

    // 다른 곡으로 전환해 다시 Go to Stage에 호버해도 GLB를 중복 요청하지 않는다
    await userEvent.click(items[0]);
    await userEvent.hover(screen.getByRole('link', { name: 'Go to Stage' }));
    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
    expect(requestedModels).toHaveLength(MODEL_URLS.length);
    expect(requestedDetails).toEqual([]);
  });

  it('목록 캐시 없이 스테이지로 직접 진입하면 상세 API를 호출해 곡을 불러온다', async () => {
    const requestedDetails: string[] = [];

    server.use(
      http.get('/api/musics/:id', ({ params }) => {
        requestedDetails.push(String(params.id));
        return HttpResponse.json(firstTrack);
      })
    );

    visit(`/stage/${firstTrack.id}`);

    expect(await screen.findByRole('button', { name: 'Show Controller' })).toBeInTheDocument();
    expect(requestedDetails).toEqual([firstTrack.id]);
  });
});
