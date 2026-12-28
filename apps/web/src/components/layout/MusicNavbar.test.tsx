import prepareReactQueryWrapper from '@/__test__/prepareReactQueryWrapper';
import { renderWithRouter } from '@/__test__/renderWithRouter';
import MusicsNavbar from '@/components/layout/MusicsNavbar';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';

function MusicsNavbarHarness() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  return (
    <MusicsNavbar
      selectedId={selectedId}
      onSelect={setSelectedId}
      onToggle={(id) => setSelectedId((prev) => (prev === id ? null : id))}
    />
  );
}

describe('MusicNavbar', () => {
  beforeEach(() => {
    renderWithRouter(<MusicsNavbarHarness />, prepareReactQueryWrapper());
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

  test('같은 음원을 다시 클릭하면 선택이 해제되고, 세 번째 클릭하면 다시 재생된다', async () => {
    const items = await screen.findAllByRole('listitem');
    await userEvent.click(items[0]);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();

    await userEvent.click(items[0]);
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();

    await userEvent.click(items[0]);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
  });
});
