# Discord から練習する（段階1）セットアップ手順

Discord に毎日「今日のシーン」を通知し、リンクをタップするとアプリがそのシーンから開きます。
通知が来ていないときも、チャンネルにピン留めした **練習メニュー** からいつでも練習を始められます。

```
GitHub Actions（毎日 19:43）──▶ Discord ウェブフック ──▶ チャンネルに通知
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
以後は毎日 **19:43（日本時間）** に自動で届きます（GitHub の混雑により数分〜十数分遅れることがあります）。

## リンクの種類
| リンク | 開く画面 |
|---|---|
| `…/sotsuken/` | ホーム |
| `…/sotsuken/#today` | 自分の学習記録から選んだ「今日のおすすめ」 |
| `…/sotsuken/#hotel-checkout` | そのシーン（ID は `shadowing/data.js` の `id`） |
| `…/sotsuken/#cat-hotel` | ホームのその分野のタブ |

## よくある調整
- **通知の時刻を変える**：`.github/workflows/discord.yml` の `cron` を変更（UTC で書くので、日本時間から9時間引く）。
- **今日のシーンの選び方**：日付から順番に全シーンを回します（全員に同じシーンが届く）。`tools/discord-notify.mjs` の `sceneOfDay` で変更できます。
- **送る前に内容を確認**：`APP_URL=https://… node tools/discord-notify.mjs today --dry-run`

## 注意
- Discord アプリ内のブラウザではマイクが使えないことがあります。発話チェックができないときは、リンクを **ブラウザで開く**（Chrome / Edge 推奨）を選んでください。
- 学習記録は各自のブラウザに保存されるため、「まだ練習していない人にだけ通知する」ことはこの段階ではできません。
