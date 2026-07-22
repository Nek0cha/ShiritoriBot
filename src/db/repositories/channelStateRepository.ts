import { getDb } from "../connection";

export interface ChannelStateRow {
  channel_id: string;
  last_word: string | null;
  last_reading: string | null;
  last_reading_tail: string | null;
  last_responder_user_id: string | null;
  updated_at: string;
}

export function getOrCreateChannelState(channelId: string): ChannelStateRow {
  const db = getDb();
  db.prepare(
    `INSERT INTO channel_state (channel_id) VALUES (?) ON CONFLICT(channel_id) DO NOTHING`
  ).run(channelId);
  return db
    .prepare(`SELECT * FROM channel_state WHERE channel_id = ?`)
    .get(channelId) as unknown as ChannelStateRow;
}

/** 正解時: 場の単語と直前回答者を更新する */
export function updateChannelState(params: {
  channelId: string;
  responderUserId: string;
  word: string;
  reading: string;
  readingTail: string;
}): void {
  const db = getDb();
  db.prepare(
    `UPDATE channel_state SET
       last_word = ?,
       last_reading = ?,
       last_reading_tail = ?,
       last_responder_user_id = ?,
       updated_at = datetime('now')
     WHERE channel_id = ?`
  ).run(params.word, params.reading, params.readingTail, params.responderUserId, params.channelId);
}

/** 反則時: 場(お題)は変えず、直前発言者だけ更新する(連続回答禁止の判定用) */
export function markLastResponder(channelId: string, userId: string): void {
  const db = getDb();
  db.prepare(
    `UPDATE channel_state SET last_responder_user_id = ?, updated_at = datetime('now') WHERE channel_id = ?`
  ).run(userId, channelId);
}
