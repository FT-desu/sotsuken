// 「今日のシーン」を今送るべきかを判定する（GitHub Actions の定期実行から呼ぶ）
//
// 環境変数:
//   NOTIFY_TIME … 送る時刻（日本時間, "HH:MM"）。"off" で通知を止める。未設定なら 19:45。
//                 アプリから保存すると "HH:MM@<保存ごとの印>" になる（印は保存のたびに変わる）。
//   NOW         … テスト用。判定に使う現在時刻（ISO 形式）。
//
// 出力（GitHub Actions の $GITHUB_OUTPUT 形式）:
//   due=true|false   … 今送るべきか
//   date=YYYY-MM-DD  … どの日の分の通知か（日本時間）
//   key=…            … 送信済みの記録に使う名前（日付＋設定）。設定を保存し直すと変わるので、
//                      同じ日でも時刻を変えれば新しい時刻にもう一度送られる
//
// 外部サービスから5分おき（予備として GitHub の定期実行から1時間おき）に呼ばれ、遅れることもあるため、
// 「設定時刻を過ぎてから WINDOW_MIN 分以内」なら送る（同じ日に2回は送らない仕組みは呼び出し側）。

const DEFAULT_TIME = "19:45";
const WINDOW_MIN = 120;

const value = (process.env.NOTIFY_TIME || "").trim();
const [raw, rev = ""] = value.split("@").map((x) => x.trim());
const now = process.env.NOW ? new Date(process.env.NOW) : new Date();

function out(due, date, note) {
  console.log(`due=${due}`);
  console.log(`date=${date}`);
  // キャッシュのキーに使える文字だけにする
  console.log(`key=${date}_${(raw || DEFAULT_TIME).replace(/[^0-9A-Za-z]/g, "")}_${rev.replace(/[^0-9A-Za-z]/g, "") || "0"}`);
  console.error(note);
}

if (raw.toLowerCase() === "off") {
  out(false, "", "通知はオフに設定されています（NOTIFY_TIME=off）");
  process.exit(0);
}

let time = raw || DEFAULT_TIME;
if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
  console.error(`NOTIFY_TIME「${raw}」は HH:MM 形式ではないため ${DEFAULT_TIME} を使います`);
  time = DEFAULT_TIME;
}
const [th, tm] = time.split(":").map(Number);
const target = th * 60 + tm;

const jst = new Date(now.getTime() + 9 * 3600e3);
const nowMin = jst.getUTCHours() * 60 + jst.getUTCMinutes();
const today = jst.toISOString().slice(0, 10);
const yesterday = new Date(jst.getTime() - 86400e3).toISOString().slice(0, 10);

// 設定時刻が夜遅いと、遅れた実行が日付をまたぐことがあるので前日分も見る
for (const [date, offset] of [[today, 0], [yesterday, 1440]]) {
  const late = nowMin + offset - target;
  if (late >= 0 && late < WINDOW_MIN) {
    out(true, date, `設定時刻 ${time}（${date}分）を ${late} 分過ぎています → 送信対象`);
    process.exit(0);
  }
}
out(false, today, `設定時刻 ${time} ではありません（現在 ${String(Math.floor(nowMin / 60)).padStart(2, "0")}:${String(nowMin % 60).padStart(2, "0")}）`);
