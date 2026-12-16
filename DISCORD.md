# Discord から練習する（段階1）セットアップ手順

Discord に毎日「今日のシーン」を通知し、リンクをタップするとアプリがそのシーンから開きます。
通知が来ていないときも、チャンネルにピン留めした **練習メニュー** からいつでも練習を始められます。

```
GitHub Actions（設定した時刻）──▶ Discord ウェブフック ──▶ チャンネルに通知
                                                       │ リンクをタップ
GitHub Pages（アプリ本体）◀────────────────────────────┘ #シーンID で該当シーンが開く
```

## 1. 変更を main ブランチに入れる
定期実行と Pages の公開は **main ブランチ** にあるワークフローだけが動きます。
このブランチ（`claude/elegant-davinci-luvo2o`）を main にマージしてください。

## 2. アプリを公開する（GitHub Pages）
1. このリポジトリは **非公開（private）** です。非公開リポジトリで Pages を使うには GitHub Pro などの有料プランが必要です。
   - 学生なら **GitHub Student Developer Pack** で Pro が無料になります。
   - または、リポジトリを公開（public）にする。
2. リポジトリの **Settings → Pages → Build and deployment → Source** を **GitHub Actions** にする。
3. **Actions → 「アプリを GitHub Pages に公開」→ Run workflow** を実行する（以後は `shadowing/` を変更して main に入れるたびに自動で公開）。
4. 公開 URL は `https://ft-desu.github.io/sotsuken/` になります（Actions の実行結果にも表示されます）。

> Pages を使わない場合は、Cloudflare Pages や Netlify など別の公開先の URL でも動きます。
> 自分だけで試すなら、Claude の Artifacts の URL を使うこともできます（他の人は開けません）。

## 3. Discord のウェブフックを作る
1. Discord で通知を送りたいサーバーを開き、**サーバー設定 → 連携サービス → ウェブフック → 新しいウェブフック**。
2. 名前（例：接客シャドーイング）と投稿先のチャンネルを選ぶ。
3. **ウェブフック URL をコピー**。この URL を知っている人は誰でもそのチャンネルに投稿できるので、他人に見せないでください。

## 4. GitHub に設定を登録する
リポジトリの **Settings → Secrets and variables → Actions** で次を登録します。

| 種類 | 名前 | 値 |
|---|---|---|
| Secrets | `DISCORD_WEBHOOK_URL` | 手順3でコピーしたウェブフック URL |
| Variables | `APP_URL` | 手順2の公開 URL（例：`https://ft-desu.github.io/sotsuken/`） |
| Variables | `DISCORD_MENU_MESSAGE_ID` | 手順5で設定（最初は不要） |

## 5. 練習メニューを投稿してピン留めする（通知がなくても練習できる入口）
1. **Actions → 「Discord 通知」→ Run workflow** で、送る内容に **menu** を選んで実行。
2. Discord に全31シーンへのリンク一覧が投稿されるので、そのメッセージを **ピン留め** する。
3. （おすすめ）メッセージ ID を登録すると、シーンを追加したときにメニューが自動で書き換わります。
   - Discord の **ユーザー設定 → 詳細設定 → 開発者モード** をオンにする。
   - メニューのメッセージを長押し（右クリック）→ **メッセージ ID をコピー**。
   - GitHub の Variables に `DISCORD_MENU_MESSAGE_ID` として登録。

さらに、チャンネルの **トピック** にアプリの URL を書いておくと、チャンネル上部からも開けます。

## 6. 通知を試す
**Run workflow** で **today** を選んで実行すると、すぐに今日のシーンが届きます。
以後は毎日 **19:45（日本時間）** ごろに自動で届きます。時刻はアプリから変えられます（次の手順7）。
**決まった時刻に届けるには、手順8の外部の時刻サービス（cron-job.org）の設定が必要です。** 設定しない場合は GitHub の定期実行（1時間おき）だけが頼りになり、1時間以上遅れたり、届かない日があったりします。

## 7. 通知の時刻をアプリから変える
アプリのホーム画面の一番下にある **「🔔 Discord 通知の設定」** で、通知する時刻の変更や通知のオン／オフができます。
設定はリポジトリ変数 `NOTIFY_TIME`（例：`07:30`、止めるときは `off`。アプリから保存すると `07:30@…` のように保存ごとの印が付きます）に保存され、チャンネルの全員に同じ時刻で届きます。

設定を変えられるのは、次の GitHub トークンを持っている人（リポジトリ管理者）だけです。アプリは誰でも開けますが、トークンがなければ設定は変えられません。

### トークンの作り方（最小限の権限で）
1. GitHub の右上のアイコン → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**。
2. 次のように設定する。
   - **Token name**：例「shadowing 通知設定」
   - **Expiration**：卒業研究の期間に合わせる（例：90日）
   - **Repository access**：**Only select repositories** → `FT-desu/sotsuken` だけを選ぶ
   - **Permissions → Repository permissions**：
     - **Variables**：Read and write（時刻の読み込み・保存に必要）
     - **Actions**：Read and write（「テスト送信」ボタンを使う場合だけ）
3. **Generate token** を押し、表示された `github_pat_…` をアプリの「GitHub トークン」欄に貼り付ける。

### 使い方
- **現在の設定を読み込む**：いま保存されている時刻を表示します。
- **保存する**：選んだ時刻（または通知オフ）を保存します。次の確認（手順8を設定していれば最大5分後）から反映されます。
- **今すぐ「今日のシーン」をテスト送信する**：時刻に関係なく、すぐに1回送ります。

