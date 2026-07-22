import test from "node:test";
import assert from "node:assert/strict";
import { judgeWord } from "./shiritoriJudge";

test("正しい接続は合格になる", async () => {
  const result = await judgeWord("りんご", {
    previousTailMora: "り",
    isReadingUsed: () => false,
  });
  assert.equal(result.ok, true);
});

test("「ん」で終わる単語は反則になる", async () => {
  const result = await judgeWord("パン", {
    isReadingUsed: () => false,
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.reason, "ends_with_n");
});

test("辞書に無い単語は反則になる", async () => {
  const result = await judgeWord("でたらめXYZ123", {
    isReadingUsed: () => false,
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.reason, "not_in_dictionary");
});

test("前の単語と接続していない場合は反則になる", async () => {
  const result = await judgeWord("りんご", {
    previousTailMora: "め",
    isReadingUsed: () => false,
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.reason, "not_connected");
});

test("使用済みの単語は反則になる", async () => {
  const result = await judgeWord("りんご", {
    previousTailMora: "り",
    isReadingUsed: (reading) => reading === "りんご",
  });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.reason, "already_used");
});

test("長音の実質末尾で正しく接続できる", async () => {
  const result = await judgeWord("いぬ", {
    previousTailMora: "い", // 例: 「コーヒー」の実質末尾
    isReadingUsed: () => false,
  });
  assert.equal(result.ok, true);
});

test("捨て仮名+長音(「パーティー」)の実質末尾は「い」になる", async () => {
  const result = await judgeWord("パーティー", {
    isReadingUsed: () => false,
  });
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.tailMora, "い");
});

test("「パーティー」の実質末尾「い」に「いぬ」で接続できる", async () => {
  const result = await judgeWord("いぬ", {
    previousTailMora: "い", // 「ぱーてぃー」の実質末尾
    isReadingUsed: () => false,
  });
  assert.equal(result.ok, true);
});
