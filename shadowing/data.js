// 接客シーンの会話データ（試作用サンプル）
// role: "staff"（店員＝学習者が練習する側） / "guest"（お客様）
const SCENES = [
  {
    id: "restaurant",
    title: "レストラン：ご案内と注文",
    icon: "🍽️",
    level: "初級",
    lines: [
      { role: "staff", en: "Hello, welcome! How many people are in your party?", ja: "いらっしゃいませ。何名様ですか？" },
      { role: "guest", en: "Two people, please.", ja: "2人です。" },
      { role: "staff", en: "Right this way, please. Here is the menu.", ja: "こちらへどうぞ。メニューです。" },
      { role: "staff", en: "Are you ready to order?", ja: "ご注文はお決まりですか？" },
      { role: "guest", en: "Yes, I'd like the chicken teriyaki set.", ja: "はい、照り焼きチキンセットをお願いします。" },
      { role: "staff", en: "Would you like anything to drink?", ja: "お飲み物はいかがですか？" },
      { role: "staff", en: "Your food will be ready in about ten minutes.", ja: "お料理は10分ほどでお持ちします。" }
    ]
  },
  {
    id: "convenience",
    title: "コンビニ：お会計",
    icon: "🏪",
    level: "初級",
    lines: [
      { role: "staff", en: "Would you like a bag?", ja: "袋はご利用ですか？" },
      { role: "guest", en: "No, thank you.", ja: "いいえ、結構です。" },
      { role: "staff", en: "Would you like me to heat this up?", ja: "こちら温めますか？" },
      { role: "guest", en: "Yes, please.", ja: "はい、お願いします。" },
      { role: "staff", en: "That will be eight hundred fifty yen.", ja: "850円になります。" },
      { role: "staff", en: "How would you like to pay?", ja: "お支払い方法はどうなさいますか？" },
      { role: "staff", en: "Please touch your card here.", ja: "こちらにカードをタッチしてください。" }
    ]
  },
  {
    id: "hotel",
    title: "ホテル：チェックイン",
    icon: "🏨",
    level: "中級",
    lines: [
      { role: "staff", en: "Good evening. Do you have a reservation?", ja: "こんばんは。ご予約はございますか？" },
      { role: "guest", en: "Yes, under the name Smith.", ja: "はい、スミスの名前で。" },
      { role: "staff", en: "May I see your passport, please?", ja: "パスポートを拝見してもよろしいですか？" },
      { role: "staff", en: "Your room is on the fifth floor.", ja: "お部屋は5階でございます。" },
      { role: "staff", en: "Breakfast is served from seven to ten.", ja: "朝食は7時から10時までです。" },
      { role: "guest", en: "What time is check-out?", ja: "チェックアウトは何時ですか？" },
      { role: "staff", en: "Check-out is at eleven. Enjoy your stay.", ja: "チェックアウトは11時です。ごゆっくりお過ごしください。" }
    ]
  },
  {
    id: "shop",
    title: "アパレル店：試着とサイズ",
    icon: "👕",
    level: "中級",
    lines: [
      { role: "staff", en: "Hi, are you looking for anything in particular?", ja: "何かお探しですか？" },
      { role: "guest", en: "Do you have this in a medium?", ja: "これのMサイズはありますか？" },
      { role: "staff", en: "Let me check for you. Just a moment, please.", ja: "お調べします。少々お待ちください。" },
      { role: "staff", en: "Here you are. Would you like to try it on?", ja: "こちらです。ご試着されますか？" },
      { role: "staff", en: "The fitting room is over there.", ja: "試着室はあちらです。" },
      { role: "guest", en: "Can I get a tax refund?", ja: "免税できますか？" },
      { role: "staff", en: "Yes, purchases over five thousand yen are tax free.", ja: "はい、5千円以上のお買い上げで免税になります。" }
    ]
  },
  {
    id: "directions",
    title: "道案内：駅への行き方",
    icon: "🗺️",
    level: "中級",
    lines: [
      { role: "guest", en: "Excuse me, how can I get to the station?", ja: "すみません、駅へはどう行けばいいですか？" },
      { role: "staff", en: "Go straight down this street.", ja: "この道をまっすぐ進んでください。" },
      { role: "staff", en: "Turn left at the second traffic light.", ja: "2つ目の信号を左に曲がってください。" },
      { role: "staff", en: "It's on your right, next to the bank.", ja: "右手、銀行の隣にあります。" },
      { role: "guest", en: "How long does it take?", ja: "どれくらいかかりますか？" },
      { role: "staff", en: "It takes about five minutes on foot.", ja: "歩いて5分ほどです。" }
    ]
  }
];
