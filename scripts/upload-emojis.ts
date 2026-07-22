/**
 * config/emoji-config.json の各キーに設定された sourceFile を
 * assets/emojis/{static,animated}/ から探し、Application Emoji(Botに紐づく絵文字。
 * サーバーの絵文字スロットを消費せず、Botがいるどのサーバーでも使える)としてアップロードして、
 * discordId を実際のIDへ書き換える。
 *
 * 既に同名(sourceFileのファイル名)の絵文字がアップロード済みの場合は削除してから再アップロードする(更新扱い)。
 *
 * 実行: npm run upload-emojis
 */
import fs from "node:fs";
import path from "node:path";
import { Client, GatewayIntentBits } from "discord.js";
import { config } from "../src/config";
import type { EmojiDef, EmojiKey } from "../src/utils/emojis";

const ANIMATED_DIR = path.join(__dirname, "..", "assets", "emojis", "animated");
const STATIC_DIR = path.join(__dirname, "..", "assets", "emojis", "static");
const EMOJI_CONFIG_PATH = path.join(__dirname, "..", "config", "emoji-config.json");

const MAX_SIZE_BYTES = 256 * 1024;
// Discordの絵文字名制約: 2〜32文字、英数字とアンダースコアのみ
const NAME_RE = /^[a-zA-Z0-9_]{2,32}$/;

function resolveSourceFilePath(sourceFile: string): string | undefined {
  for (const dir of [ANIMATED_DIR, STATIC_DIR]) {
    const candidate = path.join(dir, sourceFile);
    if (fs.existsSync(candidate)) return candidate;
  }
  return undefined;
}

async function main(): Promise<void> {
  const emojiConfig: Record<EmojiKey, EmojiDef> = JSON.parse(
    fs.readFileSync(EMOJI_CONFIG_PATH, "utf8")
  );

  const targets: Array<{ key: EmojiKey; def: EmojiDef; filePath: string; emojiName: string }> = [];
  for (const [key, def] of Object.entries(emojiConfig) as Array<[EmojiKey, EmojiDef]>) {
    if (!def.sourceFile) {
      console.warn(`スキップ: "${key}" に sourceFile が設定されていません。`);
      continue;
    }
    const filePath = resolveSourceFilePath(def.sourceFile);
    if (!filePath) {
      console.warn(
        `スキップ: "${key}" の sourceFile "${def.sourceFile}" が assets/emojis/animated, static のどちらにも見つかりません。`
      );
      continue;
    }
    targets.push({ key, def, filePath, emojiName: path.parse(def.sourceFile).name });
  }

  if (targets.length === 0) {
    console.log("アップロード対象が見つかりませんでした。config/emoji-config.jsonのsourceFileを確認してください。");
    return;
  }

  let hasWarning = false;
  for (const t of targets) {
    const size = fs.statSync(t.filePath).size;
    if (size > MAX_SIZE_BYTES) {
      console.warn(
        `警告: ${t.filePath} は ${Math.round(size / 1024)}KBで256KBを超えています。アップロードに失敗する可能性があります。`
      );
      hasWarning = true;
    }
    if (!NAME_RE.test(t.emojiName)) {
      console.warn(
        `警告: "${t.emojiName}" はDiscordの絵文字名として無効な可能性があります(英数字とアンダースコアのみ、2〜32文字)。`
      );
      hasWarning = true;
    }
  }
  if (hasWarning) console.log("(警告があっても処理は続行します)\n");

  const client = new Client({ intents: [GatewayIntentBits.Guilds] });
  await client.login(config.token);
  const readyClient = await new Promise<Client<true>>((resolve) => {
    client.once("ready", (c) => resolve(c));
  });
  console.log(`ログインしました: ${readyClient.user.tag}\n`);

  const appEmojis = await readyClient.application.emojis.fetch();

  for (const t of targets) {
    const existing = appEmojis.find((e) => e.name === t.emojiName);
    if (existing) {
      console.log(`既存の "${t.emojiName}"(id: ${existing.id})を削除して更新します。`);
      await readyClient.application.emojis.delete(existing.id);
    }

    const uploaded = await readyClient.application.emojis.create({
      name: t.emojiName,
      attachment: t.filePath,
    });

    console.log(`アップロード完了: ${t.key}(${t.emojiName}) -> id=${uploaded.id}`);
    emojiConfig[t.key].discordId = uploaded.id;
  }

  fs.writeFileSync(EMOJI_CONFIG_PATH, JSON.stringify(emojiConfig, null, 2) + "\n", "utf8");
  console.log(`\nconfig/emoji-config.json を更新しました。`);

  client.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
