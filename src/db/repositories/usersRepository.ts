import { getDb } from "../connection";

export interface UserRow {
  user_id: string;
  total_score: number;
  weekly_score: number;
  correct_count: number;
  foul_count: number;
  current_streak: number;
  best_streak: number;
  created_at: string;
}

export function getOrCreateUser(userId: string): UserRow {
  const db = getDb();
  db.prepare(
    `INSERT INTO users (user_id) VALUES (?) ON CONFLICT(user_id) DO NOTHING`
  ).run(userId);
  return db.prepare(`SELECT * FROM users WHERE user_id = ?`).get(userId) as unknown as UserRow;
}

export function applyCorrectAnswer(userId: string, points: number): UserRow {
  getOrCreateUser(userId);
  const db = getDb();
  db.prepare(
    `UPDATE users SET
       total_score = total_score + ?,
       weekly_score = weekly_score + ?,
       correct_count = correct_count + 1,
       current_streak = current_streak + 1,
       best_streak = MAX(best_streak, current_streak + 1)
     WHERE user_id = ?`
  ).run(points, points, userId);
  return db.prepare(`SELECT * FROM users WHERE user_id = ?`).get(userId) as unknown as UserRow;
}

export function applyFoul(userId: string, penalty: number): UserRow {
  getOrCreateUser(userId);
  const db = getDb();
  // スコアはマイナスにならないよう0で下限を設ける
  db.prepare(
    `UPDATE users SET
       total_score = MAX(0, total_score - ?),
       weekly_score = MAX(0, weekly_score - ?),
       foul_count = foul_count + 1,
       current_streak = 0
     WHERE user_id = ?`
  ).run(penalty, penalty, userId);
  return db.prepare(`SELECT * FROM users WHERE user_id = ?`).get(userId) as unknown as UserRow;
}

export function getLeaderboard(kind: "weekly" | "total", limit = 10): UserRow[] {
  const db = getDb();
  const column = kind === "weekly" ? "weekly_score" : "total_score";
  return db
    .prepare(`SELECT * FROM users ORDER BY ${column} DESC, user_id ASC LIMIT ?`)
    .all(limit) as unknown as UserRow[];
}

export function resetWeeklyScores(): void {
  const db = getDb();
  db.exec(`UPDATE users SET weekly_score = 0`);
}

export function getUserStats(userId: string): UserRow {
  return getOrCreateUser(userId);
}
