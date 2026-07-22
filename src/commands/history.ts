import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types";
import { getHistory } from "../db/repositories/wordsRepository";
import { AI_USER_ID } from "../game/gameEngine";

export const history: Command = {
  data: new SlashCommandBuilder()
    .setName("history")
    .setDescription("このチャンネルの直近のしりとり履歴を表示します")
    .addIntegerOption((option) =>
      option.setName("limit").setDescription("表示件数(既定:20、最大50)").setMinValue(1).setMaxValue(50)
    ),
  async execute(interaction) {
    const limit = interaction.options.getInteger("limit") ?? 20;
    const rows = getHistory(interaction.channelId, limit);

    if (rows.length === 0) {
      await interaction.reply("このチャンネルにはまだ履歴がありません。");
      return;
    }

    const description = rows
      .slice()
      .reverse()
      .map((row) => {
        const who = row.user_id === AI_USER_ID ? "🤖 AI" : `<@${row.user_id}>`;
        const status = row.is_foul ? `❌ 反則(${row.foul_reason ?? "不明"})` : "✅";
        return `${who}: **${row.word}**(${row.reading}) ${status}`;
      })
      .join("\n");

    const embed = new EmbedBuilder()
      .setTitle("しりとり履歴")
      .setDescription(description)
      .setColor(0x3ba55d);
    await interaction.reply({ embeds: [embed] });
  },
};
