import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types";
import { reportWord } from "../db/repositories/reportedWordsRepository";

export const report: Command = {
  data: new SlashCommandBuilder()
    .setName("report")
    .setDescription("辞書に無い/誤判定された単語を報告します")
    .addStringOption((option) => option.setName("word").setDescription("報告する単語").setRequired(true))
    .addStringOption((option) => option.setName("reason").setDescription("報告理由(任意)")),
  async execute(interaction) {
    const word = interaction.options.getString("word", true);
    const reason = interaction.options.getString("reason") ?? undefined;
    reportWord({
      word,
      reporterUserId: interaction.user.id,
      channelId: interaction.channelId,
      reason,
    });
    await interaction.reply({
      content: `「${word}」を報告として受け付けました。運営が確認します。`,
      ephemeral: true,
    });
  },
};
