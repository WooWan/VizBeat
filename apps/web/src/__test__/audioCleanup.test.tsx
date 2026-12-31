import { generateMockMusic } from '@/__test__/mock';
import { playingSources } from '@/__test__/mockMedia';
import { server } from '@/mocks/server';
import { routeTree } from '@/routeTree.gen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type * as MultitrackModule from 'multitrack';

vi.mock('@/pages/musics/components/MusicsCanvas', () => ({ default: () => null }));
vi.mock('@/pages/stage/components/StageCanvas', () => ({ default: () => null }));
vi.mock('@/pages/home/components/StarsCanvas', () => ({ default: () => null }));

let allowAutoplay = false;
let sourceError: Error | undefined;

class StubAudioParam {
  value = 1;
  cancelAndHoldAtTime() {
    return this;
  }
  cancelScheduledValues() {
    return this;
  }
  setValueAtTime(v: number) {
    this.value = v;
    return this;
  }
  linearRampToValueAtTime(v: number) {
    this.value = v;
    return this;
  }
}

class StubAudioNode {
  connect(dest: StubAudioNode) {
    return dest;
  }
  disconnect() {}
}

class StubGainNode extends StubAudioNode {
  gain = new StubAudioParam();
}

class StubSourceNode extends StubAudioNode {
  buffer: AudioBuffer | null = null;
  onended: (() => void) | null = null;
  start() {}
  stop() {}
}

class StubAudioContext {
  currentTime = 0;
  sampleRate = 48000;
  state: AudioContextState = 'suspended';
  destination = new StubAudioNode();

  createGain() {
    return new StubGainNode() as unknown as GainNode;
  }
  createBufferSource() {
    return new StubSourceNode() as unknown as AudioBufferSourceNode;
  }
  async resume() {
    if (allowAutoplay) {
      this.state = 'running';
    }
  }
  async close() {
    this.state = 'closed';
  }
}

vi.mock('multitrack', async (importOriginal) => {
  const actual = await importOriginal<typeof MultitrackModule>();
  const stubBuffer = {
    sampleRate: 48000,
    length: 48000 * 4,
    duration: 4,
    numberOfChannels: 2,
    getChannelData: () => new Float32Array(48000 * 4),
    copyFromChannel: () => {},
    copyToChannel: () => {}
  } as unknown as AudioBuffer;

  return {
    ...actual,
    createMultitrack: (options: Parameters<typeof actual.createMultitrack>[0]) =>
      actual.createMultitrack({
        ...options,
        audioContext: new StubAudioContext() as unknown as AudioContext,
        createSource: () =>
          actual.createMemoryTrackSource({ buffer: stubBuffer, chunkDuration: 2, failOnOpen: sourceError })
      })
  };
});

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
    allowAutoplay = false;
    sourceError = undefined;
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

  it('스템 디코딩을 지원하지 않으면 음악 목록으로 돌아갈 수 있다', async () => {
    sourceError = new DOMException('Unsupported codec', 'NotSupportedError');
    visit(`/stage/${music.id}`);

    expect(await screen.findByRole('alert')).toHaveTextContent('preview the original');
    expect(screen.getByRole('link', { name: 'Back to musics' })).toHaveAttribute('href', '/musics');
    expect(screen.queryByRole('button', { name: 'Play' })).not.toBeInTheDocument();
  });

  it('미리듣기 중에 스테이지로 가면 미리듣기가 멈춘다', async () => {
    visit('/musics');
    await selectMusic();

    await userEvent.click(screen.getByRole('button', { name: 'Go to Stage' }));

    expect(await screen.findByRole('button', { name: 'Show Controller' })).toBeInTheDocument();
    expect(playingSources()).toEqual([]);
  });

  it('스테이지에서 재생하다 뒤로 오면 플레이 버튼 한 번으로 미리듣기가 재생된다', async () => {
    const { goBack } = visit('/musics');
    await selectMusic();
    await userEvent.click(screen.getByRole('button', { name: 'Go to Stage' }));
    await screen.findByRole('button', { name: 'Show Controller' });

    allowAutoplay = true;
    await userEvent.click(screen.getAllByRole('button', { name: 'Play' })[0]);
    expect(await screen.findAllByRole('button', { name: 'Pause' })).toHaveLength(2);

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
