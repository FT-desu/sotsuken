// 接客シーンの会話データ（試作用サンプル）
// role: "staff"（店員＝学習者が練習する側） / "guest"（お客様）
// CATEGORIES ごとに複数のシーンを持つ。シーンの id は学習記録のキーなので変更しないこと。
const CATEGORIES = [
  {
    id: "restaurant", title: "レストラン・カフェ", icon: "🍽️",
    scenes: [
      {
        id: "restaurant", title: "ご案内と注文", level: "初級",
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
        id: "restaurant-full", title: "満席・お待ちいただく", level: "初級",
        lines: [
          { role: "staff", en: "I'm sorry, all our tables are full right now.", ja: "申し訳ございません、ただいま満席です。" },
          { role: "guest", en: "How long is the wait?", ja: "どのくらい待ちますか？" },
          { role: "staff", en: "It will be about twenty minutes.", ja: "20分ほどになります。" },
          { role: "staff", en: "Could you write your name on this list?", ja: "こちらにお名前をご記入いただけますか？" },
          { role: "staff", en: "We'll call you when your table is ready.", ja: "お席の準備ができましたらお呼びします。" },
          { role: "staff", en: "Thank you for waiting. Please come in.", ja: "お待たせしました。どうぞお入りください。" }
        ]
      },
      {
        id: "restaurant-allergy", title: "アレルギー・食事制限", level: "中級",
        lines: [
          { role: "guest", en: "I have a peanut allergy. Is this dish okay?", ja: "ピーナッツアレルギーがあります。この料理は大丈夫ですか？" },
          { role: "staff", en: "Let me check with the kitchen.", ja: "厨房に確認してまいります。" },
          { role: "staff", en: "This dish doesn't contain any peanuts.", ja: "こちらの料理にはピーナッツは入っていません。" },
          { role: "guest", en: "Do you have any vegetarian options?", ja: "ベジタリアン向けのメニューはありますか？" },
          { role: "staff", en: "Yes, the dishes with this mark are vegetarian.", ja: "はい、このマークの料理がベジタリアン向けです。" },
          { role: "staff", en: "This soup is made with fish stock.", ja: "このスープは魚のだしを使っています。" }
        ]
      },
      {
        id: "restaurant-bill", title: "お会計", level: "初級",
        lines: [
          { role: "guest", en: "Can I have the check, please?", ja: "お会計をお願いします。" },
          { role: "staff", en: "Please pay at the register by the entrance.", ja: "入口のレジでお支払いください。" },
          { role: "staff", en: "Would you like to pay together or separately?", ja: "お会計はご一緒ですか、別々ですか？" },
          { role: "guest", en: "Separately, please.", ja: "別々でお願いします。" },
          { role: "staff", en: "Your total is three thousand two hundred yen.", ja: "合計3,200円です。" },
          { role: "staff", en: "Thank you very much. Please come again.", ja: "ありがとうございました。またお越しください。" }
        ]
      },
      {
        id: "cafe-order", title: "カフェのカウンター注文", level: "初級",
        lines: [
          { role: "staff", en: "Hi, what can I get for you?", ja: "いらっしゃいませ、ご注文は何になさいますか？" },
          { role: "guest", en: "A latte, please.", ja: "ラテをお願いします。" },
          { role: "staff", en: "What size would you like?", ja: "サイズはいかがなさいますか？" },
          { role: "staff", en: "Hot or iced?", ja: "ホットとアイス、どちらになさいますか？" },
          { role: "staff", en: "Is that for here or to go?", ja: "店内でお召し上がりですか、お持ち帰りですか？" },
          { role: "staff", en: "Please wait at the counter over there.", ja: "あちらのカウンターでお待ちください。" }
        ]
      },
      {
        id: "restaurant-recommend", title: "料理の説明・おすすめ", level: "中級",
        lines: [
          { role: "guest", en: "What do you recommend?", ja: "おすすめは何ですか？" },
          { role: "staff", en: "Our most popular dish is the tempura set.", ja: "一番人気は天ぷらセットです。" },
          { role: "staff", en: "It comes with rice, miso soup, and pickles.", ja: "ご飯、みそ汁、漬物が付いています。" },
          { role: "guest", en: "Is it spicy?", ja: "辛いですか？" },
          { role: "staff", en: "No, it's not spicy at all.", ja: "いいえ、まったく辛くありません。" },
          { role: "staff", en: "You can dip it in this sauce or sprinkle a little salt.", ja: "こちらのつゆにつけるか、塩を少しつけてお召し上がりください。" }
        ]
      },
      {
        id: "restaurant-closing", title: "ラストオーダー・閉店のご案内", level: "中級",
        lines: [
          { role: "staff", en: "Excuse me, it's almost last order.", ja: "失礼いたします、まもなくラストオーダーです。" },
          { role: "staff", en: "Would you like to order anything else?", ja: "ほかにご注文はございますか？" },
          { role: "guest", en: "Can we have one more beer?", ja: "ビールをもう1杯いただけますか？" },
          { role: "staff", en: "Certainly. I'll bring it right away.", ja: "かしこまりました。すぐにお持ちします。" },
          { role: "staff", en: "I'm sorry, but we close in fifteen minutes.", ja: "申し訳ございませんが、あと15分で閉店です。" },
          { role: "staff", en: "Thank you for coming. Have a good night.", ja: "ご来店ありがとうございました。良い夜をお過ごしください。" }
        ]
      }
    ]
  },
  {
    id: "convenience", title: "コンビニ・スーパー", icon: "🏪",
    scenes: [
      {
        id: "convenience", title: "お会計", level: "初級",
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
        id: "convenience-find", title: "商品の場所を聞かれる", level: "初級",
        lines: [
          { role: "guest", en: "Excuse me, where can I find batteries?", ja: "すみません、電池はどこにありますか？" },
          { role: "staff", en: "They're in aisle three, on the bottom shelf.", ja: "3番通路の一番下の棚にございます。" },
          { role: "guest", en: "Do you sell umbrellas?", ja: "傘は売っていますか？" },
          { role: "staff", en: "Yes, they're next to the entrance.", ja: "はい、入口の横にございます。" },
          { role: "staff", en: "I'm sorry, that item is sold out.", ja: "申し訳ございません、その商品は売り切れです。" },
          { role: "staff", en: "We'll have more tomorrow morning.", ja: "明日の朝に入荷します。" }
        ]
      },
      {
        id: "convenience-service", title: "コピー・ATM・宅配", level: "中級",
        lines: [
          { role: "guest", en: "How do I use the copy machine?", ja: "コピー機はどう使いますか？" },
          { role: "staff", en: "Put in the coins first, then press start.", ja: "先にお金を入れてから、スタートを押してください。" },
          { role: "guest", en: "Is there an ATM here?", ja: "ここにATMはありますか？" },
          { role: "staff", en: "Yes, it's at the back of the store.", ja: "はい、店の奥にございます。" },
          { role: "staff", en: "You can use foreign cards at this ATM.", ja: "このATMは海外のカードもご利用いただけます。" },
          { role: "staff", en: "Please fill out this form to send a package.", ja: "荷物を送るにはこの用紙にご記入ください。" }
        ]
      },
      {
        id: "convenience-age", title: "年齢確認・お釣り", level: "中級",
        lines: [
          { role: "staff", en: "May I see your ID, please?", ja: "身分証を拝見できますか？" },
          { role: "staff", en: "Please touch the screen to confirm your age.", ja: "画面をタッチして年齢確認をお願いします。" },
          { role: "staff", en: "Out of one thousand yen.", ja: "1,000円お預かりします。" },
          { role: "staff", en: "Here is your change and receipt.", ja: "お釣りとレシートです。" },
          { role: "guest", en: "Can I have chopsticks?", ja: "お箸をもらえますか？" },
          { role: "staff", en: "Sure. How many would you like?", ja: "かしこまりました。おいくつお付けしますか？" }
        ]
      },
      {
        id: "convenience-hotsnack", title: "ホットスナックの注文", level: "初級",
        lines: [
          { role: "guest", en: "Can I have one fried chicken, please?", ja: "フライドチキンを1つください。" },
          { role: "staff", en: "Sure. Regular or spicy?", ja: "かしこまりました。普通と辛いの、どちらになさいますか？" },
          { role: "guest", en: "Spicy, please.", ja: "辛いのでお願いします。" },
          { role: "staff", en: "It's hot, so please be careful.", ja: "熱いのでお気をつけください。" },
          { role: "staff", en: "I'm sorry, it will take about five minutes to cook.", ja: "申し訳ございません、揚がるまで5分ほどかかります。" },
          { role: "staff", en: "Would you like to wait?", ja: "お待ちになりますか？" }
        ]
      },
      {
        id: "convenience-lost", title: "落とし物・トイレの利用", level: "初級",
        lines: [
          { role: "guest", en: "Can I use the restroom?", ja: "トイレを使ってもいいですか？" },
          { role: "staff", en: "Yes, it's in the back on the left.", ja: "はい、奥の左側にございます。" },
          { role: "guest", en: "I think I left my wallet here.", ja: "ここに財布を忘れたと思うのですが。" },
          { role: "staff", en: "What color is it?", ja: "何色ですか？" },
          { role: "staff", en: "Is this yours? Please check inside.", ja: "こちらでしょうか？中身をご確認ください。" },
          { role: "staff", en: "I'm sorry, we haven't found it. You can ask at the police box.", ja: "申し訳ございません、見つかっていません。交番でお尋ねいただけます。" }
        ]
      }
    ]
  },
  {
    id: "hotel", title: "ホテル・旅館", icon: "🏨",
    scenes: [
      {
        id: "hotel", title: "チェックイン", level: "中級",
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
        id: "hotel-checkout", title: "チェックアウト・荷物預かり", level: "初級",
        lines: [
          { role: "guest", en: "I'd like to check out, please.", ja: "チェックアウトをお願いします。" },
          { role: "staff", en: "Did you use anything from the minibar?", ja: "冷蔵庫のお飲み物はご利用になりましたか？" },
          { role: "guest", en: "Can you keep my luggage until three?", ja: "3時まで荷物を預かってもらえますか？" },
          { role: "staff", en: "Of course. Here is your luggage tag.", ja: "かしこまりました。こちらが荷物の札です。" },
          { role: "staff", en: "Please show this tag when you pick it up.", ja: "お受け取りの際にこの札をお見せください。" },
          { role: "staff", en: "Thank you for staying with us. Have a safe trip.", ja: "ご宿泊ありがとうございました。お気をつけて。" }
        ]
      },
      {
        id: "hotel-trouble", title: "お部屋のトラブル対応", level: "中級",
        lines: [
          { role: "guest", en: "The air conditioner in my room isn't working.", ja: "部屋のエアコンが動きません。" },
          { role: "staff", en: "I'm very sorry for the trouble.", ja: "ご迷惑をおかけして大変申し訳ございません。" },
          { role: "staff", en: "I'll send someone to your room right away.", ja: "すぐに係の者をお部屋に向かわせます。" },
          { role: "guest", en: "Could I have an extra towel?", ja: "タオルをもう1枚もらえますか？" },
          { role: "staff", en: "Certainly. We'll bring it up in a few minutes.", ja: "かしこまりました。数分でお持ちします。" },
          { role: "staff", en: "Would you like to change to another room?", ja: "別のお部屋に変更なさいますか？" }
        ]
      },
      {
        id: "hotel-onsen", title: "旅館の館内案内", level: "中級",
        lines: [
          { role: "staff", en: "Please take off your shoes here.", ja: "こちらで靴をお脱ぎください。" },
          { role: "staff", en: "The hot spring is open until midnight.", ja: "温泉は夜12時までご利用いただけます。" },
          { role: "staff", en: "Please wash your body before entering the bath.", ja: "湯船に入る前に体を洗ってください。" },
          { role: "guest", en: "Can I wear the yukata to dinner?", ja: "夕食に浴衣で行ってもいいですか？" },
          { role: "staff", en: "Yes, of course. Dinner is served in your room at six.", ja: "はい、もちろんです。夕食は6時にお部屋にお持ちします。" },
          { role: "staff", en: "We'll lay out your futon while you're at dinner.", ja: "お食事中にお布団をご用意いたします。" }
        ]
      },
      {
        id: "hotel-phone", title: "予約の電話・空室確認", level: "上級",
        lines: [
          { role: "staff", en: "Thank you for calling Sakura Hotel. How may I help you?", ja: "お電話ありがとうございます、さくらホテルでございます。" },
          { role: "guest", en: "Do you have a room for two people tomorrow night?", ja: "明日の夜、2人で泊まれる部屋はありますか？" },
          { role: "staff", en: "Let me check. We have a twin room available.", ja: "お調べします。ツインルームが空いております。" },
          { role: "staff", en: "It's fifteen thousand yen per night, including breakfast.", ja: "朝食付きで1泊1万5千円です。" },
          { role: "staff", en: "May I have your name and phone number?", ja: "お名前とお電話番号をお伺いできますか？" },
          { role: "staff", en: "Your reservation is confirmed. We look forward to seeing you.", ja: "ご予約を承りました。お待ちしております。" }
        ]
      },
      {
        id: "hotel-sightseeing", title: "周辺の観光案内", level: "中級",
        lines: [
          { role: "guest", en: "Are there any good places to visit nearby?", ja: "近くにおすすめの観光地はありますか？" },
          { role: "staff", en: "The old temple is about ten minutes from here.", ja: "古いお寺がここから10分ほどのところにあります。" },
          { role: "staff", en: "It's beautiful in the evening when it's lit up.", ja: "夕方はライトアップされてとてもきれいです。" },
          { role: "guest", en: "Is there a good place to eat around here?", ja: "この辺りにおいしいお店はありますか？" },
          { role: "staff", en: "Here is a map with some restaurants we recommend.", ja: "おすすめのお店をのせた地図です。" },
          { role: "staff", en: "Shall I make a reservation for you?", ja: "ご予約をお取りしましょうか？" }
        ]
      }
    ]
  },
  {
    id: "shop", title: "アパレル・雑貨店", icon: "👕",
    scenes: [
      {
        id: "shop", title: "試着とサイズ", level: "中級",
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
        id: "shop-recommend", title: "おすすめ・お土産選び", level: "中級",
        lines: [
          { role: "guest", en: "I'm looking for a gift for my mother.", ja: "母へのプレゼントを探しています。" },
          { role: "staff", en: "This scarf is very popular.", ja: "こちらのスカーフはとても人気です。" },
          { role: "staff", en: "It's made in Japan from natural silk.", ja: "日本製で、天然のシルクでできています。" },
          { role: "staff", en: "We also have it in blue and pink.", ja: "青とピンクもございます。" },
          { role: "guest", en: "Could you gift wrap it?", ja: "ギフト用に包んでもらえますか？" },
          { role: "staff", en: "Sure. It will take about five minutes.", ja: "かしこまりました。5分ほどお時間をいただきます。" }
        ]
      },
      {
        id: "shop-return", title: "返品・交換", level: "上級",
        lines: [
          { role: "guest", en: "I bought this yesterday, but it's too small.", ja: "昨日これを買ったんですが、小さすぎました。" },
          { role: "staff", en: "Do you have the receipt with you?", ja: "レシートはお持ちですか？" },
          { role: "staff", en: "Would you like to exchange it for a larger size?", ja: "大きいサイズと交換なさいますか？" },
          { role: "guest", en: "Can I get a refund instead?", ja: "代わりに返金してもらえますか？" },
          { role: "staff", en: "Yes, we'll refund it to your credit card.", ja: "はい、クレジットカードに返金いたします。" },
          { role: "staff", en: "Sale items cannot be returned, I'm afraid.", ja: "申し訳ございませんが、セール品は返品できません。" }
        ]
      },
      {
        id: "shop-payment", title: "支払い方法・免税手続き", level: "中級",
        lines: [
          { role: "staff", en: "Do you have a point card?", ja: "ポイントカードはお持ちですか？" },
          { role: "staff", en: "We accept credit cards and mobile payments.", ja: "クレジットカードとスマホ決済がご利用いただけます。" },
          { role: "staff", en: "Would you like to pay in one payment?", ja: "お支払いは一括でよろしいですか？" },
          { role: "staff", en: "Please enter your PIN.", ja: "暗証番号をご入力ください。" },
          { role: "staff", en: "For tax free, I need to see your passport.", ja: "免税にはパスポートの確認が必要です。" },
          { role: "staff", en: "Please don't open this bag until you leave Japan.", ja: "出国まではこの袋を開けないでください。" }
        ]
      },
      {
        id: "shop-stock", title: "在庫切れ・取り寄せ", level: "上級",
        lines: [
          { role: "guest", en: "Do you have this in black?", ja: "これの黒はありますか？" },
          { role: "staff", en: "I'm sorry, black is out of stock right now.", ja: "申し訳ございません、黒はただいま在庫切れです。" },
          { role: "staff", en: "We can order it for you. It will arrive in a week.", ja: "お取り寄せできます。1週間ほどで届きます。" },
          { role: "staff", en: "Another store nearby might have it.", ja: "近くの別の店舗にあるかもしれません。" },
          { role: "staff", en: "Would you like me to call and check?", ja: "お電話で確認しましょうか？" },
          { role: "staff", en: "They have one. They'll hold it for you until tomorrow.", ja: "1点ございました。明日までお取り置きいたします。" }
        ]
      },
      {
        id: "shop-sale", title: "値段・セールのご案内", level: "初級",
        lines: [
          { role: "guest", en: "How much is this?", ja: "これはいくらですか？" },
          { role: "staff", en: "It's four thousand yen, including tax.", ja: "税込みで4,000円です。" },
          { role: "staff", en: "Everything on this shelf is thirty percent off.", ja: "この棚の商品はすべて3割引きです。" },
          { role: "staff", en: "If you buy two, you get one more for free.", ja: "2点お買い上げで、もう1点無料になります。" },
          { role: "guest", en: "Is this the final price?", ja: "これが最終的な値段ですか？" },
          { role: "staff", en: "Yes, the discount is already included.", ja: "はい、割引はすでに含まれています。" }
        ]
      }
    ]
  },
  {
    id: "directions", title: "道案内・駅", icon: "🗺️",
    scenes: [
      {
        id: "directions", title: "駅への行き方", level: "中級",
        lines: [
          { role: "guest", en: "Excuse me, how can I get to the station?", ja: "すみません、駅へはどう行けばいいですか？" },
          { role: "staff", en: "Go straight down this street.", ja: "この道をまっすぐ進んでください。" },
          { role: "staff", en: "Turn left at the second traffic light.", ja: "2つ目の信号を左に曲がってください。" },
          { role: "staff", en: "It's on your right, next to the bank.", ja: "右手、銀行の隣にあります。" },
          { role: "guest", en: "How long does it take?", ja: "どれくらいかかりますか？" },
          { role: "staff", en: "It takes about five minutes on foot.", ja: "歩いて5分ほどです。" }
        ]
      },
      {
        id: "directions-train", title: "電車の乗り方", level: "中級",
        lines: [
          { role: "guest", en: "Which train goes to Shibuya?", ja: "渋谷へ行く電車はどれですか？" },
          { role: "staff", en: "Take the green line from platform two.", ja: "2番線から緑の線の電車に乗ってください。" },
          { role: "staff", en: "Change trains at the next station.", ja: "次の駅で乗り換えてください。" },
          { role: "staff", en: "It's the fourth stop from here.", ja: "ここから4つ目の駅です。" },
          { role: "staff", en: "You can buy a ticket from that machine.", ja: "あちらの券売機で切符を買えます。" },
          { role: "staff", en: "You can also use your IC card.", ja: "ICカードもご利用いただけます。" }
        ]
      },
      {
        id: "directions-building", title: "館内・トイレの案内", level: "初級",
        lines: [
          { role: "guest", en: "Where is the restroom?", ja: "トイレはどこですか？" },
          { role: "staff", en: "It's at the end of this hallway.", ja: "この廊下の突き当たりです。" },
          { role: "staff", en: "Please take the elevator to the third floor.", ja: "エレベーターで3階へお上がりください。" },
          { role: "guest", en: "Is there a coin locker nearby?", ja: "近くにコインロッカーはありますか？" },
          { role: "staff", en: "Yes, it's downstairs, near the exit.", ja: "はい、下の階の出口の近くにあります。" },
          { role: "staff", en: "I'll show you the way.", ja: "ご案内します。" }
        ]
      },
      {
        id: "directions-taxi", title: "バス・タクシー乗り場", level: "中級",
        lines: [
          { role: "guest", en: "Where can I catch a taxi?", ja: "タクシーはどこで乗れますか？" },
          { role: "staff", en: "The taxi stand is outside the east exit.", ja: "タクシー乗り場は東口を出たところです。" },
          { role: "guest", en: "Is there a bus to the airport?", ja: "空港行きのバスはありますか？" },
          { role: "staff", en: "Yes, it leaves every thirty minutes from stop five.", ja: "はい、5番乗り場から30分おきに出ています。" },
          { role: "staff", en: "It takes about an hour to the airport.", ja: "空港まで1時間ほどかかります。" },
          { role: "staff", en: "Please pay when you get off the bus.", ja: "運賃はバスを降りるときにお支払いください。" }
        ]
      },
      {
        id: "directions-help", title: "困っている人に声をかける", level: "初級",
        lines: [
          { role: "staff", en: "Excuse me, can I help you?", ja: "すみません、何かお困りですか？" },
          { role: "guest", en: "Yes, I'm looking for this hotel.", ja: "はい、このホテルを探しています。" },
          { role: "staff", en: "Let me see the map.", ja: "地図を見せてください。" },
          { role: "staff", en: "It's a little far from here. You should take a taxi.", ja: "ここから少し遠いです。タクシーに乗るのがいいですよ。" },
          { role: "staff", en: "Shall I write the address in Japanese for the driver?", ja: "運転手さん用に住所を日本語で書きましょうか？" },
          { role: "staff", en: "You're welcome. Have a nice trip!", ja: "どういたしまして。良い旅を！" }
        ]
      },
      {
        id: "directions-delay", title: "電車の遅延・運休のご案内", level: "上級",
        lines: [
          { role: "guest", en: "Is the train delayed?", ja: "電車は遅れていますか？" },
          { role: "staff", en: "Yes, the trains are stopped because of an accident.", ja: "はい、事故のため電車が止まっています。" },
          { role: "staff", en: "We don't know when they will start again.", ja: "運転再開の見込みはまだわかりません。" },
          { role: "staff", en: "You can take the subway from the next station.", ja: "隣の駅から地下鉄をご利用いただけます。" },
          { role: "staff", en: "Please show this ticket at the subway gate.", ja: "地下鉄の改札でこの切符をお見せください。" },
          { role: "staff", en: "We apologize for the inconvenience.", ja: "ご迷惑をおかけして申し訳ございません。" }
        ]
      }
    ]
  }
];
// 全シーンを1つの配列にしたもの（カテゴリ情報つき）
const SCENES = CATEGORIES.flatMap((c) => c.scenes.map((s) => Object.assign({ cat: c }, s)));
