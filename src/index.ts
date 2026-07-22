import { Client, GatewayIntentBits } from "discord.js";
import { config } from "./config";
import { registerInteractionHandler } from "./events/interactionCreate";
import { registerMessageHandler } from "./events/messageCreate";
import { scheduleWeeklyReset } from "./jobs/scheduleWeeklyReset";
import { getDb } from "./db/connection";
import { initSchema } from "./db/schema";
import { getTokenizer } from "./core/tokenizer";

async function main(): Promise<void> {
  initSchema(getDb());

  console.log("辞書(kuromoji)を読み込み中...");
  await getTokenizer();
  console.log("辞書の読み込みが完了しました。");

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
    // ユーザーが投稿した単語(読み取得に失敗した文字列がそのまま含まれる場合がある)を
    // そのままメッセージ本文へ埋め込む箇所があるため、@everyone等のメンション注入を
    // クライアント全体でデフォルト無効化しておく(返信先ユーザーへのping通知だけは残す)。
    allowedMentions: { parse: [], repliedUser: true },
  });

  registerInteractionHandler(client);
  registerMessageHandler(client);

  client.once("ready", (readyClient) => {
    console.log(`ログインしました: ${readyClient.user.tag}`);
    scheduleWeeklyReset(readyClient);
  });

  await client.login(config.token);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
