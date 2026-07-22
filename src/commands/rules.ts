import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types";
import { RULES_DESCRIPTION, RULES_TITLE } from "../utils/rulesText";

export const rules: Command = {
  data: new SlashCommandBuilder().setName("rules").setDescription("しりとりのルールを表示します"),
  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setTitle(RULES_TITLE)
      .setDescription(RULES_DESCRIPTION)
      .setColor(0x5865f2);
    await interaction.reply({ embeds: [embed] });
  },
};
