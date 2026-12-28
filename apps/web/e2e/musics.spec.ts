import { createMusic, expect, mockMusicApi, playingAudioPaths, test } from './fixtures';

const musics = [
  createMusic('track-1', 'First Song', 'Artist A'),
  createMusic('track-2', 'Second Song', 'Artist B'),
  createMusic('track-3', 'Last Song', 'Artist C')
];
const [first, second, last] = musics;

test.describe('/musics 미리듣기', () => {
  test.beforeEach(async ({ page }) => {
    await mockMusicApi(page, musics);
  });

  test('곡 선택 시 실제 오디오가 재생되고 시간이 진행되며, 정지·재개가 동작한다', async ({ page }) => {
    await page.goto('/musics');

    await page.getByRole('listitem').filter({ hasText: first.title }).click();

    await expect(page.getByRole('heading', { name: first.title })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
    await expect.poll(() => playingAudioPaths(page)).toEqual([first.musicUrl]);
    await expect(page.getByText('00:02')).toBeVisible();

    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
    await expect.poll(() => playingAudioPaths(page)).toEqual([]);

    await page.getByRole('button', { name: 'Play' }).click();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
    await expect.poll(() => playingAudioPaths(page)).toEqual([first.musicUrl]);
  });

  test('같은 곡을 다시 클릭하면 선택이 해제되고, 세 번째 클릭하면 다시 재생된다', async ({ page }) => {
    await page.goto('/musics');
    const item = page.getByRole('listitem').filter({ hasText: first.title });

    await item.click();
    await expect.poll(() => playingAudioPaths(page)).toEqual([first.musicUrl]);

    await item.click();
    await expect.poll(() => playingAudioPaths(page)).toEqual([]);
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();

    await item.click();
    await expect.poll(() => playingAudioPaths(page)).toEqual([first.musicUrl]);
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  });

  test('이전·다음 버튼으로 트랙 목록을 순환할 수 있다', async ({ page }) => {
    await page.goto('/musics');

    await page.getByRole('button', { name: 'Play' }).click();
    await expect.poll(() => playingAudioPaths(page)).toEqual([first.musicUrl]);

    await page.getByRole('button', { name: 'Skip Forward' }).click();
    await expect(page.getByRole('heading', { name: second.title })).toBeVisible();
    await expect.poll(() => playingAudioPaths(page)).toEqual([second.musicUrl]);

    await page.getByRole('button', { name: 'Skip Back' }).click();
    await expect.poll(() => playingAudioPaths(page)).toEqual([first.musicUrl]);

    await page.getByRole('button', { name: 'Skip Back' }).click();
    await expect(page.getByRole('heading', { name: last.title })).toBeVisible();
    await expect.poll(() => playingAudioPaths(page)).toEqual([last.musicUrl]);

    await page.getByRole('button', { name: 'Skip Forward' }).click();
    await expect.poll(() => playingAudioPaths(page)).toEqual([first.musicUrl]);
  });

  test('브라우저가 자동재생을 거부하면 Play 버튼 상태로 돌아온다', async ({ page }) => {
    await page.addInitScript(() => {
      HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('blocked', 'NotAllowedError'));
    });
    await page.goto('/musics');

    await page.getByRole('button', { name: 'Play' }).click();

    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
    await expect.poll(() => playingAudioPaths(page)).toEqual([]);
  });

  test('미리듣기 중 홈으로 나가면 멈추고, 뒤로 돌아오면 선택이 초기화되어 있다', async ({ page }) => {
    await page.goto('/musics');
    await page.getByRole('listitem').filter({ hasText: first.title }).click();
    await expect.poll(() => playingAudioPaths(page)).toEqual([first.musicUrl]);

    await page.getByRole('link', { name: 'Vizbeat' }).click();
    await expect(page.getByRole('link', { name: '시작하기' })).toBeVisible();
    await expect.poll(() => playingAudioPaths(page)).toEqual([]);

    await page.goBack();
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Go to Stage' })).toBeHidden();
  });
});
