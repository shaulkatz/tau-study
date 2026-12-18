"use strict";
/* אתר לימודים: ניווט נושאים, חיפוש, סימון נלמד, מצב כהה, גודל טקסט.
   הנתונים נטענים מקבצי data/*.js שמגדירים window.COURSES. */
(function () {
  var DONE_KEY = "tau-study-done";
  var THEME_KEY = "tau-study-theme";
  var FONT_KEY = "tau-study-font";

  /* קבוצות נושאים וצבע לכל קבוצה, לפי מזהה נושא */
  var GROUPS = [
    { name: "יסודות", color: "#0b5d58", topics: ["anatomy"] },
    { name: "מקטע קדמי", color: "#1d6fb8", topics: ["cornea", "cataract", "glaucoma"] },
    { name: "מקטע אחורי ועצב הראייה", color: "#7a4fa3", topics: ["retina", "retina-surgery", "neuro", "uveitis"] },
    { name: "עפעפיים, ילדים וגידולים", color: "#96661f", topics: ["oculoplastics", "peds", "tumors"] },
    { name: "קליניקה ומצבי חירום", color: "#c8452c", topics: ["red-eye", "emergencies", "systemic"] }
  ];
  function groupOf(topicId) {
    for (var i = 0; i < GROUPS.length; i++)
      if (GROUPS[i].topics.indexOf(topicId) !== -1) return GROUPS[i];
    return { name: "נושאים", color: "#0b5d58", topics: [] };
  }

  function loadDone() {
    try { return JSON.parse(localStorage.getItem(DONE_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function saveDone(d) { localStorage.setItem(DONE_KEY, JSON.stringify(d)); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch];
    });
  }

  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    localStorage.setItem(THEME_KEY, t);
    var b = document.getElementById("theme-btn");
    if (b) b.textContent = t === "dark" ? "מצב בהיר" : "מצב כהה";
  }
  applyTheme(localStorage.getItem(THEME_KEY) || "light");
  document.getElementById("theme-btn").addEventListener("click", function () {
    var cur = document.documentElement.getAttribute("data-theme");
    applyTheme(cur === "dark" ? "light" : "dark");
  });

  var fontSize = parseFloat(localStorage.getItem(FONT_KEY)) || 17.5;
  function applyFont() {
    fontSize = Math.min(21, Math.max(15, fontSize));
    document.documentElement.style.setProperty("--read-size", fontSize + "px");
    localStorage.setItem(FONT_KEY, String(fontSize));
  }
  applyFont();
  document.getElementById("font-up").addEventListener("click", function () { fontSize += 1; applyFont(); });
  document.getElementById("font-down").addEventListener("click", function () { fontSize -= 1; applyFont(); });

  window.addEventListener("scroll", function () {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
    document.getElementById("read-progress").style.width = pct + "%";
  }, { passive: true });

  var courses = window.COURSES || [];
  var params = new URLSearchParams(location.search);
  var courseId = params.get("course");
  var topicId = params.get("topic");
  var course = courses.filter(function (c) { return c.id === courseId; })[0];
  var side = document.getElementById("side");
  var main = document.getElementById("main");
  var layout = document.getElementById("layout");

  function irisSvg() {
    var spokes = "";
    for (var i = 0; i < 36; i++) {
      var a = (i / 36) * Math.PI * 2;
      var r1 = 52, r2 = i % 2 ? 118 : 132;
      spokes += "<line x1='" + (160 + Math.cos(a) * r1) + "' y1='" + (160 + Math.sin(a) * r1) +
        "' x2='" + (160 + Math.cos(a) * r2) + "' y2='" + (160 + Math.sin(a) * r2) +
        "' stroke='rgba(232,201,135,.5)' stroke-width='2'/>";
    }
    return "<svg class='hero-iris' viewBox='0 0 320 320' aria-hidden='true'>" +
      "<g class='spin'>" + spokes + "</g>" +
      "<circle cx='160' cy='160' r='140' fill='none' stroke='rgba(255,255,255,.35)' stroke-width='2'/>" +
      "<circle cx='160' cy='160' r='46' fill='rgba(4,32,30,.85)'/>" +
      "<circle cx='160' cy='160' r='46' fill='none' stroke='#e8c987' stroke-width='3'/>" +
      "<circle cx='144' cy='142' r='11' fill='rgba(255,255,255,.75)'/></svg>";
  }

  function progressOf(c) {
    var done = loadDone();
    var n = c.topics.filter(function (t) { return done[c.id + "/" + t.id]; }).length;
    return { done: n, total: c.topics.length, pct: c.topics.length ? Math.round(n / c.topics.length * 100) : 0 };
  }

  if (!course) { renderHome(); return; }
  if (!topicId) { renderCourse(course); return; }
  var topic = course.topics.filter(function (t) { return t.id === topicId; })[0] || course.topics[0];
  renderSide(course, topic);
  renderTopic(course, topic);

  function renderHome() {
    side.style.display = "none";
    layout.classList.add("home");
    var totalTopics = courses.reduce(function (s, c) { return s + c.topics.length; }, 0);
    var html = "<section class='hero'>" + irisSvg() +
      "<div class='kicker'>סיכומים לפי נושא · שאלות חזרה · מעקב התקדמות</div>" +
      "<h2>ללמוד רפואה, נושא אחרי נושא</h2>" +
      "<p>סיכומים מרוכזים מהחוברת והסילבוס, עם נקודות מפתח, טבלאות השוואה ודגלים אדומים. מסמנים מה שנלמד ורואים את ההתקדמות.</p>" +
      "<div class='hero-stats'><div><b>" + courses.length + "</b><span>קורסים</span></div>" +
      "<div><b>" + totalTopics + "</b><span>נושאים</span></div>" +
      "<div><b>" + (totalTopics * 4) + "</b><span>שאלות חזרה</span></div></div></section>";
    html += "<h2 class='section-title'>הקורסים שלי</h2><div class='course-cards'>";
    courses.forEach(function (c) {
      var p = progressOf(c);
      html += "<a class='course-card' href='?course=" + c.id + "'><h3>" + esc(c.title) +
        "</h3><p>" + esc(c.description) + "</p><span class='card-meta'>" + c.topics.length +
        " נושאים · נלמדו " + p.done + " (" + p.pct + "%)</span></a>";
    });
    html += "</div>";
    main.innerHTML = html;
  }

  function topicCard(c, t, idx) {
    var g = groupOf(t.id);
    var done = loadDone()[c.id + "/" + t.id];
    return "<a class='topic-card" + (done ? " done" : "") + "' style='--g:" + g.color +
      "' href='?course=" + c.id + "&topic=" + t.id + "'>" +
      "<span class='num'>נושא " + (idx + 1) + "</span><h4>" + esc(t.title) + "</h4>" +
      "<p>" + esc(t.lead) + "</p>" +
      "<span class='foot'><span>" + t.points.length + " נקודות מפתח · " +
      (t.questions ? t.questions.length : 0) + " שאלות</span>" +
      "<span class='done-badge'>✓ נלמד</span></span></a>";
  }

  function renderCourse(c) {
    side.style.display = "none";
    layout.classList.add("home");
    document.title = c.title + " | אתר לימודים";
    var p = progressOf(c);
    var html = "<section class='hero'>" + irisSvg() +
      "<div class='kicker'>קלרקשיפ · סמסטר א׳</div><h2>" + esc(c.title) + "</h2>" +
      "<p>" + esc(c.description) + "</p>" +
      "<div class='hero-stats'><div><b>" + p.total + "</b><span>נושאים</span></div>" +
      "<div><b>" + p.done + "</b><span>נלמדו</span></div>" +
      "<div><b>" + p.pct + "%</b><span>התקדמות</span></div></div></section>";
    var seen = {};
    GROUPS.forEach(function (g) {
      var ts = c.topics.filter(function (t) { return g.topics.indexOf(t.id) !== -1; });
      if (!ts.length) return;
      html += "<section class='group-block'><div class='group-head' style='--g:" + g.color +
        "'><span class='group-dot'></span><h3>" + esc(g.name) + "</h3><span>" + ts.length +
        " נושאים</span></div><div class='topic-cards'>";
      ts.forEach(function (t) { seen[t.id] = 1; html += topicCard(c, t, c.topics.indexOf(t)); });
      html += "</div></section>";
    });
    var rest = c.topics.filter(function (t) { return !seen[t.id]; });
    if (rest.length) {
      html += "<section class='group-block'><div class='topic-cards'>";
      rest.forEach(function (t) { html += topicCard(c, t, c.topics.indexOf(t)); });
      html += "</div></section>";
    }
    main.innerHTML = html;
  }

  function renderSide(c, active) {
    var done = loadDone();
    var p = progressOf(c);
    var circ = 2 * Math.PI * 26;
    var html = "<h2>" + esc(c.title) + "</h2><p class='side-sub'>סיכומים לפי נושא</p>" +
      "<div class='progress-ring'><svg width='64' height='64' viewBox='0 0 64 64'>" +
      "<circle class='ring-bg' cx='32' cy='32' r='26' fill='none' stroke-width='7'/>" +
      "<circle class='ring-fg' cx='32' cy='32' r='26' fill='none' stroke-width='7' " +
      "stroke-dasharray='" + circ + "' stroke-dashoffset='" + (circ * (1 - p.pct / 100)) + "'/></svg>" +
      "<div><b>" + p.pct + "%</b><span>נלמדו " + p.done + " מתוך " + p.total + " נושאים</span></div></div>" +
      "<input class='search' id='search' type='search' placeholder='חיפוש בנושאים' aria-label='חיפוש בנושאים'>";
    var seen = {};
    GROUPS.forEach(function (g) {
      var ts = c.topics.filter(function (t) { return g.topics.indexOf(t.id) !== -1; });
      if (!ts.length) return;
      html += "<div class='side-group' style='--g:" + g.color + "'><h3>" + esc(g.name) +
        "</h3><ul class='topic-list'>";
      ts.forEach(function (t) { seen[t.id] = 1; html += sideItem(c, t, active, done, g); });
      html += "</ul></div>";
    });
    var rest = c.topics.filter(function (t) { return !seen[t.id]; });
    if (rest.length) {
      html += "<div class='side-group'><h3>נושאים</h3><ul class='topic-list'>";
      rest.forEach(function (t) { html += sideItem(c, t, active, done, groupOf(t.id)); });
      html += "</ul></div>";
    }
    html += "<a class='side-home' href='?course=" + c.id + "'>← כל הנושאים בקורס</a>";
    side.innerHTML = html;
    document.getElementById("search").addEventListener("input", function (e) {
      var q = e.target.value.trim();
      document.querySelectorAll(".topic-list li").forEach(function (li) {
        li.style.display = !q || li.dataset.search.indexOf(q) !== -1 ? "" : "none";
      });
      document.querySelectorAll(".side-group").forEach(function (grp) {
        var any = Array.prototype.some.call(grp.querySelectorAll("li"),
          function (li) { return li.style.display !== "none"; });
        grp.style.display = any ? "" : "none";
      });
    });
  }

  function sideItem(c, t, active, done, g) {
    var key = c.id + "/" + t.id;
    return "<li data-search='" + esc(t.title + " " + t.lead) + "'" +
      (done[key] ? " class='done'" : "") + " style='--g:" + g.color + "'>" +
      "<a href='?course=" + c.id + "&topic=" + t.id + "'" +
      (t.id === active.id ? " class='active'" : "") + ">" +
      "<span class='done-mark'>✓</span><span>" + esc(t.title) + "</span></a></li>";
  }

  function renderTopic(c, t) {
    document.title = t.title + " | " + c.title;
    var g = groupOf(t.id);
    var idx = c.topics.indexOf(t);
    var html = "<article class='topic' style='--g:" + g.color + "'>" +
      "<div class='topic-head'><div class='crumb'>" + esc(c.title) + " · " + esc(g.name) +
      " · נושא " + (idx + 1) + " מתוך " + c.topics.length + "</div>" +
      "<h2>" + esc(t.title) + "</h2><p class='lead'>" + esc(t.lead) + "</p></div>";
    html += "<h3>נקודות מפתח</h3><ul class='points'>";
    t.points.forEach(function (p, i) {
      html += "<li data-n='" + (i + 1) + "'>" + esc(p) + "</li>";
    });
    html += "</ul>";
    if (t.table) {
      html += "<h3>טבלת השוואה</h3><div class='table-wrap'><table><thead><tr>";
      t.table.head.forEach(function (h) { html += "<th>" + esc(h) + "</th>"; });
      html += "</tr></thead><tbody>";
      t.table.rows.forEach(function (r) {
        html += "<tr>";
        r.forEach(function (cell) { html += "<td>" + esc(cell) + "</td>"; });
        html += "</tr>";
      });
      html += "</tbody></table></div>";
    }
    if (t.redFlags && t.redFlags.length) {
      html += "<div class='redflags'><h3>דגלים אדומים</h3><ul>";
      t.redFlags.forEach(function (r) { html += "<li>" + esc(r) + "</li>"; });
      html += "</ul></div>";
    }
    if (t.questions && t.questions.length) {
      html += "<h3>שאלות חזרה</h3>";
      t.questions.forEach(function (qa, i) {
        html += "<details class='qa'><summary><span class='qnum'>" + (i + 1) + "</span>" +
          "<span>" + esc(qa.q) + "</span><span class='chev'>▾</span></summary>" +
          "<p class='answer'>" + esc(qa.a) + "</p></details>";
      });
    }
    var done = loadDone();
    var key = c.id + "/" + t.id;
    html += "<label class='done-row'><input type='checkbox' id='done-box'" +
      (done[key] ? " checked" : "") + "> סיימתי ללמוד את הנושא</label>";
    html += "</article>";
    var prev = c.topics[idx - 1], next = c.topics[idx + 1];
    html += "<nav class='prev-next'>";
    html += prev
      ? "<a href='?course=" + c.id + "&topic=" + prev.id + "'><small>הנושא הקודם</small><b>" + esc(prev.title) + "</b></a>"
      : "<span></span>";
    html += next
      ? "<a class='next' href='?course=" + c.id + "&topic=" + next.id + "'><small>הנושא הבא</small><b>" + esc(next.title) + "</b></a>"
      : "<span></span>";
    html += "</nav>";
    main.innerHTML = html;
    document.getElementById("done-box").addEventListener("change", function (e) {
      var d = loadDone();
      if (e.target.checked) d[key] = true; else delete d[key];
      saveDone(d);
      renderSide(c, t);
    });
  }
})();
