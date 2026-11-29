import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';

// 테이블은 Python 서버(SQLAlchemy)와 공유하므로 기존 Prisma 스키마의 이름을 그대로 쓴다.
export const users = pgTable('User', {
  id: text('id').primaryKey(),
  name: text('name')
});

export const musics = pgTable('Music', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  artist: text('artist').notNull(),
  albumCover: text('albumCover').notNull(),
  musicUrl: text('musicUrl').notNull(),
  bassUrl: text('bassUrl'),
  guitarUrl: text('guitarUrl'),
  drumUrl: text('drumUrl'),
  pianoUrl: text('pianoUrl'),
  vocalUrl: text('vocalUrl'),
  otherUrl: text('otherUrl'),
  createdAt: timestamp('createdAt', { precision: 3, mode: 'string' }).notNull().defaultNow(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' })
});
