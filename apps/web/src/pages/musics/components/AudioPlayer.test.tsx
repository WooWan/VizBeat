import { generateMockMusic } from '@/__test__/mock';
import { playingSources } from '@/__test__/mockMedia';
import AudioPlayer from '@/pages/musics/components/AudioPlayer';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Music } from 'api/contract';
import { useState } from 'react';

const musics = ['First', 'Second', 'Last'].map((title) =>
  generateMockMusic({ title, musicUrl: `http://audio.test/${title}.m4a` })
);
const [first, second, last] = musics;

const click = (name: string) => userEvent.click(screen.getByRole('button', { name }));
const getAudio = (container: HTMLElement) => {
  const audio = container.querySelector('audio');
  if (!audio) throw new Error('Expected audio element');
  return audio;
};

function AudioPlayerHarness({ musics: tracks }: { musics: Music[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  return <AudioPlayer musics={tracks} selectedId={selectedId} onSelect={setSelectedId} />;
}

const renderPlayer = (list: Music[] = []) => render(<AudioPlayerHarness musics={list} />);

function expectNowPlaying(music: Music) {
  expect(screen.getByRole('heading', { name: music.title })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  expect(playingSources()).toEqual([music.musicUrl]);
}

function expectStopped() {
  expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  expect(playingSources()).toEqual([]);
}

describe('AudioPlayer', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('플레이 버튼을 누르면 첫 곡이 재생된다', async () => {
    renderPlayer(musics);
    expectStopped();

    await click('Play');

    expectNowPlaying(first);
  });

  it('정지 버튼을 누르면 멈추고, 다시 누르면 같은 곡이 이어서 재생된다', async () => {
    renderPlayer(musics);
    await click('Play');

    await click('Pause');
    expectStopped();

    await click('Play');
    expectNowPlaying(first);
  });

  it('다음 버튼을 누르면 다음 곡만 재생된다', async () => {
    renderPlayer(musics);
    await click('Play');

    await click('Skip Forward');

    expectNowPlaying(second);
  });

  it('이전 버튼을 누르면 이전 곡으로 돌아간다', async () => {
    renderPlayer(musics);
    await click('Play');
    await click('Skip Forward');

    await click('Skip Back');

    expectNowPlaying(first);
  });

  it('첫 곡에서 이전 버튼을 누르면 마지막 곡, 다시 다음 버튼을 누르면 첫 곡이 재생된다', async () => {
    renderPlayer(musics);
    await click('Play');

    await click('Skip Back');
    expectNowPlaying(last);

    await click('Skip Forward');
    expectNowPlaying(first);
  });

  it('선택된 곡이 없을 때 이전 버튼을 누르면 마지막 곡이 재생된다', async () => {
    renderPlayer(musics);

    await click('Skip Back');

    expectNowPlaying(last);
  });

  it('곡이 한 곡뿐일 때 다음 버튼을 눌러도 계속 재생된다', async () => {
    renderPlayer([first]);
    await click('Play');

    await click('Skip Forward');

    expectNowPlaying(first);
  });

  it('음악 목록이 없으면 버튼을 눌러도 재생되지 않는다', async () => {
    renderPlayer();

    await click('Play');
    await click('Skip Forward');
    await click('Skip Back');

    expectStopped();
  });

  it('곡이 끝나면 플레이 버튼으로 돌아온다', async () => {
    const { container } = renderPlayer(musics);
    await click('Play');

    fireEvent.ended(getAudio(container));

    expectStopped();
  });

  it('재생 시간이 갱신되면 현재 시간과 전체 시간이 표시된다', async () => {
    const { container } = renderPlayer(musics);
    await click('Play');

    const audio = getAudio(container);
    Object.defineProperty(audio, 'duration', { value: 125, configurable: true });
    audio.currentTime = 35;

    fireEvent.loadedData(audio);
    fireEvent.timeUpdate(audio);

    expect(screen.getByText('00:35')).toBeInTheDocument();
    expect(screen.getByText('02:05')).toBeInTheDocument();
  });

  it('재생 위치 슬라이더를 움직이면 해당 시간으로 이동한다', async () => {
    const { container } = renderPlayer(musics);
    await click('Play');
    const audio = getAudio(container);
    Object.defineProperty(audio, 'duration', { value: 120, configurable: true });
    fireEvent.loadedData(audio);
    fireEvent.change(screen.getByRole('slider', { name: 'Seek' }), { target: { value: '45' } });
    expect(audio.currentTime).toBe(45);
  });

  it('브라우저가 재생을 거부하면 플레이 버튼으로 돌아온다', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new DOMException('', 'NotAllowedError'));
    renderPlayer(musics);

    await click('Play');

    expectStopped();
  });

  it('첫 곡이 로딩되는 중에 다음 곡으로 넘겨도 다음 곡이 재생 중으로 보인다', async () => {
    const firstPlay = Promise.withResolvers<void>();
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockReturnValueOnce(firstPlay.promise);
    const { container } = renderPlayer(musics);
    await click('Play');
    await click('Skip Forward');

    await act(async () => firstPlay.reject(new DOMException('', 'AbortError')));
    fireEvent.pause(getAudio(container));

    expectNowPlaying(second);
  });
});
