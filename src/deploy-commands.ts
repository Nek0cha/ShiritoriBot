import { REST, Routes } from "discord.js";
import { config } from "./config";
import { commands } from "./commands";

async function main(): Promise<void> {
  const rest = new REST().setToken(config.token);
  const body = commands.map((c) => c.data.toJSON());

  const route = config.guildId
    ? Routes.applicationGuildCommands(config.clientId, config.guildId)
    : Routes.applicationCommands(config.clientId);

  await rest.put(route, { body });
  console.log(
    `${commands.length}個のスラッシュコマンドを登録しました(${config.guildId ? `guild:${config.guildId}` : "global"})。`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
