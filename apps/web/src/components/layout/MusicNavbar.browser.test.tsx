import { generateMockMusic } from '@/__test__/mock';
import prepareReactQueryWrapper from '@/__test__/prepareReactQueryWrapper';
import { renderWithRouter } from '@/__test__/renderWithRouter';
import { worker } from '@/__test__/worker';
import MusicsNavbar from '@/components/layout/MusicsNavbar';
import { useMusicStore } from '@/store/music';
import { http, HttpResponse } from 'msw';
import { page } from 'vitest/browser';

const yesterday = generateMockMusic({ title: 'Yesterday', albumCover: '/images/cdtexture.jpg' });
const letItBe = generateMockMusic({ title: 'Let It Be' });

const musicItem = (title: string) => page.getByRole('listitem').filter({ hasText: title });

describe('MusicNavbar', () => {
  beforeEach(async () => {
    worker.use(http.get('/api/musics', () => HttpResponse.json([yesterday, letItBe])));
    useMusicStore.setState(useMusicStore.getInitialState(), true);
    await renderWithRouter(<MusicsNavbar />, prepareReactQueryWrapper());
  });

  test('음원 리스트를 보여준다', async () => {
    await expect.element(musicItem('Yesterday')).toBeVisible();
    await expect.element(musicItem('Let It Be')).toBeVisible();
  });

  test('음원을 클릭할 경우, 음원 이미지가 변경된다', async () => {
    await musicItem('Yesterday').click();

    await expect.element(page.getByRole('img', { name: 'album_cover' })).toHaveAttribute('src', yesterday.albumCover);
  });
});
