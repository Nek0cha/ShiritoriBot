const SMALL_TO_LARGE: Record<string, string> = {
  ゃ: "や",
  ゅ: "ゆ",
  ょ: "よ",
  っ: "つ",
  ぁ: "あ",
  ぃ: "い",
  ぅ: "う",
  ぇ: "え",
  ぉ: "お",
  ゎ: "わ",
};

// 五十音表の各行→母音(長音「ー」の実質末尾判定に使う)
const GOJUON_ROWS = [
  "あいうえお",
  "かきくけこ",
  "がぎぐげご",
  "さしすせそ",
  "ざじずぜぞ",
  "たちつてと",
  "だぢづでど",
  "なにぬねの",
  "はひふへほ",
  "ばびぶべぼ",
  "ぱぴぷぺぽ",
  "まみむめも",
  "らりるれろ",
  "わゐゑを",
];
const YA_ROW: [string, string][] = [
  ["や", "あ"],
  ["ゆ", "う"],
  ["よ", "お"],
];

const VOWEL_MAP: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  const vowels = "あいうえお";
  for (const row of GOJUON_ROWS) {
    for (let i = 0; i < row.length; i++) {
      map[row[i]] = vowels[i];
    }
  }
  for (const [kana, vowel] of YA_ROW) {
    map[kana] = vowel;
  }
  return map;
})();

export function katakanaToHiragana(katakana: string): string {
  let result = "";
  for (const ch of katakana) {
    const code = ch.codePointAt(0)!;
    if (code >= 0x30a1 && code <= 0x30f6) {
      result += String.fromCodePoint(code - 0x60);
    } else {
      result += ch;
    }
  }
  return result;
}

export function getVowelOf(hiraganaChar: string): string | undefined {
  return VOWEL_MAP[hiraganaChar];
}

/**
 * しりとりの接続判定用に、読み(ひらがな)の末尾モーラを正規化する。
 * - 長音「ー」は直前の文字の母音に変換する(例: "たくしー" → "い")
 * - 捨て仮名(ゃゅょっぁぃぅぇぉゎ)は対応する大きい仮名に変換する(例: "きゃ" → "や")
 */
export function normalizeTailMora(reading: string): string {
  if (reading.length === 0) return "";
  const tail = reading[reading.length - 1];
  if (tail === "ー") {
    const prevRaw = reading.length >= 2 ? reading[reading.length - 2] : undefined;
    // 直前が捨て仮名(例:「てぃ」の「ぃ」)の場合、大きい仮名に変換してから母音を引く
    const prev = prevRaw ? SMALL_TO_LARGE[prevRaw] ?? prevRaw : undefined;
    const vowel = prev ? getVowelOf(prev) : undefined;
    return vowel ?? tail;
  }
  if (SMALL_TO_LARGE[tail]) {
    return SMALL_TO_LARGE[tail];
  }
  return tail;
}

/** 次の単語の先頭モーラを正規化する(捨て仮名で始まる場合に対応) */
export function normalizeHeadMora(reading: string): string {
  if (reading.length === 0) return "";
  const head = reading[0];
  return SMALL_TO_LARGE[head] ?? head;
}

export function endsWithN(reading: string): boolean {
  return reading.length > 0 && reading[reading.length - 1] === "ん";
}

const KANA_ONLY_RE = /^[ぁ-んァ-ヶー]+$/;

/** ひらがな・カタカナ・長音のみで構成されているか(=漢字を含まないか) */
export function isKanaOnly(text: string): boolean {
  return KANA_ONLY_RE.test(text);
}
