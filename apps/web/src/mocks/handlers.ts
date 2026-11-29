import { generateMockMusic } from '@/__test__/mock';
import { http, HttpResponse } from 'msw';

export const handlers = [
  http.get('http://localhost:3000/api/musics', () => {
    const musics = [
      generateMockMusic({
        albumCover: 'http://mock-album-cover.com',
        isOwner: false
      }),
      generateMockMusic({ isOwner: true })
    ];

    return HttpResponse.json(musics);
  }),
  http.delete('http://localhost:3000/api/musics/:id', () => {
    return HttpResponse.json({ success: true });
  })
];
