import { DictionaryEntry, getEntriesByHeadMora } from "../core/dictionary";
import { endsWithN, normalizeTailMora } from "../core/kana";
import type { AiDifficulty } from "../db/repositories/channelConfigRepository";

export interface AiChoice {
  word: string;
  reading: string;
  tailMora: string;
}

/**
 * 場に出た単語の末尾モーラから、AI側の応答単語を選ぶ。
 * 候補が無い場合(手詰まり)はundefinedを返す。
 */
export function chooseAiWord(params: {
  previousTailMora: string;
  difficulty: AiDifficulty;
  isReadingUsed: (reading: string) => boolean;
}): AiChoice | undefined {
  // 固有名詞(人名・地名・施設名など)はAIの回答としては唐突・不自然になりやすいため候補から除外する
  // (ユーザー入力の正解判定では引き続き有効な単語として扱う)
  const candidates = getEntriesByHeadMora(params.previousTailMora).filter(
    (entry) => !entry.isProperNoun && !endsWithN(entry.reading) && !params.isReadingUsed(entry.reading)
  );
  if (candidates.length === 0) return undefined;

  const selected = pickByDifficulty(candidates, params.difficulty);
  return {
    word: selected.word,
    reading: selected.reading,
    tailMora: normalizeTailMora(selected.reading),
  };
}

// SudachiDictの生成コストを頻度の近似指標として使う(低コストほど一般的な語の傾向がある)
function pickByDifficulty(candidates: DictionaryEntry[], difficulty: AiDifficulty): DictionaryEntry {
  if (difficulty === "normal") {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  const sortedByCommonness = [...candidates].sort((a, b) => a.cost - b.cost);
  const poolSize = Math.max(1, Math.ceil(sortedByCommonness.length * 0.3));
  const pool =
    difficulty === "easy"
      ? sortedByCommonness.slice(0, poolSize)
      : sortedByCommonness.slice(-poolSize);
  return pool[Math.floor(Math.random() * pool.length)];
}
