import { downloadBlob } from './downloadBlob';

describe('downloadBlob', () => {
  it('Blob을 지정한 이름으로 내려받고, 지연 후 URL을 해제한다', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const clicked = new Promise<HTMLAnchorElement>((resolve) =>
      document.addEventListener(
        'click',
        (event) => {
          event.preventDefault();
          resolve(event.target as HTMLAnchorElement);
        },
        { once: true }
      )
    );

    downloadBlob(new Blob(['audio-data'], { type: 'audio/mp4' }), 'song.m4a');

    const link = await clicked;
    expect(link.download).toBe('song.m4a');
    expect(link.isConnected).toBe(false);
    expect(await (await fetch(link.href)).text()).toBe('audio-data');

    vi.runAllTimers();
    await expect(fetch(link.href)).rejects.toThrow();
  });
});
