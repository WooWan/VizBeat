import '@/__test__/skipGpuDraw';
import '@/styles/globals.css';
import { createToneUrl, playingAudios } from '@/__test__/browserMedia';
import { generateMockMusic } from '@/__test__/mock';
import { routeTree } from '@/routeTree.gen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router';
import { http, HttpResponse, passthrough } from 'msw';
import { setupWorker } from 'msw/browser';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';

// 첫 셰이더 컴파일이 오래 걸리면 자동재생 확인이 2초 제한에 걸리므로, 허용된 환경으로 고정한다.
vi.mock('can-autoplay', () => ({ default: { audio: async () => ({ result: true }) } }));

const previewUrl = createToneUrl(60);
const trackUrl = createToneUrl(60);
const music = generateMockMusic({
  title: 'Yesterday',
  albumCover: '/images/vinyl_record.png',
  musicUrl: previewUrl,
  bassUrl: trackUrl,
  guitarUrl: trackUrl,
  drumUrl: trackUrl,
  pianoUrl: trackUrl,
  vocalUrl: trackUrl,
  otherUrl: trackUrl
});

const worker = setupWorker(
  http.get('/api/musics', () => HttpResponse.json([music])),
  http.get('/api/musics/:id', () => HttpResponse.json(music))
);

const button = (name: string) => page.getByRole('button', { name, exact: true });
const playingSources = () => playingAudios().map((audio) => audio.src);

async function visitMusics() {
  const queryClient = new QueryClient();
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: ['/musics'] })
  });

  await render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>
  );

  return { goBack: () => router.history.back() };
}

const aroundCenter = (canvas: HTMLElement) => ({
  force: true,
  position: { x: canvas.clientWidth / 2 + Math.random() * 10, y: canvas.clientHeight / 2 }
});

// 앨범은 DOM에 없으므로, 화면 가운데에서 커서가 포인터로 바뀌면 앨범이 뜬 것으로 본다.
async function waitForAlbum() {
  await expect
    .poll(async () => {
      const canvas = document.querySelector('canvas');
      if (canvas) await userEvent.hover(canvas, aroundCenter(canvas));
      return document.body.style.cursor;
    })
    .toBe('pointer');
}

async function clickAlbum() {
  await waitForAlbum();
  const canvas = document.querySelector('canvas')!;
  await userEvent.click(canvas, aroundCenter(canvas));
}

async function selectMusic() {
  await waitForAlbum();
  await page.getByRole('listitem').click();
}

const expectKeepsPlaying = async () => {
  await expect.poll(playingSources).toEqual([previewUrl]);
  const [audio] = playingAudios();
  const startedAt = audio.currentTime;
  await expect.poll(() => audio.currentTime - startedAt).toBeGreaterThan(1.5);
};

const goHome = async () => {
  await page.getByRole('link', { name: 'Vizbeat' }).click();
  await expect.element(page.getByRole('link', { name: '시작하기' })).toBeVisible();
};

const goToStage = async () => {
  await button('Go to Stage').click();
  await expect.element(button('Show Controller')).toBeVisible();
};

describe('페이지를 옮겨 다니며 음악 듣기', () => {
  beforeAll(() => worker.start({ quiet: true }));
  beforeEach(() => {
    document.body.style.cursor = '';
  });
  afterEach(() => worker.resetHandlers());
  afterAll(() => worker.stop());

  it('미리듣기 중에 홈으로 나가면 음악이 멈춘다', async () => {
    await visitMusics();
    await selectMusic();
    await expect.poll(playingSources).toEqual([previewUrl]);

    await goHome();

    await expect.poll(playingSources).toEqual([]);
  });

  it('미리듣기 중에 홈으로 나갔다가 뒤로 오면 선택한 곡 없이 처음 상태로 보인다', async () => {
    const { goBack } = await visitMusics();
    await selectMusic();
    await expect.element(button('Go to Stage')).toBeVisible();

    await goHome();
    goBack();

    await expect.element(button('Play')).toBeVisible();
    await expect.element(button('Go to Stage')).not.toBeInTheDocument();
  });

  it('스테이지로 가면 미리듣기가 멈추고 여섯 트랙이 함께 재생된다', async () => {
    await visitMusics();
    await selectMusic();
    await expect.poll(playingSources).toEqual([previewUrl]);

    await goToStage();

    await expect.poll(() => playingSources().length).toBe(6);
    expect(playingSources()).not.toContain(previewUrl);
  });

  it('스테이지에서 재생하다 뒤로 오면 플레이 버튼 한 번으로 미리듣기가 재생된다', async () => {
    const { goBack } = await visitMusics();
    await selectMusic();
    await goToStage();
    await expect.poll(() => playingSources().length).toBe(6);

    goBack();
    await waitForAlbum();
    await expect.poll(playingSources).toEqual([]);
    await button('Play').click();

    await expect.poll(playingSources).toEqual([previewUrl]);
  });

  it('스테이지에서 음소거한 악기는 다시 들어오면 음소거가 풀려 있다', async () => {
    const { goBack } = await visitMusics();
    await selectMusic();
    await goToStage();
    await button('Show Controller').click();
    await button('Mute guitar').click();
    await expect.element(button('Unmute guitar')).toBeVisible();

    goBack();
    await selectMusic();
    await goToStage();

    await expect.element(button('Mute guitar')).toBeInTheDocument();
  });

  it('3D 앨범을 클릭하면 재생되고, 다시 클릭하면 멈춘다', async () => {
    await visitMusics();

    await clickAlbum();
    await expect.poll(playingSources).toEqual([previewUrl]);
    await expect.element(button('Pause')).toBeVisible();

    await clickAlbum();
    await expect.poll(playingSources).toEqual([]);
    await expect.element(button('Play')).toBeVisible();
  });

  it('3D 화면을 스크롤하면 선택이 풀리고, 스크롤한 자리에서 다시 고르면 계속 재생된다', async () => {
    await visitMusics();
    await clickAlbum();
    await expect.poll(playingSources).toEqual([previewUrl]);

    const scrollFinished = new Promise((resolve) =>
      document.addEventListener('scrollend', resolve, { capture: true, once: true })
    );
    await userEvent.wheel(document.querySelector('canvas')!.parentElement!, { delta: { y: 300 } });
    await expect.poll(playingSources).toEqual([]);

    await scrollFinished;
    await page.getByRole('listitem').click();
    await expectKeepsPlaying();
  });

  it('3D 앨범이 뜨기 전에도 목록에서 곡을 고를 수 있고, 앨범이 뜬 뒤에도 계속 재생된다', async () => {
    const cover = Promise.withResolvers<void>();
    onTestFinished(() => cover.resolve());
    worker.use(
      http.get('/api/musics', () => HttpResponse.json([{ ...music, albumCover: '/images/stage.png' }])),
      http.get('/images/stage.png', async () => {
        await cover.promise;
        return passthrough();
      })
    );
    await visitMusics();
    await page.getByRole('listitem').click();
    await expectKeepsPlaying();
    await expect.element(page.getByRole('listitem')).toBeVisible();

    cover.resolve();
    await expectKeepsPlaying();

    await clickAlbum();
    await expect.poll(playingSources).toEqual([]);
  });
});
