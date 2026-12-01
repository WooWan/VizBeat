import { downloadBlob, sanitizeFilename } from './downloadBlob';

describe('sanitizeFilename', () => {
  it('replaces illegal filesystem and control characters with underscores', () => {
    expect(sanitizeFilename('a/b\\c:d*e?f"g<h>i|j.m4a')).toBe('a_b_c_d_e_f_g_h_i_j.m4a');
    expect(sanitizeFilename('track\u0000\u001fname.m4a')).toBe('track__name.m4a');
  });

  it('trims surrounding whitespace and falls back to "download" when empty', () => {
    expect(sanitizeFilename('  song.m4a  ')).toBe('song.m4a');
    expect(sanitizeFilename('   ')).toBe('download');
    expect(sanitizeFilename('')).toBe('download');
  });
});

describe('downloadBlob', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('creates an object URL, triggers anchor download, cleans up DOM, and revokes URL after delay', () => {
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-audio');
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    let clickedAnchor: HTMLAnchorElement | null = null;
    let wasConnectedDuringClick = false;
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      clickedAnchor = this;
      wasConnectedDuringClick = this.isConnected;
    });

    const blob = new Blob(['audio-data'], { type: 'audio/mp4' });
    downloadBlob(blob, 'My: Song/Title.m4a');

    expect(createObjectURL).toHaveBeenCalledWith(blob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(wasConnectedDuringClick).toBe(true);
    expect(clickedAnchor).not.toBeNull();
    expect(clickedAnchor!.href).toBe('blob:mock-audio');
    expect(clickedAnchor!.download).toBe('My_ Song_Title.m4a');
    expect(clickedAnchor!.rel).toBe('noopener');
    expect(clickedAnchor!.isConnected).toBe(false);

    expect(revokeObjectURL).not.toHaveBeenCalled();

    vi.advanceTimersByTime(10_000);
    expect(revokeObjectURL).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-audio');
  });
});
