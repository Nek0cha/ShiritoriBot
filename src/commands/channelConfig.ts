import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types";
import { setChannelConfig } from "../db/repositories/channelConfigRepository";
import type { GameMode } from "../db/repositories/channelConfigRepository";

export const channelConfig: Command = {
  data: new SlashCommandBuilder()
    .setName("channel-config")
    .setDescription("しりとり用チャンネルとモードを設定します(管理者限定)")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((option) =>
      option
        .setName("mode")
        .setDescription("通常モード(対人) / 疑似AIモード")
        .setRequired(true)
        .addChoices({ name: "通常モード", value: "A" }, { name: "疑似AIモード", value: "B" })
    )
    .addChannelOption((option) =>
      option
        .setName("channel")
        .setDescription("設定するチャンネル(未指定なら実行チャンネル)")
        .addChannelTypes(ChannelType.GuildText)
    ),
  async execute(interaction) {
    if (!interaction.guildId) {
      await interaction.reply({ content: "サーバー内でのみ使用できます。", ephemeral: true });
      return;
    }
    const mode = interaction.options.getString("mode", true) as GameMode;
    const channel = interaction.options.getChannel("channel") ?? interaction.channel;
    if (!channel) {
      await interaction.reply({ content: "チャンネルを特定できませんでした。", ephemeral: true });
      return;
    }
    setChannelConfig(channel.id, interaction.guildId, mode);
    const modeLabel = mode === "A" ? "通常モード" : "疑似AIモード";
    await interaction.reply(`<#${channel.id}> を${modeLabel}のしりとりチャンネルに設定しました。`);
  },
};
