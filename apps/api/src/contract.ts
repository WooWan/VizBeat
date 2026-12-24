import type { musics } from './db/schema';

export type Music = typeof musics.$inferSelect;