### 注意
- トークンは他人に見せないでください。漏れたら GitHub の同じ画面からすぐに削除できます。
- 「このブラウザにトークンを保存する」にチェックすると、そのブラウザに保存され次回から入力不要になります。共用のパソコンではチェックしないでください。
- この設定は GitHub Pages 版のアプリで使います（Claude の Artifacts 版からは GitHub に接続できません）。
- 設定時刻を過ぎてから2時間以内に送れなかった場合（GitHub の大きな遅延など）、その日の通知はお休みになります。
- 時刻を **保存し直すたびに**、その日でも新しい時刻にもう一度届きます（今日すでに届いていても届きます）。保存しなければ1日1回です。
  - 保存した時刻がまだ来ていなければ、その時刻ごろに届きます。
  - 保存した時刻を過ぎて2時間以内なら、5分ほどで届きます。2時間以上過ぎていれば、翌日からです。

## 8. 決まった時刻に届ける（外部の時刻サービス cron-job.org）
GitHub の定期実行は、混雑すると大きく遅れたり実行されなかったりします。
そこで、無料の時刻サービス **cron-job.org** から5分おきに GitHub へ「送る時刻か確認して」と依頼します。
送るかどうかの判断（アプリで設定した時刻か、今日もう送ったか）は GitHub 側で行うので、**時刻は今まで通りアプリから変えられます**。

```
cron-job.org（5分おき）──▶ GitHub Actions「Discord 通知」(mode=auto) ──▶ 設定時刻なら Discord に送信
```

### 8-1. cron-job.org 用のトークンを作る
手順7のトークンとは **別に**、権限を絞ったものを作ります（外部サービスに預けるため）。
1. https://github.com/settings/personal-access-tokens/new を開く。
2. 次のように設定して **Generate token**。
   - **Token name**：例「cron-job.org 通知」
   - **Expiration**：卒業研究の期間に合わせる（期限が切れると通知が止まるので注意）
   - **Repository access**：**Only select repositories** → `FT-desu/sotsuken`
   - **Permissions**：**Actions** だけを **Read and write**（Variables は不要）
3. 表示された `github_pat_…` をコピーしておく。

### 8-2. cron-job.org にジョブを登録する
1. https://cron-job.org/ でアカウントを作り（無料）、ログインする。
2. **Dashboard → CREATE CRONJOB** を押す。
3. **COMMON** タブ：
   - **Title**：`接客シャドーイング Discord 通知`
   - **URL**：`https://api.github.com/repos/FT-desu/sotsuken/actions/workflows/discord.yml/dispatches`
   - **Execution schedule**：**Every 5 minutes**（5分おき）
4. **ADVANCED** タブ：
   - **Request method**：**POST**
   - **Headers** に次の4つを追加（「Add」で1つずつ。`<トークン>` は 8-1 でコピーしたもの）

     | Key | Value |
     |---|---|
     | `Authorization` | `Bearer <トークン>` |
     | `Accept` | `application/vnd.github+json` |
     | `X-GitHub-Api-Version` | `2022-11-28` |
     | `Content-Type` | `application/json` |

   - **Request body**：
     ```json
     {"ref":"main","inputs":{"mode":"auto"}}
     ```
   - **Treat redirects with HTTP 3xx status code as success** はオフのままでよい。
5. **NOTIFICATIONS**（任意）：**Notify me when execution fails** をオンにすると、失敗したときにメールが届きます。
6. **CREATE** で保存し、一覧の **TEST RUN** で実行して、結果が **204 No Content** なら成功です。
   - 401：トークンが違う・期限切れ　403：Actions の権限が付いていない　404：URL の打ち間違い
   - 成功すると GitHub の Actions に「Discord 通知」の実行（Event: workflow_dispatch）が増えます。設定時刻でなければ送らずに終わります。

### 8-3. 動作の確認
- アプリで、今から10分後くらいの時刻を保存し、その時刻を過ぎてから5分ほどで Discord に届けば完成です。
- 確認後に本来の時刻を保存し直してください。その時刻がまだ来ていなければ、今日もその時刻に届きます。

### 注意
- Actions の一覧に5分おきの実行がたくさん並びますが、ほとんどは「送る時刻ではない」とすぐ終わるもので、正常です（公開リポジトリなので料金はかかりません）。
- 通知を止めたいときは、アプリで「通知する」のチェックを外して保存します（cron-job.org はそのままで大丈夫です）。
- トークンの期限が切れると通知が止まります。cron-job.org の失敗通知メールが来たら、新しいトークンを作ってヘッダーを差し替えてください。

## リンクの種類
| リンク | 開く画面 |
|---|---|
| `…/sotsuken/` | ホーム |
| `…/sotsuken/#today` | 自分の学習記録から選んだ「今日のおすすめ」 |
| `…/sotsuken/#phrases` | よく使うフレーズ図鑑 |
| `…/sotsuken/#mic-check` | マイクのチェック |
| `…/sotsuken/#hotel-checkout` | そのシーン（ID は `shadowing/data.js` の `id`） |
| `…/sotsuken/#cat-hotel` | ホームのその分野のタブ |

## よくある調整
- **通知の時刻を変える**：アプリの「🔔 Discord 通知の設定」から（手順7）。GitHub の Variables に `NOTIFY_TIME` を直接登録しても同じです。
- **今日のシーンの選び方**：日付から順番に全シーンを回します（全員に同じシーンが届く）。`tools/discord-notify.mjs` の `sceneOfDay` で変更できます。
- **送る前に内容を確認**：`APP_URL=https://… node tools/discord-notify.mjs today --dry-run`

## 注意
- Discord アプリ内のブラウザではマイクが使えないことがあります。発話チェックができないときは、リンクを **ブラウザで開く**（Chrome / Edge 推奨）を選んでください。
- 学習記録は各自のブラウザに保存されるため、「まだ練習していない人にだけ通知する」ことはこの段階ではできません。
