import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types";
import { setLeaderboardChannel as saveLeaderboardChannel } from "../db/repositories/guildSettingsRepository";

export const setLeaderboardChannel: Command = {
  data: new SlashCommandBuilder()
    .setName("set-leaderboard-channel")
    .setDescription("週次リーダーボードの自動送信先チャンネルを設定します(管理者限定)")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption((option) =>
      option
        .setName("channel")
        .setDescription("送信先チャンネル")
        .setRequired(true)
        .addChannelTypes(ChannelType.GuildText)
    ),
  async execute(interaction) {
    if (!interaction.guildId) {
      await interaction.reply({ content: "サーバー内でのみ使用できます。", ephemeral: true });
      return;
    }
    const channel = interaction.options.getChannel("channel", true);
    saveLeaderboardChannel(interaction.guildId, channel.id);
    await interaction.reply(`週次リーダーボードの送信先を <#${channel.id}> に設定しました。`);
  },
};
