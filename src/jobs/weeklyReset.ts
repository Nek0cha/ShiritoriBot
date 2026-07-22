import type { Client } from "discord.js";
import { resetWeeklyScores } from "../db/repositories/usersRepository";
import { hasResetForWeek, recordWeeklyReset } from "../db/repositories/weeklyResetLogRepository";
import { listGuildsWithLeaderboardChannel } from "../db/repositories/guildSettingsRepository";
import { buildLeaderboardEmbed } from "../commands/leaderboard";

function getWeekStartDate(date: Date): string {
  const d = new Date(date);
  const day = d.getDay(); // 0=日曜
  const diff = (day === 0 ? -6 : 1) - day; // 月曜始まりに揃える
  d.setDate(d.getDate() + diff);
  return d.toISOString().slice(0, 10);
}

/**
 * 週次リーダーボードを設定済みチャンネルへ送信し、その後weekly_scoreをリセットする。
 * force指定が無い限り、同じ週内では二重実行しない。
 */
export async function runWeeklyReset(client: Client, options?: { force?: boolean }): Promise<void> {
  const weekStart = getWeekStartDate(new Date());
  if (!options?.force && hasResetForWeek(weekStart)) {
    return;
  }

  const guilds = listGuildsWithLeaderboardChannel();
  for (const guild of guilds) {
    if (!guild.leaderboard_channel_id) continue;
    try {
      const channel = await client.channels.fetch(guild.leaderboard_channel_id);
      if (channel?.isTextBased() && "send" in channel) {
        await channel.send({ embeds: [buildLeaderboardEmbed("weekly")] });
      }
    } catch (err) {
      console.error(`週次リーダーボード送信に失敗しました (guild=${guild.guild_id}):`, err);
    }
  }

  resetWeeklyScores();
  recordWeeklyReset(weekStart);
}
