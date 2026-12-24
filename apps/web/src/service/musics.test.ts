import { server } from '@/mocks/server';
import { http, HttpResponse } from 'msw';
import { fetchMusicAudioFile } from './musics';

describe('fetchMusicAudioFile', () => {
  it('음원을 원본 형식 그대로 Blob으로 반환한다', async () => {
    server.use(
      http.get(
        'http://audio.test/drums.m4a',
        () => new HttpResponse('audio-data', { headers: { 'Content-Type': 'audio/mp4' } })
      )
    );

    const blob = await fetchMusicAudioFile('http://audio.test/drums.m4a');

    expect(blob.type).toBe('audio/mp4');
    expect(await blob.text()).toBe('audio-data');
  });

  it('음원 주소가 없으면 실패한다', async () => {
    await expect(fetchMusicAudioFile(null)).rejects.toThrow('url is undefined');
  });
});
