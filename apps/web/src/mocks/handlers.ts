import { generateMockMusic } from '@/__test__/mock';
import { generateUserId } from '@/utils/password';
import { http, HttpResponse } from 'msw';

export const handlers = [
  http.get('http://localhost:3000/api/musics', () => {
    const musics = [
      generateMockMusic({
        userId: generateUserId(),
        albumCover: 'http://mock-album-cover.com'
      }),
      generateMockMusic()
    ];

    return HttpResponse.json(musics);
  }),
  http.delete('http://localhost:3000/api/music/:slug', () => {
    return HttpResponse.json({ success: true });
  })
];
