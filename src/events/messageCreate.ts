import { EmbedBuilder, type Client, type Message } from "discord.js";
import { FOUL_PENALTY, processUserMessage } from "../game/gameEngine";
import { FOUL_REASON_LABELS } from "../core/shiritoriJudge";
import { getEmoji } from "../utils/emojis";
import { getChannelConfig } from "../db/repositories/channelConfigRepository";

const COLOR_FOUL = 0xed4245;
const COLOR_NOTICE = 0xfaa61a;
const COLOR_AI = 0x5865f2;

export function registerMessageHandler(client: Client): void {
  client.on("messageCreate", async (message: Message) => {
    if (message.author.bot) return;
    if (!message.guildId) return;

    const channelConfig = getChannelConfig(message.channelId);
    if (!channelConfig) return;

    const content = message.content.trim();
    if (!content) return;
    if (content.startsWith("!")) return; // 他Botのプレフィックスコマンド等と衝突しないよう判定をスキップ

    const outcome = await processUserMessage({
      channelId: message.channelId,
      userId: message.author.id,
      content,
    });

    switch (outcome.kind) {
      case "no_active_channel":
        return;
      case "same_user_repeat": {
        const embed = new EmbedBuilder()
          .setColor(COLOR_NOTICE)
          .setDescription("連続で回答することはできません。他の人の番を待ってください。");
        await message.reply({ embeds: [embed] });
        return;
      }
      case "foul": {
        await message.react(getEmoji("wrong_cross")).catch(() => {});
        const embed = new EmbedBuilder()
          .setColor(COLOR_FOUL)
          .setDescription(
            `${getEmoji("wrong_cross")} **反則**: ${FOUL_REASON_LABELS[outcome.reason]}`
          )
          .addFields(
            { name: "読み", value: outcome.reading || "(判定不能)", inline: true },
            { name: "ポイント", value: `-${FOUL_PENALTY}pt`, inline: true }
          );
        await message.reply({ embeds: [embed] });
        return;
      }
      case "correct":
        await message.react(getEmoji("correct_check")).catch(() => {});
        if (outcome.ai && message.channel.isSendable()) {
          if (outcome.ai.kind === "response") {
            // AIの発言は他プレイヤーの発言と同じ「単語だけ」のプレーンテキストにし、
            // 読みは2行目にDiscordのサブテキスト記法(-#)で小さく添える
            await message.channel.send(`-# ${outcome.ai.reading}\n${outcome.ai.word}`);
          } else {
            const embed = new EmbedBuilder()
              .setColor(COLOR_AI)
              .setDescription("🤖 AIは次の単語が見つからず答えられませんでした。誰か続けてください!");
            await message.channel.send({ embeds: [embed] });
          }
        }
        return;
    }
  });
}
