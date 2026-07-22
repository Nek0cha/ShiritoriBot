import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types";
import { getLeaderboard } from "../db/repositories/usersRepository";

export function buildLeaderboardEmbed(kind: "weekly" | "total"): EmbedBuilder {
  const rows = getLeaderboard(kind, 10);
  const title = kind === "weekly" ? "週間リーダーボード" : "累計リーダーボード";
  const column = kind === "weekly" ? "weekly_score" : "total_score";

  const description =
    rows.length === 0
      ? "まだ記録がありません。"
      : rows
          .map((row, i) => `**${i + 1}.** <@${row.user_id}> — ${row[column]}pt`)
          .join("\n");

  return new EmbedBuilder().setTitle(title).setDescription(description).setColor(0xfee75c);
}

export const leaderboard: Command = {
  data: new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("週間・累計リーダーボードを表示します")
    .addStringOption((option) =>
      option
        .setName("type")
        .setDescription("表示する種類")
        .addChoices({ name: "週間", value: "weekly" }, { name: "累計", value: "total" })
    ),
  async execute(interaction) {
    const type = (interaction.options.getString("type") as "weekly" | "total" | null) ?? "weekly";
    await interaction.reply({ embeds: [buildLeaderboardEmbed(type)] });
  },
};
