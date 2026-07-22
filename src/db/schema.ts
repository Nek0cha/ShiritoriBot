import type { DatabaseSync } from "node:sqlite";

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  user_id TEXT PRIMARY KEY,
  total_score INTEGER NOT NULL DEFAULT 0,
  weekly_score INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  foul_count INTEGER NOT NULL DEFAULT 0,
  current_streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS words_used (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel_id TEXT NOT NULL,
  word TEXT NOT NULL,
  reading TEXT NOT NULL,
  user_id TEXT NOT NULL,
  is_ai INTEGER NOT NULL DEFAULT 0,
  is_foul INTEGER NOT NULL DEFAULT 0,
  foul_reason TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_words_used_channel ON words_used(channel_id);
CREATE INDEX IF NOT EXISTS idx_words_used_channel_reading ON words_used(channel_id, reading);

-- チャンネルごとの「現在の場」(直前の単語と直前回答者)。
-- ゲームの開始/終了という概念は持たず、常に最新の状態を1件だけ保持する。
CREATE TABLE IF NOT EXISTS channel_state (
  channel_id TEXT PRIMARY KEY,
  last_word TEXT,
  last_reading TEXT,
  last_reading_tail TEXT,
  last_responder_user_id TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS channel_config (
  channel_id TEXT PRIMARY KEY,
  guild_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  ai_difficulty TEXT NOT NULL DEFAULT 'normal'
);

CREATE TABLE IF NOT EXISTS guild_settings (
  guild_id TEXT PRIMARY KEY,
  leaderboard_channel_id TEXT,
  rules_channel_id TEXT
);

CREATE TABLE IF NOT EXISTS weekly_reset_log (
  week_start_date TEXT PRIMARY KEY,
  executed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reported_words (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  word TEXT NOT NULL,
  reporter_user_id TEXT NOT NULL,
  channel_id TEXT,
  reason TEXT,
  status TEXT NOT NULL DEFAULT 'open', -- open / added / rejected
  resolved_reading TEXT,
  resolver_user_id TEXT,
  resolved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- build-dictionary.tsが生成する辞書(生成物、Git管理外)を汚さずに追加できる、
-- 手動追加した単語専用のテーブル。起動時にdictionaryのreadingSetへマージする。
CREATE TABLE IF NOT EXISTS custom_words (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  word TEXT NOT NULL,
  reading TEXT NOT NULL,
  added_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(word, reading)
);
`;

export function initSchema(db: DatabaseSync): void {
  db.exec(SCHEMA_SQL);
}
