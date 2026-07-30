import { getDb } from "../connection";

export interface CustomWordRow {
  id: number;
  word: string;
  reading: string;
  added_by: string;
  created_at: string;
}

export function addCustomWord(word: string, reading: string, addedBy: string): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO custom_words (word, reading, added_by) VALUES (?, ?, ?)
     ON CONFLICT(word, reading) DO NOTHING`
  ).run(word, reading, addedBy);
}

export function listCustomWords(): CustomWordRow[] {
  const db = getDb();
  return db.prepare(`SELECT * FROM custom_words ORDER BY id ASC`).all() as unknown as CustomWordRow[];
}

export function getCustomWordsByWord(word: string): CustomWordRow[] {
  const db = getDb();
  return db
    .prepare(`SELECT * FROM custom_words WHERE word = ? ORDER BY id ASC`)
    .all(word) as unknown as CustomWordRow[];
}
