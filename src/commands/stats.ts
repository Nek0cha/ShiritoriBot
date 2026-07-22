import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types";
import { getUserStats } from "../db/repositories/usersRepository";

export const stats: Command = {
  data: new SlashCommandBuilder()
    .setName("stats")
    .setDescription("個人の成績を表示します")
    .addUserOption((option) => option.setName("user").setDescription("確認したいユーザー(未指定なら自分)")),
  async execute(interaction) {
    const target = interaction.options.getUser("user") ?? interaction.user;
    const row = getUserStats(target.id);

    const embed = new EmbedBuilder()
      .setTitle(`${target.username} の成績`)
      .addFields(
        { name: "累計ポイント", value: `${row.total_score}pt`, inline: true },
        { name: "週間ポイント", value: `${row.weekly_score}pt`, inline: true },
        { name: "正解数", value: `${row.correct_count}`, inline: true },
        { name: "反則数", value: `${row.foul_count}`, inline: true },
        { name: "現在の連続正解", value: `${row.current_streak}`, inline: true },
        { name: "最長連続正解", value: `${row.best_streak}`, inline: true }
      )
      .setColor(0xeb459e)
      .setThumbnail(target.displayAvatarURL());
    await interaction.reply({ embeds: [embed] });
  },
};
