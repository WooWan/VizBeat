import { createToneUrl, playingAudios, playingSources } from '@/__test__/browserMedia';
import { generateMockMusic } from '@/__test__/mock';
import { worker } from '@/__test__/worker';
import AudioPlayer from '@/components/audio-player/AudioPlayer';
import { useMusicStore } from '@/store/music';
import { http, HttpResponse } from 'msw';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

const musics = ['First', 'Second', 'Last'].map((title) => generateMockMusic({ title }));
const [first, second, last] = musics;

const button = (name: string) => page.getByRole('button', { name, exact: true });
const click = (name: string) => button(name).click();
const getAudio = () => document.querySelector('audio')!;

async function expectNowPlaying(music: (typeof musics)[number]) {
  await expect.element(page.getByRole('heading', { name: music.title })).toBeVisible();
  await expect.poll(playingSources).toEqual([music.musicUrl]);
  await expect.element(button('Pause')).toBeVisible();
}

async function expectStopped() {
  await expect.element(button('Play')).toBeVisible();
  await expect.poll(playingSources).toEqual([]);
}

describe('AudioPlayer', () => {
  beforeEach(() => {
    useMusicStore.setState(useMusicStore.getInitialState(), true);
  });

  it('플레이 버튼을 누르면 첫 곡이 재생된다', async () => {
    await render(<AudioPlayer musics={musics} />);
    await expectStopped();

    await click('Play');

    await expectNowPlaying(first);
  });

  it('정지 버튼을 누르면 멈추고, 다시 누르면 같은 곡이 이어서 재생된다', async () => {
    await render(<AudioPlayer musics={musics} />);
    await click('Play');
    await expectNowPlaying(first);

    await click('Pause');
    await expectStopped();
    const pausedAt = getAudio().currentTime;

    await click('Play');
    await expectNowPlaying(first);
    expect(playingAudios()[0].currentTime).toBeGreaterThanOrEqual(pausedAt);
  });

  it('다음 버튼을 누르면 다음 곡만 재생된다', async () => {
    await render(<AudioPlayer musics={musics} />);
    await click('Play');

    await click('Skip Forward');

    await expectNowPlaying(second);
  });

  it('이전 버튼을 누르면 이전 곡으로 돌아간다', async () => {
    await render(<AudioPlayer musics={musics} />);
    await click('Play');
    await click('Skip Forward');
    await expectNowPlaying(second);

    await click('Skip Back');

    await expectNowPlaying(first);
  });

  it('첫 곡에서 이전 버튼을 누르면 마지막 곡, 다시 다음 버튼을 누르면 첫 곡이 재생된다', async () => {
    await render(<AudioPlayer musics={musics} />);
    await click('Play');

    await click('Skip Back');
    await expectNowPlaying(last);

    await click('Skip Forward');
    await expectNowPlaying(first);
  });

  it('음악 목록이 없으면 버튼을 눌러도 재생되지 않는다', async () => {
    await render(<AudioPlayer />);

    await click('Play');
    await click('Skip Forward');
    await click('Skip Back');

    await expectStopped();
  });

  it('곡이 끝나면 플레이 버튼으로 돌아온다', async () => {
    await render(<AudioPlayer musics={[generateMockMusic({ musicUrl: createToneUrl(0.5) })]} />);

    await click('Play');

    await expect.poll(() => getAudio().ended).toBe(true);
    await expectStopped();
  });

  it('브라우저가 재생을 거부하면 플레이 버튼으로 돌아온다', async () => {
    using play = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockRejectedValue(new DOMException('', 'NotAllowedError'));
    await render(<AudioPlayer musics={musics} />);

    await click('Play');

    await expect.poll(() => play.mock.calls.length).toBe(1);
    await expectStopped();
  });

  it('음원을 불러오지 못하면 플레이 버튼으로 돌아온다', async () => {
    worker.use(http.get('/missing.wav', () => new HttpResponse(null, { status: 404 })));
    await render(<AudioPlayer musics={[generateMockMusic({ musicUrl: '/missing.wav' })]} />);

    await click('Play');

    await expect.poll(() => getAudio().error).not.toBeNull();
    await expectStopped();
  });

  it('첫 곡이 로딩되는 중에 다음 곡으로 넘겨도 다음 곡이 재생된다', async () => {
    const loading = Promise.withResolvers<HttpResponse<null>>();
    onTestFinished(() => loading.resolve(new HttpResponse(null)));
    worker.use(http.get('/loading.wav', () => loading.promise));
    await render(<AudioPlayer musics={[generateMockMusic({ musicUrl: '/loading.wav' }), second]} />);
    await click('Play');
    await expect.element(button('Pause')).toBeVisible();

    await click('Skip Forward');

    await expectNowPlaying(second);
  });
});
