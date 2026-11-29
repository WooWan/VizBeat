import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { connect } from './db/client';
import type { AppEnv } from './env';
import { musicsRoute } from './routes/musics';
import { youtubeRoute } from './routes/youtube';
import { stageRoute } from './stage';

const withDb = createMiddleware<AppEnv>(async (c, next) => {
  const { db, close } = await connect(c.env.HYPERDRIVE.connectionString);
  c.set('db', db);
  try {
    await next();
  } finally {
    c.executionCtx.waitUntil(close());
  }
});

const app = new Hono<AppEnv>()
  .use('/api/musics/*', withDb)
  .use('/stage/*', withDb)
  .route('/api/musics', musicsRoute)
  .route('/api/youtube', youtubeRoute)
  .route('/stage', stageRoute);

export default app;
