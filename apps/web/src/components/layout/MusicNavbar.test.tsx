import prepareReactQueryWrapper from '@/__test__/prepareReactQueryWrapper';
import { renderWithRouter } from '@/__test__/renderWithRouter';
import MusicsNavbar from '@/components/layout/MusicsNavbar';
import { server } from '@/mocks/server';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';

describe('MusicNavbar', () => {
  beforeEach(() => {
    renderWithRouter(<MusicsNavbar />, prepareReactQueryWrapper());
  });

  test('음원 리스트를 보여준다', async () => {
    const items = await screen.findAllByRole('listitem');
    expect(items).toHaveLength(2);
  });

  test('음원을 클릭할 경우, 음원 이미지가 변경된다', async () => {
    const items = await screen.findAllByRole('listitem');
    await userEvent.click(items[0]);

    const image = screen.getByRole('img');
    expect(image).toHaveAttribute('src', 'http://mock-album-cover.com');
  });

  test('내 음원이 아닐 경우, delete button이 보이지 않아야 한다.', async () => {
    const items = await screen.findAllByRole('listitem');
    await userEvent.click(items[0]);

    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  test('내 음원일 경우, delete button이 보여야 한다.', async () => {
    const items = await screen.findAllByRole('listitem');
    await userEvent.click(items[1]);

    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
  });

  test('delete button을 클릭한 경우, 삭제되어야 한다', async () => {
    const resolver = vi.fn(() => HttpResponse.json({ success: true }));
    server.use(http.delete('http://localhost:3000/api/musics/:id', resolver));

    const items = await screen.findAllByRole('listitem');
    await userEvent.click(items[1]);
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(resolver).toHaveBeenCalled();
  });
});
