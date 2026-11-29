import type { musics } from './db/schema';

type MusicRow = typeof musics.$inferSelect;

export type Music = Omit<MusicRow, 'createdAt'> & {
  createdAt: string;
};

export type MusicListItem = Music & {
  isOwner: boolean;
};
