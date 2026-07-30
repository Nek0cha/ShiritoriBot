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

## カスタム絵文字

`npm run upload-emojis`を実行すると、**Application Emoji**(Botに紐づく絵文字。サーバーの絵文字スロットを消費せず、Botがいるどのサーバーでも使える)としてDiscordへ自動アップロードされ、発行されたIDが`discordId`へ自動で書き込まれる。`discordId`が未設定・不正な値の場合は標準のUnicode絵文字にフォールバックするため、アップロード前でもボットは問題なく動く。

| 用途 | Iconify ID | 種別 |
|---|---|---|
| 正解時 | `line-md:confirm-circle` | アニメーション |
| 反則時 | `line-md:close-circle` | アニメーション |
| ❓(ヘルプ等) | `line-md:question-circle` | アニメーション(静止化も可) |
| 🔧(設定コマンド等) | `line-md:cog` | アニメーション(静止化も可) |

### 絵文字の自動アップロード(`npm run upload-emojis`)

1. `assets/emojis/animated/<ファイル名>.gif`(静止画は`assets/emojis/static/<ファイル名>.png`)に配置する
2. `config/emoji-config.json`の各キーの`sourceFile`に、そのファイル名(拡張子込み)を設定する(デフォルトで`confirm.gif` `close.gif` `question.gif` `cog.gif`を想定済み)
3. `npm run upload-emojis` を実行すると、`.env`の`DISCORD_TOKEN`でログインし、ファイルをApplication Emojiとしてアップロードして`discordId`を自動で書き込む。同名の絵文字が既にアップロード済みなら削除してから再アップロードする(更新)
4. Discordの絵文字仕様上、ファイルは256KB以下、絵文字名(ファイル名の拡張子を除いた部分)は英数字とアンダースコアのみ・2〜32文字である必要がある(超過・不正な場合はスクリプトが警告を出す)

## コマンド一覧

`/help` で最新のコマンド一覧を確認できる。管理者限定コマンドは `/channel-config` `/sendrules` `/set-leaderboard-channel` `/reset-week` `/reports` `/report-resolve`。

## 単語報告の運用(`/report` → `/reports` → `/report-resolve`)

1. ユーザーが `/report word:<単語> reason:<理由(任意)>` で、辞書に無い/誤判定された単語を報告する
2. 管理者が `/reports` で未対応の報告一覧(ID・単語・報告者・理由)を確認する
3. 管理者が `/report-resolve id:<ID> reading:<読み>` で対応する
   - `reading` を指定: その読みで辞書に追加し、報告を `added` にする
   - `reading` を省略: 却下として `rejected` にする

追加した単語は `custom_words` テーブルに保存され、`build-dictionary.ts` が生成する辞書本体(生成物・Git管理外)とは別管理になる。そのため辞書を再生成しても消えず、プロセス再起動も不要で即座に判定へ反映される。

**注意(漢字を含む単語の制約)**: ひらがな/カタカナのみの単語は、入力(またはその読み)が辞書に登録された**読み**と一致すれば正解になる。一方、**漢字を含む単語は「入力の表記(見出し)」と「辞書に登録された読み」の両方が完全一致する場合のみ正解になる**(読みだけが偶然一致する当て字を弾くため)。そのため`kuromoji.js`自身の形態素解析が別の読み方や未知語と判定してしまうと、登録した読みとは一致せず反則判定になる(例:「鬼滅」は`kuromoji.js`が「鬼」+「滅」で「おにめつ」と解析するため、「きめつ」として登録しても反映されない)。`/report-resolve`実行時に実際の解析結果と食い違う場合は警告メッセージが表示される。単語の解析結果や辞書登録状況を個別に確認したい場合は `/check-word` を使うと良い。

## ゲーム進行のルール

