// 毎日5分の接客シャドーイング（試作品）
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
      if (s && s.days) return Object.assign({ scenes: {} }, s);
    } catch (e) { /* 破損時は初期化 */ }
    return { days: {}, scenes: {} };
  }
  function saveStore() { localStorage.setItem(STORE_KEY, JSON.stringify(store)); }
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

  // ---------- 画面切り替え ----------
  const views = { home: $("homeView"), lesson: $("lessonView"), done: $("doneView") };
  let current = "home";
  function show(name) {
    current = name;
    Object.entries(views).forEach(([k, el]) => (el.hidden = k !== name));
    $("backBtn").hidden = name === "home";
    $("headerTimer").hidden = name !== "lesson";
    if (name === "home") renderHome();
    window.scrollTo(0, 0);
  }

  // ---------- ホーム ----------
  function renderHome() {
    const t = todaySec();
    $("todayMin").textContent = fmt(Math.min(t, 5999));
    $("ringFg").style.strokeDashoffset = 326.7 * (1 - Math.min(t / GOAL_SEC, 1));
    $("todayMsg").textContent =
      t >= GOAL_SEC ? "今日の目標達成！この調子で明日も続けよう。"
      : t > 0 ? `あと ${fmt(GOAL_SEC - t)} で今日の目標達成です。`
      : "まずは1シーン、5分だけやってみよう。";
    $("streak").textContent = streakDays();

    const row = $("weekRow");
    row.innerHTML = "";
    const wd = ["日", "月", "火", "水", "木", "金", "土"];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const s = store.days[dayKey(d)] || 0;
      const cls = s >= GOAL_SEC ? "full" : s > 0 ? "part" : "";
      row.insertAdjacentHTML("beforeend",
        `<div class="day">${wd[d.getDay()]}<div class="dot ${cls} ${i === 0 ? "today" : ""}">${s >= GOAL_SEC ? "✓" : ""}</div></div>`);
    }

    const list = $("sceneList");
    list.innerHTML = "";
    SCENES.forEach((sc) => {
      const info = store.scenes[sc.id];
      const sub = info ? `前回 ${info.last} ／ 平均 ${info.avg}点` : "未学習";
      const li = document.createElement("li");
      li.innerHTML = `<button><span class="scene-icon">${sc.icon}</span>
        <span class="scene-meta"><b>${sc.title}</b><small>${sc.lines.length}文 ・ ${sub}</small></span>
        <span class="badge">${sc.level}</span></button>`;
      li.querySelector("button").onclick = () => startLesson(sc);
      list.appendChild(li);
    });
  }
  // おすすめ：未学習 → 最後に学習した日が古い順
  function recommendScene() {
    return [...SCENES].sort((a, b) => {
      const la = store.scenes[a.id]?.last || "", lb = store.scenes[b.id]?.last || "";
      return la < lb ? -1 : la > lb ? 1 : 0;
    })[0];
  }

  // ---------- 音声合成 ----------
  const synth = window.speechSynthesis;
  let voices = [];
  function loadVoices() { voices = synth ? synth.getVoices().filter((v) => /^en[-_]/i.test(v.lang)) : []; }
  if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }
  function voiceFor(role) {
    if (!voices.length) return null;
    const us = voices.filter((v) => /en[-_]US/i.test(v.lang));
    const pool = us.length ? us : voices;
    // 店員とお客様で声を変える（可能なら）
    return role === "guest" && pool.length > 1 ? pool[1] : pool[0];
  }
  function speak(line, { onWord, onEnd } = {}) {
    if (!synth) { onEnd && onEnd(); return; }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(line.en);
    u.lang = "en-US";
    u.rate = parseFloat($("rateSel").value);
    const v = voiceFor(line.role);
    if (v) u.voice = v;
    u.onboundary = (e) => { if (e.name === "word" && onWord) onWord(e.charIndex); };
    let ended = false;
    const finish = () => { if (!ended) { ended = true; onWord && onWord(-1); onEnd && onEnd(); } };
    u.onend = finish;
    u.onerror = finish;
    synth.speak(u);
  }

  // ---------- 音声認識 ----------
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  function startRecognition({ continuous, onText, onDone }) {
    if (!SR) return false;
    rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = continuous;
    let finalText = "";
    let interim = "";
    rec.onresult = (e) => {
      interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript + " ";
        else interim += e.results[i][0].transcript;
      }
      onText && onText((finalText + interim).trim());
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setStatus("マイクが使用できません。自己評価で記録してください。");
        $("selfBox").hidden = false;
      }
    };
    rec.onend = () => { rec = null; onDone && onDone((finalText + interim).trim()); };
    try { rec.start(); } catch (e) { return false; }
    return true;
  }
  function stopRecognition() { if (rec) { try { rec.stop(); } catch (e) { /* noop */ } } }

  // ---------- 採点 ----------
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
  function normWords(text) {
    return text.toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/(\d),(\d)/g, "$1$2")
      .replace(/\d+/g, (m) => numToWords(parseInt(m, 10)))
      .replace(/-/g, " ")
      .replace(/[^a-z' ]/g, " ")
      .split(/\s+/).filter(Boolean)
      .map((w) => w.replace(/^'+|'+$/g, ""))
      .filter((w) => w && w !== "and"); // "eight hundred and fifty" 等の揺れ対策
  }
  // LCS でお手本のどの単語が言えたかを判定
  function compare(refText, saidText) {
    const refTokens = refText.split(/\s+/);
    const refNorm = refTokens.map((t) => normWords(t));
    const ref = [], owner = [];
    refNorm.forEach((ws, ti) => ws.forEach((w) => { ref.push(w); owner.push(ti); }));
    const said = normWords(saidText);
    const n = ref.length, m = said.length;
    const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        dp[i][j] = ref[i] === said[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const hit = new Array(n).fill(false);
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (ref[i] === said[j]) { hit[i] = true; i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
      else j++;
    }
    // 元の表記（トークン）単位で OK/NG を決める
    const tokenOk = refTokens.map((_, ti) => {
      const idx = owner.map((o, k) => (o === ti ? k : -1)).filter((k) => k >= 0);
      return idx.length === 0 || idx.every((k) => hit[k]);
    });
    const score = n ? Math.round((hit.filter(Boolean).length / n) * 100) : 0;
    return { score, refTokens, tokenOk };
  }

  // ---------- レッスン ----------
  let scene = null, idx = 0, results = {}, sessionSec = 0, busy = false;

  function startLesson(sc) {
    scene = sc; idx = 0; results = {}; sessionSec = 0;
    show("lesson");
    $("sceneTitle").textContent = `${sc.icon} ${sc.title}`;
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
    const en = $("lineEn");
    let pos = 0;
    en.innerHTML = line.en.split(" ").map((w) => {
      const s = `<span class="w" data-i="${pos}">${escapeHtml(w)}</span>`;
      pos += w.length + 1;
      return s;
    }).join(" ");
    $("lineJa").textContent = line.ja;
    applyTextMode(false);
    $("resultBox").hidden = true;
    $("selfBox").hidden = true;
    document.querySelectorAll(".self-btns button").forEach((b) => b.classList.remove("chosen"));
    setStatus("");
    $("prevBtn").disabled = idx === 0;
    $("nextBtn").textContent = idx === scene.lines.length - 1 ? "終了 ✓" : "次へ ▶";
    if (results[idx] != null) showStoredResult();
  }
  function applyTextMode(practiced) {
    const mode = $("textSel").value;
    const hide = mode === "hide" || (mode === "after" && !practiced);
    $("lineEn").classList.toggle("masked", hide);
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
  function setBusy(on, activeBtn) {
    busy = on;
    ["listenBtn", "shadowBtn", "repeatBtn"].forEach((id) => {
      $(id).classList.toggle("active", on && id === activeBtn);
      $(id).disabled = on && id !== activeBtn;
    });
  }
  function cancelAll() {
    if (synth) synth.cancel();
    stopRecognition();
    clearTimeout(cancelAll.t);
    setBusy(false);
    highlight(-1);
  }

  // 1) 聞く
  $("listenBtn").onclick = () => {
    if (busy) { cancelAll(); setStatus(""); return; }
    const line = scene.lines[idx];
    setBusy(true, "listenBtn");
    setStatus("再生中…");
    speak(line, { onWord: highlight, onEnd: () => { setBusy(false); setStatus(""); } });
  };

  // 2) シャドーイング：音声と同時に録音
  $("shadowBtn").onclick = () => {
    if (busy) { cancelAll(); setStatus(""); return; }
    const line = scene.lines[idx];
    setBusy(true, "shadowBtn");
    $("resultBox").hidden = true;
    let heardText = "";
    const ok = startRecognition({
      continuous: true,
      onText: (t) => { heardText = t; },
      onDone: (t) => finishAttempt(t || heardText),
    });
    setStatus(ok ? "音声に続いて声に出そう！" : "音声に続いて声に出そう（録音なし）", ok);
    speak(line, {
      onWord: highlight,
      onEnd: () => {
        // 読み終わり後、少し余裕をもって録音を止める
        cancelAll.t = setTimeout(() => {
          if (ok) stopRecognition(); else finishAttempt(null);
        }, 1500);
      },
    });
  };

  // 3) リピート：音声のあとに1文まるごと言う
  $("repeatBtn").onclick = () => {
    if (busy) { cancelAll(); setStatus(""); return; }
    const line = scene.lines[idx];
    setBusy(true, "repeatBtn");
    $("resultBox").hidden = true;
    setStatus("まずはお手本を聞こう…");
    speak(line, {
      onWord: highlight,
      onEnd: () => {
        const ok = startRecognition({ continuous: false, onDone: (t) => finishAttempt(t) });
        if (!ok) { finishAttempt(null); return; }
        setStatus("どうぞ、言ってみよう！", true);
        const limit = 4000 + line.en.split(" ").length * 600;
        cancelAll.t = setTimeout(stopRecognition, limit);
      },
    });
  };

  function finishAttempt(text) {
    clearTimeout(cancelAll.t);
    setBusy(false);
    highlight(-1);
    applyTextMode(true);
    if (text === null || !SR) {
      setStatus("");
      $("selfBox").hidden = false;
      return;
    }
    if (!text) {
      setStatus("声が聞き取れませんでした。もう一度やってみよう。");
      return;
    }
    setStatus("");
    const r = compare(scene.lines[idx].en, text);
    results[idx] = Math.max(results[idx] || 0, r.score);
    renderResult(r, text);
  }
  function renderResult(r, text) {
    $("resultBox").hidden = false;
    $("scoreVal").textContent = r.score;
    $("scoreMsg").textContent =
      r.score >= 90 ? "すばらしい！" : r.score >= 70 ? "いい感じ！" : r.score >= 40 ? "もう少し！" : "もう一度聞いてみよう";
    $("heard").textContent = text;
    $("diff").innerHTML = r.refTokens
      .map((t, i) => `<span class="${r.tokenOk[i] ? "ok" : "ng"}">${escapeHtml(t)}</span>`).join(" ");
  }
  function showStoredResult() {
    applyTextMode(true);
    setStatus(`この文のベスト：${results[idx]}点`);
  }

  document.querySelectorAll(".self-btns button").forEach((b) => {
    b.onclick = () => {
      results[idx] = Math.max(results[idx] || 0, +b.dataset.self);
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
    if (avg != null) {
      store.scenes[scene.id] = { last: dayKey(), avg };
      saveStore();
    }
    show("done");
    $("doneScene").textContent = `${scene.icon} ${scene.title}（${scores.length}/${scene.lines.length}文を練習）`;
    $("doneAvg").textContent = avg ?? "--";
    $("doneTime").textContent = fmt(sessionSec);
    $("doneToday").textContent = fmt(todaySec());
    const left = GOAL_SEC - todaySec();
    $("doneMsg").textContent = left <= 0
      ? "今日の5分を達成しました！🔥 連続 " + streakDays() + " 日"
      : `今日の目標まであと ${fmt(left)}。もう1シーンやってみる？`;

    const weak = $("weakList");
    weak.innerHTML = "";
    const weakLines = scene.lines
      .map((l, i) => ({ l, s: results[i] }))
      .filter((x) => x.s == null || x.s < 70);
    if (!weakLines.length) weak.innerHTML = "<li><div>苦手なフレーズはありません 👏</div></li>";
    weakLines.forEach(({ l, s }) => {
      const li = document.createElement("li");
      li.innerHTML = `<div>${escapeHtml(l.en)}<small>${escapeHtml(l.ja)} ／ ${s == null ? "未練習" : s + "点"}</small></div><button aria-label="再生">🔊</button>`;
      li.querySelector("button").onclick = () => speak(l);
      weak.appendChild(li);
    });
  }

  // ---------- 学習時間の計測（レッスン画面を開いている間） ----------
  setInterval(() => {
    if (current !== "lesson" || document.visibilityState !== "visible") return;
    sessionSec++;
    const k = dayKey();
    store.days[k] = (store.days[k] || 0) + 1;
    if (sessionSec % 5 === 0) saveStore();
    $("headerTimer").textContent = fmt(sessionSec);
    if (store.days[k] === GOAL_SEC) setStatus("🎉 今日の5分を達成！");
  }, 1000);
  window.addEventListener("pagehide", saveStore);

  // ---------- その他 ----------
  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  $("backBtn").onclick = () => { cancelAll(); saveStore(); show("home"); };
  $("homeBtn").onclick = () => show("home");
  $("retryBtn").onclick = () => startLesson(scene);
  $("todayBtn").onclick = () => startLesson(recommendScene());

  if (!synth) alert("このブラウザは音声合成に対応していません。Chrome / Edge / Safari でお試しください。");
  show("home");

  // テスト用に採点関数を公開
  window.__shadowing = { compare };
})();
