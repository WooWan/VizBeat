import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { connect } from './db/client';
import { type AppEnv, missingVars } from './env';
import { musicsRoute } from './routes/musics';
import { youtubeRoute } from './routes/youtube';

// 설정 누락을 잘못된 사용자 ID 계산이나 upstream 오류로 숨기지 않고 바로 드러낸다.
const requireVars = createMiddleware<AppEnv>(async (c, next) => {
  const missing = missingVars(c.env);
  if (missing.length > 0) {
    console.error(`Missing required vars: ${missing.join(', ')}`);
    return c.json({ message: 'Server misconfigured' }, 500);
  }
  await next();
});

const withDb = createMiddleware<AppEnv>(async (c, next) => {
  const { db, close } = await connect(c.env.HYPERDRIVE.connectionString);
  c.set('db', db);
  try {
    await next();
  } finally {
    c.executionCtx.waitUntil(close().catch(() => {}));
  }
});

const app = new Hono<AppEnv>()
  .use('/api/*', requireVars)
  .use('/api/musics/*', withDb)
  .route('/api/musics', musicsRoute)
  .route('/api/youtube', youtubeRoute);

export default app;
