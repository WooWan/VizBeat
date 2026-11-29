import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { createDb } from './db/client';
import { type AppEnv, missingVars } from './env';
import { musicsRoute } from './routes/musics';
import { youtubeRoute } from './routes/youtube';
import { stageRoute } from './stage';

// 설정 누락을 upstream 오류로 숨기지 않고 바로 드러낸다.
// 라우트별로 필요한 값만 검사해, Python 서버가 없어도 곡 API는 동작하게 한다.
const requireVars = (...names: Parameters<typeof missingVars>[1]) =>
  createMiddleware<AppEnv>(async (c, next) => {
    const missing = missingVars(c.env, names);
    if (missing.length > 0) {
      console.error(`Missing required vars: ${missing.join(', ')}`);
      return c.json({ message: 'Server misconfigured' }, 500);
    }
    await next();
  });

const withDb = createMiddleware<AppEnv>(async (c, next) => {
  c.set('db', createDb(c.env.DB));
  await next();
});

const app = new Hono<AppEnv>()
  .use('/api/musics/*', withDb)
  .use('/api/youtube/*', requireVars('API_SERVER_URL'))
  .route('/api/musics', musicsRoute)
  .route('/api/youtube', youtubeRoute)
  .route('/stage', stageRoute)
  // run_worker_first로 들어온 /stage/* 중 곡 페이지가 아닌 경로는 정적 자산(SPA fallback)에 맡긴다.
  .all('/stage/*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
