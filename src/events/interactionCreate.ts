import type { Client, Interaction } from "discord.js";
import { commands } from "../commands";

const commandMap = new Map(commands.map((c) => [c.data.name, c]));

export function registerInteractionHandler(client: Client): void {
  client.on("interactionCreate", async (interaction: Interaction) => {
    if (!interaction.isChatInputCommand()) return;
    const command = commandMap.get(interaction.commandName);
    if (!command) return;

    try {
      await command.execute(interaction);
    } catch (err) {
      console.error(`コマンド実行エラー (${interaction.commandName}):`, err);
      const errorMessage = "コマンドの実行中にエラーが発生しました。";
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ content: errorMessage, ephemeral: true }).catch(() => {});
      } else {
        await interaction.reply({ content: errorMessage, ephemeral: true }).catch(() => {});
      }
    }
  });
}
