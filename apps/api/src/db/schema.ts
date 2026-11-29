import { sql } from 'drizzle-orm';
import { index, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const DEFAULT_USER_ID = 'default';

export const musics = sqliteTable(
  'musics',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    artist: text('artist').notNull(),
    albumCover: text('album_cover').notNull(),
    musicUrl: text('music_url').notNull(),
    bassUrl: text('bass_url'),
    guitarUrl: text('guitar_url'),
    drumUrl: text('drum_url'),
    pianoUrl: text('piano_url'),
    vocalUrl: text('vocal_url'),
    otherUrl: text('other_url'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    userId: text('user_id').notNull()
  },
  (table) => [index('idx_musics_user_id_created_at').on(table.userId, table.createdAt)]
);
