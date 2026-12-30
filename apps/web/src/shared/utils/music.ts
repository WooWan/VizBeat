import type { Music } from 'api/contract';

export function isStageReady(music: Music): boolean {
  return Boolean(
    music.vocalUrl && music.drumUrl && music.guitarUrl && music.bassUrl && music.pianoUrl && music.otherUrl
  );
}
