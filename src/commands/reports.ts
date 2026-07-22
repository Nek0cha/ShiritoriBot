import { EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types";
import { listOpenReports } from "../db/repositories/reportedWordsRepository";

export const reports: Command = {
  data: new SlashCommandBuilder()
    .setName("reports")
    .setDescription("未対応の単語報告一覧を表示します(管理者限定)")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute(interaction) {
    const rows = listOpenReports(25);
    if (rows.length === 0) {
      await interaction.reply({ content: "未対応の報告はありません。", ephemeral: true });
      return;
    }

    const description = rows
      .map((r) => {
        const reasonPart = r.reason ? ` / 理由: ${r.reason}` : "";
        return `**#${r.id}** 「${r.word}」— 報告者: <@${r.reporter_user_id}>${reasonPart}`;
      })
      .join("\n");

    const embed = new EmbedBuilder()
      .setTitle("未対応の単語報告")
      .setDescription(description)
      .setFooter({ text: "/report-resolve id:<ID> reading:<読み> で辞書に追加、readingを省略すると却下扱いになります" })
      .setColor(0xfaa61a);
    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
