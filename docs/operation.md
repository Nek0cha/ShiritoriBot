# 運用

## 単語報告の運用(`/report` → `/reports` → `/report-resolve`)

1. ユーザーが `/report word:<単語> reason:<理由(任意)>` で、辞書に無い/誤判定された単語を報告する
2. 管理者が `/reports` で未対応の報告一覧(ID・単語・報告者・理由)を確認する
3. 管理者が `/report-resolve id:<ID> reading:<読み>` で対応する
   - `reading` を指定: その読みで辞書に追加し、報告を `added` にする
   - `reading` を省略: 却下として `rejected` にする

追加した単語は `custom_words` テーブルに保存され、`build-dictionary.ts` が生成する辞書本体(生成物・Git管理外)とは別管理になる。そのため辞書を再生成しても消えず、プロセス再起動も不要で即座に判定へ反映される。

**注意(漢字を含む単語の制約)**: ひらがな/カタカナのみの単語は、入力(またはその読み)が辞書に登録された**読み**と一致すれば正解になる。一方、**漢字を含む単語は「入力の表記(見出し)」と「辞書に登録された読み」の両方が完全一致する場合のみ正解になる**(読みだけが偶然一致する当て字を弾くため)。そのため`kuromoji.js`自身の形態素解析が別の読み方や未知語と判定してしまうと、登録した読みとは一致せず反則判定になる(例:「鬼滅」は`kuromoji.js`が「鬼」+「滅」で「おにめつ」と解析するため、「きめつ」として登録しても反映されない)。`/report-resolve`実行時に実際の解析結果と食い違う場合は警告メッセージが表示される。単語の解析結果や辞書登録状況を個別に確認したい場合は `/check-word` を使うと良い。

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
