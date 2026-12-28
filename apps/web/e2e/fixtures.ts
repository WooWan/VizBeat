import { expect, test as base, type Page } from '@playwright/test';
import type { Music } from 'api/contract';

// 1x1 transparent PNG
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64'
);

function createSilentWavBuffer(durationSeconds = 2, sampleRate = 8000): Buffer {
  const numSamples = durationSeconds * sampleRate;
  const buffer = Buffer.alloc(44 + numSamples);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + numSamples, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate, 28);
  buffer.writeUInt16LE(1, 32);
  buffer.writeUInt16LE(8, 34); // 8-bit unsigned PCM
  buffer.write('data', 36);
  buffer.writeUInt32LE(numSamples, 40);
  buffer.fill(128, 44); // silence midpoint

  return buffer;
}

const SILENT_WAV = createSilentWavBuffer(2);

export function createMusic(id: string, title: string, artist = 'Test Artist'): Music {
  const base = `/mock-media/${id}`;
  return {
    id,
    title,
    artist,
    albumCover: `${base}/cover.png`,
    musicUrl: `${base}/original.wav`,
    vocalUrl: `${base}/vocal.wav`,
    drumUrl: `${base}/drum.wav`,
    guitarUrl: `${base}/guitar.wav`,
    bassUrl: `${base}/bass.wav`,
    pianoUrl: `${base}/piano.wav`,
    otherUrl: `${base}/other.wav`,
    createdAt: '2026-01-01T00:00:00.000Z',
    userId: 'default'
  };
}

export async function mockMusicApi(page: Page, musics: Music[]) {
  await page.route('**/api/musics', (route) => route.fulfill({ json: musics }));

  await page.route('**/api/musics/*', (route) => {
    const id = route.request().url().split('/').pop();
    const music = musics.find((item) => item.id === id);
    return music ? route.fulfill({ json: music }) : route.fulfill({ status: 404, json: { message: 'Not found' } });
  });

  await page.route('**/mock-media/**/*.wav', (route) =>
    route.fulfill({ status: 200, contentType: 'audio/wav', body: SILENT_WAV })
  );

  await page.route('**/mock-media/**/*.png', (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: TINY_PNG })
  );
}

export async function playingAudioPaths(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('audio'))
      .filter((audio) => !audio.paused && !audio.ended)
      .map((audio) => new URL(audio.currentSrc || audio.src).pathname)
  );
}

// 모든 E2E 테스트에서 처리되지 않은 런타임 에러가 발생하면 즉시 실패시킨다.
export const test = base.extend({
  page: async ({ page }, provide) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await provide(page);
    expect(errors).toEqual([]);
  }
});

export { expect };
