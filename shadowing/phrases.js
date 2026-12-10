// よく使うフレーズ図鑑のデータ
//   id    … 獲得記録のキー（変更しないこと）
//   en    … フレーズの型（~ は入れ替えて使う部分）
//   say   … 練習・読み上げに使う例文
//   ja    … 例文の意味
//   note  … 使う場面・コツ
//   keys  … シーンの英文にこの語句が含まれていたら「このフレーズが出てくるシーン」とみなす（小文字）
const PHRASE_GROUPS = [
  { id: "greet", title: "あいさつ・お迎え", icon: "👋" },
  { id: "ask", title: "おうかがい", icon: "💬" },
  { id: "confirm", title: "お願い・確認", icon: "🙏" },
  { id: "sorry", title: "おわび", icon: "🙇" },
  { id: "guide", title: "ご案内", icon: "👉" },
  { id: "pay", title: "お会計", icon: "💴" },
  { id: "bye", title: "お見送り", icon: "🙌" },
];

const PHRASES = [
  // あいさつ・お迎え
  { id: "welcome", group: "greet", en: "Hello, welcome!", say: "Hello, welcome!", ja: "いらっしゃいませ。", note: "お客様が入ってきたら、目を見て明るく。", keys: ["welcome"] },
  { id: "good-evening", group: "greet", en: "Good morning / Good evening.", say: "Good evening. Do you have a reservation?", ja: "こんばんは。ご予約はございますか？", note: "時間帯に合わせて morning / afternoon / evening を使い分ける。", keys: ["good evening", "good morning"] },
  { id: "how-many", group: "greet", en: "How many people are in your party?", say: "How many people are in your party?", ja: "何名様ですか？", note: "飲食店の入口で。party は「一行・グループ」の意味。", keys: ["how many people"] },
  { id: "this-way", group: "greet", en: "Right this way, please.", say: "Right this way, please.", ja: "こちらへどうぞ。", note: "手で方向を示しながら言うと伝わりやすい。", keys: ["this way"] },
  { id: "what-can-i-get", group: "greet", en: "What can I get for you?", say: "Hi, what can I get for you?", ja: "ご注文は何になさいますか？", note: "カフェのカウンターなどで注文を受けるときの決まり文句。", keys: ["what can i get"] },

  // おうかがい
  { id: "would-you-like", group: "ask", en: "Would you like ~?", say: "Would you like anything to drink?", ja: "お飲み物はいかがですか？", note: "「～はいかがですか」「～なさいますか」。接客で一番よく使う、丁寧なすすめ方。", keys: ["would you like"] },
  { id: "ready-to-order", group: "ask", en: "Are you ready to order?", say: "Are you ready to order?", ja: "ご注文はお決まりですか？", note: "テーブルで注文を取りに行ったときに。", keys: ["ready to order"] },
  { id: "looking-for", group: "ask", en: "Are you looking for anything in particular?", say: "Hi, are you looking for anything in particular?", ja: "何かお探しですか？", note: "売り場でお客様に声をかけるときに。", keys: ["looking for anything"] },
  { id: "what-size", group: "ask", en: "What size would you like?", say: "What size would you like?", ja: "サイズはいかがなさいますか？", note: "飲み物や服のサイズを聞くときに。", keys: ["what size"] },
  { id: "here-or-to-go", group: "ask", en: "Is that for here or to go?", say: "Is that for here or to go?", ja: "店内でお召し上がりですか、お持ち帰りですか？", note: "to go＝持ち帰り。take out とも言う。", keys: ["for here or to go"] },
  { id: "shall-i", group: "ask", en: "Shall I ~?", say: "Shall I make a reservation for you?", ja: "ご予約をお取りしましょうか？", note: "「～しましょうか？」と手伝いを申し出るときに。", keys: ["shall i"] },

  // お願い・確認
  { id: "may-i-see", group: "confirm", en: "May I see your ~?", say: "May I see your passport, please?", ja: "パスポートを拝見してもよろしいですか？", note: "身分証やチケットを見せてもらうときの丁寧な言い方。", keys: ["may i see"] },
  { id: "just-a-moment", group: "confirm", en: "Just a moment, please.", say: "Let me check for you. Just a moment, please.", ja: "お調べします。少々お待ちください。", note: "お客様を待たせるときは、ひとこと必ず。", keys: ["just a moment"] },
  { id: "let-me-check", group: "confirm", en: "Let me check.", say: "Let me check with the kitchen.", ja: "厨房に確認してまいります。", note: "すぐに答えられないときに。with ~ で確認する相手を言える。", keys: ["let me check"] },
  { id: "could-you", group: "confirm", en: "Could you ~?", say: "Could you write your name on this list?", ja: "こちらにお名前をご記入いただけますか？", note: "お客様にお願いするときの丁寧な形。", keys: ["could you"] },
  { id: "reservation", group: "confirm", en: "Do you have a reservation?", say: "Do you have a reservation?", ja: "ご予約はございますか？", note: "ホテルや飲食店の受付で。", keys: ["have a reservation"] },

  // おわび
  { id: "im-sorry", group: "sorry", en: "I'm sorry, ~", say: "I'm sorry, all our tables are full right now.", ja: "申し訳ございません、ただいま満席です。", note: "できないこと・残念なことを伝える前に。", keys: ["i'm sorry"] },
  { id: "sold-out", group: "sorry", en: "~ is sold out / out of stock.", say: "I'm sorry, that item is sold out.", ja: "申し訳ございません、その商品は売り切れです。", note: "sold out＝売り切れ、out of stock＝在庫切れ。", keys: ["sold out", "out of stock"] },
  { id: "thank-you-for-waiting", group: "sorry", en: "Thank you for waiting.", say: "Thank you for waiting. Please come in.", ja: "お待たせしました。どうぞお入りください。", note: "英語では「お待たせしてすみません」より「待ってくれてありがとう」と言う。", keys: ["thank you for waiting"] },
  { id: "apologize", group: "sorry", en: "We apologize for the inconvenience.", say: "We apologize for the inconvenience.", ja: "ご迷惑をおかけして申し訳ございません。", note: "遅延やトラブルのときの、改まったおわび。", keys: ["apologize"] },

  // ご案内
  { id: "go-straight", group: "guide", en: "Go straight ~.", say: "Go straight down this street.", ja: "この道をまっすぐ進んでください。", note: "道案内の基本。down this street＝この道に沿って。", keys: ["go straight"] },
  { id: "turn-left", group: "guide", en: "Turn left / right at ~.", say: "Turn left at the second traffic light.", ja: "2つ目の信号を左に曲がってください。", note: "at の後に目印（信号・角など）を言う。", keys: ["turn left", "turn right"] },
  { id: "on-your-right", group: "guide", en: "It's on your right / left.", say: "It's on your right, next to the bank.", ja: "右手、銀行の隣にあります。", note: "お客様から見た向きで言う。next to ~＝～の隣。", keys: ["on your right", "on your left", "on the left"] },
  { id: "over-there", group: "guide", en: "~ is over there.", say: "The fitting room is over there.", ja: "試着室はあちらです。", note: "手で示しながら。少し離れた場所を指すときに。", keys: ["over there"] },
  { id: "takes-about", group: "guide", en: "It takes about ~ minutes.", say: "It takes about five minutes on foot.", ja: "歩いて5分ほどです。", note: "on foot＝徒歩で。by train＝電車で。", keys: ["takes about"] },
  { id: "please-take", group: "guide", en: "Please take the ~.", say: "Please take the elevator to the third floor.", ja: "エレベーターで3階へお上がりください。", note: "乗り物やエレベーターを使ってもらうときに。", keys: ["take the"] },

  // お会計
  { id: "that-will-be", group: "pay", en: "That will be ~ yen.", say: "That will be eight hundred fifty yen.", ja: "850円になります。", note: "金額を伝える決まり文句。数字ははっきり、ゆっくり。", keys: ["that will be", "your total is"] },
  { id: "how-pay", group: "pay", en: "How would you like to pay?", say: "How would you like to pay?", ja: "お支払い方法はどうなさいますか？", note: "現金・カード・スマホ決済をたずねるときに。", keys: ["how would you like to pay"] },
  { id: "point-card", group: "pay", en: "Do you have a point card?", say: "Do you have a point card?", ja: "ポイントカードはお持ちですか？", note: "レジで最初に聞くことが多い。", keys: ["point card"] },
  { id: "your-change", group: "pay", en: "Here is your change and receipt.", say: "Here is your change and receipt.", ja: "お釣りとレシートです。", note: "change＝お釣り。渡しながら言う。", keys: ["your change"] },
  { id: "tax-free", group: "pay", en: "~ is tax free.", say: "Purchases over five thousand yen are tax free.", ja: "5千円以上のお買い上げで免税になります。", note: "免税の案内に。パスポートの確認とセットで使う。", keys: ["tax free"] },

  // お見送り
  { id: "come-again", group: "bye", en: "Please come again.", say: "Thank you very much. Please come again.", ja: "ありがとうございました。またお越しください。", note: "お会計のあと、お見送りで。", keys: ["come again"] },
  { id: "enjoy-your-stay", group: "bye", en: "Enjoy your stay.", say: "Check-out is at eleven. Enjoy your stay.", ja: "チェックアウトは11時です。ごゆっくりお過ごしください。", note: "ホテル・旅館のチェックインの最後に。", keys: ["enjoy your stay"] },
  { id: "have-a-nice", group: "bye", en: "Have a nice ~!", say: "You're welcome. Have a nice trip!", ja: "どういたしまして。良い旅を！", note: "trip / day / night などを入れ替えて使える。", keys: ["have a nice", "have a safe", "have a good"] },
  { id: "youre-welcome", group: "bye", en: "You're welcome.", say: "You're welcome.", ja: "どういたしまして。", note: "Thank you と言われたら。My pleasure. も丁寧。", keys: ["you're welcome"] },
];
