import { and, asc, eq, inArray } from 'drizzle-orm';
import { type Context, Hono } from 'hono';
import type { MusicListItem } from '../contract';
import { musics } from '../db/schema';
import type { AppEnv } from '../env';
import { generateUserId } from '../identity';

const requesterId = (c: Context<AppEnv>) =>
  generateUserId(c.req.header('cf-connecting-ip') ?? c.env.IP_ADDRESS_DEFAULT, c.env.IP_ADDRESS_SALT);

export const musicsRoute = new Hono<AppEnv>()
  .get('/', async (c) => {
    const userId = requesterId(c);
    const defaultUserId = generateUserId(c.env.IP_ADDRESS_DEFAULT, c.env.IP_ADDRESS_SALT);

    const rows = await c.var.db
      .select()
      .from(musics)
      .where(inArray(musics.userId, [userId, defaultUserId]))
      .orderBy(asc(musics.createdAt));

    const items: MusicListItem[] = rows.map((music) => ({
      ...music,
      isOwner: music.userId === userId && music.userId !== defaultUserId
    }));
    return c.json(items);
  })
  .get('/:id', async (c) => {
    const [music] = await c.var.db.select().from(musics).where(eq(musics.id, c.req.param('id')));
    if (!music) return c.json({ message: 'Not found' }, 404);
    return c.json(music);
  })
  .delete('/:id', async (c) => {
    const deleted = await c.var.db
      .delete(musics)
      .where(and(eq(musics.id, c.req.param('id')), eq(musics.userId, requesterId(c))))
      .returning({ id: musics.id });

    if (deleted.length === 0) return c.json({ message: 'Not found' }, 404);
    return c.json(deleted[0]);
  });
