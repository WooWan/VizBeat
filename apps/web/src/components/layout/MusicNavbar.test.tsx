import prepareReactQueryWrapper from '@/__test__/prepareReactQueryWrapper';
import { renderWithRouter } from '@/__test__/renderWithRouter';
import MusicsNavbar from '@/components/layout/MusicsNavbar';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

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
});
