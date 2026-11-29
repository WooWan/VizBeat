import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { connect } from './db/client';
import { type AppEnv, missingVars } from './env';
import { musicsRoute } from './routes/musics';
import { youtubeRoute } from './routes/youtube';

// 설정 누락을 잘못된 사용자 ID 계산이나 upstream 오류로 숨기지 않고 바로 드러낸다.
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
  const { db, close } = await connect(c.env.HYPERDRIVE.connectionString);
  c.set('db', db);
  try {
    await next();
  } finally {
    c.executionCtx.waitUntil(close().catch(() => {}));
  }
});

const app = new Hono<AppEnv>()
  .use('/api/musics/*', requireVars('IP_ADDRESS_DEFAULT', 'IP_ADDRESS_SALT'), withDb)
  .use('/api/youtube/*', requireVars('API_SERVER_URL'))
  .route('/api/musics', musicsRoute)
  .route('/api/youtube', youtubeRoute);

export default app;
