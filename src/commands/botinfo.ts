import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types";
import { BOT_VERSION, REPO_URL } from "../config";

export const botinfo: Command = {
  data: new SlashCommandBuilder().setName("botinfo").setDescription("ボットのバージョン情報を表示します"),
  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setTitle("しりとりボット 情報")
      .addFields(
        { name: "バージョン", value: BOT_VERSION, inline: true },
        { name: "GitHub", value: REPO_URL, inline: true }
      )
      .setColor(0x57f287);
    await interaction.reply({ embeds: [embed] });
  },
};
