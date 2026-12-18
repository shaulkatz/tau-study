"use strict";
/* אתר לימודים: חוויית למידה קולנועית. ניווט, חיפוש, סימון נלמד, מצב כהה/בהיר, גודל טקסט.
   הנתונים נטענים מקבצי data/*.js שמגדירים window.COURSES. */
(function () {
  var DONE_KEY = "tau-study-done";
  var THEME_KEY = "tau-study-theme-v2"; /* גרסה חדשה: כהה כברירת מחדל */
  var FONT_KEY = "tau-study-font";

  /* פרקים: צבע בהיר לכהה, עמוק לבהיר, ורקע פס כותרת */
  var GROUPS = [
    { name: "יסודות", desc: "המבנה והפיזיולוגיה שעליהם נשען הכול",
      color: "#2fd3bd", deep: "#0b5d58", band: "#073f3c", topics: ["anatomy"] },
    { name: "מקטע קדמי", desc: "קרנית, עדשה ולחץ תוך עיני",
      color: "#57a8ff", deep: "#1663a6", band: "#0d3f6e", topics: ["cornea", "cataract", "glaucoma"] },
    { name: "מקטע אחורי ועצב הראייה", desc: "רשתית, זגוגית והמסלול למוח",
      color: "#ff8a5c", deep: "#a8431c", band: "#6e2c12", topics: ["retina", "retina-surgery", "neuro", "uveitis"] },
    { name: "עפעפיים, ילדים וגידולים", desc: "ארובה, פזילה וגידולי עין",
      color: "#e6b34d", deep: "#7d520d", band: "#5c3d0c", topics: ["oculoplastics", "peds", "tumors"] },
    { name: "קליניקה ומצבי חירום", desc: "עין אדומה, חבלה ומחלות סיסטמיות",
      color: "#ff6b5e", deep: "#b3261e", band: "#6e1710", topics: ["red-eye", "emergencies", "systemic"] }
  ];
  function groupOf(topicId) {
    for (var i = 0; i < GROUPS.length; i++)
      if (GROUPS[i].topics.indexOf(topicId) !== -1) return GROUPS[i];
    return GROUPS[0];
  }
  function gStyle(g) {
    return "--g:" + g.color + ";--gd:" + g.deep + ";--band:" + g.band;
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }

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
  applyTheme(localStorage.getItem(THEME_KEY) || "dark");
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

  /* חשיפת אלמנטים בגלילה */
  function initReveal() {
    var els = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in"); io.unobserve(en.target);
          en.target.addEventListener("animationend", function () {
            en.target.classList.remove("reveal", "in");
          }, { once: true });
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  var courses = window.COURSES || [];
  var params = new URLSearchParams(location.search);
  var courseId = params.get("course");
  var topicId = params.get("topic");
  var course = courses.filter(function (c) { return c.id === courseId; })[0];
  var side = document.getElementById("side");
  var main = document.getElementById("main");
  var layout = document.getElementById("layout");

  /* קשתית ענקית: סיבים, טבעות, אישון שעוקב אחרי המצביע */
  function irisSvg() {
    var fibers = "";
    for (var i = 0; i < 90; i++) {
      var a = (i / 90) * Math.PI * 2;
      var wob = Math.sin(i * 12.9898) * 14;
      var r1 = 88 + (i % 3) * 7, r2 = 238 + wob;
      var col = i % 5 === 0 ? "rgba(230,179,77,.75)"
        : i % 2 ? "rgba(47,211,189,.55)" : "rgba(140,230,214,.34)";
      fibers += "<line x1='" + (300 + Math.cos(a) * r1) + "' y1='" + (300 + Math.sin(a) * r1) +
        "' x2='" + (300 + Math.cos(a) * r2) + "' y2='" + (300 + Math.sin(a) * r2) +
        "' stroke='" + col + "' stroke-width='" + (i % 4 === 0 ? 3.4 : 1.8) + "'/>";
    }
    var ticks = "";
    for (var j = 0; j < 60; j++) {
      var b = (j / 60) * Math.PI * 2;
      var tr = j % 5 === 0 ? 268 : 278;
      ticks += "<line x1='" + (300 + Math.cos(b) * tr) + "' y1='" + (300 + Math.sin(b) * tr) +
        "' x2='" + (300 + Math.cos(b) * 288) + "' y2='" + (300 + Math.sin(b) * 288) +
        "' stroke='rgba(245,239,224,.5)' stroke-width='2'/>";
    }
    return "<svg class='hero-iris' viewBox='0 0 600 600' aria-hidden='true'>" +
      "<circle cx='300' cy='300' r='292' fill='none' stroke='rgba(245,239,224,.16)' stroke-width='1.5'/>" +
      "<g class='ring-slow'>" + ticks + "</g>" +
      "<circle cx='300' cy='300' r='252' fill='none' stroke='rgba(230,179,77,.55)' stroke-width='2.5'/>" +
      "<g class='fibers'>" + fibers + "</g>" +
      "<circle cx='300' cy='300' r='150' fill='none' stroke='rgba(47,211,189,.35)' stroke-width='1.5'/>" +
      "<g id='pupil'>" +
      "<circle cx='300' cy='300' r='86' fill='#020a08'/>" +
      "<circle cx='300' cy='300' r='86' fill='none' stroke='#e6b34d' stroke-width='3.5'/>" +
      "<circle cx='268' cy='264' r='17' fill='rgba(255,255,255,.85)'/>" +
      "<circle cx='330' cy='338' r='7' fill='rgba(255,255,255,.35)'/></g></svg>";
  }

  /* האישון עוקב אחרי עכבר ומגע, עם החלקה */
  function initHeroPointer() {
    var hero = document.querySelector(".hero");
    var pupil = document.getElementById("pupil");
    if (!hero || !pupil) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    function step() {
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      pupil.setAttribute("transform", "translate(" + (cx * 30) + "," + (cy * 24) + ")");
      hero.style.setProperty("--px", cx.toFixed(3));
      hero.style.setProperty("--py", cy.toFixed(3));
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) raf = requestAnimationFrame(step);
      else raf = null;
    }
    function move(e) {
      var r = hero.getBoundingClientRect();
      var px = (e.touches ? e.touches[0].clientX : e.clientX);
      var py = (e.touches ? e.touches[0].clientY : e.clientY);
      tx = Math.max(-1, Math.min(1, ((px - r.left) / r.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((py - r.top) / r.height) * 2 - 1));
      if (!raf) raf = requestAnimationFrame(step);
    }
    hero.addEventListener("mousemove", move, { passive: true });
    hero.addEventListener("touchmove", move, { passive: true });
  }

  function progressOf(c) {
    var done = loadDone();
    var n = c.topics.filter(function (t) { return done[c.id + "/" + t.id]; }).length;
    return { done: n, total: c.topics.length, pct: c.topics.length ? Math.round(n / c.topics.length * 100) : 0 };
  }

  function heroHtml(kicker, title, desc, stats, pct, ghost) {
    var s = stats.map(function (st) {
      return "<div><b>" + st[0] + "</b><span>" + st[1] + "</span></div>";
    }).join("");
    return "<section class='hero'>" + irisSvg() +
      "<div class='hero-ghost' aria-hidden='true'>" + esc(ghost) + "</div>" +
      "<div class='hero-inner'><div class='kicker'>" + esc(kicker) + "</div>" +
      "<h2>" + esc(title) + "</h2><p>" + esc(desc) + "</p>" +
      "<div class='hero-stats'>" + s + "</div>" +
      (pct === null ? "" :
        "<div class='hero-progress'><div class='bar'><i style='width:" + pct + "%'></i></div>" +
        "<span>" + pct + "% מהקורס נלמד</span></div>") +
      "</div><div class='scroll-cue'>גללו לפרקים</div></section>";
  }

  function renderHome() {
    side.style.display = "none";
    layout.classList.add("home");
    var totalTopics = courses.reduce(function (s, c) { return s + c.topics.length; }, 0);
    var totalQ = courses.reduce(function (s, c) {
      return s + c.topics.reduce(function (a, t) { return a + (t.questions ? t.questions.length : 0); }, 0);
    }, 0);
    var html = heroHtml("אתר לימודים · רפואה · אוניברסיטת תל אביב",
      "ללמוד רפואה, נושא אחרי נושא",
      "סיכומים מרוכזים מהחוברת והסילבוס, עם נקודות מפתח, טבלאות השוואה, דגלים אדומים ושאלות חזרה. מסמנים מה שנלמד ורואים את ההתקדמות.",
      [[courses.length, "קורסים"], [totalTopics, "נושאים"], [totalQ, "שאלות חזרה"]], null, "רפואה");
    html += "<div class='course-body'><div class='toolbar'><h3>הקורסים שלי</h3></div>";
    courses.forEach(function (c) {
      var p = progressOf(c);
      html += "<a class='course-feature reveal' href='?course=" + c.id + "'>" +
        "<div class='cf-main'><small>קלרקשיפ · סמסטר א׳</small><h3>" + esc(c.title) + "</h3>" +
        "<p>" + esc(c.description) + "</p></div>" +
        "<div class='cf-side'><b>" + p.pct + "%</b><span>נלמדו " + p.done + " מתוך " +
        p.total + " נושאים</span><div class='bar'><i style='width:" + p.pct + "%'></i></div></div></a>";
    });
    courses.forEach(function (c) { html += practiceCta(c); });
    html += "</div>";
    main.innerHTML = html;
    initHeroPointer(); initReveal();
  }

  function practiceCta(c) {
    var n = (window.QUESTIONS || []).filter(function (q) { return q.course === c.id; }).length;
    if (!n) return "";
    return "<a class='practice-cta reveal' href='?course=" + c.id + "&practice=1'>" +
      "<span class='pc-num'>" + n + "</span><span><h3>תרגול שחזורים</h3>" +
      "<p>שאלות אמיתיות מבוחני כניסה קודמים, עם תשובות והסברים. תרגול או מבחן מלא עם ציון.</p></span>" +
      "<span class='pc-go'>לתרגול ←</span></a>";
  }

  function topicCard(c, t, idx, delay) {
    var g = groupOf(t.id);
    var done = loadDone()[c.id + "/" + t.id];
    return "<a class='topic-card reveal" + (done ? " done" : "") + "' style='" + gStyle(g) +
      ";--d:" + delay + "ms' data-search='" + esc(t.title + " " + t.lead) +
      "' href='?course=" + c.id + "&topic=" + t.id + "'>" +
      "<span class='big-num'>" + pad(idx + 1) + "</span><h4>" + esc(t.title) + "</h4>" +
      "<p>" + esc(t.lead) + "</p>" +
      "<span class='foot'><span>" + t.points.length + " נקודות מפתח · " +
      (t.questions ? t.questions.length : 0) + " שאלות</span>" +
      "<span class='done-badge'>✓ נלמד</span></span></a>";
  }

  /* דיאגרמת עין בחתך: לחיצה על חלק מובילה לנושא */
  var EYE_PARTS = [
    { part: "eyelid", label: "עפעף וארובה", topic: "oculoplastics", x: 38, y: 13 },
    { part: "cornea", label: "קרנית", topic: "cornea", x: 24.5, y: 50 },
    { part: "angle", label: "זווית הניקוז והלחץ", topic: "glaucoma", x: 28, y: 33 },
    { part: "iris", label: "קשתית ואובאה", topic: "uveitis", x: 30.5, y: 68 },
    { part: "lens", label: "עדשה", topic: "cataract", x: 35.5, y: 50 },
    { part: "vitreous", label: "זגוגית ומבנה העין", topic: "anatomy", x: 52, y: 42 },
    { part: "retina", label: "רשתית", topic: "retina", x: 68, y: 30 },
    { part: "nerve", label: "עצב הראייה", topic: "neuro", x: 79, y: 50 }
  ];
  function eyeMapHtml(c) {
    var byId = {};
    c.topics.forEach(function (t) { byId[t.id] = t; });
    var parts = EYE_PARTS.filter(function (p) { return byId[p.topic]; });
    if (!parts.length) return "";
    var vessels = "";
    [[452, 128, 392, 168], [458, 168, 398, 192], [458, 252, 398, 228], [452, 292, 392, 252]]
      .forEach(function (v) {
        vessels += "<path d='M" + v[0] + " " + v[1] + " Q " + ((v[0] + v[2]) / 2) + " " +
          ((v[1] + v[3]) / 2 - 14) + " " + v[2] + " " + v[3] +
          "' fill='none' stroke='#ff8a5c' stroke-width='3' opacity='.75'/>";
      });
    var svg = "<svg viewBox='0 0 640 420' aria-hidden='true'>" +
      "<defs><radialGradient id='vit' cx='42%' cy='46%' r='65%'>" +
      "<stop offset='0%' stop-color='#2fd3bd' stop-opacity='.20'/>" +
      "<stop offset='100%' stop-color='#2fd3bd' stop-opacity='.03'/></radialGradient></defs>" +
      /* עצב הראייה */
      "<path d='M462 182 L600 168 L600 252 L462 238 Z' fill='color-mix(in srgb,var(--ink) 14%,transparent)' stroke='var(--muted)' stroke-width='2'/>" +
      "<path d='M470 196 L596 188 M470 224 L596 232' stroke='var(--muted)' stroke-width='1.6' opacity='.6'/>" +
      /* גלגל העין */
      "<circle cx='320' cy='210' r='158' fill='url(#vit)' stroke='var(--muted)' stroke-width='2.5'/>" +
      /* רשתית */
      "<path d='M438 92 A 158 158 0 0 1 438 328' fill='none' stroke='#ff8a5c' stroke-width='9' opacity='.85'/>" +
      vessels +
      "<circle cx='458' cy='210' r='13' fill='#e6b34d'/>" +
      /* קרנית */
      "<path d='M182 138 Q 128 210 182 282' fill='none' stroke='#57a8ff' stroke-width='7'/>" +
      /* קשתית */
      "<path d='M196 140 L196 184 M196 236 L196 280' stroke='#e6b34d' stroke-width='11'/>" +
      /* עדשה */
      "<ellipse cx='228' cy='210' rx='24' ry='52' fill='rgba(87,168,255,.28)' stroke='#57a8ff' stroke-width='2.5'/>" +
      /* עפעף */
      "<path d='M150 96 Q 300 6 452 84' fill='none' stroke='var(--ink)' stroke-width='5'/>" +
      "<path d='M196 66 l-12 -18 M258 46 l-6 -21 M322 40 l2 -22 M386 52 l10 -20' stroke='var(--ink)' stroke-width='4'/>" +
      "</svg>";
    var hotspots = parts.map(function (p) {
      var g = groupOf(p.topic);
      return "<a class='hotspot' data-part='" + p.part + "' style='" + gStyle(g) +
        ";left:" + p.x + "%;top:" + p.y + "%' href='?course=" + c.id + "&topic=" + p.topic +
        "' aria-label='" + esc(p.label) + ": מעבר לנושא " + esc(byId[p.topic].title) + "'>" +
        "<span class='tip'>" + esc(p.label) + "</span></a>";
    }).join("");
    var legend = parts.map(function (p) {
      var g = groupOf(p.topic);
      return "<li><a data-part='" + p.part + "' style='" + gStyle(g) +
        "' href='?course=" + c.id + "&topic=" + p.topic + "'><span class='dot'></span>" +
        esc(p.label) + "<small>" + esc(byId[p.topic].title) + "</small></a></li>";
    }).join("");
    return "<section class='eye-map reveal'><div class='eye-map-head'>" +
      "<small>מפת העין</small><h3>לחצו על חלק בעין, קפצו לנושא</h3>" +
      "<p>כל מבנה מוביל לסיכום שלו. ככה זוכרים איפה כל מחלה יושבת.</p></div>" +
      "<div class='eye-map-grid'><div class='eye-stage'>" + svg + hotspots + "</div>" +
      "<ul class='eye-legend'>" + legend + "</ul></div></section>";
  }
  function initEyeMap() {
    document.querySelectorAll("[data-part]").forEach(function (el) {
      function on() {
        document.querySelectorAll("[data-part='" + el.dataset.part + "']")
          .forEach(function (x) { x.classList.add("lit"); });
      }
      function off() {
        document.querySelectorAll("[data-part='" + el.dataset.part + "']")
          .forEach(function (x) { x.classList.remove("lit"); });
      }
      el.addEventListener("mouseenter", on);
      el.addEventListener("mouseleave", off);
      el.addEventListener("focus", on);
      el.addEventListener("blur", off);
    });
  }

  function renderCourse(c) {
    side.style.display = "none";
    layout.classList.add("home");
    document.title = c.title + " | אתר לימודים";
    var p = progressOf(c);
    var totalQ = c.topics.reduce(function (a, t) { return a + (t.questions ? t.questions.length : 0); }, 0);
    var html = heroHtml("קלרקשיפ · סמסטר א׳ · חמישה פרקים", c.title, c.description,
      [[p.total, "נושאים"], [totalQ, "שאלות חזרה"], [p.done, "נלמדו"]], p.pct, "עיניים");
    html += "<div class='course-body'>";
    html += practiceCta(c);
    html += eyeMapHtml(c);
    html += "<div class='toolbar'><h3>הפרקים</h3>" +
      "<input class='search' id='card-search' type='search' placeholder='חיפוש בנושאים' aria-label='חיפוש בנושאים'></div>" +
      "<p class='no-results' id='no-results'>לא נמצא נושא שמתאים לחיפוש.</p>";
    var seen = {};
    GROUPS.forEach(function (g, gi) {
      var ts = c.topics.filter(function (t) { return g.topics.indexOf(t.id) !== -1; });
      if (!ts.length) return;
      html += "<section class='chapter' style='" + gStyle(g) + "'>" +
        "<div class='chapter-ghost' aria-hidden='true'>" + pad(gi + 1) + "</div>" +
        "<div class='chapter-head reveal'><div><div class='chapter-num'>פרק " + pad(gi + 1) + "</div>" +
        "<h3>" + esc(g.name) + "</h3></div><p>" + esc(g.desc) + "</p>" +
        "<span class='count'>" + ts.length + " נושאים</span></div>" +
        "<div class='topic-cards count-" + ts.length + "'>";
      ts.forEach(function (t, i) {
        seen[t.id] = 1;
        html += topicCard(c, t, c.topics.indexOf(t), i * 90);
      });
      html += "</div></section>";
    });
    var rest = c.topics.filter(function (t) { return !seen[t.id]; });
    if (rest.length) {
      html += "<section class='chapter'><div class='topic-cards count-" + rest.length + "'>";
      rest.forEach(function (t, i) { html += topicCard(c, t, c.topics.indexOf(t), i * 90); });
      html += "</div></section>";
    }
    html += "</div>";
    main.innerHTML = html;
    initHeroPointer(); initEyeMap(); initReveal();
    document.getElementById("card-search").addEventListener("input", function (e) {
      var q = e.target.value.trim();
      var anyVisible = false;
      document.querySelectorAll(".chapter").forEach(function (ch) {
        var any = false;
        ch.querySelectorAll(".topic-card").forEach(function (card) {
          var show = !q || card.dataset.search.indexOf(q) !== -1;
          card.style.display = show ? "" : "none";
          if (show) { any = true; card.classList.add("in"); }
        });
        ch.style.display = any ? "" : "none";
        if (any) anyVisible = true;
      });
      document.getElementById("no-results").style.display = anyVisible ? "none" : "block";
    });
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
      "<input class='search' id='search' type='search' placeholder='חיפוש בנושאים' aria-label='חיפוש בנושאים'>" +
      "<div class='side-groups'>";
    var seen = {};
    GROUPS.forEach(function (g) {
      var ts = c.topics.filter(function (t) { return g.topics.indexOf(t.id) !== -1; });
      if (!ts.length) return;
      html += "<div class='side-group' style='" + gStyle(g) + "'><h3>" + esc(g.name) +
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
    html += "</div><a class='side-home' href='?course=" + c.id + "&practice=1'>תרגול שחזורים ←</a>" +
      "<a class='side-home' href='?course=" + c.id + "'>← כל הפרקים בקורס</a>";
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
      (done[key] ? " class='done'" : "") + " style='" + gStyle(g) + "'>" +
      "<a href='?course=" + c.id + "&topic=" + t.id + "'" +
      (t.id === active.id ? " class='active'" : "") + ">" +
      "<span class='done-mark'>✓</span><span>" + esc(t.title) + "</span></a></li>";
  }

  function secHead(title, meta) {
    return "<div class='sec-head reveal'><h3>" + title + "</h3><span class='rule'></span>" +
      (meta ? "<span>" + meta + "</span>" : "") + "</div>";
  }

  function renderTopic(c, t) {
    document.title = t.title + " | " + c.title;
    var g = groupOf(t.id);
    var idx = c.topics.indexOf(t);
    var html = "<article class='topic' style='" + gStyle(g) + "'>" +
      "<div class='topic-band'><div class='ghost' aria-hidden='true'>" + pad(idx + 1) + "</div>" +
      "<div class='crumb'>" + esc(c.title) + " · " + esc(g.name) +
      " · נושא " + (idx + 1) + " מתוך " + c.topics.length + "</div>" +
      "<h2>" + esc(t.title) + "</h2></div>" +
      "<p class='lead'>" + esc(t.lead) + "</p>";
    var art = (window.TOPIC_ART || {})[t.id];
    if (art) {
      html += "<figure class='topic-art reveal'><h3 class='topic-art-title'>" +
        esc(art.title) + "</h3><div class='topic-art-stage'>" + art.svg + "</div>" +
        "<figcaption class='topic-art-caption'>" + esc(art.caption) + "</figcaption></figure>";
    }
    html += secHead("נקודות מפתח", t.points.length + " נקודות");
    html += "<ul class='points'>";
    t.points.forEach(function (p, i) {
      html += "<li class='reveal' style='--d:" + Math.min(i, 6) * 60 + "ms' data-n='" +
        pad(i + 1) + "'><span>" + esc(p) + "</span></li>";
    });
    html += "</ul>";
    var firstSentence = t.lead.split(". ")[0];
    if (firstSentence && firstSentence.length > 24) {
      html += "<div class='pull-quote reveal'><p>" + esc(firstSentence) + ".</p></div>";
    }
    if (t.table) {
      html += secHead("טבלת השוואה", "");
      html += "<div class='table-wrap reveal'><table><thead><tr>";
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
      html += "<div class='redflags reveal'><div class='rf-ghost' aria-hidden='true'>!</div>" +
        "<h3><svg viewBox='0 0 24 24' aria-hidden='true'><path d='M12 3 22 20 H2 Z' fill='none' " +
        "stroke='currentColor' stroke-width='2.2' stroke-linejoin='round'/>" +
        "<path d='M12 9.5 V14.5' stroke='currentColor' stroke-width='2.4' stroke-linecap='round'/>" +
        "<circle cx='12' cy='17.2' r='1.3' fill='currentColor'/></svg>דגלים אדומים</h3><ul>";
      t.redFlags.forEach(function (r) { html += "<li><span>" + esc(r) + "</span></li>"; });
      html += "</ul></div>";
    }
    if (t.questions && t.questions.length) {
      html += secHead("שאלות חזרה", "לחצו על כרטיס כדי להפוך אותו");
      html += "<div class='flip-grid'>";
      t.questions.forEach(function (qa, i) {
        html += "<button type='button' class='flip reveal' style='--d:" + i * 90 +
          "ms' aria-pressed='false' aria-label='שאלה " + (i + 1) + ", לחצו לחשיפת התשובה'>" +
          "<span class='flip-inner'>" +
          "<span class='face front'><span class='qnum'>" + pad(i + 1) + "</span>" +
          "<span class='qtext'>" + esc(qa.q) + "</span>" +
          "<span class='hint'>חשבו, ואז לחצו לחשיפה</span></span>" +
          "<span class='face back'><span class='qnum'>" + pad(i + 1) + "</span>" +
          "<span class='atext'>" + esc(qa.a) + "</span>" +
          "<span class='hint'>לחצו כדי לחזור לשאלה</span></span>" +
          "</span></button>";
      });
      html += "</div>";
    }
    var done = loadDone();
    var key = c.id + "/" + t.id;
    html += "<label class='done-row'><input type='checkbox' id='done-box'" +
      (done[key] ? " checked" : "") + "> סיימתי ללמוד את הנושא</label>";
    var qn = (window.QUESTIONS || []).filter(function (q) {
      return q.course === c.id && q.topic === t.id; }).length;
    if (qn) html += "<div><a class='topic-practice-link' href='?course=" + c.id +
      "&practice=1&topic=" + t.id + "'>תרגלו " + qn + " שאלות שחזור בנושא הזה ←</a></div>";
    html += "</article>";
    var prev = c.topics[idx - 1], next = c.topics[idx + 1];
    html += "<nav class='prev-next'>";
    html += prev
      ? "<a style='" + gStyle(groupOf(prev.id)) + "' href='?course=" + c.id + "&topic=" + prev.id +
        "'><small>הנושא הקודם · " + pad(idx) + "</small><b>" + esc(prev.title) + "</b></a>"
      : "<span></span>";
    html += next
      ? "<a class='next' style='" + gStyle(groupOf(next.id)) + "' href='?course=" + c.id + "&topic=" + next.id +
        "'><small>הנושא הבא · " + pad(idx + 2) + "</small><b>" + esc(next.title) + "</b></a>"
      : "<span></span>";
    html += "</nav>";
    main.innerHTML = html;
    document.querySelectorAll(".flip").forEach(function (f) {
      f.addEventListener("click", function () {
        f.classList.toggle("flipped");
        f.setAttribute("aria-pressed", f.classList.contains("flipped") ? "true" : "false");
      });
    });
    document.getElementById("done-box").addEventListener("change", function (e) {
      var d = loadDone();
      if (e.target.checked) d[key] = true; else delete d[key];
      saveDone(d);
      renderSide(c, t);
    });
  }

  /* אתחול לפי כתובת */
  if (!course) {
    renderHome();
    if (courseId) {
      var note = document.createElement("p");
      note.className = "no-results"; note.style.display = "block";
      note.textContent = "הקישור הוביל לקורס שלא קיים. הנה הקורסים שכן יש:";
      main.querySelector(".course-body").prepend(note);
    }
    return;
  }
  if (params.get("practice")) {
    side.style.display = "none";
    layout.classList.add("home");
    var titles = {};
    course.topics.forEach(function (t) { titles[t.id] = t.title; });
    window.Practice.render(main, course, titles,
      function (tid) { return gStyle(groupOf(tid)); },
      titles[topicId] ? topicId : null);
    return;
  }
  if (!topicId) { renderCourse(course); return; }
  var topic = course.topics.filter(function (t) { return t.id === topicId; })[0] || course.topics[0];
  renderSide(course, topic);
  renderTopic(course, topic);
  initReveal();
})();
