import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types";
import { getChannelConfig, setAiDifficulty } from "../db/repositories/channelConfigRepository";
import type { AiDifficulty } from "../db/repositories/channelConfigRepository";

export const difficulty: Command = {
  data: new SlashCommandBuilder()
    .setName("difficulty")
    .setDescription("疑似AIモードの強さを設定します")
    .addStringOption((option) =>
      option
        .setName("level")
        .setDescription("難易度")
        .setRequired(true)
        .addChoices(
          { name: "easy(一般的な語が多い)", value: "easy" },
          { name: "normal(標準)", value: "normal" },
          { name: "hard(レアな語が多い)", value: "hard" }
        )
    ),
  async execute(interaction) {
    const channelConfig = getChannelConfig(interaction.channelId);
    if (!channelConfig) {
      await interaction.reply({
        content: "このチャンネルはしりとり用に設定されていません。先に /channel-config を実行してください。",
        ephemeral: true,
      });
      return;
    }
    if (channelConfig.mode !== "B") {
      await interaction.reply({
        content: "このコマンドは疑似AIモードのチャンネルでのみ使用できます。",
        ephemeral: true,
      });
      return;
    }

    const level = interaction.options.getString("level", true) as AiDifficulty;
    setAiDifficulty(interaction.channelId, level);
    await interaction.reply(`疑似AIの難易度を **${level}** に設定しました。`);
  },
};
