import { SlashCommandBuilder } from "discord.js";
import type { Command } from "../types";

export const ping: Command = {
  data: new SlashCommandBuilder().setName("ping").setDescription("応答速度を確認します"),
  async execute(interaction) {
    const sent = await interaction.reply({ content: "計測中...", fetchReply: true });
    const latency = sent.createdTimestamp - interaction.createdTimestamp;
    await interaction.editReply(
      `🏓 Pong! レイテンシ: ${latency}ms / WebSocket: ${interaction.client.ws.ping}ms`
    );
  },
};
