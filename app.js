"use strict";
/* 中国語クイズ (GitHub Pages / localStorage 版) */
var INTERVALS = [1, 3, 7, 14, 30];
var LS_KEY = "chinese-quiz-v1";
var seed = window.QUIZ_SEED || { items: [], mistakes: [] };

function clone(o) { return JSON.parse(JSON.stringify(o)); }
function todayStr(d) {
  d = d || new Date();
  var m = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + m + "-" + day;
}
function addDays(dateStr, n) {
  var d = new Date(dateStr + "T00:00:00"); d.setDate(d.getDate() + n); return todayStr(d);
}
function loadState() {
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (raw) { var s = JSON.parse(raw); if (s && Array.isArray(s.items)) return s; }
  } catch (e) { /* file:// 等で使えない場合はシードで動かす */ }
  return { items: clone(seed.items), mistakes: clone(seed.mistakes || []) };
}
var state = loadState();
function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {} }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
  return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) {
  var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
var app = document.getElementById("app");
/* 重要レイアウトはapp.js側でも保証する（style.cssが古い/キャッシュでも崩れないように） */
(function () {
  var css = [
    ".quiz-screen{padding-bottom:24px}",
    ".quiz-screen .card{padding:14px 16px}",
    ".quiz-screen .prompt{font-size:23px;margin:8px 0 4px}",
    ".quiz-screen .prompt-sub{margin-bottom:10px}",
    ".quiz-screen .choices{gap:8px;margin-top:6px}",
    ".quiz-screen .choices button{font-size:17px;padding:11px 10px;line-height:1.35}",
    ".quiz-screen input[type=text]{padding:11px;margin-bottom:0}",
    ".quiz-actions{display:flex;width:100%;justify-content:center;gap:10px;margin-top:14px}",
    ".quiz-actions button{flex:1 1 0;min-width:0;text-align:center;font-size:16px;padding:13px 8px}",
    ".quiz-actions .primary{background:var(--pink,#f7c8d8)}",
    ".result .zh{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}",
    ".tone-toggle{font-size:11px!important;line-height:1.4;padding:4px 10px!important;background:#fff;color:var(--muted,#a07d8c);border:1px solid var(--line,#f3dbe4);vertical-align:middle;flex:0 0 auto}",
    ".tone-toggle.on{background:var(--pink,#f7c8d8);color:var(--ink,#5b4350);border-color:var(--accent,#e58cae)}",
    ".quiz-screen.answered .prompt{font-size:20px;margin:4px 0 2px}",
    ".quiz-screen.answered .prompt-sub{display:none}",
    ".quiz-screen.answered .choices{gap:6px}",
    ".quiz-screen.answered .choices button{font-size:15px;padding:7px 10px}",
    ".quiz-screen.answered .result{margin-top:8px}",
    ".quiz-screen.answered .result .mark{font-size:16px;margin-bottom:4px}",
    ".quiz-screen.answered .result .zh{font-size:26px}",
    ".quiz-screen.answered .result .py{margin:2px 0}",
    ".review-list{height:calc(100dvh - 235px);min-height:320px;overflow-y:auto}"
  ].join("\n");
  var el = document.createElement("style");
  el.id = "quiz-critical-style";
  el.textContent = css;
  document.head.appendChild(el);
})();



/* ホーム画面のことわざ（日替わり） */
var PROVERBS = [
  ["活到老，学到老", "huó dào lǎo, xué dào lǎo", "生きている限り、学び続ける"],
  ["千里之行，始于足下", "qiān lǐ zhī xíng, shǐ yú zú xià", "千里の道も一歩から"],
  ["有志者事竟成", "yǒu zhì zhě shì jìng chéng", "意志あるところに道は開ける"],
  ["熟能生巧", "shú néng shēng qiǎo", "習熟すれば巧みになる"],
  ["一分耕耘，一分收获", "yì fēn gēngyún, yì fēn shōuhuò", "努力した分だけ実りがある"],
  ["积少成多", "jī shǎo chéng duō", "塵も積もれば山となる"],
  ["水滴石穿", "shuǐ dī shí chuān", "水滴も石を穿つ"],
  ["只要功夫深，铁杵磨成针", "zhǐyào gōngfu shēn, tiě chǔ mó chéng zhēn", "努力を重ねれば鉄の棒も針になる"],
  ["失败是成功之母", "shībài shì chénggōng zhī mǔ", "失敗は成功のもと"],
  ["百折不挠", "bǎi zhé bù náo", "何度挫けても屈しない"],
  ["自强不息", "zì qiáng bù xī", "自ら努めてやまない"],
  ["学而时习之，不亦说乎", "xué ér shí xí zhī, bú yì yuè hū", "学んで時に習う、喜ばしいことではないか"],
  ["温故而知新", "wēn gù ér zhī xīn", "故きを温ねて新しきを知る"],
  ["三人行，必有我师", "sān rén xíng, bì yǒu wǒ shī", "三人行けば必ず我が師あり"],
  ["知之为知之，不知为不知", "zhī zhī wéi zhī zhī, bù zhī wéi bù zhī", "知っていることは知っている、知らないことは知らないとする"],
  ["言必信，行必果", "yán bì xìn, xíng bì guǒ", "言ったことは必ず守り、行いは必ず果たす"],
  ["一言既出，驷马难追", "yì yán jì chū, sì mǎ nán zhuī", "一度口にした言葉は取り返せない"],
  ["光阴似箭", "guāngyīn sì jiàn", "光陰矢のごとし"],
  ["一日之计在于晨", "yí rì zhī jì zài yú chén", "一日の計は朝にあり"],
  ["早起的鸟儿有虫吃", "zǎo qǐ de niǎor yǒu chóng chī", "早起きの鳥は虫を捕れる"],
  ["笑一笑，十年少", "xiào yí xiào, shí nián shào", "笑えば十年若返る"],
  ["心想事成", "xīn xiǎng shì chéng", "願いが叶いますように"],
  ["万事如意", "wàn shì rú yì", "万事思いのままに"],
  ["一帆风顺", "yì fān fēng shùn", "順風満帆"],
  ["马到成功", "mǎ dào chénggōng", "たちまち成功する"],
  ["步步高升", "bù bù gāo shēng", "一歩一歩高く昇る"],
  ["年年有余", "nián nián yǒu yú", "毎年ゆとりがありますように"],
  ["花好月圆", "huā hǎo yuè yuán", "花は美しく月は円い、円満なこと"],
  ["山清水秀", "shān qīng shuǐ xiù", "山は清らか水は美しい"],
  ["风调雨顺", "fēng tiáo yǔ shùn", "風も雨も順調で豊作である"],
  ["读万卷书，行万里路", "dú wàn juàn shū, xíng wàn lǐ lù", "万巻の書を読み、万里の道を行く"]
];
function dailyProverb() {
  var d = new Date();
  var days = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  var p = PROVERBS[((days % PROVERBS.length) + PROVERBS.length) % PROVERBS.length];
  return { chinese: p[0], pinyin: p[1], japanese: p[2], kind: "ことわざ" };
}

/* ---------- 出題ロジック ---------- */
function quizItems() { return state.items.filter(function (i) { return i.category !== "lesson"; }); }
function selectQuestions(mode) {
  var today = todayStr(), pool = quizItems();
  if (mode === "tone") pool = pool.filter(function (i) { return i.toneUnclear; });
  else if (mode === "mistakes") {
    var ids = {}; state.mistakes.filter(function (m) { return !m.resolved; })
      .forEach(function (m) { ids[m.itemId] = true; });
    pool = pool.filter(function (i) { return ids[i.id]; });
  } else if (mode === "due") {
    pool = pool.filter(function (i) { return (i.nextDueAt || today) <= today; });
    var unanswered = quizItems().some(function (i) { return i.correctCount + i.wrongCount === 0; });
    if (unanswered) pool = pool.filter(function (i) { return i.correctCount === 0; });
    pool.sort(function (a, b) { return (a.nextDueAt < b.nextDueAt ? -1 : 1); });
    return pool.slice(0, 10);
  }
  return shuffle(pool).slice(0, 10);
}
function charLen(s) { return s.replace(/[\s？?。…、，,.・「」『』（）()]/g, "").length; }
var TRAD = { "這": "这", "們": "们", "麼": "么", "國": "国", "語": "语", "學": "学", "習": "习", "時": "时", "間": "间", "還": "还", "沒": "没", "個": "个", "為": "为", "來": "来", "說": "说", "聽": "听", "讀": "读", "寫": "写", "謝": "谢", "請": "请", "讓": "让", "過": "过", "進": "进", "遠": "远", "運": "运", "達": "达", "選": "选", "邊": "边", "裡": "里", "後": "后", "開": "开", "關": "关", "門": "门", "問": "问", "題": "题", "點": "点", "電": "电", "話": "话", "認": "认", "識": "识", "買": "买", "賣": "卖", "錢": "钱", "長": "长", "樂": "乐", "愛": "爱", "歡": "欢", "應": "应", "該": "该", "現": "现", "實": "实", "發": "发", "變": "变", "顏": "颜", "髮": "发", "頭": "头", "臉": "脸" };
function normalize(s) {
  return String(s || "").split("").map(function (c) { return TRAD[c] || c; }).join("")
    .replace(/[\s？?。…、，,.・!！「」『』（）()]/g, "").toLowerCase();
}
function grade(input, item) { return normalize(input) !== "" && normalize(input) === normalize(item.chinese); }
function distractors(item) {
  var pool = quizItems().filter(function (i) {
    return i.id !== item.id && i.meaning !== item.meaning && normalize(i.chinese) !== normalize(item.chinese);
  });
  pool.forEach(function (i) {
    var score = Math.random() * 2;
    if (charLen(i.chinese) === charLen(item.chinese)) score += 3;
    item.chinese.split("").forEach(function (c) { if (i.chinese.indexOf(c) >= 0) score += 2; });
    var pa = item.pinyin.toLowerCase().replace(/[^a-z]/g, ""), pb = i.pinyin.toLowerCase().replace(/[^a-z]/g, "");
    if (pa.slice(0, 2) === pb.slice(0, 2)) score += 1;
    i._score = score;
  });
  return pool.sort(function (a, b) { return b._score - a._score; }).slice(0, 3);
}
/* 声調テスト用: ピンインの声調記号をずらした選択肢を作る */
var TONE_MAP = { "ā": ["á", "ǎ", "à"], "á": ["ā", "ǎ", "à"], "ǎ": ["ā", "á", "à"], "à": ["ā", "á", "ǎ"],
  "ē": ["é", "ě", "è"], "é": ["ē", "ě", "è"], "ě": ["ē", "é", "è"], "è": ["ē", "é", "ě"],
  "ī": ["í", "ǐ", "ì"], "í": ["ī", "ǐ", "ì"], "ǐ": ["ī", "í", "ì"], "ì": ["ī", "í", "ǐ"],
  "ō": ["ó", "ǒ", "ò"], "ó": ["ō", "ǒ", "ò"], "ǒ": ["ō", "ó", "ò"], "ò": ["ō", "ó", "ǒ"],
  "ū": ["ú", "ǔ", "ù"], "ú": ["ū", "ǔ", "ù"], "ǔ": ["ū", "ú", "ù"], "ù": ["ū", "ú", "ǔ"],
  "ǖ": ["ǘ", "ǚ", "ǜ"], "ǘ": ["ǖ", "ǚ", "ǜ"], "ǚ": ["ǖ", "ǘ", "ǜ"], "ǜ": ["ǖ", "ǘ", "ǚ"] };
function toneVariants(pinyin) {
  var out = [];
  for (var i = 0; i < pinyin.length && out.length < 3; i++) {
    var alts = TONE_MAP[pinyin[i].toLowerCase()];
    if (alts) alts.forEach(function (a) { out.push(pinyin.slice(0, i) + a + pinyin.slice(i + 1)); });
  }
  return out.slice(0, 3);
}
function recordAnswer(item, ok) {
  var today = todayStr();
  if (ok) {
    item.correctCount++;
    var interval = INTERVALS[Math.min(item.stage || 0, INTERVALS.length - 1)];
    item.stage = Math.min((item.stage || 0) + 1, INTERVALS.length);
    item.nextDueAt = addDays(today, interval);
    state.mistakes.forEach(function (m) { if (m.itemId === item.id) m.resolved = true; });
  } else {
    item.wrongCount++; item.stage = 0; item.nextDueAt = addDays(today, 1);
    state.mistakes.push({ id: Date.now(), itemId: item.id, resolved: false, createdAt: new Date().toISOString() });
  }
  save();
}

/* ---------- 画面 ---------- */
function footer(buttons) {
  return '<div class="footer-bar"><div class="inner">' + buttons + "</div></div>";
}
function renderHome() {
  app.className = "";
  var q = quizItems(), lesson = state.items.length - q.length;
  var attempts = q.reduce(function (s, i) { return s + i.correctCount + i.wrongCount; }, 0);
  var correct = q.reduce(function (s, i) { return s + i.correctCount; }, 0);
  var acc = attempts ? Math.round(correct / attempts * 100) : 0;
  var answeredItems = q.filter(function (i) { return i.correctCount + i.wrongCount > 0; }).length;
  var answeredPct = q.length ? Math.round(answeredItems / q.length * 100) : 0;
  var tone = q.filter(function (i) { return i.toneUnclear; }).length;
  var s = dailyProverb();
  app.innerHTML =
    "<h1>中国語クイズ</h1>" +
    (s ? "<div class='card sentence'><div class='tag'>" + esc(s.kind || "今日の一文") + "</div>" +
      "<div class='zh'>" + esc(s.chinese) + "</div><div class='py'>" + esc(s.pinyin) + "</div>" +
      "<div class='ja'>" + esc(s.japanese) + "</div></div>" : "") +
    "<div class='card'><div class='stats'>" +
      "<div><b>" + answeredItems + "</b>回答数</div>" +
      "<div><b>" + q.length + "</b>登録数</div>" +
      "<div><b>" + acc + "%</b>正解率</div></div></div>" +
    "<button class='btn-main' id='start-due'>クイズ開始（10問）</button>" +
    "<div class='btn-row'><button id='start-mistakes'>間違い復習</button><button id='start-tone'>声調テスト</button></div>" +
    "<div class='btn-row'><button id='go-list'>単語一覧</button><button id='go-lesson'>レッスン用フレーズ（" + lesson + "）</button></div>" +
    "<div class='btn-row'><button id='go-tone-list'>声調あやふや一覧</button><button id='go-data'>データ管理</button></div>";
  document.getElementById("start-due").onclick = function () { startQuiz("due"); };
  document.getElementById("start-mistakes").onclick = function () { startQuiz("mistakes"); };
  document.getElementById("start-tone").onclick = function () { startQuiz("tone"); };
  document.getElementById("go-list").onclick = function () { renderList("quiz"); };
  document.getElementById("go-lesson").onclick = function () { renderList("lesson"); };
  document.getElementById("go-tone-list").onclick = function () { renderList("tone"); };
  document.getElementById("go-data").onclick = renderData;
  window.scrollTo(0, 0);
}

var session = null;
function startQuiz(mode) {
  var qs = selectQuestions(mode);
  if (!qs.length) {
    app.innerHTML = "<h1>中国語クイズ</h1><div class='card'><p class='note'>今出せる問題がありません。" +
      (mode === "due" ? "期限が来ている問題がないか、未回答の問題をすべて終えた状態です。" : "") + "</p></div>" +
      (mode === "due" ? "<button class='btn-main' id='start-all'>全範囲から10問</button>" : "") +
      footer("<button class='primary' id='home'>ホームへ</button>");
    document.getElementById("home").onclick = renderHome;
    var a = document.getElementById("start-all");
    if (a) a.onclick = function () { startQuiz("all"); };
    return;
  }
  session = { mode: mode, questions: qs, index: 0, results: [] };
  renderQuestion();
}
function renderQuestion() {
  app.className = "quiz-screen";
  var item = session.questions[session.index], total = session.questions.length;
  var isTone = session.mode === "tone";
  var isChoice = isTone || charLen(item.chinese) >= 4;
  var html = "<div class='qcount'>" + (session.index + 1) + " / " + total + "</div>" +
    "<div class='progress'><i style='width:" + (session.index / total * 100) + "%'></i></div>" +
    "<div class='card'>";
  if (isTone) {
    html += "<div class='prompt'>" + esc(item.chinese) + "</div><div class='prompt-sub'>" +
      esc(item.meaning) + " — 正しい声調は？</div><div class='choices' id='choices'>";
    shuffle([item.pinyin].concat(toneVariants(item.pinyin))).forEach(function (c) {
      html += "<button data-choice='" + esc(c) + "'>" + esc(c) + "</button>";
    });
    html += "</div>";
  } else if (isChoice) {
    html += "<div class='prompt'>" + esc(item.meaning) + "</div><div class='prompt-sub'>中国語で言うと？</div>" +
      "<div class='choices' id='choices'>";
    shuffle([item].concat(distractors(item))).forEach(function (c) {
      html += "<button data-choice-id='" + c.id + "'>" + esc(c.chinese) + "</button>";
    });
    html += "</div>";
  } else {
    html += "<div class='prompt'>" + esc(item.meaning) + "</div><div class='prompt-sub'>中国語で入力してください</div>" +
      "<input type='text' id='answer' autocomplete='off' autocapitalize='off' placeholder='中国語を入力'>";
  }
  html += "<div id='feedback'></div>" +
    "<div class='quiz-actions' id='quiz-actions'><button id='quit'>ホームへ戻る</button>" +
    (isChoice ? "" : "<button class='primary' id='check'>わからない</button>") + "</div></div>";
  app.innerHTML = html;
  window.scrollTo(0, 0);
  document.getElementById("quit").onclick = renderHome;
  var answered = false;
  function answer(ok, chosenBtn) {
    if (answered) return; answered = true;
    app.classList.add("answered");
    var inp = document.getElementById("answer");
    if (inp) {
      inp.style.display = "none";
      var ps = document.querySelector(".prompt-sub");
      if (ps) ps.style.display = "none";
    }
    recordAnswer(item, ok);
    session.results.push({ item: item, ok: ok });
    if (chosenBtn) {
      document.querySelectorAll("#choices button").forEach(function (b) {
        var isCorrect = isTone ? b.dataset.choice === item.pinyin : b.dataset.choiceId == item.id;
        if (isCorrect) b.classList.add("correct");
        else if (b === chosenBtn) b.classList.add("wrong");
        b.disabled = true;
      });
    }
    document.getElementById("feedback").innerHTML =
      "<div class='result'><div class='mark " + (ok ? "ok" : "ng") + "'>" + (ok ? "正解" : "不正解") + "</div>" +
      "<div class='zh'>" + esc(item.chinese) + "<button id='tone-toggle' class='tone-toggle" + (item.toneUnclear ? " on" : "") + "' aria-pressed='" + (item.toneUnclear ? "true" : "false") + "'>声調あやふや</button></div>" +
      "<div class='py'>" + esc(item.pinyin) + "</div><div class='ja'>" + esc(item.meaning) + "</div>" +
      (item.exampleZh ? "<div class='ex'>" + esc(item.exampleZh) + "<br>" + esc(item.exampleJa) + "</div>" : "") +
      (item.note ? "<div class='ex'>" + esc(item.note) + "</div>" : "") + "</div>";
    document.getElementById("quiz-actions").innerHTML =
      "<button id='quit-after'>ホームへ戻る</button>" +
      "<button class='primary' id='next'>" + (session.index + 1 < total ? "次の問題へ" : "結果を見る") + "</button>";
    document.getElementById("quit-after").onclick = renderHome;
    document.getElementById("tone-toggle").onclick = function () {
      item.toneUnclear = item.toneUnclear ? 0 : 1; save();
      this.classList.toggle("on", !!item.toneUnclear);
      this.setAttribute("aria-pressed", item.toneUnclear ? "true" : "false");
    };
    document.getElementById("next").onclick = function () {
      session.index++;
      if (session.index < total) renderQuestion(); else renderResult();
    };
    document.getElementById("next").focus();
  }
  if (isChoice) {
    document.querySelectorAll("#choices button").forEach(function (b) {
      b.onclick = function () {
        answer(isTone ? b.dataset.choice === item.pinyin : b.dataset.choiceId == item.id, b);
      };
    });
  } else {
    var input = document.getElementById("answer");
    var checkBtn = document.getElementById("check");
    input.focus();
    var updateCheckLabel = function () {
      checkBtn.textContent = input.value.trim() ? "答える" : "わからない";
    };
    input.addEventListener("input", updateCheckLabel);
    updateCheckLabel();
    var submit = function () { answer(grade(input.value, item)); input.disabled = true; };
    checkBtn.onclick = submit;
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") submit(); });
  }
}
function renderResult() {
  app.className = "";
  var okCount = session.results.filter(function (r) { return r.ok; }).length;
  var html = "<h1>おつかれさまでした</h1><div class='sub'>" + session.results.length + "問中 " + okCount + "問正解</div>" +
    "<div class='card review-list'>";
  var wrong = session.results.filter(function (r) { return !r.ok; });
  if (!wrong.length) html += "<p class='note' style='text-align:center'>全問正解です</p>";
  wrong.forEach(function (r) {
    html += "<div class='list-item'><span>×</span><div class='main'>" +
      "<div class='zh'>" + esc(r.item.chinese) + "</div><div class='meta'>" + esc(r.item.pinyin) + " ／ " +
      esc(r.item.meaning) + "</div></div>" + "</div>";
  });
  html += "</div>" + footer("<button class='primary' id='home'>ホームへ戻る</button>");
  app.innerHTML = html;
  document.getElementById("home").onclick = renderHome;
  window.scrollTo(0, 0);
}

/* ---------- 一覧・編集 ---------- */
function renderList(kind) {
  app.className = "";
  var title = kind === "lesson" ? "レッスン用フレーズ" : kind === "tone" ? "声調あやふや一覧" : "単語一覧";
  app.innerHTML = "<h1>" + title + "</h1><div class='sub' id='count'></div>" +
    "<input type='text' class='search' id='q' placeholder='中国語・ピンイン・意味で検索'>" +
    (kind === "quiz" ? "<div class='filters'><select id='type'><option value='all'>すべての種類</option>" +
      "<option value='word'>単語</option><option value='phrase'>フレーズ</option><option value='grammar'>文型</option></select></div>" : "") +
    "<div class='card' id='list'></div>" +
    footer("<button id='home'>ホームへ</button><button class='primary' id='add'>＋ 追加</button>");
  document.getElementById("home").onclick = renderHome;
  document.getElementById("add").onclick = function () { renderEdit(null, kind); };
  function draw() {
    var q = document.getElementById("q").value.trim().toLowerCase();
    var type = kind === "quiz" ? document.getElementById("type").value : "all";
    var items = state.items.filter(function (i) {
      if (kind === "lesson" && i.category !== "lesson") return false;
      if (kind === "tone" && (!i.toneUnclear || i.category === "lesson")) return false;
      if (kind === "quiz" && i.category === "lesson") return false;
      if (type !== "all" && i.type !== type) return false;
      if (q && (i.chinese + i.pinyin + i.meaning + (i.note || "")).toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) { return a.id - b.id; });
    document.getElementById("count").textContent = items.length + "件";
    document.getElementById("list").innerHTML = items.map(function (i) {
      return "<div class='list-item'><div class='main'><div class='zh'>" + esc(i.chinese) + "</div>" +
        "<div class='meta'>" + esc(i.pinyin) + " ／ " + esc(i.meaning) + "</div></div>" +
        (i.category !== "lesson" ? "<button class='tag" + (i.toneUnclear ? " on" : "") + "' data-tone='" + i.id + "'>声調</button>" : "") +
        "<button class='icon-btn' data-edit='" + i.id + "'>編集</button></div>";
    }).join("") || "<p class='note'>該当するものがありません。</p>";
    document.querySelectorAll("[data-edit]").forEach(function (b) {
      b.onclick = function () {
        renderEdit(state.items.find(function (x) { return x.id == b.dataset.edit; }), kind);
      };
    });
    document.querySelectorAll("[data-tone]").forEach(function (b) {
      b.onclick = function () {
        var it = state.items.find(function (x) { return x.id == b.dataset.tone; });
        it.toneUnclear = it.toneUnclear ? 0 : 1; save(); draw();
      };
    });
  }
  document.getElementById("q").addEventListener("input", draw);
  if (kind === "quiz") document.getElementById("type").addEventListener("change", draw);
  draw();
  window.scrollTo(0, 0);
}
function renderEdit(item, backKind) {
  app.className = "";
  var isNew = !item;
  item = item || { chinese: "", pinyin: "", meaning: "", type: "word",
    category: backKind === "lesson" ? "lesson" : "quiz", note: "", exampleZh: "", exampleJa: "" };
  app.innerHTML = "<h1>" + (isNew ? "追加" : "編集") + "</h1><div class='card'>" +
    "<label>中国語</label><input type='text' id='f-chinese' value='" + esc(item.chinese) + "'>" +
    "<label>ピンイン</label><input type='text' id='f-pinyin' value='" + esc(item.pinyin) + "'>" +
    "<label>日本語の意味</label><input type='text' id='f-meaning' value='" + esc(item.meaning) + "'>" +
    "<label>種類</label><select id='f-type'>" +
      ["word", "phrase", "grammar"].map(function (t) {
        return "<option value='" + t + "'" + (item.type === t ? " selected" : "") + ">" +
          ({ word: "単語", phrase: "フレーズ", grammar: "文型" })[t] + "</option>"; }).join("") + "</select>" +
    "<label>区分</label><select id='f-category'>" +
      "<option value='quiz'" + (item.category !== "lesson" ? " selected" : "") + ">クイズ</option>" +
      "<option value='lesson'" + (item.category === "lesson" ? " selected" : "") + ">レッスン用フレーズ</option></select>" +
    "<label>メモ（レッスン日など）</label><input type='text' id='f-note' value='" + esc(item.note || "") + "'>" +
    "<label>例文（中国語）</label><input type='text' id='f-exzh' value='" + esc(item.exampleZh || "") + "'>" +
    "<label>例文（日本語）</label><input type='text' id='f-exja' value='" + esc(item.exampleJa || "") + "'>" +
    (isNew ? "" : "<p style='margin-top:18px'><button id='del'>この項目を削除</button></p>") + "</div>" +
    footer("<button id='back'>戻る</button><button class='primary' id='save'>保存</button>");
  document.getElementById("back").onclick = function () { renderList(backKind); };
  document.getElementById("save").onclick = function () {
    var v = function (id) { return document.getElementById(id).value.trim(); };
    if (!v("f-chinese") || !v("f-meaning")) { alert("中国語と意味を入力してください"); return; }
    var data = { chinese: v("f-chinese"), pinyin: v("f-pinyin"), meaning: v("f-meaning"),
      type: v("f-type"), category: v("f-category"),
      note: v("f-category") === "lesson" ? "" : v("f-note"),
      exampleZh: v("f-exzh"), exampleJa: v("f-exja") };
    if (isNew) {
      var maxId = state.items.reduce(function (m, i) { return Math.max(m, i.id); }, 0);
      state.items.push(Object.assign({ id: maxId + 1, stage: 0, nextDueAt: todayStr(),
        correctCount: 0, wrongCount: 0, toneUnclear: 0, createdAt: new Date().toISOString() }, data));
    } else Object.assign(item, data);
    save(); renderList(backKind);
  };
  var del = document.getElementById("del");
  if (del) del.onclick = function () {
    if (!confirm("「" + item.chinese + "」を削除しますか？")) return;
    state.items = state.items.filter(function (i) { return i.id !== item.id; });
    state.mistakes = state.mistakes.filter(function (m) { return m.itemId !== item.id; });
    save(); renderList(backKind);
  };
  window.scrollTo(0, 0);
}

/* ---------- データ管理 ---------- */
function renderData() {
  app.className = "";
  app.innerHTML = "<h1>データ管理</h1><div class='card'><p class='note'>" +
    "進捗と単語の変更は、この端末のブラウザ（localStorage）に保存されます。" +
    "別の端末へ移すときや、GitHubに残したいときは、下のボタンでJSONを書き出してください。" +
    "書き出したJSONは、この画面から読み込めます。</p></div>" +
    "<button class='btn-main' id='export'>JSONを書き出す</button>" +
    "<div class='card'><label>JSONを読み込む</label><input type='file' id='import' accept='.json,application/json'></div>" +
    "<div class='card'><p class='note'>初期データ（書き出し時点の492件と進捗）に戻します。今の変更は消えます。</p>" +
    "<button id='reset'>初期データに戻す</button></div>" +
    footer("<button class='primary' id='home'>ホームへ</button>");
  document.getElementById("home").onclick = renderHome;
  document.getElementById("export").onclick = function () {
    var blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(),
      items: state.items, mistakes: state.mistakes }, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "chinese-quiz-data-" + todayStr() + ".json";
    a.click(); URL.revokeObjectURL(a.href);
  };
  document.getElementById("import").addEventListener("change", function (e) {
    var f = e.target.files[0]; if (!f) return;
    f.text().then(function (t) {
      var d = JSON.parse(t);
      if (!Array.isArray(d.items)) throw new Error("items がありません");
      state = { items: d.items, mistakes: d.mistakes || [] }; save();
      alert(d.items.length + "件を読み込みました"); renderHome();
    }).catch(function () { alert("読み込めませんでした。JSONファイルを確認してください。"); });
  });
  document.getElementById("reset").onclick = function () {
    if (!confirm("初期データに戻しますか？今の変更と進捗は消えます。")) return;
    state = { items: clone(seed.items), mistakes: clone(seed.mistakes || []) }; save(); renderHome();
  };
  window.scrollTo(0, 0);
}

renderHome();
