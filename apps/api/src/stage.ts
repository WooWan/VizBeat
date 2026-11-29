import { eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { createDb } from './db/client';
import { musics } from './db/schema';
import type { AppEnv } from './env';

// SPA라 HTML에 곡 정보가 없으므로, 공유 미리보기용 메타 태그를 Worker에서 넣어준다.
// 메타 태그는 부가 기능이라 DB가 실패해도 페이지는 그대로 내려준다.
export const stageRoute = new Hono<AppEnv>().get('/:id', async (c) => {
  const [page, music] = await Promise.all([
    c.env.ASSETS.fetch(new URL('/', c.req.url)),
    findStageMeta(c.env.DB, c.req.param('id')).catch((error) => {
      console.error('Failed to load stage meta', error);
      return undefined;
    })
  ]);
  if (!music) return page;

  return new HTMLRewriter()
    .on('title', {
      element: (el) => {
        el.setInnerContent(music.title);
      }
    })
    .on('head', {
      element: (el) => {
        el.append(`<meta property="og:title" content="${escapeAttribute(music.title)}">`, { html: true });
        el.append(`<meta property="og:image" content="${escapeAttribute(music.albumCover)}">`, { html: true });
      }
    })
    .transform(page);
});

async function findStageMeta(d1: D1Database, id: string) {
  const [music] = await createDb(d1)
    .select({ title: musics.title, albumCover: musics.albumCover })
    .from(musics)
    .where(eq(musics.id, id));
  return music;
}

function escapeAttribute(value: string) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
