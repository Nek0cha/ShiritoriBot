/**
 * SudachiDict Core(small_lex.csv + core_lex.csv)から名詞のみを抽出し、
 * 読み(ひらがな)付きの単語リストと、読み先頭モーラ→単語インデックスを事前生成する。
 * ソースCSVはSudachiDict配布元(AWS S3)から実行時にダウンロードする(キャッシュ済みなら再取得しない)。
 * 実行: npm run build-dictionary
 */
import fs from "node:fs";
import path from "node:path";
import AdmZip from "adm-zip";
import { normalizeHeadMora, katakanaToHiragana } from "../src/core/kana";

const OUTPUT_DIR = path.join(__dirname, "..", "data");
// SudachiDictソースCSVのダウンロードキャッシュ(Git管理外)。再実行時の再ダウンロードを避ける。
const CACHE_DIR = path.join(OUTPUT_DIR, "sudachidict-src");
const WORDS_OUTPUT = path.join(OUTPUT_DIR, "dictionary.json");
const INDEX_OUTPUT = path.join(OUTPUT_DIR, "dictionary-index.json");

const S3_BUCKET = "https://sudachi.s3-ap-northeast-1.amazonaws.com";
// SudachiDictのソースCSVは日付ディレクトリで配布され、"latest"エイリアスが無いため一覧から最新日付を都度特定する
const LIST_URL = `${S3_BUCKET}/?list-type=2&prefix=sudachidict-raw/&delimiter=/`;

// しりとりの語彙として不自然な品詞2(数詞=数字のみの語)は除外する。
// SudachiDictの品詞体系はIPADICより粗く、代名詞は品詞1が別カテゴリのため名詞フィルタで自動的に除外される。
const EXCLUDED_POS2 = new Set(["数詞"]);

// 表層形・読みが日本語の文字のみで構成されているかの検査
const JP_WORD_RE = /^[一-龠々ぁ-んァ-ヶー]+$/;
const KATAKANA_READING_RE = /^[ァ-ヶー]+$/;

export interface DictionaryEntry {
  word: string;
  reading: string; // ひらがな
  cost: number;
  // 品詞2が「固有名詞」(人名・地名・施設名など)かどうか。
  // 疑似AIモードの回答候補から除外する際に使う(ユーザー入力の正解判定には使わない)。
  isProperNoun: boolean;
}

/** SudachiDictソースCSVの配布元一覧から、最新の日付ディレクトリ名(YYYYMMDD)を取得する */
async function findLatestSourceDate(): Promise<string> {
  const res = await fetch(LIST_URL);
  if (!res.ok) {
    throw new Error(`SudachiDict配布元の一覧取得に失敗しました (HTTP ${res.status})`);
  }
  const xml = await res.text();
  const dates = [...xml.matchAll(/<Prefix>sudachidict-raw\/(\d{8})\/<\/Prefix>/g)].map((m) => m[1]);
  if (dates.length === 0) {
    throw new Error("SudachiDictのソース日付ディレクトリが見つかりませんでした");
  }
  return dates.sort().at(-1)!;
}

async function downloadFile(url: string, destPath: string): Promise<void> {
  if (fs.existsSync(destPath)) {
    console.log(`キャッシュ済みのためスキップ: ${path.basename(destPath)}`);
    return;
  }
  console.log(`ダウンロード中: ${url}`);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`ダウンロードに失敗しました: ${url} (HTTP ${res.status})`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destPath, buf);
}

/** zip内の唯一のCSVエントリをテキストとして取り出す */
function extractCsvFromZip(zipPath: string): string {
  const zip = new AdmZip(zipPath);
  const entry = zip.getEntries().find((e) => e.entryName.endsWith(".csv"));
  if (!entry) {
    throw new Error(`${zipPath} 内にCSVファイルが見つかりませんでした`);
  }
  return entry.getData().toString("utf8");
}

/**
 * SudachiDictのlex.csv列構成(0始まり):
 * 0:見出し(TRIE用) 1:左連接ID 2:右連接ID 3:コスト 4:見出し(表示用) 5:品詞1 6:品詞2
 * 7:品詞3 8:品詞4 9:品詞(活用型) 10:品詞(活用形) 11:読み(カタカナ) 12:正規化表記 ...
 */
function parseCsvInto(csv: string, entries: Map<string, DictionaryEntry>): void {
  for (const line of csv.split("\n")) {
    if (!line) continue;
    const cols = line.split(",");
    if (cols.length < 12) continue;
    const costStr = cols[3];
    const surface = cols[4];
    const pos1 = cols[5];
    const pos2 = cols[6];
    const readingKatakana = cols[11];

    if (pos1 !== "名詞") continue;
    if (EXCLUDED_POS2.has(pos2)) continue;
    if (!surface || !readingKatakana || readingKatakana === "*") continue;
    if (surface.length < 2) continue; // 1文字語はゲームバランス上除外
    if (!JP_WORD_RE.test(surface)) continue;
    if (!KATAKANA_READING_RE.test(readingKatakana)) continue;

    const reading = katakanaToHiragana(readingKatakana);
    const cost = Number.parseInt(costStr, 10) || 0;
    const isProperNoun = pos2 === "固有名詞";
    const key = `${surface}\t${reading}`;

    const existing = entries.get(key);
    if (!existing || cost < existing.cost) {
      entries.set(key, { word: surface, reading, cost, isProperNoun });
    }
  }
}

async function main(): Promise<void> {
  if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });

  const sourceDate = await findLatestSourceDate();
  console.log(`SudachiDictソース日付: ${sourceDate}`);

  const smallZipPath = path.join(CACHE_DIR, `small_lex-${sourceDate}.zip`);
  const coreZipPath = path.join(CACHE_DIR, `core_lex-${sourceDate}.zip`);

  // SudachiDictの"Core"辞書はsmall_lex.csv(基本語彙)+core_lex.csv(拡張語彙)の組み合わせで構成される
  await downloadFile(`${S3_BUCKET}/sudachidict-raw/${sourceDate}/small_lex.zip`, smallZipPath);
  await downloadFile(`${S3_BUCKET}/sudachidict-raw/${sourceDate}/core_lex.zip`, coreZipPath);

  const entries = new Map<string, DictionaryEntry>(); // key: word + "\t" + reading

  console.log("パース中: small_lex.csv");
  parseCsvInto(extractCsvFromZip(smallZipPath), entries);
  console.log("パース中: core_lex.csv");
  parseCsvInto(extractCsvFromZip(coreZipPath), entries);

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
