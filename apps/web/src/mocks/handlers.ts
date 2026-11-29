import { generateMockMusic } from '@/__test__/mock';
import { http, HttpResponse } from 'msw';

export const handlers = [
  http.get('/api/musics', () => {
    const musics = [
      generateMockMusic({
        albumCover: 'http://mock-album-cover.com',
        isOwner: false
      }),
      generateMockMusic({ isOwner: true })
    ];

    return HttpResponse.json(musics);
  }),
  http.delete('/api/musics/:id', () => {
    return HttpResponse.json({ success: true });
  })
];
