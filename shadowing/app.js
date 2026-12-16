// 毎日5分の接客シャドーイング（試作品）
// 単体ファイルとして開いた場合はブラウザの音声合成・音声認識を使い、
// Claude の Artifacts 上では tts（読み上げ）と dictation（音声入力）機能を使う。
(() => {
  "use strict";

  const GOAL_SEC = 5 * 60;
  const STORE_KEY = "shadowing-proto-v1";
  const $ = (id) => document.getElementById(id);

  // ---------- 保存データ ----------
  const store = loadStore();
  function loadStore() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (s && s.days) return Object.assign({ scenes: {}, cat: null, phrases: {} }, s);
    } catch (e) { /* 使えない・破損時は初期化 */ }
    return { days: {}, scenes: {}, cat: null, phrases: {} };
  }
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* 保存不可の環境 */ }
  }
  function dayKey(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  const todaySec = () => store.days[dayKey()] || 0;
  function fmt(sec) {
    sec = Math.floor(sec);
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  }
  function streakDays() {
    let n = 0;
    const d = new Date();
    // 今日まだ学習していなくても、昨日まで続いていれば連続とみなす
    if (!store.days[dayKey(d)]) d.setDate(d.getDate() - 1);
    while ((store.days[dayKey(d)] || 0) >= 60) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  // ======================================================
  // 音声まわり（読み上げ・音声認識）
  // ======================================================
  const synth = window.speechSynthesis || null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  const sp = { tts: null, dict: null, srBroken: false };
  let browserVoices = [];
  function loadVoices() { browserVoices = synth ? synth.getVoices().filter((v) => /^en[-_]/i.test(v.lang)) : []; }
  if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }

  // Artifacts 上の機能（無ければ null のまま）
  if (window.claude && typeof window.claude.use === "function") {
    window.claude.use("tts").then((t) => { if (t) sp.tts = t; }).catch(() => {});
    window.claude.use("dictation").then((d) => { if (d) setupDictation(d); }).catch(() => {});
  }

  function browserVoiceFor(role) {
    if (!browserVoices.length) return null;
    const us = browserVoices.filter((v) => /en[-_]US/i.test(v.lang));
    const pool = us.length ? us : browserVoices;
    return role === "guest" && pool.length > 1 ? pool[1] : pool[0];
  }
  const canBrowserSpeak = () => !!synth && browserVoices.length > 0;
  const canListen = () => !!sp.dict || (!!SR && !sp.srBroken);

  // 読み上げ。forceBrowser: 音声入力中に読み上げたいとき（Artifacts の tts は音声入力中は使えない）
  let utter = null;      // 再生中の発話（参照を持たないと onend が来ないブラウザがある）
  let speakWatch = 0;    // onend が来ないとき（iOS で多い）の保険タイマー
  function speak(line, { onWord, onEnd, forceBrowser } = {}) {
    const hadAudio = stopSpeaking();
    let ended = false;
    const card = $("lineCard");
    const finish = () => {
      if (ended) return;
      ended = true;
      clearTimeout(speakWatch);
      card.classList.remove("speaking");
      onWord && onWord(-1);
      onEnd && onEnd();
    };
    const rate = parseFloat($("rateSel").value);
    if (sp.tts && !forceBrowser) {
      card.classList.add("speaking");
      sp.tts.speak(line.en, { voice: line.role === "guest" ? "airy" : "buttery", rate, language: "en" })
        .then(finish, finish);
      return;
    }
    if (synth) {
      const u = new SpeechSynthesisUtterance(line.en);
      u.lang = "en-US";
      u.rate = rate;
      const v = browserVoiceFor(line.role);
      if (v) u.voice = v;
      u.onboundary = (e) => { if (e.name === "word" && onWord) onWord(e.charIndex); };
      u.onend = finish;
      u.onerror = finish;
      utter = u;
      card.classList.add("speaking");
      // iOS は cancel の直後に speak すると無音になったり終わりの合図が来なかったりするので少し待つ
      const go = () => { if (!ended && utter === u) synth.speak(u); };
      if (hadAudio) setTimeout(go, 250); else go();
      // 読み終わる目安の時間を過ぎても終わりの合図が来なければ、終わったことにする
      const words = line.en.split(/\s+/).length;
      speakWatch = setTimeout(() => { if (utter === u) finish(); }, (words * 0.55 / rate + 4) * 1000);
      return;
    }
    setStatus("この環境では音声を再生できません。英文を見ながら練習しよう。");
    finish();
  }
  // 再生中の音声を止める。止めるものがあったら true
  function stopSpeaking() {
    clearTimeout(speakWatch);
    utter = null;
    if (sp.tts) { try { sp.tts.stop(); } catch (e) { /* noop */ } }
    if (synth && (synth.speaking || synth.pending)) { synth.cancel(); return true; }
    return false;
  }

  // --- 音声認識：Artifacts の dictation ---
  let dictJob = null; // { final, partial, onText, onDone, live }
  function setupDictation(d) {
    sp.dict = d;
    const text = (j) => (j.final + " " + j.partial).trim();
    d.onPartial(({ text: t }) => { if (dictJob) { dictJob.partial = t || ""; dictJob.onText(text(dictJob)); } });
    d.onFinal(({ text: t }) => { if (dictJob) { dictJob.final += " " + (t || ""); dictJob.partial = ""; dictJob.onText(text(dictJob)); } });
    d.onState(({ state }) => {
      if (!dictJob) return;
      if (state === "listening") { if (!dictJob.live) dictJob.onReady(); dictJob.live = true; }
      else if (state === "idle" && dictJob.live) {
        const j = dictJob; dictJob = null; j.onDone(text(j));
      }
    });
  }
  // --- 音声認識：ブラウザの SpeechRecognition ---
  // スマホ（特に Android）は短い無音や話し始めの遅れで認識がすぐ終わるため、
  // keepAlive が true を返す間は自動で認識を再開し、聞き取った文をつなげていく。
  let rec = null;
  let stopFn = null;
  let lastSrError = ""; // 直近の音声認識エラー（聞き取れなかったときに理由として表示）
  const SR_WHY = {
    "no-speech": "声が届かなかった", "audio-capture": "マイクが使えなかった", "network": "通信エラー",
    "start-failed": "マイクを開始できなかった", "not-allowed": "マイクの使用が許可されていない",
    "service-not-allowed": "音声認識が許可されていない",
  };

  // 必ずクリック処理の中から（await を挟まずに）呼ぶこと
  //   onReady   … マイクが実際に音を拾い始めたとき（1回だけ）
  //   onText    … 聞き取り途中の文（画面に表示する）
  //   keepAlive … 認識が途中で終わったとき、続けて聞くかどうか（引数は今までに聞き取った文）
  function startListening({ continuous, onText = () => {}, onDone, onReady = () => {}, keepAlive = () => false }) {
    if (sp.dict) {
      dictJob = { final: "", partial: "", onText, onDone, onReady, live: false };
      const job = dictJob;
      sp.dict.start().catch((e) => {
        const code = (e && (e.code || e.message)) || "";
        if (dictJob === job) dictJob = null;
        if (/not_granted/.test(code)) sp.dict = null; // 拒否されたら以後は自己評価
        job.onDone(null);
      });
      return true;
    }
    if (!SR || sp.srBroken) return false;
    // 前の認識が残っていたら止める（スマホは同時に1つしか動かせない）
    if (rec) { try { rec.abort(); } catch (e) { /* noop */ } rec = null; }
    // 音声の再生が残っているとマイクが使えないことがある（iOS）
    if (synth && (synth.speaking || synth.pending)) synth.cancel();
    lastSrError = "";
    let heard = "", failed = false, ready = false, stopped = false, done = false, restarts = 0;
    let myStop = null;
    let cur = null; // この回の認識（共有の rec は別の問題の認識に変わっていることがある）
    const finish = () => {
      if (done) return;
      done = true;
      if (stopFn === myStop) stopFn = null; // 次の問題の認識を消さないように、自分の分だけ片付ける
      onDone(failed ? null : heard.trim());
    };
    const session = () => {
      const r = new SR();
      r.lang = "en-US";
      r.interimResults = true;
      r.continuous = continuous;
      r.maxAlternatives = 1;
      let finals = "", interim = "";
      const markReady = () => { if (!ready) { ready = true; onReady(); } };
      r.onaudiostart = markReady;
      r.onspeechstart = markReady;
      r.onresult = (e) => {
        interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) finals += " " + e.results[i][0].transcript;
          else interim += " " + e.results[i][0].transcript;
        }
        onText((heard + " " + finals + " " + interim).replace(/\s+/g, " ").trim());
      };
      r.onerror = (e) => {
        if (e.error !== "aborted") lastSrError = e.error;
        // マイクの使用を拒否されたときだけ、以後は自己評価にする（一時的なエラーでは止めない）
        if (/not-allowed|service-not-allowed/.test(e.error)) { sp.srBroken = true; failed = true; }
      };
      r.onend = () => {
        // 確定しないまま終わった部分（スマホで多い）も聞き取った文として残す
        heard = (heard + " " + finals + " " + interim).replace(/\s+/g, " ").trim();
        if (rec === r) rec = null;
        if (failed || stopped || restarts >= 8 || !keepAlive(heard)) { finish(); return; }
        restarts++;
        setTimeout(() => {
          if (stopped) { finish(); return; }
          try { session(); } catch (err) { lastSrError = lastSrError || "start-failed"; finish(); }
        }, 250);
      };
      rec = cur = r;
      r.onend = ((end) => () => { if (cur === r) cur = null; end(); })(r.onend);
      r.start();
    };
    myStop = stopFn = (abort) => {
      stopped = true;
      if (cur) { try { abort ? cur.abort() : cur.stop(); } catch (e) { finish(); } }
      else finish();
    };
    try {
      session();
    } catch (e) {
      // 前の認識がまだ終わりきっていないと開始に失敗することがあるので、少し待ってもう一度だけ試す
      cur = null;
      setTimeout(() => {
        if (stopped) { finish(); return; }
        try { session(); } catch (err) { lastSrError = "start-failed"; finish(); }
      }, 300);
    }
    return true;
  }
  // abort=true はすぐに止める（画面を移るとき）。false は聞き取った分を確定させてから止める
  function stopListening(abort = false) {
    if (sp.dict && dictJob) sp.dict.stop().catch(() => {});
    if (stopFn) stopFn(abort);
  }
  const isPhone = () => window.matchMedia && matchMedia("(pointer: coarse)").matches;

  // ======================================================
  // 採点
  // ======================================================
  const ONES = ["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve",
    "thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"];
  const TENS = ["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"];
  function numToWords(n) {
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
    if (n < 1000) return ONES[Math.floor(n / 100)] + " hundred" + (n % 100 ? " " + numToWords(n % 100) : "");
    if (n < 1000000) return numToWords(Math.floor(n / 1000)) + " thousand" + (n % 1000 ? " " + numToWords(n % 1000) : "");
    return String(n);
  }
  // 短縮形は展開してから比べる（"it's" と "it is" を同じ扱いにする。お手本と発話の両方に適用）
  const CONTRACTIONS = [
    [/\bcan't\b/g, "can not"], [/\bcannot\b/g, "can not"], [/\bwon't\b/g, "will not"],
    [/n't\b/g, " not"], [/'re\b/g, " are"], [/'ve\b/g, " have"], [/'ll\b/g, " will"],
    [/'m\b/g, " am"], [/'d\b/g, " would"],
    [/\b(it|that|what|there|here|he|she|where|who|how)'s\b/g, "$1 is"], [/\blet's\b/g, "let us"],
    [/\bokay\b/g, "ok"], [/%/g, " percent"],
  ];
  function normWords(text) {
    let t = text.toLowerCase().replace(/[’‘]/g, "'");
    CONTRACTIONS.forEach(([re, to]) => { t = t.replace(re, to); });
    return t
      .replace(/(\d),(\d)/g, "$1$2")
      .replace(/\d+/g, (m) => numToWords(parseInt(m, 10)))
      .replace(/-/g, " ")
      .replace(/[^a-z' ]/g, " ")
      .split(/\s+/).filter(Boolean)
      .map((w) => w.replace(/^'+|'+$/g, ""))
      .filter((w) => w && w !== "and"); // "eight hundred and fifty" 等の揺れ対策
  }
  // 1文字違い（4文字以上の語）は聞き間違いとして許す（例：checkin / checking）
  function near(a, b) {
    if (a === b) return true;
    if (a.length < 4 || b.length < 4 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    const ra = a.slice(i + 1), rb = b.slice(i + 1);
    return ra === rb || a.slice(i) === rb || ra === b.slice(i); // 置換・挿入・削除のどれか1つ
  }
  // LCS でお手本のどの単語が言えたかを判定
  function compare(refText, saidText) {
    const refTokens = refText.split(/\s+/);
    const ref = [], owner = [];
    refTokens.forEach((t, ti) => normWords(t).forEach((w) => { ref.push(w); owner.push(ti); }));
    const said = normWords(saidText);
    const n = ref.length, m = said.length;
    const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        dp[i][j] = near(ref[i], said[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const hit = new Array(n).fill(false);
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (near(ref[i], said[j]) && dp[i][j] === dp[i + 1][j + 1] + 1) { hit[i] = true; i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
      else j++;
    }
    const tokenOk = refTokens.map((_, ti) => owner.every((o, k) => o !== ti || hit[k]));
    const score = n ? Math.round((hit.filter(Boolean).length / n) * 100) : 0;
    return { score, refTokens, tokenOk };
  }

  // ======================================================
  // 画面
  // ======================================================
  const views = { home: $("homeView"), lesson: $("lessonView"), done: $("doneView"), phrases: $("phrasesView"), mic: $("micView") };
  let current = "home";
  function show(name) {
    current = name;
    Object.entries(views).forEach(([k, el]) => (el.hidden = k !== name));
    $("backBtn").hidden = name === "home";
    $("headerTimer").hidden = name !== "lesson";
    if (name === "home") renderHome();
    if (name === "phrases") renderBook();
    if (name === "mic") micCheckStart();
    window.scrollTo(0, 0);
  }

  // ---------- ホーム ----------
  let catId = CATEGORIES.some((c) => c.id === store.cat) ? store.cat : CATEGORIES[0].id;

  function renderHome() {
    const got = PHRASES.filter((p) => store.phrases[p.id]).length;
    $("phraseEntryInfo").textContent = got
      ? `${got} / ${PHRASES.length} フレーズ獲得`
      : `接客で何度も使う ${PHRASES.length} の表現を集めよう`;
    const t = todaySec();
    $("todayMin").textContent = fmt(Math.min(t, 5999));
    $("ringFg").style.strokeDashoffset = 326.7 * (1 - Math.min(t / GOAL_SEC, 1));
    $("todayMsg").textContent =
      t >= GOAL_SEC ? "今日の目標達成！この調子で明日も続けよう。"
      : t > 0 ? `あと ${fmt(GOAL_SEC - t)} で今日の目標達成です。`
      : "まずは1シーン、5分だけやってみよう。";
    $("streak").textContent = streakDays();

    const wd = ["日", "月", "火", "水", "木", "金", "土"];
    $("weekRow").innerHTML = [6, 5, 4, 3, 2, 1, 0].map((i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const s = store.days[dayKey(d)] || 0;
      const cls = s >= GOAL_SEC ? "full" : s > 0 ? "part" : "";
      return `<div class="day">${wd[d.getDay()]}<div class="dot ${cls} ${i === 0 ? "today" : ""}">${s >= GOAL_SEC ? "✓" : ""}</div></div>`;
    }).join("");

    renderCategories();
  }

  function renderCategories() {
    const tabs = $("catTabs");
    tabs.innerHTML = CATEGORIES.map((c) =>
      `<button role="tab" data-cat="${c.id}" aria-selected="${c.id === catId}">${c.icon} ${escapeHtml(c.title)}</button>`).join("");
    tabs.querySelectorAll("button").forEach((b) => {
      b.onclick = () => { catId = b.dataset.cat; store.cat = catId; saveStore(); renderCategories(); };
    });
    const cat = CATEGORIES.find((c) => c.id === catId);
    const doneCount = cat.scenes.filter((s) => store.scenes[s.id]).length;
    $("catInfo").textContent = `${cat.scenes.length}シーン中 ${doneCount}シーン学習済み`;

    const list = $("sceneList");
    list.innerHTML = "";
    cat.scenes.forEach((sc) => {
      const full = SCENES.find((s) => s.id === sc.id);
      const info = store.scenes[sc.id];
      const sub = info ? `前回 ${info.last} ／ 平均 ${info.avg}点` : "未学習";
      const li = document.createElement("li");
      li.innerHTML = `<button><span class="scene-icon">${info ? "✅" : cat.icon}</span>
        <span class="scene-meta"><b>${escapeHtml(sc.title)}</b><small>${sc.lines.length}文 ・ ${sub}</small></span>
        <span class="badge">${sc.level}</span></button>`;
      li.querySelector("button").onclick = () => startLesson(full);
      list.appendChild(li);
    });
  }

  // おすすめ：未学習 → 最後に学習した日が古い順（同じなら一覧の順）
  function recommendScene() {
    return [...SCENES].sort((a, b) => {
      const la = store.scenes[a.id]?.last || "", lb = store.scenes[b.id]?.last || "";
      return la < lb ? -1 : la > lb ? 1 : 0;
    })[0];
  }

  // ======================================================
  // レッスン
  // ======================================================
  let scene = null, idx = 0, results = {}, sessionSec = 0;
  let mode = null;   // 実行中の操作: "listen" | "shadow" | "repeat" | "speak" | null
  let run = 0;       // 古いコールバックを無視するための番号
  let timer = 0;

  function startLesson(sc) {
    scene = sc; idx = 0; results = {}; sessionSec = 0;
    // リンクで共有・再訪できるように URL を #シーンID にする（#today は履歴に残さず置き換える）
    const h = location.hash.slice(1);
    if (h === "today") { try { history.replaceState(null, "", "#" + sc.id); } catch (e) { location.hash = sc.id; } }
    else if (h !== sc.id) location.hash = sc.id;
    show("lesson");
    $("headerTimer").textContent = "0:00";
    $("sceneTitle").textContent = `${sc.cat.icon} ${sc.cat.title}：${sc.title}`;
    renderLine();
  }

  function renderLine() {
    cancelAll();
    const line = scene.lines[idx];
    $("progressBar").style.width = `${(idx / scene.lines.length) * 100}%`;
    $("lineCount").textContent = `${idx + 1} / ${scene.lines.length}`;
    const tag = $("roleTag");
    tag.textContent = line.role === "staff" ? "店員（あなた）" : "お客様";
    tag.className = `role-tag ${line.role}`;
    let pos = 0;
    $("lineEn").innerHTML = line.en.split(" ").map((w) => {
      const s = `<span class="w" data-i="${pos}">${escapeHtml(w)}</span>`;
      pos += w.length + 1;
      return s;
    }).join(" ");
    $("lineJa").textContent = line.ja;
    applyTextMode(false);
    $("resultBox").hidden = true;
    $("selfBox").hidden = true;
    $("newPhrase").hidden = true;
    $("micHelp").hidden = true;
    document.querySelectorAll(".self-btns button").forEach((b) => b.classList.remove("chosen"));
    setStatus("");
    $("prevBtn").disabled = idx === 0;
    $("nextBtn").textContent = idx === scene.lines.length - 1 ? "終了 ✓" : "次へ ▶";
    if (results[idx] != null) { applyTextMode(true); setStatus(`この文のベスト：${results[idx]}点`); }
  }
  function applyTextMode(practiced) {
    const m = $("textSel").value;
    $("lineEn").classList.toggle("masked", m === "hide" || (m === "after" && !practiced));
    $("lineJa").hidden = !$("jaChk").checked;
  }
  function highlight(charIndex) {
    document.querySelectorAll("#lineEn .w").forEach((el) => {
      const s = +el.dataset.i;
      el.classList.toggle("on", charIndex >= 0 && charIndex >= s && charIndex < s + el.textContent.length + 1);
    });
  }
  function setStatus(msg, recording = false) {
    const st = $("status");
    st.textContent = msg;
    st.classList.toggle("rec", recording);
  }
  function setMode(m) {
    mode = m;
    const map = { listen: "listenBtn", shadow: "shadowBtn", repeat: "repeatBtn" };
    ["listenBtn", "shadowBtn", "repeatBtn"].forEach((id) => {
      $(id).classList.toggle("active", map[m] === id);
      $(id).disabled = !!m && map[m] !== id;
    });
    const sb = $("speakBtn");
    sb.classList.toggle("listening", m === "speak");
    sb.textContent = m === "speak" ? "■ 話し終わったらタップ" : "🎤 タップして話す";
  }
  function cancelAll() {
    run++;
    clearTimeout(timer);
    stopSpeaking();
    stopListening(true);
    stopMeter();
    highlight(-1);
    $("lineCard").classList.remove("speaking");
    $("speakBtn").hidden = true;
    setMode(null);
  }

  // 1) 聞く
  $("listenBtn").onclick = () => {
    if (mode) { cancelAll(); setStatus(""); return; }
    const my = ++run;
    setMode("listen");
    setStatus("再生中…");
    speak(scene.lines[idx], {
      onWord: highlight,
      onEnd: () => { if (my !== run) return; setMode(null); setStatus(""); },
    });
  };

  // 2) シャドーイング：音声と同時に話して録音
  $("shadowBtn").onclick = () => {
    if (mode) { cancelAll(); setStatus(""); return; }
    const my = ++run;
    const line = scene.lines[idx];
    setMode("shadow");
    $("resultBox").hidden = true;
    $("selfBox").hidden = true;
    // Artifacts の音声入力中は Claude の読み上げが使えないため、ブラウザの音声で再生する
    const recordable = sp.dict ? canBrowserSpeak() : canListen();
    let heard = "";
    const tip = isPhone() ? "（イヤホン推奨）" : "";
    const recording = recordable && startListening({
      continuous: true,
      onText: (t) => { heard = t; if (my === run) setStatus("🎤 " + t, true); },
      onDone: (t) => { if (my === run) finishAttempt(t === null ? null : t || heard); },
      keepAlive: () => my === run, // お手本が終わって止めるまで聞き続ける
    });
    setStatus(recording ? "音声に続いて声に出そう！" + tip : "音声に続いて声に出そう（採点なし）", recording);
    speak(line, {
      forceBrowser: !!sp.dict && recording,
      onWord: highlight,
      onEnd: () => {
        if (my !== run) return;
        // 読み終わったあと少し待ってから録音を止める
        timer = setTimeout(() => {
          if (my !== run) return;
          if (recording) stopListening(); else finishAttempt(null);
        }, 1500);
      },
    });
  };

  // 3) リピート：お手本を聞いてから「話す」ボタンで1文言う
  $("repeatBtn").onclick = () => {
    if (mode) { cancelAll(); setStatus(""); return; }
    const my = ++run;
    setMode("repeat");
    $("resultBox").hidden = true;
    $("selfBox").hidden = true;
    setStatus("まずはお手本を聞こう…");
    speak(scene.lines[idx], {
      onWord: highlight,
      onEnd: () => {
        if (my !== run) return;
        setMode(null);
        if (canListen()) {
          $("speakBtn").hidden = false;
          setStatus("「話す」をタップして、今の文を言ってみよう！");
        } else {
          finishAttempt(null);
        }
      },
    });
  };

  // 話すボタン（音声認識はクリックから直接開始する必要がある）
  $("speakBtn").onclick = () => {
    if (mode === "speak") { stopListening(); return; }
    const my = ++run;
    setMode("speak");
    const words = scene.lines[idx].en.split(" ").length;
    const limit = 6000 + words * 800;
    const startTimer = (ms) => {
      clearTimeout(timer);
      timer = setTimeout(() => { if (my === run) stopListening(); }, ms);
    };
    const ok = startListening({
      continuous: false,
      onReady: () => {
        if (my !== run) return;
        setStatus("どうぞ、言ってみよう！", true);
        startTimer(limit); // 制限時間はマイクの準備ができてから数える
      },
      onText: (t) => { if (my === run) setStatus("🎤 " + t, true); },
      onDone: (t) => { if (my === run) finishAttempt(t); },
      // まだ何も聞き取れていなければ、制限時間内は聞き直す
      keepAlive: (heard) => my === run && !heard,
    });
    if (!ok) { finishAttempt(null); return; }
    setStatus("マイクの準備中… 「どうぞ」が出たら話してね", true);
    startTimer(limit + 4000); // マイクの準備ができなかったときの保険
  };

  function finishAttempt(text) {
    clearTimeout(timer);
    run++;
    setMode(null);
    $("speakBtn").hidden = true;
    highlight(-1);
    applyTextMode(true);
    if (text === null) {
      setStatus(canListen() ? "" : "この環境では音声認識が使えないため、自己評価で記録しよう。");
      $("selfBox").hidden = false;
      $("micHelp").hidden = false;
      return;
    }
    if (!text) {
      const why = SR_WHY[lastSrError];
      $("micHelp").hidden = false;
      setStatus((isPhone()
        ? "声が聞き取れませんでした。スマホを口に近づけて、「どうぞ」が出てから少し大きめの声で話してみよう。"
        : "声が聞き取れませんでした。もう一度やってみよう。") + (lastSrError ? `（理由：${why || lastSrError}）` : ""));
      if (canListen()) $("speakBtn").hidden = false;
      return;
    }
    setStatus("");
    const r = compare(scene.lines[idx].en, text);
    results[idx] = Math.max(results[idx] || 0, r.score);
    $("resultBox").hidden = false;
    $("scoreVal").textContent = r.score;
    $("scoreMsg").textContent =
      r.score >= 90 ? "すばらしい！" : r.score >= 70 ? "いい感じ！" : r.score >= 40 ? "もう少し！" : "もう一度聞いてみよう";
    $("heard").textContent = text;
    $("diff").innerHTML = r.refTokens
      .map((t, i) => `<span class="${r.tokenOk[i] ? "ok" : "ng"}">${escapeHtml(t)}</span>`).join(" ");
    showCollected(collectFromLine(scene.lines[idx].en, r.score));
  }
  function showCollected(list) {
    const el = $("newPhrase");
    el.hidden = !list.length;
    el.textContent = list.length ? `📖 フレーズ図鑑に登録：${list.map((p) => p.en).join(" ／ ")}` : "";
  }

  document.querySelectorAll(".self-btns button").forEach((b) => {
    b.onclick = () => {
      results[idx] = Math.max(results[idx] || 0, +b.dataset.self);
      showCollected(collectFromLine(scene.lines[idx].en, +b.dataset.self));
      document.querySelectorAll(".self-btns button").forEach((x) => x.classList.toggle("chosen", x === b));
    };
  });
  $("textSel").onchange = () => applyTextMode(results[idx] != null || !$("resultBox").hidden);
  $("jaChk").onchange = () => applyTextMode(results[idx] != null);

  $("prevBtn").onclick = () => { if (idx > 0) { idx--; renderLine(); } };
  $("nextBtn").onclick = () => {
    if (idx < scene.lines.length - 1) { idx++; renderLine(); }
    else finishLesson();
  };

  function finishLesson() {
    cancelAll();
    const scores = Object.values(results);
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
    if (avg != null) store.scenes[scene.id] = { last: dayKey(), avg };
    saveStore();
    show("done");
    $("doneScene").textContent = `${scene.cat.icon} ${scene.cat.title}：${scene.title}（${scores.length}/${scene.lines.length}文を練習）`;
    $("doneAvg").textContent = avg ?? "--";
    $("doneTime").textContent = fmt(sessionSec);
    $("doneToday").textContent = fmt(todaySec());
    const left = GOAL_SEC - todaySec();
    $("doneMsg").textContent = left <= 0
      ? `今日の5分を達成しました！🔥 連続 ${streakDays()} 日`
      : `今日の目標まであと ${fmt(left)}。もう1シーンやってみる？`;

    const weak = $("weakList");
    weak.innerHTML = "";
    const weakLines = scene.lines.map((l, i) => ({ l, s: results[i] })).filter((x) => x.s == null || x.s < 70);
    if (!weakLines.length) weak.innerHTML = "<li><div>苦手なフレーズはありません 👏</div></li>";
    weakLines.forEach(({ l, s }) => {
      const li = document.createElement("li");
      li.innerHTML = `<div>${escapeHtml(l.en)}<small>${escapeHtml(l.ja)} ／ ${s == null ? "未練習" : s + "点"}</small></div><button aria-label="再生">🔊</button>`;
      li.querySelector("button").onclick = () => speak(l);
      weak.appendChild(li);
    });
  }

  // ======================================================
  // よく使うフレーズ図鑑
  // ======================================================
  const PASS = 70; // 獲得に必要な点数

  // シーンの英文に含まれるフレーズ（大文字小文字・’ の違いは無視）
  const lower = (t) => t.toLowerCase().replace(/[’‘]/g, "'");
  const phrasesIn = (en) => PHRASES.filter((p) => p.keys.some((k) => lower(en).includes(k)));
  const scenesOf = (p) => SCENES.filter((sc) => sc.lines.some((l) => p.keys.some((k) => lower(l.en).includes(k))));

  function collect(p, score) {
    const old = store.phrases[p.id];
    if (score < PASS) return false;
    store.phrases[p.id] = { at: old ? old.at : dayKey(), best: Math.max(score, old ? old.best : 0) };
    saveStore();
    return !old; // 今回はじめて獲得したか
  }
  function collectFromLine(en, score) {
    return phrasesIn(en).filter((p) => collect(p, score));
  }

  let bookFilter = "all";
  function renderBook() {
    const got = PHRASES.filter((p) => store.phrases[p.id]).length;
    $("bookGot").textContent = got;
    $("bookAll").textContent = PHRASES.length;
    $("bookBar").style.width = `${(got / PHRASES.length) * 100}%`;
    const q = lower($("bookSearch").value.trim());
    let shown = 0;
    $("bookList").innerHTML = PHRASE_GROUPS.map((g) => {
      const all = PHRASES.filter((p) => p.group === g.id);
      const list = all.filter((p) => {
        const has = !!store.phrases[p.id];
        if (bookFilter === "got" && !has) return false;
        if (bookFilter === "todo" && has) return false;
        return !q || [p.en, p.say, p.ja, p.note].some((t) => lower(t).includes(q));
      });
      shown += list.length;
      if (!list.length) return "";
      const gotN = all.filter((p) => store.phrases[p.id]).length;
      return `<section class="book-group"><h2>${g.icon} ${escapeHtml(g.title)}<small>${gotN} / ${all.length}</small></h2>${list.map(phraseCard).join("")}</section>`;
    }).join("");
    $("bookEmpty").hidden = shown > 0;
  }
  function phraseCard(p) {
    const rec = store.phrases[p.id];
    const scenes = scenesOf(p).slice(0, 3)
      .map((sc) => `<a href="#${sc.id}">${sc.cat.icon} ${escapeHtml(sc.title)}</a>`).join("");
    const sayBtn = canListen()
      ? `<button data-act="say">🎤 言ってみる</button>`
      : `<button data-act="self">✓ 言えた</button>`;
    return `<article class="card phrase ${rec ? "got" : ""}" data-id="${p.id}">
      <span class="stamp" aria-label="${rec ? "獲得済み" : "未獲得"}">${rec ? "★" : "？"}</span>
      <p class="ph-en">${escapeHtml(p.en)}</p>
      ${p.say !== p.en ? `<p class="ph-say">${escapeHtml(p.say)}</p>` : ""}
      <p class="ph-ja">${escapeHtml(p.ja)}</p>
      <p class="ph-note">💡 ${escapeHtml(p.note)}</p>
      <div class="ph-btns"><button data-act="listen">🔊 聞く</button>${sayBtn}</div>
      <p class="ph-out" role="status">${rec ? `獲得：${rec.at}（ベスト ${rec.best}点）` : ""}</p>
      <p class="ph-scenes">出てくるシーン：${scenes}</p>
    </article>`;
  }

  $("phraseEntry").onclick = () => { location.hash = "phrases"; };
  $("bookSearch").oninput = renderBook;
  document.querySelectorAll(".book-filter button").forEach((b) => {
    b.onclick = () => {
      bookFilter = b.dataset.f;
      document.querySelectorAll(".book-filter button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      renderBook();
    };
  });

  // カード上のボタン（聞く・言ってみる・言えた）
  $("bookList").addEventListener("click", (ev) => {
    const btn = ev.target.closest("button[data-act]");
    if (!btn) return;
    const card = btn.closest(".phrase");
    const p = PHRASES.find((x) => x.id === card.dataset.id);
    const out = card.querySelector(".ph-out");
    const act = btn.dataset.act;

    // 練習中のボタンをもう一度押したら止める
    if (btn.classList.contains("on")) { if (act === "say") stopListening(); else cancelAll(); return; }
    cancelAll();
    document.querySelectorAll(".ph-btns button.on").forEach((x) => x.classList.remove("on"));
    const my = run;

    if (act === "listen") {
      btn.classList.add("on");
      speak({ en: p.say, role: "staff" }, { onEnd: () => { if (my === run) btn.classList.remove("on"); } });
      return;
    }
    if (act === "self") {
      const first = collect(p, 100);
      renderBook();
      if (first) flashCard(p.id, "📖 図鑑に登録しました！");
      return;
    }
    // 言ってみる
    btn.classList.add("on");
    btn.textContent = "■ 話し終わったらタップ";
    const done = () => { btn.classList.remove("on"); btn.textContent = "🎤 言ってみる"; };
    const limit = 6000 + p.say.split(" ").length * 800;
    const ok = startListening({
      continuous: false,
      onReady: () => {
        if (my !== run) return;
        out.textContent = "どうぞ、言ってみよう！";
        clearTimeout(timer);
        timer = setTimeout(() => { if (my === run) stopListening(); }, limit);
      },
      onText: (t) => { if (my === run) out.textContent = "🎤 " + t; },
      keepAlive: (heard) => my === run && !heard,
      onDone: (t) => {
        if (my !== run) return;
        clearTimeout(timer);
        done();
        if (t === null) { out.textContent = "マイクが使えませんでした。"; return; }
        if (!t) { out.textContent = "声が聞き取れませんでした。もう一度やってみよう。"; return; }
        const r = compare(p.say, t);
        const first = collect(p, r.score);
        const diff = r.refTokens.map((w, i) => `<span class="${r.tokenOk[i] ? "ok" : "ng"}">${escapeHtml(w)}</span>`).join(" ");
        const msg = r.score >= PASS ? (first ? "📖 図鑑に登録しました！" : "いい感じ！") : `あと少し！（${PASS}点で獲得）`;
        if (first) { renderBook(); flashCard(p.id, `${r.score}点 ${msg}`, diff); return; }
        out.innerHTML = `<b>${r.score}点</b> ${escapeHtml(msg)}<br>${diff}`;
      },
    });
    if (!ok) { done(); out.textContent = "この環境では音声認識が使えません。"; return; }
    out.textContent = "マイクの準備中…";
    timer = setTimeout(() => { if (my === run) stopListening(); }, limit + 4000);
  });
  // 再描画したカードにメッセージを出す
  function flashCard(id, msg, diffHtml = "") {
    const card = document.querySelector(`.phrase[data-id="${id}"]`);
    if (!card) return;
    card.querySelector(".ph-out").innerHTML = `<b>${escapeHtml(msg)}</b>${diffHtml ? "<br>" + diffHtml : ""}`;
    card.scrollIntoView({ block: "nearest" });
  }

  // ======================================================
  // マイクのチェック（#mic-check）
  //   ブラウザからは端末の「設定」アプリを直接は読めないため、
  //   マイクまでの各段階を順に試し、だめだった項目にこの端末向けの直し方を出す。
  // ======================================================
  const UA = navigator.userAgent;
  const DEV = (() => {
    const ios = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
    const android = /Android/.test(UA);
    const iosOther = ios && /CriOS|FxiOS|EdgiOS/.test(UA);
    return {
      ios, android, iosOther,
      inApp: /Line\/|FBAN|FBAV|Instagram|Twitter|MicroMessenger|Discord/i.test(UA),
      inArtifact: !!(window.claude && typeof window.claude.use === "function"),
      label: ios ? (/CriOS/.test(UA) ? "iPhone の Chrome" : iosOther ? "iPhone のブラウザ" : "iPhone の Safari")
        : android ? "Android のブラウザ" : "パソコン",
    };
  })();
  const mcProblems = new Set();
  function mcSet(id, state, msg) {
    const el = $(id);
    el.className = "card mc" + (state ? " mc-" + state : ""); // ok/ng は採点の色と名前がぶつかるので mc- を付ける
    if (msg != null) el.querySelector(".mc-msg").innerHTML = msg;
  }
  function mcProblem(key, on = true) {
    if (on) mcProblems.add(key); else mcProblems.delete(key);
    renderMicFix();
  }

  // 直し方（機種・OS のバージョンでメニューの名前が少し違うことがある）
  function fixHtml(key) {
    const ol = (items) => `<ol>${items.map((x) => `<li>${x}</li>`).join("")}</ol>`;
    switch (key) {
      case "https":
        return ["安全な接続で開く", "マイクは <b>https://</b> から始まるアドレスでしか使えません。GitHub Pages のアドレス（https://…github.io/…）で開いてください。"];
      case "inapp":
        return ["ブラウザで開き直す", "LINE などのアプリの中で開いています。画面の右上（または下）のメニューから<b>「ブラウザで開く」</b>（Safari／Chrome で開く）を選んでください。"];
      case "nosr":
        return ["英語の聞き取りに対応したブラウザで開く", DEV.ios
          ? "iPhone では <b>Safari</b> で開いてください（Chrome など他のブラウザでは英語の聞き取りが使えないことがあります）。"
          : DEV.android ? "<b>Chrome</b> で開いてください。" : "<b>Chrome</b> か <b>Edge</b> で開いてください（Firefox は対応していません）。"];
      case "perm":
        if (DEV.ios && /CriOS/.test(UA)) return ["マイクを許可する（iPhone の Chrome）", ol([
          "ホーム画面の<b>「設定」</b>アプリを開く",
          "<b>「アプリ」</b>→<b>「Chrome」</b>を開く（iOS 17 以前は「設定」の一覧から「Chrome」）",
          "<b>「マイク」</b>をオンにする",
        ]) + "※ iPhone では Safari の方が英語の聞き取りに対応しています。"];
        if (DEV.ios) return ["マイクを許可する（iPhone の Safari）", ol([
          "アドレスバーの<b>「ぁあ」</b>（または左端のアイコン）をタップ",
          "<b>「Webサイトの設定」</b>→<b>「マイク」</b>を<b>「許可」</b>にする",
        ]) + "それでも使えないとき：" + ol([
          "ホーム画面の<b>「設定」</b>アプリ→<b>「アプリ」</b>→<b>「Safari」</b>を開く（iOS 17 以前は「設定」→「Safari」）",
          "<b>「マイク」</b>を<b>「許可」</b>（または「確認」）にする",
        ])];
        if (DEV.android) return ["マイクを許可する（Android）", ol([
          "アドレスバーの左にあるアイコン（鍵や調整のマーク）をタップ",
          "<b>「権限」</b>（または「サイトの設定」）→<b>「マイク」</b>を<b>「許可」</b>にする",
        ]) + "それでも使えないとき：" + ol([
          "端末の<b>「設定」</b>→<b>「アプリ」</b>→<b>「Chrome」</b>→<b>「権限」</b>を開く",
          "<b>「マイク」</b>を<b>「アプリの使用中のみ許可」</b>にする",
        ])];
        return ["マイクを許可する（パソコン）", ol([
          "アドレスバーの左にある鍵のアイコンをクリックし、<b>マイク</b>を<b>「許可」</b>にする",
          "Windows：「設定」→「プライバシーとセキュリティ」→「マイク」で、ブラウザのマイクをオン",
          "Mac：「システム設定」→「プライバシーとセキュリティ」→「マイク」で、ブラウザをオン",
        ])];
      case "dictation":
        return ["「音声入力」をオンにする（iPhone）", ol([
          "ホーム画面の<b>「設定」</b>アプリ→<b>「一般」</b>→<b>「キーボード」</b>を開く",
          "<b>「音声入力」</b>をオンにする",
        ]) + "iPhone の Safari は、英語の聞き取りにこの機能を使います。"];
      case "silent":
        return ["マイクに声が届くようにする", `<ul>
          <li>マイクの穴をケースや指でふさいでいないか確かめる</li>
          <li>Bluetooth のイヤホンをつないでいると、イヤホンのマイクが使われます。イヤホンのマイクを口に近づけるか、外して試す</li>
          <li>通話中や、録音・ビデオ通話のアプリがマイクを使っていないか確かめる</li>
          <li>ブラウザを一度完全に閉じて、開き直す</li></ul>`];
      case "nomic":
        return ["マイクが見つからない", "イヤホンを抜き差しするか、端末を再起動してから試してください。"];
      case "voice":
        return ["英語の読み上げ音声を入れる", DEV.ios ? ol([
          "<b>「設定」</b>アプリ→<b>「アクセシビリティ」</b>→<b>「読み上げコンテンツ」</b>→<b>「声」</b>を開く",
          "<b>「英語」</b>から声を選んでダウンロードする",
        ]) : DEV.android ? ol([
          "端末の<b>「設定」</b>→<b>「システム」</b>→<b>「言語と入力」</b>→<b>「テキスト読み上げの出力」</b>を開く",
          "Google のテキスト読み上げで、<b>英語</b>の音声データをインストールする",
        ]) : "OS の設定で英語の読み上げ音声を追加してください。"];
      case "artifact":
        return ["GitHub Pages 版で確かめる", "Claude の Artifacts 版では、ブラウザのマイクを直接は使えません（Claude の音声入力を使います）。マイクの設定は GitHub Pages 版のアプリで確かめてください。"];
      default:
        return null;
    }
  }
  function renderMicFix() {
    const items = [...mcProblems].map(fixHtml).filter(Boolean);
    $("mcFix").hidden = !items.length;
    $("mcFixDevice").textContent = DEV.label;
    $("mcFixBody").innerHTML = items.map(([t, h]) => `<h3>${t}</h3>${h}`).join("") +
      '<p class="note">※ 機種や OS のバージョンによって、メニューの名前が少し違うことがあります。</p>';
  }

  // 画面を開いたときに、ボタンを押さなくても分かることを確かめる
  async function micCheckStart() {
    mcProblems.clear();
    $("mcDevice").textContent = DEV.label;
    ["mcLevel", "mcSr", "mcTts"].forEach((id) => mcSet(id, ""));
    if (DEV.inArtifact) mcProblem("artifact");

    if (window.isSecureContext) mcSet("mcSecure", "ok", "安全な接続で開いています。");
    else { mcSet("mcSecure", "ng", "安全でない接続（http）で開いているため、マイクを使えません。"); mcProblem("https"); }

    const srOk = !!sp.dict || !!SR;
    if (DEV.inApp) {
      mcSet("mcBrowser", "warn", "LINE などのアプリの中で開いています。うまく動かないときは、ブラウザで開き直してください。");
      mcProblem("inapp");
    } else if (srOk) mcSet("mcBrowser", "ok", `${DEV.label}は英語の聞き取りに対応しています。`);
    else { mcSet("mcBrowser", "ng", "このブラウザは英語の聞き取りに対応していません。"); mcProblem("nosr"); }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      mcSet("mcPerm", "ng", "このブラウザではマイクを使えません。");
      if (!DEV.inArtifact) mcProblem("nosr");
    } else {
      try {
        const st = await navigator.permissions.query({ name: "microphone" });
        const showPerm = () => {
          if (st.state === "granted") { mcSet("mcPerm", "ok", "マイクの使用は許可されています。"); mcProblem("perm", false); }
          else if (st.state === "denied") { mcSet("mcPerm", "ng", "マイクの使用がブロックされています。下の「直し方」を見て、許可してください。"); mcProblem("perm"); }
          else mcSet("mcPerm", "warn", "まだ許可していません。下の「音の入力をテスト」を押し、出てきた画面で<b>「許可」</b>を選んでください。");
        };
        showPerm();
        st.onchange = showPerm;
      } catch (e) {
        mcSet("mcPerm", "", "下の「音の入力をテスト」を押すと確かめられます。許可を求める画面が出たら<b>「許可」</b>を選んでください。");
      }
    }

    // 読み上げの音声（声の一覧は少し遅れて読み込まれることがある）
    setTimeout(() => {
      if (current !== "mic") return;
      loadVoices();
      if (sp.tts || browserVoices.length) mcSet("mcTts", "", "英語の音声があります。ボタンを押して、聞こえるか確かめてください。");
      else if (synth) { mcSet("mcTts", "warn", "英語の読み上げ音声が見つかりません。ボタンを押して試し、聞こえなければ下の直し方を見てください。"); mcProblem("voice"); }
      else { mcSet("mcTts", "ng", "このブラウザは読み上げに対応していません。"); mcProblem("nosr"); }
    }, 600);
  }

  // 音の入力テスト（5秒間、マイクの音の大きさをメーターで表示）
  let meter = null; // { stream, ctx, raf }
  function stopMeter() {
    if (!meter) return;
    cancelAnimationFrame(meter.raf);
    meter.stream.getTracks().forEach((t) => t.stop());
    if (meter.ctx) meter.ctx.close().catch(() => {});
    meter = null;
    $("mcMeter").style.width = "0";
    $("mcLevelBtn").disabled = false;
  }
  $("mcLevelBtn").onclick = async () => {
    cancelAll();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      mcSet("mcLevel", "ng", "このブラウザではマイクを使えません。"); return;
    }
    $("mcLevelBtn").disabled = true;
    mcSet("mcLevel", "run", "マイクを準備しています…（許可を求められたら「許可」を選んでください）");
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      $("mcLevelBtn").disabled = false;
      if (DEV.inArtifact) { mcSet("mcLevel", "ng", "Artifacts 版ではこのテストは使えません。"); return; }
      if (e && (e.name === "NotAllowedError" || e.name === "SecurityError")) {
        mcSet("mcLevel", "ng", "マイクの使用が許可されていません。");
        mcSet("mcPerm", "ng", "マイクの使用がブロックされています。下の「直し方」を見て、許可してください。");
        mcProblem("perm");
      } else if (e && e.name === "NotFoundError") {
        mcSet("mcLevel", "ng", "マイクが見つかりません。"); mcProblem("nomic");
      } else {
        mcSet("mcLevel", "ng", `マイクを開けませんでした（${escapeHtml((e && e.name) || "不明なエラー")}）。ほかのアプリがマイクを使っていないか確かめてください。`);
        mcProblem("silent");
      }
      return;
    }
    // ここまで来れば許可されている。音声認識を「使えない」と判断していたら取り消す
    sp.srBroken = false;
    mcSet("mcPerm", "ok", "マイクの使用は許可されています。");
    mcProblem("perm", false);
    meter = { stream, ctx: null, raf: 0 };
    let peak = 0;
    const end = Date.now() + 5000;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      const ctx = new AC();
      meter.ctx = ctx;
      if (ctx.resume) await ctx.resume();
      const an = ctx.createAnalyser();
      an.fftSize = 1024;
      ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.fftSize);
      const tick = () => {
        if (!meter) return;
        an.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
        const level = Math.min(1, Math.sqrt(sum / buf.length) * 8);
        peak = Math.max(peak, level);
        $("mcMeter").style.width = `${Math.round(level * 100)}%`;
        const left = Math.ceil((end - Date.now()) / 1000);
        if (left > 0) {
          $("mcLevel").querySelector(".mc-msg").textContent = `何か話してください…（あと ${left} 秒）`;
          meter.raf = requestAnimationFrame(tick);
          return;
        }
        stopMeter();
        if (peak >= 0.15) { mcSet("mcLevel", "ok", "マイクに声が届いています。"); mcProblem("silent", false); }
        else { mcSet("mcLevel", "ng", "マイクに音がほとんど届いていません。"); mcProblem("silent"); }
      };
      tick();
    } catch (e) {
      // 音量は測れないが、マイクは開けた
      stopMeter();
      mcSet("mcLevel", "ok", "マイクは使えます（このブラウザでは音の大きさは表示できません）。");
    }
  };

  // 英語の聞き取りテスト
  const MC_PHRASE = "Hello, welcome!";
  $("mcSrBtn").onclick = () => {
    cancelAll();
    const my = run;
    sp.srBroken = false; // 設定を直した後のために、もう一度試す
    mcSet("mcSr", "run", "マイクの準備中…");
    const ok = startListening({
      continuous: false,
      onReady: () => { if (my === run) mcSet("mcSr", "run", `どうぞ「<b>${MC_PHRASE}</b>」と言ってください。`); },
      onText: (t) => { if (my === run) mcSet("mcSr", "run", "🎤 " + escapeHtml(t)); },
      keepAlive: (heard) => my === run && !heard,
      onDone: (t) => {
        if (my !== run) return;
        clearTimeout(timer);
        if (t === null || (!t && /not-allowed/.test(lastSrError))) {
          const svc = lastSrError === "service-not-allowed";
          mcSet("mcSr", "ng", svc && DEV.ios
            ? "音声認識が許可されていません。iPhone の「音声入力」がオフになっている可能性があります。"
            : "マイクの使用が許可されていません。");
          mcProblem(svc && DEV.ios ? "dictation" : "perm");
          return;
        }
        if (!t) {
          mcSet("mcSr", "ng", `聞き取れませんでした${lastSrError ? `（理由：${SR_WHY[lastSrError] || escapeHtml(lastSrError)}）` : ""}。`);
          mcProblem("silent");
          return;
        }
        const r = compare(MC_PHRASE, t);
        if (r.score >= 50) {
          mcSet("mcSr", "ok", `聞き取れました：「${escapeHtml(t)}」`);
          ["silent", "dictation"].forEach((k) => mcProblem(k, false));
        } else {
          mcSet("mcSr", "warn", `声は届いていますが、違う言葉に聞こえました：「${escapeHtml(t)}」。スマホを口に近づけて、はっきり言ってみてください。`);
        }
      },
    });
    if (!ok) {
      mcSet("mcSr", "ng", "このブラウザは英語の聞き取りに対応していません。");
      mcProblem("nosr");
      return;
    }
    timer = setTimeout(() => { if (my === run) stopListening(); }, 12000);
  };

  // 読み上げテスト
  $("mcTtsBtn").onclick = () => {
    cancelAll();
    const my = run;
    mcSet("mcTts", "run", "再生中…");
    speak({ en: "Hello, welcome! This is a sound test.", role: "staff" }, {
      onEnd: () => {
        if (my !== run) return;
        if (sp.tts || browserVoices.length) mcSet("mcTts", "ok", "再生しました。聞こえなかったときは、音量・消音モード・イヤホンの接続を確かめてください。");
        else mcSet("mcTts", "warn", "再生しましたが、英語の読み上げ音声が見つかりません。英語に聞こえなかったときは、下の直し方を見てください。");
      },
    });
  };
  $("micEntry").onclick = () => { location.hash = "mic-check"; };

  // ---------- 学習時間の計測（レッスン画面を開いている間） ----------
  setInterval(() => {
    if ((current !== "lesson" && current !== "phrases") || document.visibilityState !== "visible") return;
    sessionSec++;
    const k = dayKey();
    store.days[k] = (store.days[k] || 0) + 1;
    if (sessionSec % 5 === 0) saveStore();
    if (current === "lesson") $("headerTimer").textContent = fmt(sessionSec);
    if (store.days[k] === GOAL_SEC) setStatus("🎉 今日の5分を達成！");
  }, 1000);
  window.addEventListener("pagehide", saveStore);

  // ======================================================
  // Discord 通知の時刻設定（GitHub のリポジトリ変数 NOTIFY_TIME を書き換える）
  // ======================================================
  const ADMIN_KEY = "shadowing-proto-admin";
  const DEFAULT_REPO = "FT-desu/sotsuken";
  const NOTIFY_VAR = "NOTIFY_TIME";
  const NOTIFY_WORKFLOW = "discord.yml";

  function loadAdmin() {
    try { return JSON.parse(localStorage.getItem(ADMIN_KEY)) || {}; } catch (e) { return {}; }
  }
  function saveAdmin(a) {
    try { localStorage.setItem(ADMIN_KEY, JSON.stringify(a)); } catch (e) { /* 保存不可 */ }
  }
  // GitHub Pages（<user>.github.io/<repo>/）で開いていればそこからリポジトリを推定
  function guessRepo() {
    const m = location.hostname.match(/^([\w-]+)\.github\.io$/);
    const seg = location.pathname.split("/").filter(Boolean)[0];
    return m && seg ? `${m[1]}/${seg}` : DEFAULT_REPO;
  }
  const admin = loadAdmin();
  $("nRepo").value = admin.repo || guessRepo();
  if (admin.token) { $("nToken").value = admin.token; $("nRemember").checked = true; }
  if (admin.time) $("nTime").value = admin.time;
  if (admin.on === false) $("nOn").checked = false;

  function nStatus(msg, kind = "") {
    const el = $("nStatus");
    el.textContent = msg;
    el.className = "n-status " + kind;
  }
  function nBusy(on) { ["nLoad", "nSave", "nTest"].forEach((id) => ($(id).disabled = on)); }

  function readForm() {
    const repo = $("nRepo").value.trim();
    const token = $("nToken").value.trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error("リポジトリは「ユーザー名/リポジトリ名」の形で入力してください。");
    if (!token) throw new Error("GitHub トークンを入力してください。");
    // 保存チェックに応じてトークンを残す／消す
    Object.assign(admin, { repo, token: $("nRemember").checked ? token : undefined });
    saveAdmin(admin);
    return { repo, token };
  }

  async function gh(repo, token, path, opts = {}) {
    let res;
    try {
      res = await fetch(`https://api.github.com/repos/${repo}${path}`, {
        method: opts.method || "GET",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "X-GitHub-Api-Version": "2022-11-28",
          ...(opts.body ? { "Content-Type": "application/json" } : {}),
        },
        body: opts.body ? JSON.stringify(opts.body) : undefined,
      });
    } catch (e) {
      throw new Error("GitHub に接続できませんでした。Claude の Artifacts 版ではこの設定は使えないので、GitHub Pages 版のアプリで設定してください。");
    }
    if (res.status === 401) throw new Error("トークンが正しくないか、有効期限が切れています。");
    if (res.status === 403) throw new Error("トークンの権限が足りません（Variables と Actions の「読み取りと書き込み」が必要です）。");
    if (res.status === 404 && !opts.allow404) throw new Error("リポジトリが見つからないか、トークンがこのリポジトリを使えません。");
    if (!res.ok && res.status !== 404) throw new Error(`GitHub がエラーを返しました（${res.status}）。`);
    return res;
  }

  $("nLoad").onclick = async () => {
    let f;
    try { f = readForm(); } catch (e) { nStatus(e.message, "err"); return; }
    nBusy(true); nStatus("読み込み中…");
    try {
      const res = await gh(f.repo, f.token, `/actions/variables/${NOTIFY_VAR}`, { allow404: true });
      if (res.status === 404) {
        nStatus("まだ設定されていません（19:45 に送られます）。時刻を選んで保存してください。", "ok");
      } else {
        // 値は "HH:MM@保存ごとの印" の形。時刻の部分だけを使う
        const v = String((await res.json()).value || "").split("@")[0].trim();
        if (v.toLowerCase() === "off") { $("nOn").checked = false; nStatus("現在：通知オフ", "ok"); }
        else { $("nOn").checked = true; $("nTime").value = v; nStatus(`現在：毎日 ${v} に通知`, "ok"); }
      }
      admin.time = $("nTime").value; admin.on = $("nOn").checked; saveAdmin(admin);
    } catch (e) { nStatus(e.message, "err"); }
    nBusy(false);
  };

  $("notifyForm").onsubmit = async (ev) => {
    ev.preventDefault();
    let f;
    try { f = readForm(); } catch (e) { nStatus(e.message, "err"); return; }
    const time = $("nTime").value;
    const on = $("nOn").checked;
    if (on && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) { nStatus("時刻を選んでください。", "err"); return; }
    // 保存のたびに印を付け替える。印が変わると、同じ日でも新しい時刻にもう一度送られる
    const value = on ? `${time}@${Date.now().toString(36)}` : "off";
    nBusy(true); nStatus("保存中…");
    try {
      const body = { name: NOTIFY_VAR, value };
      const res = await gh(f.repo, f.token, `/actions/variables/${NOTIFY_VAR}`, { method: "PATCH", body, allow404: true });
      if (res.status === 404) await gh(f.repo, f.token, "/actions/variables", { method: "POST", body });
      admin.time = time; admin.on = on; saveAdmin(admin);
      nStatus(on ? `保存しました。${whenNext(time)}` : "保存しました。通知はオフです。", "ok");
    } catch (e) { nStatus(e.message, "err"); }
    nBusy(false);
  };

  // 保存した時刻に今日もう一度届くか、明日からかを説明する（判定は tools/notify-due.mjs と同じ：設定時刻から2時間以内）
  function whenNext(time) {
    const jst = new Date(Date.now() + 9 * 3600e3);
    const nowMin = jst.getUTCHours() * 60 + jst.getUTCMinutes();
    const [h, m] = time.split(":").map(Number);
    const late = nowMin - (h * 60 + m);
    if (late < 0) return `今日の ${time} ごろに届きます（以後も毎日 ${time} ごろ）。`;
    if (late < 120) return `${time} を過ぎているので、5分ほどで届きます（以後は毎日 ${time} ごろ）。`;
    return `今日の ${time} は過ぎているので、明日から毎日 ${time} ごろに届きます。`;
  }

  $("nTest").onclick = async () => {
    let f;
    try { f = readForm(); } catch (e) { nStatus(e.message, "err"); return; }
    nBusy(true); nStatus("送信を依頼中…");
    try {
      await gh(f.repo, f.token, `/actions/workflows/${NOTIFY_WORKFLOW}/dispatches`, {
        method: "POST", body: { ref: "main", inputs: { mode: "today" } },
      });
      nStatus("送信を依頼しました。1分ほどで Discord に届きます。", "ok");
    } catch (e) { nStatus(e.message, "err"); }
    nBusy(false);
  };

  // ---------- その他 ----------
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function goHome() {
    cancelAll();
    saveStore();
    clearHash();
    show("home");
  }
  function clearHash() {
    try { history.replaceState(null, "", location.pathname + location.search); }
    catch (e) { location.hash = "home"; }
  }

  // ---------- リンクからの起動（Discord の通知・メニューから開く） ----------
  //   #<シーンID>   … そのシーンの練習を開く（例：#hotel-checkout）
  //   #today        … 自分の記録から選んだ「今日のおすすめ」を開く
  //   #cat-<分野ID> … ホームでその分野のタブを開く（例：#cat-hotel）
  //   なし / #home  … ホーム
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h === "today") { startLesson(recommendScene()); return; }
    if (h === "phrases") { if (current !== "phrases") { cancelAll(); show("phrases"); } return; }
    if (h === "mic-check") { if (current !== "mic") { cancelAll(); show("mic"); } return; }
    const sc = SCENES.find((s) => s.id === h);
    if (sc) {
      if (current === "home" || !scene || scene.id !== sc.id) { cancelAll(); startLesson(sc); }
      return;
    }
    const cat = CATEGORIES.find((c) => "cat-" + c.id === h);
    if (cat) { catId = cat.id; store.cat = catId; saveStore(); }
    if (current !== "home" || cat) { cancelAll(); show("home"); }
    if (cat) $("catTabs").scrollIntoView({ block: "start" });
  }
  window.addEventListener("hashchange", route);

  $("backBtn").onclick = goHome;
  $("homeBtn").onclick = goHome;
  $("retryBtn").onclick = () => startLesson(scene);
  $("todayBtn").onclick = () => startLesson(recommendScene());

  show("home");
  route();

  // テスト用に採点関数を公開
  window.__shadowing = { compare };
})();
