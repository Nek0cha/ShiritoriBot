import { PermissionFlagsBits, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types";
import { getReportById, resolveReport } from "../db/repositories/reportedWordsRepository";
import { addCustomWord } from "../db/repositories/customWordsRepository";
import { addCustomWordToMemory } from "../core/dictionary";
import { isKanaOnly, katakanaToHiragana } from "../core/kana";
import { analyzeReading } from "../core/tokenizer";

export const reportResolve: Command = {
  data: new SlashCommandBuilder()
    .setName("report-resolve")
    .setDescription("報告された単語を確認し、辞書に追加または却下します(管理者限定)")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addIntegerOption((option) =>
      option.setName("id").setDescription("/reports で確認した報告ID").setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("reading")
        .setDescription("辞書に追加する場合の読み(ひらがな/カタカナ)。省略すると却下扱いになります")
    ),
  async execute(interaction) {
    const id = interaction.options.getInteger("id", true);
    const report = getReportById(id);
    if (!report) {
      await interaction.reply({ content: `報告ID ${id} が見つかりません。`, ephemeral: true });
      return;
    }
    if (report.status !== "open") {
      await interaction.reply({
        content: `報告ID ${id} は既に対応済みです(${report.status})。`,
        ephemeral: true,
      });
      return;
    }

    const readingInput = interaction.options.getString("reading");
    if (!readingInput) {
      resolveReport({ id, status: "rejected", resolverUserId: interaction.user.id });
      await interaction.reply(`報告ID ${id}(「${report.word}」)を却下として対応済みにしました。`);
      return;
    }

    if (!isKanaOnly(readingInput)) {
      await interaction.reply({
        content: "readingはひらがな/カタカナのみで入力してください。",
        ephemeral: true,
      });
      return;
    }

    const reading = katakanaToHiragana(readingInput);
    addCustomWord(report.word, reading, interaction.user.id);
    addCustomWordToMemory(report.word, reading);
    resolveReport({
      id,
      status: "added",
      resolverUserId: interaction.user.id,
      resolvedReading: reading,
    });

    // 漢字を含む語は、kuromojiの形態素解析自体が別の読み(または未知語)と判定すると、
    // 辞書に登録した読みとは一致せず判定に反映されないため、実際の解析結果と突き合わせて警告する。
    let note = "";
    if (!isKanaOnly(report.word)) {
      const actual = await analyzeReading(report.word);
      if (actual.hasUnknownToken || actual.reading !== reading) {
        note =
          `\n⚠️ 注意: kuromojiでこの単語を解析すると読みは「${actual.reading}」と推定され、` +
          `登録した読み「${reading}」とは一致しません。漢字表記のまま出された場合は判定に反映されない可能性があります` +
          `(ひらがな/カタカナ表記で出された場合は問題なく機能します)。`;
      }
    }

    await interaction.reply(
      `報告ID ${id}: 「${report.word}」(読み: ${reading})を辞書に追加しました。${note}`
    );
  },
};
