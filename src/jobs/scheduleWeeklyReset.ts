import cron from "node-cron";
import type { Client } from "discord.js";
import { runWeeklyReset } from "./weeklyReset";

/** 毎週月曜 0:00(サーバーのローカルタイムゾーン)に週次リセットジョブを実行する */
export function scheduleWeeklyReset(client: Client): void {
  cron.schedule("0 0 * * 1", () => {
    runWeeklyReset(client).catch((err) => console.error("週次リセットジョブでエラーが発生しました:", err));
  });
}
