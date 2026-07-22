import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types";
import { runWeeklyReset } from "../jobs/weeklyReset";

export const resetWeek: Command = {
  data: new SlashCommandBuilder()
    .setName("reset-week")
    .setDescription("週間ポイントを手動でリセットします(管理者限定)")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });
    await runWeeklyReset(interaction.client, { force: true });
    await interaction.editReply(
      "週間ポイントをリセットしました(設定済みチャンネルへリーダーボードも送信済みです)。"
    );
  },
};
