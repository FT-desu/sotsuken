// Discord に練習の通知・メニューを送るスクリプト（依存パッケージなし / Node 18 以上）
//
// 使い方:
//   node tools/discord-notify.mjs today            … 今日のシーンを通知
//   node tools/discord-notify.mjs menu             … 全シーンへのリンク一覧（ピン留め用）を投稿
//   node tools/discord-notify.mjs menu --dry-run   … 送らずに送信内容を表示
//   node tools/discord-notify.mjs today --date 2026-12-24 --dry-run
//
// 環境変数:
//   DISCORD_WEBHOOK_URL     … Discord のウェブフック URL（必須。--dry-run 時は不要）
//   APP_URL                 … アプリの URL（例: https://<ユーザー名>.github.io/sotsuken/）
//   DISCORD_MENU_MESSAGE_ID … 設定すると menu は新規投稿せず、そのメッセージを書き換える

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

// ---------- 引数・設定 ----------
const args = process.argv.slice(2);
const mode = args.find((a) => !a.startsWith("--")) || "today";
const dryRun = args.includes("--dry-run");
const dateArg = args.includes("--date") ? args[args.indexOf("--date") + 1] : null;

const webhook = (process.env.DISCORD_WEBHOOK_URL || "").trim();
const appUrl = (process.env.APP_URL || "").trim().replace(/#.*$/, "");
const menuMessageId = (process.env.DISCORD_MENU_MESSAGE_ID || "").trim();

function fail(msg) { console.error("エラー: " + msg); process.exit(1); }
if (!["today", "menu"].includes(mode)) fail(`モードは today か menu です（指定: ${mode}）`);
if (!/^https:\/\//.test(appUrl)) fail("APP_URL に https:// から始まるアプリの URL を設定してください");
if (!dryRun && !/^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\/\d+\/[\w-]+$/.test(webhook))
  fail("DISCORD_WEBHOOK_URL が Discord のウェブフック URL ではありません");
if (menuMessageId && !/^\d+$/.test(menuMessageId)) fail("DISCORD_MENU_MESSAGE_ID は数字のメッセージ ID です");

// ---------- アプリと同じ会話データを読み込む ----------
const dataPath = fileURLToPath(new URL("../shadowing/data.js", import.meta.url));
const { CATEGORIES, SCENES } = vm.runInNewContext(readFileSync(dataPath, "utf8") + "\n;({ CATEGORIES, SCENES })");

const link = (hash) => `${appUrl}#${hash}`;
const COLOR = 0x0f766e;

// 日本時間の日付から、毎日順番にシーンを選ぶ（全員に同じシーンが届く）
function jstDate() {
  if (dateArg) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateArg)) fail("--date は YYYY-MM-DD 形式で指定してください");
    return dateArg;
  }
  return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
}
function sceneOfDay(date) {
  const day = Math.floor(Date.parse(date + "T00:00:00Z") / 86400e3);
  return SCENES[((day % SCENES.length) + SCENES.length) % SCENES.length];
}

// ---------- メッセージを組み立てる ----------
function todayPayload() {
  const date = jstDate();
  const sc = sceneOfDay(date);
  const first = sc.lines.find((l) => l.role === "staff") || sc.lines[0];
  const [, m, d] = date.split("-").map(Number);
  return {
    content: `🔔 **${m}月${d}日の5分シャドーイング**`,
    embeds: [{
      color: COLOR,
      title: `${sc.cat.icon} ${sc.cat.title}：${sc.title}`,
      url: link(sc.id),
      description: [
        `**${sc.level}** ・ ${sc.lines.length}文`,
        "",
        `> ${first.en}`,
        `> ${first.ja}`,
        "",
        `▶ **[このシーンを練習する](${link(sc.id)})**`,
        `🎯 [自分へのおすすめで練習する](${link("today")}) ・ 📚 [シーン一覧](${appUrl})`,
      ].join("\n"),
      footer: { text: "タップするとアプリが開きます。イヤホンの使用がおすすめです。" },
    }],
  };
}

function menuPayload() {
  return {
    content: [
      "📌 **接客シャドーイング：練習メニュー**",
      "通知が来ていなくても、ここからいつでも練習を始められます。",
      `▶ **[今日のおすすめで始める](${link("today")})** ・ 📖 [よく使うフレーズ図鑑](${link("phrases")}) ・ 📚 [アプリのホーム](${appUrl})`,
    ].join("\n"),
    embeds: CATEGORIES.map((c) => ({
      color: COLOR,
      title: `${c.icon} ${c.title}`,
      url: link("cat-" + c.id),
      description: c.scenes
        .map((s) => `・[${s.title}](${link(s.id)})　${s.level}・${s.lines.length}文`)
        .join("\n"),
    })),
  };
}

// ---------- 送信 ----------
const payload = Object.assign(
  { username: "接客シャドーイング", allowed_mentions: { parse: [] } },
  mode === "today" ? todayPayload() : menuPayload()
);

if (dryRun) {
  console.log(JSON.stringify(payload, null, 2));
  process.exit(0);
}

const editing = mode === "menu" && menuMessageId;
const url = editing ? `${webhook}/messages/${menuMessageId}` : `${webhook}?wait=true`;
const body = Object.assign({}, payload);
if (editing) { delete body.username; } // 編集時は投稿者名を変えられない

for (let attempt = 1; ; attempt++) {
  const res = await fetch(url, {
    method: editing ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.ok) {
    const msg = await res.json().catch(() => ({}));
    console.log(`${editing ? "更新" : "投稿"}しました（メッセージ ID: ${msg.id ?? "不明"}）`);
    if (mode === "menu" && !editing)
      console.log("このメッセージをピン留めし、ID を DISCORD_MENU_MESSAGE_ID に設定すると次回から上書き更新されます。");
    break;
  }
  // レート制限なら待って再送（最大3回）
  if (res.status === 429 && attempt < 3) {
    const wait = Number((await res.json().catch(() => ({}))).retry_after || 2);
    await new Promise((r) => setTimeout(r, wait * 1000));
    continue;
  }
  fail(`Discord への送信に失敗しました（${res.status}）: ${(await res.text()).slice(0, 300)}`);
}
