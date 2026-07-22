import fs from "node:fs";
import path from "node:path";
import { normalizeHeadMora } from "./kana";
import { listCustomWords } from "../db/repositories/customWordsRepository";

export interface DictionaryEntry {
  word: string;
  reading: string;
  cost: number;
}

const DICT_PATH = path.join(__dirname, "..", "..", "data", "dictionary.json");
const INDEX_PATH = path.join(__dirname, "..", "..", "data", "dictionary-index.json");

// custom_words(管理者が/report-resolveで追加した語)に振る仮のコスト。
// 極端な値にするとAIのeasy/hard選択で偏りすぎるため、中間程度の値にしておく。
const CUSTOM_WORD_COST = 5000;

let readingSet: Set<string> | undefined;
let indexByHead: Record<string, DictionaryEntry[]> | undefined;

function addEntryToMemory(entry: DictionaryEntry): void {
  readingSet!.add(entry.reading);
  const head = normalizeHeadMora(entry.reading);
  if (!indexByHead![head]) indexByHead![head] = [];
  indexByHead![head].push(entry);
}

function ensureLoaded(): void {
  if (readingSet && indexByHead) return;
  if (!fs.existsSync(DICT_PATH) || !fs.existsSync(INDEX_PATH)) {
    throw new Error(
      `辞書データが見つかりません。先に "npm run build-dictionary" を実行してください。(${DICT_PATH})`
    );
  }
  const words: DictionaryEntry[] = JSON.parse(fs.readFileSync(DICT_PATH, "utf8"));
  readingSet = new Set(words.map((w) => w.reading));
  indexByHead = JSON.parse(fs.readFileSync(INDEX_PATH, "utf8"));

  for (const custom of listCustomWords()) {
    addEntryToMemory({ word: custom.word, reading: custom.reading, cost: CUSTOM_WORD_COST });
  }
}

export function isKnownReading(reading: string): boolean {
  ensureLoaded();
  return readingSet!.has(reading);
}

export function getEntriesByHeadMora(headMora: string): DictionaryEntry[] {
  ensureLoaded();
  return indexByHead![headMora] ?? [];
}

/** 管理者が辞書に単語を追加した際、プロセス再起動なしで即座に判定へ反映する */
export function addCustomWordToMemory(word: string, reading: string): void {
  ensureLoaded();
  addEntryToMemory({ word, reading, cost: CUSTOM_WORD_COST });
}
