import AudioPlayer from '@/components/audio-player/AudioPlayer';
import { useMusicStore } from '@/store/music';
import type { Music } from 'api/contract';
import { render, fireEvent, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { generateMockMusic } from '@/__test__/mock';

describe('AudioPlayer', () => {
  let musics: Music[];

  const getAudio = (container: HTMLElement) => container.querySelector('audio')!;

  beforeEach(() => {
    useMusicStore.setState(useMusicStore.getInitialState(), true);
    musics = Array.from({ length: 5 }, generateMockMusic);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should render the component', () => {
    render(<AudioPlayer />);
    const playButton = screen.getByLabelText('Play');
    expect(playButton).toBeInTheDocument();
  });

  it('플레이 버튼을 누를 시 정지 버튼으로 바뀐다.', async () => {
    render(<AudioPlayer musics={musics} />);
    const playButton = screen.getByLabelText('Play');

    fireEvent.click(playButton);

    expect(screen.getByLabelText('Pause')).toBeInTheDocument();
  });

  it('다음 버튼을 누를 때 음악이 바뀐다.', async () => {
    const user = userEvent.setup();

    render(<AudioPlayer musics={musics} />);

    // // Initially set the selected music
    act(() => {
      useMusicStore.getState().api.selectAudio(musics[0]);
    });

    await user.click(screen.getByLabelText('Skip Forward'));

    const selectedMusic = useMusicStore.getState().musicInfo;

    expect(selectedMusic).toEqual(musics[1]);
    expect(screen.getByLabelText('Pause')).toBeInTheDocument();
  });

  it('다음 버튼을 누르고 음악이 마지막이라면 처음 음악으로 바뀐다.', async () => {
    const user = userEvent.setup();

    render(<AudioPlayer musics={musics} />);

    // // Initially set the selected music
    act(() => {
      useMusicStore.getState().api.selectAudio(musics[musics.length - 1]);
    });

    await user.click(screen.getByLabelText('Skip Forward'));

    const selectedMusic = useMusicStore.getState().musicInfo;

    expect(selectedMusic).toEqual(musics[0]);
    expect(screen.getByLabelText('Pause')).toBeInTheDocument();
  });

  it('이전 버튼을 누를 때 음악이 바뀐다.', async () => {
    const user = userEvent.setup();

    render(<AudioPlayer musics={musics} />);

    act(() => {
      useMusicStore.getState().api.selectAudio(musics[1]);
    });

    await user.click(screen.getByLabelText('Skip Back'));

    const selectedMusic = useMusicStore.getState().musicInfo;

    expect(selectedMusic).toEqual(musics[0]);
    expect(screen.getByLabelText('Pause')).toBeInTheDocument();
  });

  it('이전 버튼을 누르고 음악이 처음이라면 마지막 음악으로 바뀐다.', async () => {
    const user = userEvent.setup();

    render(<AudioPlayer musics={musics} />);

    act(() => {
      useMusicStore.getState().api.selectAudio(musics[0]);
    });

    await user.click(screen.getByLabelText('Skip Back'));

    const selectedMusic = useMusicStore.getState().musicInfo;

    expect(selectedMusic).toEqual(musics[musics.length - 1]);
    expect(screen.getByLabelText('Pause')).toBeInTheDocument();
  });

  it('음악 목록이 없으면 이전 버튼을 눌러도 재생되지 않는다.', () => {
    render(<AudioPlayer />);

    fireEvent.click(screen.getByLabelText('Skip Back'));

    expect(screen.getByLabelText('Play')).toBeInTheDocument();
  });

  it('곡이 끝나면 플레이 버튼으로 돌아온다.', () => {
    const { container } = render(<AudioPlayer musics={musics} />);
    fireEvent.click(screen.getByLabelText('Play'));

    fireEvent.ended(getAudio(container));

    expect(screen.getByLabelText('Play')).toBeInTheDocument();
  });

  it('재생이 거부되면 플레이 버튼으로 돌아온다.', async () => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new DOMException('', 'NotAllowedError'));
    render(<AudioPlayer musics={musics} />);

    fireEvent.click(screen.getByLabelText('Play'));

    expect(await screen.findByLabelText('Play')).toBeInTheDocument();
  });

  it('곡을 바꿀 때 이전 곡의 재생 취소와 pause 이벤트가 새 곡의 재생 상태를 덮지 않는다.', async () => {
    let abortFirstPlay = () => {};
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementationOnce(
      () => new Promise((_, reject) => (abortFirstPlay = () => reject(new DOMException('', 'AbortError'))))
    );
    const { container } = render(<AudioPlayer musics={musics} />);
    fireEvent.click(screen.getByLabelText('Play'));
    fireEvent.click(screen.getByLabelText('Skip Forward'));

    const audio = getAudio(container);
    vi.spyOn(audio, 'paused', 'get').mockReturnValue(false);
    await act(async () => abortFirstPlay());
    fireEvent.pause(audio);

    expect(audio).toHaveAttribute('src', musics[1].musicUrl);
    expect(screen.getByLabelText('Pause')).toBeInTheDocument();
  });

  it('언마운트되면 오디오를 정지한다.', () => {
    const { unmount } = render(<AudioPlayer musics={musics} />);
    fireEvent.click(screen.getByLabelText('Play'));
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause');

    unmount();

    expect(pause).toHaveBeenCalled();
  });
});
