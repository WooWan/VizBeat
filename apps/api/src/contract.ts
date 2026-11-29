import type { musics } from './db/schema';

export type Music = typeof musics.$inferSelect;

export type MusicListItem = Music & {
  isOwner: boolean;
};
