import path from "node:path";
import kuromoji, { IpadicFeatures, Tokenizer } from "kuromoji";
import { isKanaOnly, katakanaToHiragana } from "./kana";

let tokenizerPromise: Promise<Tokenizer<IpadicFeatures>> | undefined;

function buildTokenizer(): Promise<Tokenizer<IpadicFeatures>> {
  const dicPath = path.join(__dirname, "..", "..", "node_modules", "kuromoji", "dict");
  return new Promise((resolve, reject) => {
    kuromoji.builder({ dicPath }).build((err, tokenizer) => {
      if (err) reject(err);
      else resolve(tokenizer);
    });
  });
}

/** kuromoji tokenizerを起動時に一度だけビルドしてキャッシュする */
export function getTokenizer(): Promise<Tokenizer<IpadicFeatures>> {
  if (!tokenizerPromise) tokenizerPromise = buildTokenizer();
  return tokenizerPromise;
}

export interface ReadingResult {
  reading: string;
  hasUnknownToken: boolean;
}

/** 入力単語(漢字/かな混在可)を読み(ひらがな)へ変換する */
export async function analyzeReading(input: string): Promise<ReadingResult> {
  const trimmed = input.trim();

  // 漢字を含まない入力は、辞書側の表記(カタカナ等)に依存せず入力自体が読みそのものになる。
  // kuromojiの見出し語マッチに頼ると表記ゆれ(ひらがな入力 vs 辞書のカタカナ見出し)で
  // 誤って未知語扱いになるため、ここで確定させる。
  if (isKanaOnly(trimmed)) {
    return { reading: katakanaToHiragana(trimmed), hasUnknownToken: false };
  }

  const tokenizer = await getTokenizer();
  const tokens = tokenizer.tokenize(trimmed);
  let reading = "";
  let hasUnknownToken = false;
  for (const token of tokens) {
    if (token.reading) {
      reading += katakanaToHiragana(token.reading);
    } else {
      hasUnknownToken = true;
      reading += token.surface_form;
    }
  }
  return { reading, hasUnknownToken };
}
