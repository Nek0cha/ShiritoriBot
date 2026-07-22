/**
 * mecab-ipadic-seed同梱のIPADICソースCSVから名詞のみを抽出し、
 * 読み(ひらがな)付きの単語リストと、読み先頭モーラ→単語インデックスを事前生成する。
 * 実行: npm run build-dictionary
 */
import fs from "node:fs";
import path from "node:path";
import { normalizeHeadMora } from "../src/core/kana";

// mecab-ipadic-seedに型定義が無いためrequireで読み込む
// eslint-disable-next-line @typescript-eslint/no-var-requires
const IPADic = require("mecab-ipadic-seed");

const OUTPUT_DIR = path.join(__dirname, "..", "data");
const WORDS_OUTPUT = path.join(OUTPUT_DIR, "dictionary.json");
const INDEX_OUTPUT = path.join(OUTPUT_DIR, "dictionary-index.json");

// しりとりの語彙として不自然なものは除外する品詞細分類1
const EXCLUDED_POS_DETAIL1 = new Set(["非自立", "接尾", "特殊", "数", "代名詞"]);

// 表層形・読みが日本語の文字のみで構成されているかの検査
const JP_WORD_RE = /^[一-龠々ぁ-んァ-ヶー]+$/;
const KATAKANA_READING_RE = /^[ァ-ヶー]+$/;

function katakanaToHiragana(katakana: string): string {
  let result = "";
  for (const ch of katakana) {
    const code = ch.codePointAt(0)!;
    if (code >= 0x30a1 && code <= 0x30f6) {
      result += String.fromCodePoint(code - 0x60);
    } else {
      result += ch; // 長音「ー」等はそのまま
    }
  }
  return result;
}

export interface DictionaryEntry {
  word: string;
  reading: string; // ひらがな
  cost: number;
}

async function main(): Promise<void> {
  const dic = new IPADic();
  const entries = new Map<string, DictionaryEntry>(); // key: word + "\t" + reading

  await dic.readTokenInfo((line: string) => {
    if (!line) return;
    const cols = line.split(",");
    // 表層形,左文脈ID,右文脈ID,コスト,品詞,品詞細分類1,品詞細分類2,品詞細分類3,活用形,活用型,原形,読み,発音
    if (cols.length < 13) return;
    const [surface, , , costStr, pos, posDetail1, , , , , , reading] = cols;

    if (pos !== "名詞") return;
    if (EXCLUDED_POS_DETAIL1.has(posDetail1)) return;
    if (!surface || !reading || reading === "*") return;
    if (surface.length < 2) return; // 1文字語はゲームバランス上除外
    if (!JP_WORD_RE.test(surface)) return;
    if (!KATAKANA_READING_RE.test(reading)) return;

    const hiraganaReading = katakanaToHiragana(reading);
    const cost = Number.parseInt(costStr, 10) || 0;
    const key = `${surface}\t${hiraganaReading}`;

    const existing = entries.get(key);
    if (!existing || cost < existing.cost) {
      entries.set(key, { word: surface, reading: hiraganaReading, cost });
    }
  });

  const wordList = Array.from(entries.values()).sort((a, b) => a.reading.localeCompare(b.reading, "ja"));

  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(WORDS_OUTPUT, JSON.stringify(wordList), "utf8");

  // 読みの先頭モーラ(小さい文字は前の文字と結合)→単語インデックス
  const index: Record<string, DictionaryEntry[]> = {};
  for (const entry of wordList) {
    const head = normalizeHeadMora(entry.reading);
    if (!index[head]) index[head] = [];
    index[head].push(entry);
  }
  fs.writeFileSync(INDEX_OUTPUT, JSON.stringify(index), "utf8");

  console.log(`辞書エントリ数: ${wordList.length}`);
  console.log(`出力先: ${WORDS_OUTPUT}`);
  console.log(`出力先: ${INDEX_OUTPUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
