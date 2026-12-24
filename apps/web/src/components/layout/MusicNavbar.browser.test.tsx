import { generateMockMusic } from '@/__test__/mock';
import prepareReactQueryWrapper from '@/__test__/prepareReactQueryWrapper';
import { renderWithRouter } from '@/__test__/renderWithRouter';
import { worker } from '@/__test__/worker';
import MusicsNavbar from '@/components/layout/MusicsNavbar';
import { useMusicStore } from '@/store/music';
import { http, HttpResponse } from 'msw';
import { page } from 'vitest/browser';

const othersMusic = generateMockMusic({ title: 'Others', albumCover: '/images/cdtexture.jpg' });
const myMusic = generateMockMusic({ title: 'Mine', isOwner: true });

const musicItem = (title: string) => page.getByRole('listitem').filter({ hasText: title });
const button = (name: string) => page.getByRole('button', { name, exact: true });

describe('MusicNavbar', () => {
  beforeEach(async () => {
    let musics = [othersMusic, myMusic];
    worker.use(
      http.get('/api/musics', () => HttpResponse.json(musics)),
      http.delete('/api/musics/:id', ({ params }) => {
        musics = musics.filter((music) => music.id !== params.id);
        return HttpResponse.json({ success: true });
      })
    );
    useMusicStore.setState(useMusicStore.getInitialState(), true);
    await renderWithRouter(<MusicsNavbar />, prepareReactQueryWrapper());
  });

  test('음원 리스트를 보여준다', async () => {
    await expect.element(musicItem('Others')).toBeVisible();
    await expect.element(musicItem('Mine')).toBeVisible();
  });

  test('음원을 클릭할 경우, 음원 이미지가 변경된다', async () => {
    await musicItem('Others').click();

    await expect.element(page.getByRole('img', { name: 'album_cover' })).toHaveAttribute('src', othersMusic.albumCover);
  });

  test('내 음원이 아닐 경우, delete button이 보이지 않아야 한다.', async () => {
    await musicItem('Others').click();

    await expect.element(button('Go to Stage')).toBeVisible();
    await expect.element(button('Delete')).not.toBeInTheDocument();
  });

  test('내 음원일 경우, delete button이 보여야 한다.', async () => {
    await musicItem('Mine').click();

    await expect.element(button('Delete')).toBeVisible();
  });

  test('delete button을 클릭한 경우, 목록에서 사라진다', async () => {
    await musicItem('Mine').click();
    await button('Delete').click();

    await expect.element(musicItem('Mine')).not.toBeInTheDocument();
    await expect.element(musicItem('Others')).toBeVisible();
  });
});
