import { getDb } from "../connection";

export interface GuildSettingsRow {
  guild_id: string;
  leaderboard_channel_id: string | null;
  rules_channel_id: string | null;
}

export function getGuildSettings(guildId: string): GuildSettingsRow | undefined {
  const db = getDb();
  return db
    .prepare(`SELECT * FROM guild_settings WHERE guild_id = ?`)
    .get(guildId) as unknown as GuildSettingsRow | undefined;
}

function ensureGuildSettings(guildId: string): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO guild_settings (guild_id) VALUES (?) ON CONFLICT(guild_id) DO NOTHING`
  ).run(guildId);
}

export function setLeaderboardChannel(guildId: string, channelId: string): void {
  ensureGuildSettings(guildId);
  const db = getDb();
  db.prepare(
    `UPDATE guild_settings SET leaderboard_channel_id = ? WHERE guild_id = ?`
  ).run(channelId, guildId);
}

export function setRulesChannel(guildId: string, channelId: string): void {
  ensureGuildSettings(guildId);
  const db = getDb();
  db.prepare(
    `UPDATE guild_settings SET rules_channel_id = ? WHERE guild_id = ?`
  ).run(channelId, guildId);
}

export function listGuildsWithLeaderboardChannel(): GuildSettingsRow[] {
  const db = getDb();
  return db
    .prepare(`SELECT * FROM guild_settings WHERE leaderboard_channel_id IS NOT NULL`)
    .all() as unknown as GuildSettingsRow[];
}
