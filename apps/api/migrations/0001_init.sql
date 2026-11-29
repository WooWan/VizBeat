CREATE TABLE IF NOT EXISTS musics (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  album_cover TEXT NOT NULL,
  music_url TEXT NOT NULL,
  bass_url TEXT,
  guitar_url TEXT,
  drum_url TEXT,
  piano_url TEXT,
  vocal_url TEXT,
  other_url TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  user_id TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_musics_user_id_created_at
  ON musics (user_id, created_at);
