import { getDb } from "../connection";

export type GameMode = "A" | "B";
export type AiDifficulty = "easy" | "normal" | "hard";

export interface ChannelConfigRow {
  channel_id: string;
  guild_id: string;
  mode: GameMode;
  ai_difficulty: AiDifficulty;
}

export function getChannelConfig(channelId: string): ChannelConfigRow | undefined {
  const db = getDb();
  return db
    .prepare(`SELECT * FROM channel_config WHERE channel_id = ?`)
    .get(channelId) as unknown as ChannelConfigRow | undefined;
}

export function setChannelConfig(channelId: string, guildId: string, mode: GameMode): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO channel_config (channel_id, guild_id, mode) VALUES (?, ?, ?)
     ON CONFLICT(channel_id) DO UPDATE SET guild_id = excluded.guild_id, mode = excluded.mode`
  ).run(channelId, guildId, mode);
}

export function setAiDifficulty(channelId: string, difficulty: AiDifficulty): void {
  const db = getDb();
  db.prepare(`UPDATE channel_config SET ai_difficulty = ? WHERE channel_id = ?`).run(
    difficulty,
    channelId
  );
}

export function listChannelConfigsByGuild(guildId: string): ChannelConfigRow[] {
  const db = getDb();
  return db
    .prepare(`SELECT * FROM channel_config WHERE guild_id = ?`)
    .all(guildId) as unknown as ChannelConfigRow[];
}
