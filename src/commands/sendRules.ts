import {
  ChannelType,
  EmbedBuilder,
  PermissionFlagsBits,
  SlashCommandBuilder,
  TextChannel,
} from "discord.js";
import type { Command } from "../types";
import { RULES_DESCRIPTION, RULES_TITLE } from "../utils/rulesText";
import { setRulesChannel } from "../db/repositories/guildSettingsRepository";

export const sendRules: Command = {
  data: new SlashCommandBuilder()
    .setName("sendrules")
    .setDescription("指定チャンネルにルールを埋め込み形式で送信します(管理者限定)")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption((option) =>
      option
        .setName("channel")
        .setDescription("送信先チャンネル(未指定なら実行チャンネル)")
        .addChannelTypes(ChannelType.GuildText)
    ),
  async execute(interaction) {
    if (!interaction.guildId) {
      await interaction.reply({ content: "サーバー内でのみ使用できます。", ephemeral: true });
      return;
    }
    const channel = (interaction.options.getChannel("channel") ?? interaction.channel) as TextChannel;
    if (!channel || !channel.isTextBased()) {
      await interaction.reply({ content: "テキストチャンネルを指定してください。", ephemeral: true });
      return;
    }

    const embed = new EmbedBuilder()
      .setTitle(RULES_TITLE)
      .setDescription(RULES_DESCRIPTION)
      .setColor(0x5865f2);
    await channel.send({ embeds: [embed] });
    setRulesChannel(interaction.guildId, channel.id);
    await interaction.reply({ content: `<#${channel.id}> にルールを送信しました。`, ephemeral: true });
  },
};
