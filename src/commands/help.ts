import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import type { Command } from "../types";

const COMMAND_LIST: Array<{ name: string; description: string }> = [
  { name: "/help", description: "コマンド一覧を表示します" },
  { name: "/ping", description: "応答速度を確認します" },
  { name: "/leaderboard", description: "週間・累計リーダーボードを表示します" },
  { name: "/rules", description: "しりとりのルールを表示します" },
  { name: "/channel-config", description: "しりとり用チャンネルとモードを設定します(管理者限定)" },
  { name: "/botinfo", description: "バージョン・GitHubリンクなどを表示します" },
  { name: "/sendrules", description: "指定チャンネルにルールを埋め込み形式で送信します(管理者限定)" },
  { name: "/set-leaderboard-channel", description: "週次リーダーボードの自動送信先を設定します(管理者限定)" },
  { name: "/stats", description: "個人の成績を表示します" },
  { name: "/history", description: "直近のしりとり履歴を表示します" },
  { name: "/report", description: "辞書に無い/誤判定された単語を報告します" },
  { name: "/reports", description: "未対応の単語報告一覧を表示します(管理者限定)" },
  { name: "/report-resolve", description: "報告を辞書に追加または却下として対応済みにします(管理者限定)" },
  { name: "/reset-week", description: "週間ポイントを手動でリセットします(管理者限定)" },
  { name: "/difficulty", description: "疑似AIモードの強さを設定します" },
  { name: "/check-word", description: "単語の読み・品詞解析結果や辞書登録状況を確認します" },
];

export const help: Command = {
  data: new SlashCommandBuilder().setName("help").setDescription("コマンド一覧を表示します"),
  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setTitle("コマンド一覧")
      .setDescription(COMMAND_LIST.map((c) => `**${c.name}** — ${c.description}`).join("\n"))
      .setColor(0x5865f2);
    await interaction.reply({ embeds: [embed] });
  },
};
