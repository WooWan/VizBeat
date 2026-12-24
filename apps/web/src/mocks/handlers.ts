import { generateMockMusic } from '@/__test__/mock';
import { http, HttpResponse } from 'msw';

export const handlers = [
  http.get('/api/musics', () => {
    const musics = [generateMockMusic({ albumCover: 'http://mock-album-cover.com' }), generateMockMusic()];

    return HttpResponse.json(musics);
  })
];
