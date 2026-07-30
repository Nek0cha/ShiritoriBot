import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types";
import { analyzeReading, analyzeTokens } from "../core/tokenizer";
import { getEntriesByWord, isKnownWord } from "../core/dictionary";
import { normalizeTailMora } from "../core/kana";
import { getCustomWordsByWord } from "../db/repositories/customWordsRepository";

export const checkWord: Command = {
  data: new SlashCommandBuilder()
    .setName("check-word")
    .setDescription("単語の読み・品詞解析結果や辞書登録状況を確認します")
    .addStringOption((option) => option.setName("word").setDescription("確認したい単語").setRequired(true)),
  async execute(interaction) {
    const word = interaction.options.getString("word", true).trim();
    if (!word) {
      await interaction.reply({ content: "単語を入力してください。", ephemeral: true });
      return;
    }

    const [{ reading: gameReading, hasUnknownToken }, tokens] = await Promise.all([
      analyzeReading(word),
      analyzeTokens(word),
    ]);

    const tokenSummary = tokens.length
      ? tokens.map((t) => `${t.surface}(${t.reading ?? "?"} / ${t.pos})`).join(" + ")
      : "(解析結果なし)";

    const lines: string[] = [
      `**kuromoji.js解析**: ${tokenSummary}`,
      `**ゲーム判定用の読み**: ${gameReading || "(推定不能)"}${hasUnknownToken ? " ⚠️未知語を含む" : ""}`,
    ];

    const dictEntries = getEntriesByWord(word);
    if (dictEntries.length > 0) {
      const entryLines = dictEntries
        .map((e) => `読み「${e.reading}」→ 実質末尾モーラ「${normalizeTailMora(e.reading)}」(cost: ${e.cost})`)
        .join("\n");
      lines.push(`**辞書(dictionary.json)**: 見出しとして存在します\n${entryLines}`);
    } else {
      lines.push("**辞書(dictionary.json)**: 見出しは存在しません");

      const customRows = getCustomWordsByWord(word);
      if (customRows.length > 0) {
        const customLines = customRows
          .map((c) => `読み「${c.reading}」(登録者: <@${c.added_by}>, ${c.created_at})`)
          .join("\n");
        lines.push(`**custom_words**: 登録があります\n${customLines}`);
      } else {
        lines.push("**custom_words**: 登録はありません");
      }
    }

    const accepted = !hasUnknownToken && gameReading.length > 0 && isKnownWord(word, gameReading);
    lines.push(
      accepted
        ? "**現在の判定**: ✅ この表記のまま出すと正解として扱われます"
        : "**現在の判定**: ❌ この表記のまま出すと反則(辞書に存在しない単語)として扱われます"
    );

    const embed = new EmbedBuilder()
      .setTitle(`単語確認: 「${word}」`)
      .setDescription(lines.join("\n"))
      .setColor(0x5865f2);
    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};
