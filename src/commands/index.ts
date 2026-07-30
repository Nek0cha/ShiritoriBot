import type { Command } from "../types";
import { help } from "./help";
import { ping } from "./ping";
import { leaderboard } from "./leaderboard";
import { rules } from "./rules";
import { channelConfig } from "./channelConfig";
import { botinfo } from "./botinfo";
import { sendRules } from "./sendRules";
import { setLeaderboardChannel } from "./setLeaderboardChannel";
import { stats } from "./stats";
import { history } from "./history";
import { report } from "./report";
import { reports } from "./reports";
import { reportResolve } from "./reportResolve";
import { resetWeek } from "./resetWeek";
import { difficulty } from "./difficulty";
import { checkWord } from "./checkWord";

export const commands: Command[] = [
  help,
  ping,
  leaderboard,
  rules,
  channelConfig,
  botinfo,
  sendRules,
  setLeaderboardChannel,
  stats,
  history,
  report,
  reports,
  reportResolve,
  resetWeek,
  difficulty,
  checkWord,
];