- ゲームの「開始」「終了」という区切りは無い。しりとりチャンネルとして設定された時点で、常にそのチャンネルの「場(直前の単語)」が存在する状態になる
- **通常モード**: 直前に回答した人と同じ人は連続で回答できない。それ以外の人ならいつでも誰でも参加できる
- **疑似AIモード**: 連続回答不可ルールは無い。AIが応答を挟むので、同じ人がそのまま続けても、別の人が割り込んでも構わない(ユーザー→AI→ユーザー…という1対1の対話が基本形のため)
- 反則(下記)をしても場は変わらず、減点されるだけでゲームは止まらない
- タイムアウトや `/surrender` のような手動終了コマンドは無い

### 反則になる条件(-1pt。ポイントは0未満にはならない)

- 「ん」で終わる単語を出した
- 辞書に存在しない単語を出した
- そのチャンネルで過去に使用済みの単語を出した
- 前の単語と読みがつながっていない単語を出した

### 正解(+1pt)

正しく接続する単語を1つ出すごとに加点。

## 読み判定の詳しいルール

しりとりは表記(漢字)ではなく **読み(ひらがな)の音** でつながるかどうかを判定する。入力が漢字を含む場合は `kuromoji.js` で読みを推定し、ひらがなのみ・カタカナのみの入力はそのまま読みとして扱う(辞書側の表記ゆれで誤って弾かれないようにするため)。

判定は「直前の単語の**実質末尾モーラ**」と「次の単語の先頭モーラ」が一致するかどうかで行う。実質末尾モーラは以下のルールで正規化する([src/core/kana.ts](src/core/kana.ts)参照):

| 末尾の形 | 実質末尾 | 例 |
|---|---|---|
| 通常の仮名 | そのまま | 「しりとり」→ 末尾「り」 |
| 捨て仮名(ゃゅょっぁぃぅぇぉゎ) | 対応する大きい仮名 | 「かぼちゃ」(末尾「ゃ」)→ **「や」**。「らっぱ」のように促音「っ」で終わる場合は「つ」 |
| 長音「ー」 | 直前の文字の母音 | 「タクシー」(読み「たくしー」、末尾「ー」、直前「し」=い段)→ **「い」** |
| 長音の直前が捨て仮名 | 捨て仮名を大きい仮名に変換してから母音を取る | 「パーティー」(読み「ぱーてぃー」、末尾「ー」、直前「ぃ」→「い」に変換→い段)→ **「い」** |

ご質問にあった「てぃ」で終わる単語(例:「アイデンティティ」)の場合は、末尾の捨て仮名「ぃ」をそのまま大きい仮名に変換するので **「い」** になる(「て」でも「てぃ」のままでもない)。長音を伴う「〜てぃー」の場合も、直前の捨て仮名を大きい仮名に変換してから母音を取るので同じく **「い」** になる。

次の単語側の先頭についても、万一捨て仮名から始まる語があれば同様に大きい仮名へ変換してから比較する(実例はほぼ無いが念のため対応)。

「ん」判定は正規化前の生の末尾文字で行う(実質末尾ではなく、そのままの発音が「ん」かどうか)。

## 疑似AIモードのルール

- ユーザーが正解すると、AIが直前の単語につながる語を **辞書(名詞約100万語)からランダムに1つ選んで即座に返す**。難易度(`/difficulty`)によって選び方の傾向を変える:
  - `easy`: SudachiDictの生成コストが低い(=一般的な語の傾向がある)側から3割の範囲でランダム選択
  - `normal`: 候補全体から均等にランダム選択
  - `hard`: 生成コストが高い(=レア語の傾向がある)側から3割の範囲でランダム選択
- AIは「ん」で終わる語・固有名詞(人名・地名・施設名など)を自動的に候補から除外する(自分から反則することはなく、また人名・住所のような唐突な単語も返さない)。ユーザー側の正解判定では固有名詞は引き続き有効な単語として扱われる
- 通常モードの「連続回答不可」ルールは適用されない。AIに単語を出した本人がそのまま続けても良いし、別の人が割り込んでも良い(実質的にユーザー対AIの1対1のやり取りなので、同じ人が続けても「連続回答」には当たらない)
- 候補が尽きてAIが答えられない場合は、そのユーザーの単語がそのまま場に残り、誰かが続きを打てば良い(ペナルティは発生しない)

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
```
