import { getDb } from "../connection";

export type ReportStatus = "open" | "added" | "rejected";

export interface ReportedWordRow {
  id: number;
  word: string;
  reporter_user_id: string;
  channel_id: string | null;
  reason: string | null;
  status: ReportStatus;
  resolved_reading: string | null;
  resolver_user_id: string | null;
  resolved_at: string | null;
  created_at: string;
}

export function reportWord(params: {
  word: string;
  reporterUserId: string;
  channelId?: string;
  reason?: string;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO reported_words (word, reporter_user_id, channel_id, reason) VALUES (?, ?, ?, ?)`
  ).run(params.word, params.reporterUserId, params.channelId ?? null, params.reason ?? null);
}

export function getReportById(id: number): ReportedWordRow | undefined {
  const db = getDb();
  return db
    .prepare(`SELECT * FROM reported_words WHERE id = ?`)
    .get(id) as unknown as ReportedWordRow | undefined;
}

export function listOpenReports(limit = 50): ReportedWordRow[] {
  const db = getDb();
  return db
    .prepare(`SELECT * FROM reported_words WHERE status = 'open' ORDER BY id ASC LIMIT ?`)
    .all(limit) as unknown as ReportedWordRow[];
}

export function resolveReport(params: {
  id: number;
  status: "added" | "rejected";
  resolverUserId: string;
  resolvedReading?: string;
}): void {
  const db = getDb();
  db.prepare(
    `UPDATE reported_words SET
       status = ?,
       resolver_user_id = ?,
       resolved_reading = ?,
       resolved_at = datetime('now')
     WHERE id = ?`
  ).run(params.status, params.resolverUserId, params.resolvedReading ?? null, params.id);
}
