import { and, asc, eq, inArray, ne } from 'drizzle-orm';
import { type Context, Hono } from 'hono';
import { DEFAULT_USER_ID, musics } from '../db/schema';
import type { AppEnv } from '../env';
import { generateUserId } from '../identity';

function requesterId(c: Context<AppEnv>): string | null {
  const ip = c.req.header('cf-connecting-ip');
  const salt = c.env.IP_ADDRESS_SALT;
  if (!ip || !salt) return null;
  return generateUserId(ip, salt);
}

export const musicsRoute = new Hono<AppEnv>()
  .get('/', async (c) => {
    const userId = requesterId(c);
    const ownerIds = userId ? [userId, DEFAULT_USER_ID] : [DEFAULT_USER_ID];

    const rows = await c.var.db
      .select()
      .from(musics)
      .where(inArray(musics.userId, ownerIds))
      .orderBy(asc(musics.createdAt));

    return c.json(
      rows.map((music) => ({
        ...music,
        isOwner: userId !== null && music.userId === userId
      }))
    );
  })
  .get('/:id', async (c) => {
    const [music] = await c.var.db
      .select()
      .from(musics)
      .where(eq(musics.id, c.req.param('id')));
    if (!music) return c.json({ message: 'Not found' }, 404);
    return c.json(music);
  })
  .delete('/:id', async (c) => {
    const userId = requesterId(c);
    if (!userId) return c.json({ message: 'Not found' }, 404);

    const deleted = await c.var.db
      .delete(musics)
      .where(and(eq(musics.id, c.req.param('id')), eq(musics.userId, userId), ne(musics.userId, DEFAULT_USER_ID)))
      .returning({ id: musics.id });

    if (deleted.length === 0) return c.json({ message: 'Not found' }, 404);
    return c.json(deleted[0]);
  });
