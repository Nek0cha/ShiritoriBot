import { analyzeReading } from "./tokenizer";
import { isKnownWord } from "./dictionary";
import { endsWithN, normalizeHeadMora, normalizeTailMora } from "./kana";

export type FoulReason = "not_in_dictionary" | "ends_with_n" | "already_used" | "not_connected";

export type JudgeResult =
  | { ok: true; reading: string; tailMora: string }
  | { ok: false; reason: FoulReason; reading: string };

export interface JudgeContext {
  /** 直前の単語の正規化済み末尾モーラ。ゲーム開始直後などで前の単語が無い場合はundefined */
  previousTailMora?: string;
  /** そのチャンネルで過去にこの読みが使われていないかを判定する */
  isReadingUsed: (reading: string) => boolean;
}

export async function judgeWord(input: string, ctx: JudgeContext): Promise<JudgeResult> {
  const surface = input.trim();
  const { reading, hasUnknownToken } = await analyzeReading(surface);

  if (hasUnknownToken || reading.length === 0 || !isKnownWord(surface, reading)) {
    return { ok: false, reason: "not_in_dictionary", reading };
  }
  if (endsWithN(reading)) {
    return { ok: false, reason: "ends_with_n", reading };
  }
  if (ctx.previousTailMora) {
    const headMora = normalizeHeadMora(reading);
    if (headMora !== ctx.previousTailMora) {
      return { ok: false, reason: "not_connected", reading };
    }
  }
  if (ctx.isReadingUsed(reading)) {
    return { ok: false, reason: "already_used", reading };
  }

  return { ok: true, reading, tailMora: normalizeTailMora(reading) };
}

export const FOUL_REASON_LABELS: Record<FoulReason, string> = {
  not_in_dictionary: "辞書に存在しない単語です",
  ends_with_n: "「ん」で終わっています",
  already_used: "すでに使用済みの単語です",
  not_connected: "前の単語と読みがつながっていません",
};
