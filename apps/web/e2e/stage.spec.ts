import { createMusic, expect, mockMusicApi, playingAudioPaths, test } from './fixtures';

const music = createMusic('yesterday', 'Yesterday', 'The Beatles');

test.describe('/stage 스테이지 이동 및 컨트롤러', () => {
  test.beforeEach(async ({ page }) => {
    await mockMusicApi(page, [music]);
  });

  test('미리듣기 중 스테이지로 이동하면 미리듣기가 멈추고, 뒤로 돌아오면 Play 한 번으로 다시 재생된다', async ({
    page
  }) => {
    await page.goto('/musics');
    await page.getByRole('listitem').filter({ hasText: music.title }).click();
    await expect.poll(() => playingAudioPaths(page)).toEqual([music.musicUrl]);

    await page.getByRole('button', { name: 'Go to Stage' }).click();
    await expect(page).toHaveURL(`/stage/${music.id}`);
    await expect(page.getByRole('button', { name: 'Show Controller' })).toBeVisible();
    await expect.poll(() => playingAudioPaths(page)).toEqual([]);

    await page.goBack();
    await expect(page).toHaveURL('/musics');
    await page.getByRole('button', { name: 'Play' }).click();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
    await expect.poll(() => playingAudioPaths(page)).toEqual([music.musicUrl]);
  });

  test('스테이지에서 음소거한 악기는 나갔다가 다시 들어오면 초기화되어 있다', async ({ page }) => {
    await page.goto('/musics');
    await page.getByRole('listitem').filter({ hasText: music.title }).click();
    await page.getByRole('button', { name: 'Go to Stage' }).click();

    await page.getByRole('button', { name: 'Show Controller' }).click();
    await page.getByRole('button', { name: 'Mute guitar' }).click();
    await expect(page.getByRole('button', { name: 'Unmute guitar' })).toBeVisible();

    await page.goBack();
    await page.getByRole('listitem').filter({ hasText: music.title }).click();
    await page.getByRole('button', { name: 'Go to Stage' }).click();

    await page.getByRole('button', { name: 'Show Controller' }).click();
    await expect(page.getByRole('button', { name: 'Mute guitar' })).toBeVisible();
  });
});
