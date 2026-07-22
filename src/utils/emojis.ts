import fs from "node:fs";
import path from "node:path";

export type EmojiKey = "correct_check" | "wrong_cross" | "question_mark" | "wrench";

export interface EmojiDef {
  animated: boolean;
  /** assets/emojis/{static,animated}/ 配下の元ファイル名(npm run upload-emojisが参照する) */
  sourceFile?: string;
  discordId: string | null;
  fallback: string;
}

const CONFIG_PATH = path.join(__dirname, "..", "..", "config", "emoji-config.json");

let cache: Record<EmojiKey, EmojiDef> | undefined;

function load(): Record<EmojiKey, EmojiDef> {
  if (!cache) {
    cache = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
  }
  return cache!;
}

// Discordの絵文字スノーフレークIDは15〜25桁程度の数字のみ。プレースホルダ文字列が
// 誤って残っている場合に不正なタグ(<a:name:foo>)を組み立てないためのガード。
const SNOWFLAKE_RE = /^\d{15,25}$/;

/** Discordへの絵文字アップロード後、config/emoji-config.jsonのdiscordIdを実際のスノーフレークIDに書き換えるとカスタム絵文字が使われる。未設定・不正な値の場合はUnicode絵文字にフォールバックする。 */
export function getEmoji(key: EmojiKey): string {
  const def = load()[key];
  if (!def.discordId || !SNOWFLAKE_RE.test(def.discordId)) return def.fallback;
  return def.animated ? `<a:${key}:${def.discordId}>` : `<:${key}:${def.discordId}>`;
}
