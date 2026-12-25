# しりとりボット

Discord.js + TypeScript + SQLite(`node:sqlite`)で構築した、LLM APIを使用しないしりとりボット。

- 通常モード: ユーザー同士のしりとり(直前回答者は連続回答不可、それ以外は誰でも参加できる)
- 疑似AIモード: 疑似AI(ロジックベース、LLM不使用)としりとり
- ゲームの開始・終了という区切りは無く、反則しても失点するだけで場は途切れない(タイムアウトや手動終了の概念は無し)
- 辞書・接続判定・AIロジックはすべてローカル処理で完結し、追加の外部APIコストは発生しない

## 必要環境

- Node.js 22.5以上(`node:sqlite`が実験的機能として利用可能なバージョン)
- Discord Bot Token(Developer Portalで取得)

## セットアップ

1. 依存パッケージのインストール

```bash
npm install
```

2. `.env` を作成(`.env.example` をコピー)し、Discord Developer Portalで取得した値を設定する

```bash
cp .env.example .env
```

| 変数 | 説明 |
|---|---|
| `DISCORD_TOKEN` | Botトークン |
| `DISCORD_CLIENT_ID` | ApplicationのClient ID |
| `DISCORD_GUILD_ID` | 開発中に即時反映させたいサーバーID(省略時はグローバル登録、反映まで最大1時間程度) |

Discord Developer Portalの **Bot > Privileged Gateway Intents** で **MESSAGE CONTENT INTENT** を有効にすること(しりとりの発言内容を読み取るために必須)。

### 必要なBot権限

Developer Portalの **OAuth2 > URL Generator** で以下を選択してサーバーへ招待する。

- Scopes: `bot`, `applications.commands`
- Bot Permissions:

| 権限 | 用途 |
|---|---|
| View Channels | しりとりチャンネルの閲覧 |
| Send Messages | 反則通知・AI応答・ルール送信・リーダーボード送信 |
| Embed Links | `/rules` `/stats` `/leaderboard` 等のEmbed送信 |
| Add Reactions | 正解・反則時のリアクション付与 |
| Read Message History | メッセージへの返信(reply)機能 |

Permission Integer: `85056`(上記5権限の合計)。管理者限定コマンド(`/channel-config`等)はDiscord側の実行権限で制御しているため、Bot自体にAdministrator権限は不要。

3. DBスキーマの初期化

```bash
npm run db-init
```

4. 辞書データの事前生成(初回・辞書更新時のみ)

[SudachiDict](https://github.com/WorksApplications/SudachiDict) Core(`small_lex.csv` + `core_lex.csv`)のソースCSVを配布元(AWS S3)から実行時にダウンロードし、名詞のみを抽出して `data/dictionary.json` と `data/dictionary-index.json` を生成する。生成物はGit管理外(`.gitignore`)なので、クローン後は必ず一度実行すること。ダウンロードしたソースCSVは `data/sudachidict-src/`(Git管理外)にキャッシュされ、2回目以降の実行では再ダウンロードされない。

```bash
npm run build-dictionary
```

辞書データの由来は **SudachiDict**(© Works Applications Co., Ltd.、[Apache License, Version 2.0](https://www.apache.org/licenses/LICENSE-2.0)。UniDic・NEologdの一部を含む)。ライセンス全文は [LICENSE-SudachiDict](LICENSE-SudachiDict) を参照。

5. スラッシュコマンドの登録

```bash
npm run deploy-commands
```

6. 起動(開発時)

```bash
npm run dev
```

## テスト

しりとり判定コアロジックの単体テスト。

```bash
npm test
```

## 本番デプロイ(pm2)

```bash
npm run build
pm2 start ecosystem.config.js
pm2 save
```

## コマンド一覧

`/help` で最新のコマンド一覧を確認できる。管理者限定コマンドは `/channel-config` `/sendrules` `/set-leaderboard-channel` `/reset-week` `/reports` `/report-resolve`。

## ドキュメント

- [ルールと判定の詳細](docs/rules.md): 反則になる条件、読みの判定、疑似AIモードの難易度
- [運用](docs/operation.md): 単語報告への対応、カスタム絵文字のアップロード

## ディレクトリ構成

```
src/
  core/       読み変換・かな正規化・しりとり判定コアロジック
  ai/         疑似AIモードのロジック
  db/         SQLiteスキーマ・リポジトリ層
  game/       ゲーム進行エンジン
  commands/   スラッシュコマンド
  events/     Discordイベントハンドラ
  jobs/       週次リセット等の定期ジョブ
scripts/      辞書生成・DB初期化などの実行用スクリプト
data/         生成物(DB本体・辞書JSON、Git管理外)
config/       絵文字設定など
docs/         ルールと運用のドキュメント
```

## ライセンス

ソースコードは [MIT License](LICENSE)。辞書データの生成に使う SudachiDict は Apache License 2.0([LICENSE-SudachiDict](LICENSE-SudachiDict))。
