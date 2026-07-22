import { getDb } from "../connection";

export function hasResetForWeek(weekStartDate: string): boolean {
  const db = getDb();
  const row = db
    .prepare(`SELECT 1 FROM weekly_reset_log WHERE week_start_date = ?`)
    .get(weekStartDate);
  return row !== undefined;
}

export function recordWeeklyReset(weekStartDate: string): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO weekly_reset_log (week_start_date) VALUES (?) ON CONFLICT(week_start_date) DO NOTHING`
  ).run(weekStartDate);
}
