import { downloadBlob } from './downloadBlob';

describe('downloadBlob', () => {
  it('Blob URL로 다운로드를 실행하고 지연 후 해제한다.', ({ onTestFinished }) => {
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });

    using createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-audio');
    using revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    using clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      expect(this.isConnected).toBe(true);
      expect(this.href).toBe('blob:mock-audio');
      expect(this.download).toBe('song.m4a');
    });

    const blob = new Blob(['audio-data'], { type: 'audio/mp4' });
    downloadBlob(blob, 'song.m4a');

    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(document.querySelector('a')).toBeNull();
    expect(revokeObjectURL).not.toHaveBeenCalled();

    vi.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-audio');
  });
});
