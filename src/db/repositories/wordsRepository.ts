import { getDb } from "../connection";

export interface WordUsedRow {
  id: number;
  channel_id: string;
  word: string;
  reading: string;
  user_id: string;
  is_ai: number;
  is_foul: number;
  foul_reason: string | null;
  created_at: string;
}

export function isReadingUsed(channelId: string, reading: string): boolean {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT 1 FROM words_used WHERE channel_id = ? AND reading = ? AND is_foul = 0 LIMIT 1`
    )
    .get(channelId, reading);
  return row !== undefined;
}

export function recordWord(params: {
  channelId: string;
  word: string;
  reading: string;
  userId: string;
  isAi: boolean;
  isFoul: boolean;
  foulReason?: string;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO words_used (channel_id, word, reading, user_id, is_ai, is_foul, foul_reason)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    params.channelId,
    params.word,
    params.reading,
    params.userId,
    params.isAi ? 1 : 0,
    params.isFoul ? 1 : 0,
    params.foulReason ?? null
  );
}

export function getHistory(channelId: string, limit = 20): WordUsedRow[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT * FROM words_used WHERE channel_id = ? ORDER BY id DESC LIMIT ?`
    )
    .all(channelId, limit) as unknown as WordUsedRow[];
}
