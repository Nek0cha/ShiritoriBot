import { chooseAiWord } from "../ai/pseudoAi";
import { FoulReason, judgeWord } from "../core/shiritoriJudge";
import { getChannelConfig } from "../db/repositories/channelConfigRepository";
import {
  getOrCreateChannelState,
  markLastResponder,
  updateChannelState,
} from "../db/repositories/channelStateRepository";
import { applyCorrectAnswer, applyFoul } from "../db/repositories/usersRepository";
import { isReadingUsed, recordWord } from "../db/repositories/wordsRepository";

export const CORRECT_POINTS = 1;
export const FOUL_PENALTY = 1;
export const AI_USER_ID = "AI";

export type ProcessOutcome =
  | { kind: "no_active_channel" }
  | { kind: "same_user_repeat" }
  | { kind: "foul"; reading: string; reason: FoulReason }
  | {
      kind: "correct";
      word: string;
      reading: string;
      ai?: { kind: "response"; word: string; reading: string } | { kind: "stuck" };
    };

function readingUsedInChannel(channelId: string): (reading: string) => boolean {
  return (reading: string) => isReadingUsed(channelId, reading);
}

/**
 * このチャンネルに投稿された単語を1件処理する。
 * ゲームの開始/終了という概念は無く、反則は減点されるだけで進行は止まらない。
 *
 * 「直前回答者と同じ人は連続不可」ルールは通常モードのみ適用する。疑似AIモードは
 * ユーザー→AI→ユーザー…という1対1の対話が基本形なので、AIが間に応答を挟む以上
 * 同じ人がそのまま続けても「連続回答」には当たらない。
 */
export async function processUserMessage(params: {
  channelId: string;
  userId: string;
  content: string;
}): Promise<ProcessOutcome> {
  const { channelId, userId, content } = params;
  const channelConfig = getChannelConfig(channelId);
  if (!channelConfig) return { kind: "no_active_channel" };

  const state = getOrCreateChannelState(channelId);

  if (channelConfig.mode === "A" && state.last_responder_user_id === userId) {
    return { kind: "same_user_repeat" };
  }

  const previousTailMora = state.last_reading_tail ?? undefined;
  const judgeResult = await judgeWord(content, {
    previousTailMora,
    isReadingUsed: readingUsedInChannel(channelId),
  });

  if (!judgeResult.ok) {
    recordWord({
      channelId,
      word: content,
      reading: judgeResult.reading,
      userId,
      isAi: false,
      isFoul: true,
      foulReason: judgeResult.reason,
    });
    applyFoul(userId, FOUL_PENALTY);
    markLastResponder(channelId, userId);
    return { kind: "foul", reading: judgeResult.reading, reason: judgeResult.reason };
  }

  recordWord({
    channelId,
    word: content,
    reading: judgeResult.reading,
    userId,
    isAi: false,
    isFoul: false,
  });
  applyCorrectAnswer(userId, CORRECT_POINTS);
  updateChannelState({
    channelId,
    responderUserId: userId,
    word: content,
    reading: judgeResult.reading,
    readingTail: judgeResult.tailMora,
  });

  if (channelConfig.mode !== "B") {
    return { kind: "correct", word: content, reading: judgeResult.reading };
  }

  // 疑似AIモード: AIが即座に応答する。連続回答禁止ルールが無いので、
  // 応答後は同じ人がそのまま続けても、別の人が割り込んでもどちらでも良い。
  const aiChoice = chooseAiWord({
    previousTailMora: judgeResult.tailMora,
    difficulty: channelConfig.ai_difficulty,
    isReadingUsed: readingUsedInChannel(channelId),
  });

  if (!aiChoice) {
    // AIが手詰まり。場(ユーザーの単語)はそのまま残り、誰かが続きを打てばよい。
    return { kind: "correct", word: content, reading: judgeResult.reading, ai: { kind: "stuck" } };
  }

  recordWord({
    channelId,
    word: aiChoice.word,
    reading: aiChoice.reading,
    userId: AI_USER_ID,
    isAi: true,
    isFoul: false,
  });
  updateChannelState({
    channelId,
    responderUserId: userId,
    word: aiChoice.word,
    reading: aiChoice.reading,
    readingTail: aiChoice.tailMora,
  });

  return {
    kind: "correct",
    word: content,
    reading: judgeResult.reading,
    ai: { kind: "response", word: aiChoice.word, reading: aiChoice.reading },
  };
}
