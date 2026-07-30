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

export interface TokenInfo {
  surface: string;
  /** 未知語などkuromojiが読みを推定できなかった場合はnull */
  reading: string | null;
  /** 品詞(細分類含む。例: "名詞-固有名詞-一般") */
  pos: string;
}

/** 入力語をkuromojiでトークン単位に分割し、表層形・読み・品詞をそのまま返す(デバッグ/確認用) */
export async function analyzeTokens(input: string): Promise<TokenInfo[]> {
  const tokenizer = await getTokenizer();
  return tokenizer.tokenize(input.trim()).map((token) => ({
    surface: token.surface_form,
    reading: token.reading ? katakanaToHiragana(token.reading) : null,
    pos: [token.pos, token.pos_detail_1, token.pos_detail_2, token.pos_detail_3]
      .filter((p) => p && p !== "*")
      .join("-"),
  }));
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
