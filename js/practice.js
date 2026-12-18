"use strict";
/* אזור תרגול שחזורים: סינון נושא/מקור, תרגול עם משוב מיידי, מבחן עם ציון,
   סטטיסטיקה לפי נושא ושאלות מסומנות, נשמרים בדפדפן. */
window.Practice = (function () {
  var STATS_KEY = "tau-study-practice-stats";
  var FLAG_KEY = "tau-study-practice-flags";
  var LETTERS = ["א", "ב", "ג", "ד", "ה"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch];
    });
  }
  function load(key, dflt) {
    try { return JSON.parse(localStorage.getItem(key)) || dflt; } catch (e) { return dflt; }
  }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function render(main, course, topicTitles, groupStyleOf, presetTopic) {
    var all = (window.QUESTIONS || []).filter(function (q) { return q.course === course.id; });
    document.title = "תרגול שחזורים | " + course.title;
    var sources = [];
    all.forEach(function (q) {
      (q.sources || [q.source]).forEach(function (s) {
        if (s && sources.indexOf(s) === -1) sources.push(s);
      });
    });
    var state = {
      mode: "practice", topic: presetTopic || "all", source: "all",
      flaggedOnly: false, queue: [], idx: 0, picked: -1, answered: false,
      examPicks: {}, started: false, finished: false
    };

    function filtered() {
      var flags = load(FLAG_KEY, {});
      return all.filter(function (q) {
        if (state.topic !== "all" && q.topic !== state.topic) return false;
        if (state.source !== "all" && (q.sources || [q.source]).indexOf(state.source) === -1) return false;
        if (state.flaggedOnly && !flags[q.id]) return false;
        return true;
      });
    }
    function statsHtml() {
      var st = load(STATS_KEY, {});
      var rows = Object.keys(topicTitles).map(function (tid) {
        var s = st[tid]; if (!s || !s.seen) return "";
        var pct = Math.round(s.right / s.seen * 100);
        return "<div class='pstat'><span>" + esc(topicTitles[tid]) + "</span>" +
          "<div class='bar'><i style='width:" + pct + "%'></i></div>" +
          "<b>" + pct + "%</b><small>" + s.right + "/" + s.seen + "</small></div>";
      }).join("");
      if (!rows) return "<p class='p-empty'>עוד לא תרגלתם. אחרי הסבב הראשון תופיע כאן הצלחה לפי נושא, כדי לדעת איפה לחזק.</p>";
      return "<div class='pstats'>" + rows + "</div>" +
        "<button type='button' class='p-link' id='p-reset-stats'>איפוס סטטיסטיקה</button>";
    }

    function setupHtml() {
      var list = filtered();
      var flags = load(FLAG_KEY, {});
      var flagCount = all.filter(function (q) { return flags[q.id]; }).length;
      var topicChips = "<button type='button' class='chip" + (state.topic === "all" ? " on" : "") +
        "' data-topic='all'>כל הנושאים (" + all.length + ")</button>" +
        Object.keys(topicTitles).map(function (tid) {
          var n = all.filter(function (q) { return q.topic === tid; }).length;
          if (!n) return "";
          return "<button type='button' class='chip" + (state.topic === tid ? " on" : "") +
            "' data-topic='" + tid + "'>" + esc(topicTitles[tid]) + " (" + n + ")</button>";
        }).join("");
      var sourceChips = "<button type='button' class='chip" + (state.source === "all" ? " on" : "") +
        "' data-source='all'>כל המקורות</button>" + sources.map(function (s) {
          var n = all.filter(function (q) { return (q.sources || [q.source]).indexOf(s) !== -1; }).length;
          return "<button type='button' class='chip" + (state.source === s ? " on" : "") +
            "' data-source='" + esc(s) + "'>" + esc(s) + " (" + n + ")</button>";
        }).join("");
      return "<section class='practice'>" +
        "<div class='practice-hero'><a class='p-back' href='?course=" + course.id + "'>→ חזרה לפרקי הקורס</a><div class='kicker'>שחזורי בוחני כניסה · " + esc(course.title) + "</div>" +
        "<h2>תרגול שחזורים</h2><p>" + all.length + " שאלות אמיתיות מהשחזורים, עם תשובה והסבר. " +
        "בוחרים נושא ומקור, ואז מתרגלים שאלה אחרי שאלה או עושים מבחן מלא עם ציון.</p></div>" +
        "<div class='p-panel'><h3>1 · מה מתרגלים?</h3><div class='chips'>" + topicChips + "</div>" +
        "<h3>מקור</h3><div class='chips'>" + sourceChips + "</div>" +
        (flagCount ? "<label class='p-flagonly'><input type='checkbox' id='p-flagged'" +
          (state.flaggedOnly ? " checked" : "") + "> רק שאלות שסימנתי לחזרה (" + flagCount + ")</label>" : "") +
        "<h3>2 · איך?</h3><div class='mode-row'>" +
        "<button type='button' class='mode-card" + (state.mode === "practice" ? " on" : "") + "' data-mode='practice'>" +
        "<b>תרגול</b><span>שאלה אחרי שאלה, משוב והסבר מיד אחרי כל תשובה</span></button>" +
        "<button type='button' class='mode-card" + (state.mode === "exam" ? " on" : "") + "' data-mode='exam'>" +
        "<b>מבחן</b><span>עונים על הכול ברצף, ציון וסקירת טעויות בסוף</span></button></div>" +
        (list.length
          ? "<button type='button' class='p-start' id='p-start'>התחילו · " + list.length + " שאלות</button>"
          : "<p class='p-empty'>אין שאלות שמתאימות לסינון הזה. נסו נושא או מקור אחר.</p>") +
        "</div>" +
        "<div class='p-panel'><h3>ההצלחה שלי לפי נושא</h3>" + statsHtml() + "</div>" +
        "<p class='p-note'>שאלות עם התווית ״תשובה שוחזרה״ לא סומנו במקור, והתשובה נקבעה לפי הידע הרפואי. " +
        "אם נראה לכם אחרת, בדקו מול החוברת.</p></section>";
    }

    function questionHtml(q, showFeedback) {
      var flags = load(FLAG_KEY, {});
      var opts = q.options.map(function (o, i) {
        var cls = "opt";
        if (showFeedback && state.answered) {
          if (i === q.answer) cls += " right";
          else if (i === state.picked) cls += " wrong";
          else cls += " dim";
        } else if (!showFeedback && state.examPicks[q.id] === i) cls += " picked";
        else if (showFeedback && state.picked === i) cls += " picked";
        return "<button type='button' class='" + cls + "' data-opt='" + i + "'" +
          (showFeedback && state.answered ? " disabled" : "") + ">" +
          "<span class='opt-letter'>" + LETTERS[i] + "</span><span>" + esc(o) + "</span></button>";
      }).join("");
      var fb = "";
      if (showFeedback && state.answered) {
        var ok = state.picked === q.answer;
        fb = "<div class='p-feedback " + (ok ? "ok" : "bad") + "' role='status'>" +
          "<b>" + (ok ? "נכון." : "לא נכון. התשובה היא " + LETTERS[q.answer] + ".") + "</b>" +
          (q.explanation ? "<p>" + esc(q.explanation) + "</p>" : "") + "</div>";
      }
      return "<div class='p-qhead'><span class='p-source'>" + esc((q.sources || [q.source]).join(" · ")) + "</span>" +
        "<span class='p-topic'>" + esc(topicTitles[q.topic] || q.topic) + "</span>" +
        (q.answerSource === "reconstructed" ? "<span class='p-recon'>תשובה שוחזרה</span>" : "") +
        "<button type='button' class='p-flag" + (flags[q.id] ? " on" : "") + "' id='p-flag' aria-pressed='" +
        (flags[q.id] ? "true" : "false") + "'>" + (flags[q.id] ? "★ מסומנת לחזרה" : "☆ סמנו לחזרה") + "</button></div>" +
        "<h3 class='p-q'>" + esc(q.q) + "</h3><div class='p-opts'>" + opts + "</div>" + fb;
    }

    function runHtml() {
      var q = state.queue[state.idx];
      var pct = Math.round(state.idx / state.queue.length * 100);
      var last = state.idx === state.queue.length - 1;
      var nav = "";
      if (state.mode === "practice") {
        nav = state.answered
          ? "<button type='button' class='p-next' id='p-next'>" + (last ? "לסיכום הסבב" : "השאלה הבאה ←") + "</button>"
          : "<p class='p-hint'>בחרו תשובה כדי לראות משוב והסבר.</p>";
      } else {
        var answeredCount = Object.keys(state.examPicks).length;
        nav = "<div class='p-examnav'>" +
          (state.idx > 0 ? "<button type='button' class='p-ghost' id='p-prev'>→ הקודמת</button>" : "<span></span>") +
          "<span class='p-answered'>עניתם על " + answeredCount + " מתוך " + state.queue.length + "</span>" +
          (last
            ? "<button type='button' class='p-next' id='p-finish'>סיום וציון</button>"
            : "<button type='button' class='p-next' id='p-next'>הבאה ←</button>") + "</div>";
      }
      return "<section class='practice run'>" +
        "<div class='p-runhead'><button type='button' class='p-ghost' id='p-quit'>✕ יציאה</button>" +
        "<span>" + (state.mode === "exam" ? "מבחן" : "תרגול") + " · שאלה " + (state.idx + 1) +
        " מתוך " + state.queue.length + "</span></div>" +
        "<div class='bar p-bar'><i style='width:" + pct + "%'></i></div>" +
        "<div class='p-card' style='" + groupStyleOf(q.topic) + "'>" +
        questionHtml(q, state.mode === "practice") + nav + "</div></section>";
    }

    function resultsHtml() {
      var right = 0, wrong = [];
      state.queue.forEach(function (q) {
        var pick = state.mode === "exam" ? state.examPicks[q.id] : state.practicePicks[q.id];
        if (pick === q.answer) right++;
        else wrong.push({ q: q, pick: pick });
      });
      var pct = state.queue.length ? Math.round(right / state.queue.length * 100) : 0;
      var verdict = pct >= 90 ? "שליטה מצוינת בחומר." : pct >= 70 ? "בסיס טוב. שווה לעבור על הטעויות למטה."
        : pct >= 50 ? "יש על מה לעבוד. הטעויות למטה הן רשימת החיזוק שלכם."
        : "התחלה קשה, וזה בסדר. עברו על ההסברים וחזרו לסיכומים של הנושאים החלשים.";
      var wrongHtml = wrong.length
        ? "<h3 class='p-review-title'>סקירת טעויות (" + wrong.length + ")</h3>" + wrong.map(function (w) {
            return "<div class='p-review'><div class='p-qhead'><span class='p-source'>" +
              esc((w.q.sources || [w.q.source]).join(" · ")) + "</span><span class='p-topic'>" +
              esc(topicTitles[w.q.topic] || w.q.topic) + "</span>" +
              (w.q.answerSource === "reconstructed" ? "<span class='p-recon'>תשובה שוחזרה</span>" : "") + "</div>" +
              "<h4>" + esc(w.q.q) + "</h4>" +
              "<p class='p-your'>" + (w.pick == null ? "לא עניתם." :
                "עניתם: " + LETTERS[w.pick] + ". " + esc(w.q.options[w.pick])) + "</p>" +
              "<p class='p-correct'>התשובה הנכונה: " + LETTERS[w.q.answer] + ". " + esc(w.q.options[w.q.answer]) + "</p>" +
              (w.q.explanation ? "<p class='p-exp'>" + esc(w.q.explanation) + "</p>" : "") +
              "<a class='p-tolesson' href='?course=" + course.id + "&topic=" + w.q.topic + "'>לסיכום הנושא ←</a></div>";
          }).join("")
        : "<p class='p-perfect'>אפס טעויות בסבב הזה.</p>";
      return "<section class='practice'><div class='p-score'>" +
        "<div class='p-score-num'>" + pct + "<small>%</small></div>" +
        "<p><b>" + right + " מתוך " + state.queue.length + " נכון.</b> " + verdict + "</p>" +
        "<div class='p-score-actions'>" +
        (wrong.length ? "<button type='button' class='p-start' id='p-retry-wrong'>תרגלו רק את הטעויות (" + wrong.length + ")</button>" : "") +
        "<button type='button' class='p-ghost big' id='p-again'>סבב חדש</button></div></div>" +
        wrongHtml + "</section>";
    }

    function recordStat(q, ok) {
      var st = load(STATS_KEY, {});
      var s = st[q.topic] || { seen: 0, right: 0 };
      s.seen++; if (ok) s.right++;
      st[q.topic] = s; save(STATS_KEY, st);
    }

    function draw() {
      main.innerHTML = !state.started ? setupHtml() : state.finished ? resultsHtml() : runHtml();
      window.scrollTo(0, 0);
      bind();
    }
    function bind() {
      main.querySelectorAll("[data-topic]").forEach(function (b) {
        b.addEventListener("click", function () { state.topic = b.dataset.topic; draw(); });
      });
      main.querySelectorAll("[data-source]").forEach(function (b) {
        b.addEventListener("click", function () { state.source = b.dataset.source; draw(); });
      });
      main.querySelectorAll("[data-mode]").forEach(function (b) {
        b.addEventListener("click", function () { state.mode = b.dataset.mode; draw(); });
      });
      var fl = document.getElementById("p-flagged");
      if (fl) fl.addEventListener("change", function () { state.flaggedOnly = fl.checked; draw(); });
      var rs = document.getElementById("p-reset-stats");
      if (rs) rs.addEventListener("click", function () { save(STATS_KEY, {}); draw(); });
      var start = document.getElementById("p-start");
      if (start) start.addEventListener("click", function () {
        state.queue = shuffle(filtered());
        state.idx = 0; state.picked = -1; state.answered = false;
        state.examPicks = {}; state.practicePicks = {};
        state.started = true; state.finished = false; draw();
      });
      var quit = document.getElementById("p-quit");
      if (quit) quit.addEventListener("click", function () { state.started = false; draw(); });
      var flag = document.getElementById("p-flag");
      if (flag) flag.addEventListener("click", function () {
        var q = state.queue[state.idx], flags = load(FLAG_KEY, {});
        if (flags[q.id]) delete flags[q.id]; else flags[q.id] = true;
        save(FLAG_KEY, flags); draw();
      });
      main.querySelectorAll("[data-opt]").forEach(function (b) {
        b.addEventListener("click", function () { pick(parseInt(b.dataset.opt, 10)); });
      });
      var next = document.getElementById("p-next");
      if (next) next.addEventListener("click", function () {
        if (state.idx >= state.queue.length - 1) { finish(); return; }
        state.idx++; state.picked = -1; state.answered = false; draw();
      });
      var prev = document.getElementById("p-prev");
      if (prev) prev.addEventListener("click", function () { state.idx--; draw(); });
      var fin = document.getElementById("p-finish");
      if (fin) fin.addEventListener("click", finish);
      var again = document.getElementById("p-again");
      if (again) again.addEventListener("click", function () { state.started = false; state.finished = false; draw(); });
      var retry = document.getElementById("p-retry-wrong");
      if (retry) retry.addEventListener("click", function () {
        var picks = state.mode === "exam" ? state.examPicks : state.practicePicks;
        state.queue = shuffle(state.queue.filter(function (q) { return picks[q.id] !== q.answer; }));
        state.mode = "practice"; state.idx = 0; state.picked = -1; state.answered = false;
        state.practicePicks = {}; state.finished = false; draw();
      });
    }
    function pick(i) {
      var q = state.queue[state.idx];
      if (state.mode === "practice") {
        if (state.answered) return;
        state.picked = i; state.answered = true;
        state.practicePicks[q.id] = i;
        recordStat(q, i === q.answer);
      } else {
        state.examPicks[q.id] = i;
      }
      draw();
    }
    function finish() {
      if (state.mode === "exam") {
        state.queue.forEach(function (q) {
          recordStat(q, state.examPicks[q.id] === q.answer);
        });
      }
      state.finished = true; draw();
    }
    document.addEventListener("keydown", function (e) {
      if (!state.started || state.finished) return;
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= 5) {
        var q = state.queue[state.idx];
        if (q && n - 1 < q.options.length) pick(n - 1);
      } else if (e.key === "Enter" && state.mode === "practice" && state.answered) {
        var next = document.getElementById("p-next");
        if (next) next.click();
      }
    });

    if (!all.length) {
      main.innerHTML = "<section class='practice'><div class='p-panel'>" +
        "<h3>אין עדיין שאלות שחזור</h3><p class='p-empty'>מאגר השאלות ריק כרגע. " +
        "חזרו לסיכומים בינתיים.</p><a class='p-start' href='?course=" + course.id + "'>לפרקי הקורס</a></div></section>";
      return;
    }
    draw();
  }
  return { render: render };
})();
