import fs from "node:fs";
import path from "node:path";
import { isKanaOnly, normalizeHeadMora } from "./kana";
import { listCustomWords } from "../db/repositories/customWordsRepository";

export interface DictionaryEntry {
  word: string;
  reading: string;
  cost: number;
  isProperNoun: boolean;
}

const DICT_PATH = path.join(__dirname, "..", "..", "data", "dictionary.json");
const INDEX_PATH = path.join(__dirname, "..", "..", "data", "dictionary-index.json");

// custom_words(管理者が/report-resolveで追加した語)に振る仮のコスト。
// 極端な値にするとAIのeasy/hard選択で偏りすぎるため、中間程度の値にしておく。
const CUSTOM_WORD_COST = 5000;

let readingSet: Set<string> | undefined;
// key: `${word}\t${reading}`。表記(見出し)と読みが完全一致するかの判定用
let wordReadingPairs: Set<string> | undefined;
let indexByHead: Record<string, DictionaryEntry[]> | undefined;
let indexByWord: Map<string, DictionaryEntry[]> | undefined;

function wordReadingKey(word: string, reading: string): string {
  return `${word}\t${reading}`;
}

// custom_words由来のエントリをゲーム判定用のメモリ構造(読み集合・表記+読みペア・先頭モーラ索引)に追加する。
// indexByWord は「dictionary.json(ベース辞書)に見出しがあるか」の確認専用(/check-word)なのでここでは更新しない。
function addEntryToMemory(entry: DictionaryEntry): void {
  readingSet!.add(entry.reading);
  wordReadingPairs!.add(wordReadingKey(entry.word, entry.reading));

  const head = normalizeHeadMora(entry.reading);
  if (!indexByHead![head]) indexByHead![head] = [];
  indexByHead![head].push(entry);
}

function ensureLoaded(): void {
  if (readingSet && wordReadingPairs && indexByHead && indexByWord) return;
  if (!fs.existsSync(DICT_PATH) || !fs.existsSync(INDEX_PATH)) {
    throw new Error(
      `辞書データが見つかりません。先に "npm run build-dictionary" を実行してください。(${DICT_PATH})`
    );
  }
  const words: DictionaryEntry[] = JSON.parse(fs.readFileSync(DICT_PATH, "utf8"));
  readingSet = new Set(words.map((w) => w.reading));
  wordReadingPairs = new Set(words.map((w) => wordReadingKey(w.word, w.reading)));
  indexByHead = JSON.parse(fs.readFileSync(INDEX_PATH, "utf8"));

  indexByWord = new Map();
  for (const entry of words) {
    const byWord = indexByWord.get(entry.word);
    if (byWord) byWord.push(entry);
    else indexByWord.set(entry.word, [entry]);
  }

  for (const custom of listCustomWords()) {
    addEntryToMemory({ word: custom.word, reading: custom.reading, cost: CUSTOM_WORD_COST, isProperNoun: false });
  }
}

/**
 * 入力語が辞書上の正しい単語として認められるかを判定する。
 * ひらがな/カタカナのみの入力は辞書側の表記ゆれ(送り仮名・カナ種別の違い等)を許容するため読みの一致のみで判定する。
 * 漢字を含む入力は、読みだけが偶然一致する当て字(例:「苦利巣魔酢」→読み「くりすます」)を正解扱いしないよう、
 * 表記(見出し)と読みの完全一致を必須とする。
 */
export function isKnownWord(surface: string, reading: string): boolean {
  ensureLoaded();
  if (isKanaOnly(surface)) {
    return readingSet!.has(reading);
  }
  return wordReadingPairs!.has(wordReadingKey(surface, reading));
}

export function getEntriesByHeadMora(headMora: string): DictionaryEntry[] {
  ensureLoaded();
  return indexByHead![headMora] ?? [];
}

/** dictionary.json(ベース辞書。custom_wordsは含まない)で表記(見出し)に完全一致するエントリを返す(/check-word 用) */
export function getEntriesByWord(word: string): DictionaryEntry[] {
  ensureLoaded();
  return indexByWord!.get(word) ?? [];
}

/** 管理者が辞書に単語を追加した際、プロセス再起動なしで即座に判定へ反映する */
export function addCustomWordToMemory(word: string, reading: string): void {
  ensureLoaded();
  addEntryToMemory({ word, reading, cost: CUSTOM_WORD_COST, isProperNoun: false });
}
