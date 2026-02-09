import type { SQLiteDatabase } from "expo-sqlite";

/** データベース初期化（テーブル作成） */
export async function initDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS analyses (
      id            TEXT PRIMARY KEY,
      file_name     TEXT NOT NULL,
      file_uri      TEXT,
      key           TEXT NOT NULL,
      scale         TEXT NOT NULL,
      bpm           REAL NOT NULL,
      duration      REAL NOT NULL,
      time_signature TEXT DEFAULT '4/4',
      is_favorite   INTEGER DEFAULT 0,
      confidence_json TEXT,
      created_at    TEXT DEFAULT (datetime('now')),
      updated_at    TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS chord_segments (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      analysis_id   TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
      chord         TEXT NOT NULL,
      start_time    REAL NOT NULL,
      end_time      REAL NOT NULL,
      confidence    REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS lyric_segments (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      analysis_id   TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
      text          TEXT NOT NULL,
      start_time    REAL NOT NULL,
      end_time      REAL NOT NULL,
      confidence    REAL NOT NULL,
      language      TEXT NOT NULL,
      words_json    TEXT
    );

    CREATE TABLE IF NOT EXISTS beats (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      analysis_id   TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
      time          REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS structure_segments (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      analysis_id   TEXT NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
      label         TEXT NOT NULL,
      start_time    REAL NOT NULL,
      end_time      REAL NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_chords_analysis ON chord_segments(analysis_id);
    CREATE INDEX IF NOT EXISTS idx_lyrics_analysis ON lyric_segments(analysis_id);
    CREATE INDEX IF NOT EXISTS idx_beats_analysis ON beats(analysis_id);
    CREATE INDEX IF NOT EXISTS idx_structure_analysis ON structure_segments(analysis_id);
  `);
}
