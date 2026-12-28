import Dropzone from '@/components/dropzone/Dropzone';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MusicUploadForm from '@/components/form/MusicUploadForm';
import prepareReactQueryWrapper from '@/__test__/prepareReactQueryWrapper';
import React from 'react';
import { generateMockTrack } from '@/__test__/mock';

vi.mock('music-metadata', () => ({
  parseBlob: vi.fn().mockResolvedValue({
    common: {
      title: 'Mock Title',
      artist: 'Mock Artist',
      picture: [
        {
          format: 'image/png',
          data: new Uint8Array([1, 2, 3, 4])
        }
      ]
    }
  })
}));

describe('Dropzone', () => {
  //react query setup
  const setSelectedTrack = vi.fn();
  const setImagePreview = vi.fn();
  global.URL.createObjectURL = vi.fn().mockReturnValue('mocked-url');

  beforeEach(() => {
    setSelectedTrack.mockClear();
    setImagePreview.mockClear();
  });

  const setUp = () => {
    const Wrapper = prepareReactQueryWrapper();
    const closeModal = vi.fn();
    const mockTrack = generateMockTrack();
    render(<Dropzone setSelectedTrack={setSelectedTrack} setImagePreview={setImagePreview} />);
    render(
      <Wrapper>
        <MusicUploadForm closeModal={closeModal} selectedTrack={mockTrack} />
      </Wrapper>
    );
  };

  it('Dropzone processes dropped file and updates state', async () => {
    setUp();
    const dropzone = screen.getByLabelText('dropzone');

    // Prepare a fake File object
    const file = new File(['audio-content'], 'sample.mp3', { type: 'audio/mp3' });

    await userEvent.upload(dropzone!, file);

    await waitFor(() => {
      expect(setSelectedTrack).toBeCalledWith({
        id: '',
        title: 'Mock Title',
        artist: 'Mock Artist',
        albumCover: new Blob([new Uint8Array([1, 2, 3, 4])]),
        audioFile: file
      });

      expect(setImagePreview).toBeCalledWith('mocked-url');
    });
  });

  it('단일 파일 드래그 앤 드롭 시 accept 상태를 표시하고 파일을 처리한다', async () => {
    render(<Dropzone setSelectedTrack={setSelectedTrack} setImagePreview={setImagePreview} />);
    const input = screen.getByLabelText('dropzone');
    const container = input.closest('label')!;
    const file = new File(['audio-content'], 'dropped.mp3', { type: 'audio/mp3' });

    fireEvent.dragOver(container, { dataTransfer: { files: [file] } });
    expect(container).toHaveAttribute('data-drag-state', 'accept');

    fireEvent.drop(container, { dataTransfer: { files: [file] } });
    expect(container).toHaveAttribute('data-drag-state', 'idle');

    await waitFor(() => {
      expect(setSelectedTrack).toHaveBeenCalledWith(expect.objectContaining({ audioFile: file, title: 'Mock Title' }));
      expect(setImagePreview).toHaveBeenCalledWith('mocked-url');
    });
  });

  it('여러 파일을 드래그 앤 드롭하면 reject 상태를 표시하고 파일을 무시한다', () => {
    render(<Dropzone setSelectedTrack={setSelectedTrack} setImagePreview={setImagePreview} />);
    const container = screen.getByLabelText('dropzone').closest('label')!;
    const files = [new File(['a'], 'a.mp3', { type: 'audio/mp3' }), new File(['b'], 'b.mp3', { type: 'audio/mp3' })];

    fireEvent.dragOver(container, { dataTransfer: { files } });
    expect(container).toHaveAttribute('data-drag-state', 'reject');

    fireEvent.drop(container, { dataTransfer: { files } });
    expect(container).toHaveAttribute('data-drag-state', 'idle');
    expect(setSelectedTrack).not.toHaveBeenCalled();
  });

  it('자식 요소로 이동할 때는 드래그 상태를 유지하고 영역을 벗어나면 초기화한다', () => {
    render(<Dropzone setSelectedTrack={setSelectedTrack} setImagePreview={setImagePreview} />);
    const container = screen.getByLabelText('dropzone').closest('label')!;
    const text = screen.getByText('Drag and drop an audio file');
    const file = new File(['a'], 'a.mp3', { type: 'audio/mp3' });

    fireEvent.dragEnter(container, { dataTransfer: { files: [file] } });
    expect(container).toHaveAttribute('data-drag-state', 'accept');

    fireEvent.dragEnter(text, { dataTransfer: { files: [file] } });
    fireEvent.dragLeave(container);
    expect(container).toHaveAttribute('data-drag-state', 'accept');

    fireEvent.dragLeave(text);
    expect(container).toHaveAttribute('data-drag-state', 'idle');
  });

  it('같은 파일을 다시 선택해도 정상적으로 처리된다', async () => {
    render(<Dropzone setSelectedTrack={setSelectedTrack} setImagePreview={setImagePreview} />);
    const input = screen.getByLabelText('dropzone');
    const file = new File(['audio-content'], 'same.mp3', { type: 'audio/mp3' });

    await userEvent.upload(input, file);
    await waitFor(() => expect(setSelectedTrack).toHaveBeenCalledTimes(1));

    await userEvent.upload(input, file);
    await waitFor(() => expect(setSelectedTrack).toHaveBeenCalledTimes(2));
  });
});
