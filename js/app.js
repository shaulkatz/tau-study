"use strict";
/* אתר לימודים: חוויית למידה קולנועית. ניווט, חיפוש, סימון נלמד, מצב כהה/בהיר, גודל טקסט.
   הנתונים נטענים מקבצי data/*.js שמגדירים window.COURSES. */
(function () {
  var DONE_KEY = "tau-study-done";
  var THEME_KEY = "tau-study-theme-v2"; /* גרסה חדשה: כהה כברירת מחדל */
  var FONT_KEY = "tau-study-font-v2";
  var HERO = window.HERO_IMAGES || {}; /* תמונות גיבור כ־data URI, ראו data/assets.js */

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
  function rich(s) {
    return esc(s).replace(/\*\*([^*]+)\*\*/g, "<strong class='eng'>$1</strong>");
  }
  function clinicalOf(t) {
    return (window.TOPIC_CLINICAL || {})[t.id] || null;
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

  var fontSize = parseFloat(localStorage.getItem(FONT_KEY)) || 19.5;
  function applyFont() {
    fontSize = Math.min(23, Math.max(17, fontSize));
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
  var sideToggle = document.getElementById("side-toggle");
  var sideScrim = document.getElementById("side-scrim");
  var mobileNav = window.matchMedia("(max-width: 900px)");

  /* מגירת ניווט במובייל: התוכן ראשון, הניווט נפתח מכפתור צף */
  function syncDrawerA11y() {
    var open = document.body.classList.contains("side-open");
    if (sideToggle) sideToggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (mobileNav.matches && !open) {
      side.setAttribute("aria-hidden", "true");
      if ("inert" in side) side.inert = true;
    } else {
      side.removeAttribute("aria-hidden");
      if ("inert" in side) side.inert = false;
    }
  }
  function openSide() {
    document.body.classList.add("side-open");
    syncDrawerA11y();
    var closeBtn = side.querySelector(".side-close");
    if (closeBtn) closeBtn.focus();
  }
  function closeSide(returnFocus) {
    if (!document.body.classList.contains("side-open")) { syncDrawerA11y(); return; }
    document.body.classList.remove("side-open");
    syncDrawerA11y();
    if (returnFocus && sideToggle) sideToggle.focus();
  }
  function hideSide() {
    side.style.display = "none";
    document.body.classList.remove("has-side", "side-open");
    syncDrawerA11y();
  }
  if (sideToggle) sideToggle.addEventListener("click", openSide);
  if (sideScrim) sideScrim.addEventListener("click", function () { closeSide(true); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeSide(true);
  });
  if (mobileNav.addEventListener) mobileNav.addEventListener("change", function () {
    if (!mobileNav.matches) document.body.classList.remove("side-open");
    syncDrawerA11y();
  });

  /* מעבר מסך מתחיל מראש העמוד, אלא אם יש עוגן מפורש בכתובת */
  function scrollTop() {
    if (location.hash) return;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }

  /* האישון עוקב אחרי עכבר ומגע, עם החלקה */
  function initHeroPointer() {
    var hero = document.querySelector(".hero");
    var pupil = document.getElementById("pupil");
    if (!hero) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    function step() {
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      if (pupil) pupil.setAttribute("transform", "translate(" + (cx * 30) + "," + (cy * 24) + ")");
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

  /* אייקוני פרקים למסך הבית */
  var CHAPTER_ICONS = [
    "<svg viewBox='0 0 64 64' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round'><path d='M4 32C12 17 21 11 32 11s20 6 28 21c-8 15-17 21-28 21S12 47 4 32Z'/><circle cx='32' cy='32' r='11'/><circle cx='32' cy='32' r='4' fill='currentColor' stroke='none'/></svg>",
    "<svg viewBox='0 0 64 64' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round'><path d='M32 8 56 20 32 32 8 20Z'/><path d='M8 32 32 44 56 32'/><path d='M8 44 32 56 56 44'/></svg>",
    "<svg viewBox='0 0 64 64' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round'><circle cx='32' cy='32' r='22'/><path d='M32 32C26 24 20 20 13 19M32 32c6-8 12-12 19-13M32 32c-7 7-13 10-19 11M32 32c7 7 13 10 19 11'/><circle cx='32' cy='32' r='4.5' fill='currentColor' stroke='none'/></svg>",
    "<svg viewBox='0 0 64 64' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round'><path d='M8 40Q32 8 56 40'/><path d='M16 31l-5-9M26 24l-3-10M37 23l2-10M47 29l6-8'/><circle cx='32' cy='44' r='9'/><circle cx='32' cy='44' r='3.4' fill='currentColor' stroke='none'/></svg>",
    "<svg viewBox='0 0 64 64' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'><path d='M32 9 57 53H7Z'/><path d='M32 26v13'/><circle cx='32' cy='46' r='2.2' fill='currentColor' stroke='none'/></svg>"
  ];

  function starsHtml() {
    var out = "<div class='hh-stars' aria-hidden='true'>";
    for (var i = 0; i < 46; i++) {
      var x = (i * 37.7 + 11) % 100, y = (i * 23.3 + 7) % 100;
      var sz = 1.6 + (i % 3) * 1.1;
      out += "<i style='left:" + x.toFixed(1) + "%;top:" + y.toFixed(1) +
        "%;width:" + sz + "px;height:" + sz + "px;animation-delay:" +
        ((i % 9) * 0.42).toFixed(2) + "s'></i>";
    }
    return out + "</div>";
  }

  function irisHeroHtml(c) {
    var labels = [
      ["lbl-cornea", "קרנית", "Cornea", "cornea"],
      ["lbl-lens", "עדשה", "Lens", "cataract"],
      ["lbl-retina", "רשתית", "Retina", "retina"],
      ["lbl-angle", "זווית הניקוז", "Angle", "glaucoma"],
      ["lbl-neuro", "עצב הראייה", "Optic nerve", "neuro"]
    ];
    var byId = {};
    c.topics.forEach(function (t) { byId[t.id] = t; });
    var lbl = labels.filter(function (l) { return byId[l[3]]; }).map(function (l) {
      return "<a class='hh-label " + l[0] + "' href='?course=" + c.id + "&topic=" + l[3] +
        "' aria-label='" + l[1] + ": מעבר לנושא " + esc(byId[l[3]].title) + "'>" +
        "<span class='leader' aria-hidden='true'></span><span class='pin' aria-hidden='true'></span>" +
        "<b>" + l[1] + "</b><small>" + l[2] + "</small></a>";
    }).join("");
    var ticks = "";
    for (var i = 0; i < 72; i++) {
      var a = (i / 72) * Math.PI * 2, long = i % 6 === 0;
      var r1 = long ? 238 : 247;
      ticks += "<line x1='" + (260 + Math.cos(a) * r1) + "' y1='" + (260 + Math.sin(a) * r1) +
        "' x2='" + (260 + Math.cos(a) * 254) + "' y2='" + (260 + Math.sin(a) * 254) +
        "' stroke='rgba(245,239,224," + (long ? ".75" : ".38") + ")' stroke-width='" +
        (long ? 2.4 : 1.4) + "'/>";
    }
    return "<div class='hh-visual hh-anim' style='--d:120ms'><div class='iris-wrap'>" +
      "<div class='iris-glow' aria-hidden='true'></div>" +
      "<img class='iris-img' src='" + HERO.iris + "' " +
      "srcset='" + HERO.irisSmall + " 640w, " + HERO.iris + " 1024w' " +
      "sizes='(max-width:900px) 88vw, 660px' alt='קשתית עין מוארת בטיל וזהב' fetchpriority='high'>" +
      "<div class='iris-shade' aria-hidden='true'></div>" +
      "<div class='iris-flare' aria-hidden='true'></div>" +
      "<svg class='iris-rings' viewBox='0 0 520 520' aria-hidden='true'>" +
      "<g class='ring-a'>" + ticks + "</g>" +
      "<circle class='ring-b' cx='260' cy='260' r='228' fill='none' " +
      "stroke='rgba(230,179,77,.55)' stroke-width='2' stroke-dasharray='3 14'/>" +
      "</svg>" + lbl + "</div></div>";
  }

  function chapterCardsHtml(c) {
    var done = loadDone();
    var cards = GROUPS.map(function (g, gi) {
      var ts = c.topics.filter(function (t) { return g.topics.indexOf(t.id) !== -1; });
      if (!ts.length) return "";
      var dn = ts.filter(function (t) { return done[c.id + "/" + t.id]; }).length;
      var pct = Math.round(dn / ts.length * 100);
      var names = ts.map(function (t) { return t.title; }).join(" · ");
      return "<a class='chapter-card reveal' style='" + gStyle(g) + ";--d:" + (gi * 110) +
        "ms' href='?course=" + c.id + "&chapters=1#chapter-" + (gi + 1) + "'>" +
        "<span class='ch-num' aria-hidden='true'>" + pad(gi + 1) + "</span>" +
        "<span class='ch-ico' aria-hidden='true'>" + CHAPTER_ICONS[gi % CHAPTER_ICONS.length] + "</span>" +
        "<h4>" + esc(g.name) + "</h4><p>" + esc(names) + "</p>" +
        "<span class='ch-foot'><span class='ch-meta'><span>" + ts.length + " נושאים</span>" +
        "<span aria-hidden='true'>·</span><span>" + dn + "/" + ts.length + " נלמדו</span>" +
        "<span class='ch-go' aria-hidden='true'>←</span></span>" +
        "<span class='ch-bar'><i style='width:" + pct + "%'></i></span></span></a>";
    }).join("");
    return "<section class='chapters-strip' aria-label='חמשת פרקי הקורס'>" +
      "<div class='strip-head hh-anim' style='--d:740ms'><small>חמישה פרקים · ארבעה עשר נושאים</small>" +
      "<span>בחרו פרק, או לחצו על חלק בקשתית</span></div>" +
      "<div class='chapter-cards'>" + cards + "</div></section>";
  }

  /* ===== דף נחיתה כללי: בחירת קורס ===== */
  var COURSE_ICONS = {
    ophthalmology: "<svg viewBox='0 0 64 64' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round'><path d='M4 32C12 17 21 11 32 11s20 6 28 21c-8 15-17 21-28 21S12 47 4 32Z'/><circle cx='32' cy='32' r='11'/><circle cx='32' cy='32' r='4' fill='currentColor' stroke='none'/></svg>",
    psychiatry: "<svg viewBox='0 0 64 64' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'><path d='M22 56V44c-6-4-10-11-10-19C12 13 21 5 32 5s20 8 20 20c0 6-2 10-5 14l3 9h-9l-2 8'/><path d='M32 38s-7-4.6-7-10a4.2 4.2 0 0 1 7-3.2A4.2 4.2 0 0 1 39 28c0 5.4-7 10-7 10Z'/></svg>",
    neurology: "<svg viewBox='0 0 64 64' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round'><path d='M24 10a10 10 0 0 1 9 6 10 10 0 0 1 13 8 10 10 0 0 1-2 14 11 11 0 0 1-11 12 10 10 0 0 1-9-5 10 10 0 0 1-13-9 10 10 0 0 1 3-13A10 10 0 0 1 24 10Z'/><path d='M33 16v34M22 26c4 1 6 4 6 8M44 28c-4 0-7 3-8 7'/><circle cx='22' cy='26' r='2.4' fill='currentColor' stroke='none'/><circle cx='44' cy='28' r='2.4' fill='currentColor' stroke='none'/></svg>",
    ent: "<svg viewBox='0 0 64 64' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round'><path d='M44 14a17 17 0 1 0 6 32c-4 3-6 6-11 6a8 8 0 0 1-8-8'/><path d='M42 24a8 8 0 1 0 3 15c-2 2-4 3-6 2'/><path d='M14 22v20M8 28v8'/></svg>",
    rehabilitation: "<svg viewBox='0 0 64 64' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'><circle cx='36' cy='9' r='5'/><path d='M34 16 27 30l9 8 2 16M27 30l-9 6M36 38l11 5 3 11M34 20l11 6 9-2'/></svg>",
    professionalism: "<svg viewBox='0 0 64 64' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'><path d='M32 6 52 13v17c0 14-8 23-20 28C20 53 12 44 12 30V13Z'/><path d='m22 32 7 7 13-15'/></svg>",
    "breaking-bad-news": "<svg viewBox='0 0 64 64' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'><path d='M10 12h44v30H30l-12 10v-10h-8Z'/><path d='M32 34s-8-5.2-8-11a4.8 4.8 0 0 1 8-3.6A4.8 4.8 0 0 1 40 23c0 5.8-8 11-8 11Z'/></svg>",
    urology: "<svg viewBox='0 0 64 64' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'><path d='M32 6s16 18 16 32a16 16 0 1 1-32 0C16 24 32 6 32 6Z'/><path d='M25 40a7 7 0 0 0 7 7'/></svg>"
  };
  var COURSE_CATALOG = [
    { id: "ophthalmology", title: "רפואת עיניים", color: "#2fd3bd", deep: "#0b5d58",
      desc: "קרנית, עדשה, רשתית ועצב הראייה. סיכומים, איורים מונפשים ותרגול שחזורים." },
    { id: "psychiatry", title: "פסיכיאטריה", color: "#f06ba8", deep: "#a12c62",
      desc: "הפרעות מצב רוח, פסיכוזה, חרדה וטיפול תרופתי, מהאבחנה ועד המעקב." },
    { id: "neurology", title: "נוירולוגיה", color: "#57a8ff", deep: "#1663a6",
      desc: "שבץ, אפילפסיה, תנועה ומחלות נוירומוסקולריות, עם מיקום הנגע במרכז." },
    { id: "ent", title: "אף אוזן וגרון", color: "#e6b34d", deep: "#7d520d",
      desc: "אוזן, אף, סינוסים וגרון: דלקות, שמיעה, סחרחורת וגידולי ראש־צוואר." },
    { id: "rehabilitation", title: "שיקום", color: "#4ade80", deep: "#177245",
      desc: "שיקום נוירולוגי ואורתופדי, תפקוד, ניידות וחזרה לחיי היומיום." },
    { id: "professionalism", title: "מקצוענות ברפואה", color: "#f0c987", deep: "#8a5a10",
      desc: "אתיקה, תקשורת, עבודת צוות ואחריות מקצועית ביום־יום הקליני." },
    { id: "breaking-bad-news", title: "בשורה מרה", color: "#ff8a5c", deep: "#a8431c",
      desc: "איך מוסרים בשורה קשה: הכנה, שיחה, תגובות ומעקב אחרי המטופל." },
    { id: "urology", title: "אורולוגיה", color: "#38c8d8", deep: "#0e6d7a",
      desc: "ערמונית, אבנים, גידולי מערכת השתן ומצבי חירום אורולוגיים." }
  ];

  function renderLanding() {
    hideSide();
    layout.classList.add("home");
    document.title = "אתר לימודים | רפואה, אוניברסיטת תל אביב";
    var byId = {};
    courses.forEach(function (c) { byId[c.id] = c; });
    var active = COURSE_CATALOG.filter(function (c) { return byId[c.id]; });
    var eye = byId.ophthalmology;
    var p = eye ? progressOf(eye) : { done: 0, total: 0, pct: 0 };
    var done = loadDone();
    var nextTopic = eye ? eye.topics.filter(function (t) {
      return !done[eye.id + "/" + t.id]; })[0] : null;
    var qCount = (window.QUESTIONS || []).length;
    var topicCount = courses.reduce(function (a, c) { return a + c.topics.length; }, 0);
    var circ = 2 * Math.PI * 40;

    var labels =
      (eye ? "<a class='land-label lbl-land-eye' href='?course=ophthalmology'>" +
        "<span class='pin' aria-hidden='true'></span><b>רפואת עיניים</b><small>הקורס הפעיל</small></a>" : "") +
      "<span class='land-label soon lbl-land-brain' aria-hidden='true'>" +
      "<span class='pin'></span><b>נוירולוגיה</b><small>בקרוב</small></span>" +
      "<span class='land-label soon lbl-land-ear' aria-hidden='true'>" +
      "<span class='pin'></span><b>אף אוזן וגרון</b><small>בקרוב</small></span>";

    var html = "<section class='hero landing-hero'>" +
      "<img class='landing-bg' src='" + HERO.medicine + "' " +
      "srcset='" + HERO.medicineSmall + " 900w, " + HERO.medicine + " 1600w' " +
      "sizes='100vw' alt='' fetchpriority='high'>" +
      "<div class='landing-shade' aria-hidden='true'></div>" + starsHtml() +
      "<div class='hero-ghost' aria-hidden='true'>רפואה</div>" + labels +
      "<div class='landing-inner'><div class='landing-copy'>" +
      "<span class='hh-kicker hh-anim' style='--d:0ms'>" +
      "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M2 12h4l3-8 4 16 3-8h6'/></svg>" +
      "אוניברסיטת תל אביב · שנה ד׳ · סמסטר א׳</span>" +
      "<h2 class='hh-title hh-anim' style='--d:90ms'>לימודי<span class='line2'>רפואה</span></h2>" +
      "<p class='hh-sub hh-anim' style='--d:200ms'>סיכומים, איורים מונפשים ותרגול שחזורים</p>" +
      "<p class='hh-desc hh-anim' style='--d:290ms'>כל קורסי הסמסטר במקום אחד, בנויים ללמידה " +
      "מהירה לפני המבחן: חומר מסודר לפי נושא, המחשות שזזות, ושאלות אמיתיות ממועדים קודמים.</p>" +
      "<div class='hh-ctas hh-anim' style='--d:380ms'>" +
      (eye ? "<a class='hh-cta main' href='?course=ophthalmology'>" +
        "<span class='target'><svg viewBox='0 0 64 64' fill='none' stroke='currentColor' stroke-width='3.4' stroke-linecap='round' aria-hidden='true'><path d='M4 32C12 17 21 11 32 11s20 6 28 21c-8 15-17 21-28 21S12 47 4 32Z'/><circle cx='32' cy='32' r='10'/></svg></span>" +
        (p.done ? "להמשך רפואת עיניים" : "להתחיל ברפואת עיניים") + "</a>" : "") +
      "<a class='hh-cta ghost' href='#courses'>לכל הקורסים ↙</a></div>" +
      "<div class='hh-stats hh-anim' style='--d:470ms'>" +
      "<span><b>" + COURSE_CATALOG.length + "</b> קורסים בסמסטר</span>" +
      "<span><b>" + active.length + "</b> פעיל עכשיו</span>" +
      "<span><b>" + topicCount + "</b> סיכומי נושא</span>" +
      "<span><b>" + qCount + "</b> שאלות שחזור</span></div>" +
      (eye ? "<div class='hh-progress hh-anim' style='--d:560ms'>" +
        "<div class='hh-ring'><svg width='92' height='92' viewBox='0 0 92 92' aria-hidden='true'>" +
        "<defs><linearGradient id='hh-ring-grad' x1='0' y1='0' x2='1' y2='1'>" +
        "<stop offset='0%' stop-color='#2fd3bd'/><stop offset='100%' stop-color='#e6b34d'/></linearGradient></defs>" +
        "<circle class='ring-bg' cx='46' cy='46' r='40' fill='none' stroke-width='8'/>" +
        "<circle class='ring-fg' cx='46' cy='46' r='40' fill='none' stroke-width='8' " +
        "stroke-dasharray='" + circ + "' stroke-dashoffset='" + (circ * (1 - p.pct / 100)) + "'/></svg>" +
        "<b>" + p.pct + "%</b></div><div><h3>רפואת עיניים</h3>" +
        (nextTopic
          ? "<p>נלמדו " + p.done + " מתוך " + p.total + " נושאים. הבא בתור: " +
            esc(nextTopic.title) + "<br><a href='?course=ophthalmology&topic=" + nextTopic.id +
            "'>להמשך למידה ←</a></p>"
          : "<p>כל הנושאים נלמדו. זמן לחדד בתרגול.<br>" +
            "<a href='?course=ophthalmology&practice=1'>לתרגול שחזורים ←</a></p>") +
        "</div></div>" : "") +
      "</div></div>" +
      "<div class='scroll-cue'>גללו לקורסים</div></section>";

    var cards = COURSE_CATALOG.map(function (meta, i) {
      var c = byId[meta.id];
      var style = "--g:" + meta.color + ";--gd:" + meta.deep + ";--d:" + (i * 80) + "ms";
      var icon = "<span class='cc-ico' aria-hidden='true'>" + COURSE_ICONS[meta.id] + "</span>";
      if (!c) {
        return "<article class='course-card soon reveal' style='" + style +
          "' aria-label='" + esc(meta.title) + ", בקרוב'>" +
          "<span class='cc-num' aria-hidden='true'>" + pad(i + 1) + "</span>" + icon +
          "<h4>" + esc(meta.title) + "</h4><p>" + esc(meta.desc) + "</p>" +
          "<span class='cc-foot'><span class='cc-soon'>בקרוב</span>" +
          "<span class='cc-sem'>סמסטר א׳</span></span></article>";
      }
      var cp = progressOf(c);
      var cq = (window.QUESTIONS || []).filter(function (q) { return q.course === c.id; }).length;
      return "<a class='course-card active reveal' style='" + style +
        "' href='?course=" + c.id + "' aria-label='כניסה לקורס " + esc(meta.title) + "'>" +
        "<span class='cc-visual' aria-hidden='true'>" +
        "<img src='" + HERO.irisSmall + "' alt='' loading='lazy'></span>" +
        "<span class='cc-body'><span class='cc-num' aria-hidden='true'>" + pad(i + 1) + "</span>" +
        icon + "<span class='cc-live'>פעיל עכשיו</span>" +
        "<h4>" + esc(meta.title) + "</h4><p>" + esc(meta.desc) + "</p>" +
        "<span class='cc-meta'><span><b>" + c.topics.length + "</b> נושאים</span>" +
        "<span><b>" + cq + "</b> שאלות שחזור</span>" +
        "<span><b>" + cp.pct + "%</b> נלמד</span></span>" +
        "<span class='cc-bar'><i style='width:" + cp.pct + "%'></i></span>" +
        "<span class='cc-go'>כניסה לקורס ←</span></span></a>";
    }).join("");

    html += "<section class='courses-home' id='courses'>" +
      "<div class='chapters-head reveal'><div><small>שנה ד׳ · סמסטר א׳</small>" +
      "<h3>בחרו קורס</h3></div>" +
      "<p>רפואת עיניים כבר פתוחה עם כל החומר. שאר הקורסים ייפתחו באותו מבנה, " +
      "סיכומים לפי נושא, איורים ותרגול.</p></div>" +
      "<div class='course-cards'>" + cards + "</div>" +
      (eye ? practiceCta(eye) : "") + "</section>";
    main.innerHTML = html;
    initHeroPointer(); initReveal();
  }

  function renderCourseHome(c) {
    hideSide();
    layout.classList.add("home");
    document.title = c.title + " | אתר לימודים";
    var p = progressOf(c);
    var done = loadDone();
    var nextTopic = c.topics.filter(function (t) { return !done[c.id + "/" + t.id]; })[0];
    var qCount = (window.QUESTIONS || []).filter(function (q) { return q.course === c.id; }).length;
    var artCount = Object.keys(window.TOPIC_ART || {}).length;
    var circ = 2 * Math.PI * 40;
    var continueHtml = nextTopic
      ? "<p>הנושא הבא: " + esc(nextTopic.title) + "<br><a href='?course=" + c.id +
        "&topic=" + nextTopic.id + "'>" + (p.done ? "להמשך למידה" : "להתחיל ללמוד") + " ←</a></p>"
      : "<p>כל הנושאים נלמדו. זמן לחדד בתרגול.<br><a href='?course=" + c.id +
        "&practice=1'>לתרגול שחזורים ←</a></p>";

    var html = "<section class='hero home-hero'>" + starsHtml() +
      "<a class='back-landing hh-anim' style='--d:0ms' href='./'>→ כל הקורסים</a>" +
      "<div class='hero-ghost' aria-hidden='true'>עיניים</div>" +
      "<div class='hh-grid'>" + irisHeroHtml(c) +
      "<div class='hh-copy'>" +
      "<span class='hh-kicker hh-anim' style='--d:0ms'>" +
      "<svg viewBox='0 0 64 40' aria-hidden='true'><path d='M3 20C12 7 22 2 32 2s20 5 29 18c-9 13-19 18-29 18S12 33 3 20Z' fill='none' stroke='currentColor' stroke-width='3'/><circle cx='32' cy='20' r='10' fill='none' stroke='currentColor' stroke-width='3'/><circle cx='32' cy='20' r='4.5' fill='currentColor'/></svg>" +
      "אתר הלמידה לסטודנטים לרפואה</span>" +
      "<h2 class='hh-title hh-anim' style='--d:90ms'>רפואת<span class='line2'>עיניים</span></h2>" +
      "<p class='hh-sub hh-anim' style='--d:200ms'>סיכומים, איורים מונפשים ותרגול שחזורים</p>" +
      "<p class='hh-desc hh-anim' style='--d:290ms'>כל החומר למבחן במקום אחד, מסודר לפי מבנה העין " +
      "וממוקד קלינית. לוחצים על חלק בקשתית, קופצים לסיכום שלו.</p>" +
      "<div class='hh-search hh-anim' style='--d:380ms'>" +
      "<svg class='hh-search-ico' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.4' stroke-linecap='round' aria-hidden='true'><circle cx='10.5' cy='10.5' r='7'/><path d='M16 16 21 21'/></svg>" +
      "<input id='home-search' type='search' placeholder='חיפוש נושא…' aria-label='חיפוש נושא' autocomplete='off'>" +
      "<div class='hh-results' id='home-results' role='listbox' aria-label='תוצאות חיפוש'></div></div>" +
      "<div class='hh-ctas hh-anim' style='--d:470ms'>" +
      "<a class='hh-cta main' href='?course=" + c.id + "&practice=1'>" +
      "<span class='target'><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' aria-hidden='true'><circle cx='12' cy='12' r='9'/><circle cx='12' cy='12' r='5'/><circle cx='12' cy='12' r='1.4' fill='currentColor'/></svg></span>" +
      "תרגול שחזורים</a>" +
      "<a class='hh-cta ghost' href='?course=" + c.id + "&chapters=1'>לכל הפרקים ↙</a></div>" +
      "<div class='hh-stats hh-anim' style='--d:560ms'>" +
      "<span><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' aria-hidden='true'><path d='M5 4h13a1 1 0 0 1 1 1v15H6a1 1 0 0 1-1-1Z'/><path d='M5 16h14'/></svg><b>" +
      c.topics.length + "</b> סיכומי נושא</span>" +
      "<span><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' aria-hidden='true'><circle cx='12' cy='12' r='9'/><path d='M10 8.5 16 12l-6 3.5Z' fill='currentColor' stroke='none'/></svg><b>" +
      artCount + "</b> איורים מונפשים</span>" +
      "<span><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><circle cx='12' cy='12' r='9'/><path d='m8.5 12.5 2.5 2.5 4.5-5.5'/></svg><b>" +
      qCount + "</b> שאלות שחזור</span></div>" +
      "<div class='hh-progress hh-anim' style='--d:650ms'>" +
      "<div class='hh-ring'><svg width='92' height='92' viewBox='0 0 92 92' aria-hidden='true'>" +
      "<defs><linearGradient id='hh-ring-grad' x1='0' y1='0' x2='1' y2='1'>" +
      "<stop offset='0%' stop-color='#2fd3bd'/><stop offset='100%' stop-color='#e6b34d'/></linearGradient></defs>" +
      "<circle class='ring-bg' cx='46' cy='46' r='40' fill='none' stroke-width='8'/>" +
      "<circle class='ring-fg' cx='46' cy='46' r='40' fill='none' stroke-width='8' " +
      "stroke-dasharray='" + circ + "' stroke-dashoffset='" + (circ * (1 - p.pct / 100)) + "'/></svg>" +
      "<b>" + p.pct + "%</b></div>" +
      "<div><h3>התקדמות הלמידה</h3>" + continueHtml + "</div></div>" +
      "</div></div>" + chapterCardsHtml(c) + "</section>";

    html += "<div class='course-body'>" + practiceCta(c) + "</div>";
    main.innerHTML = html;
    initHeroPointer(); initReveal();

    /* חיפוש מהיר מהבית */
    var input = document.getElementById("home-search");
    var results = document.getElementById("home-results");
    input.addEventListener("input", function () {
      var q = input.value.trim();
      if (!q) { results.className = "hh-results"; results.innerHTML = ""; return; }
      var hits = c.topics.filter(function (t) {
        return topicSearchText(t).indexOf(q) !== -1;
      }).slice(0, 8);
      results.innerHTML = hits.length
        ? hits.map(function (t) {
            return "<a href='?course=" + c.id + "&topic=" + t.id + "' role='option'>" +
              esc(t.title) + "<small>" + esc(groupOf(t.id).name) + "</small></a>";
          }).join("")
        : "<div class='none'>לא נמצא נושא שמתאים לחיפוש.</div>";
      results.className = "hh-results open";
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { input.value = ""; results.className = "hh-results"; }
      if (e.key === "Enter") {
        var first = results.querySelector("a");
        if (first) location.href = first.getAttribute("href");
      }
    });
    document.addEventListener("click", function (e) {
      if (!results.contains(e.target) && e.target !== input)
        results.className = "hh-results";
    });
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
      ";--d:" + delay + "ms' data-search='" + esc(topicSearchText(t)) +
      "' href='?course=" + c.id + "&topic=" + t.id + "'>" +
      "<span class='big-num'>" + pad(idx + 1) + "</span><h4>" + esc(t.title) + "</h4>" +
      "<p>" + esc(t.lead) + "</p>" +
      "<span class='foot'><span>" + (t.chapter ? readingMinutes(t) + " דקות קריאה · " : t.points.length + " נקודות מפתח · ") +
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
    hideSide();
    layout.classList.add("home");
    document.title = c.title + " | אתר לימודים";
    var p = progressOf(c);
    var totalQ = c.topics.reduce(function (a, t) { return a + (t.questions ? t.questions.length : 0); }, 0);
    var circ2 = 2 * Math.PI * 34;
    var html = "<section class='chapters-banner'>" + starsHtml() +
      "<div class='cb-iris' aria-hidden='true'><img src='" + HERO.irisSmall +
      "' alt='' loading='lazy'><span class='cb-ring'></span></div>" +
      "<div class='cb-copy'><nav class='crumb-nav' aria-label='ניווט חזרה'>" +
      "<a href='./'>כל הקורסים</a><span aria-hidden='true'>/</span>" +
      "<a href='?course=" + c.id + "'>" + esc(c.title) + "</a><span aria-hidden='true'>/</span>" +
      "<span aria-current='page'>הפרקים</span></nav>" +
      "<span class='hh-kicker'>קלרקשיפ · סמסטר א׳ · חמישה פרקים</span>" +
      "<h2 class='cb-title'>רפואת <span>עיניים</span></h2>" +
      "<p class='cb-desc'>" + esc(c.description) + "</p>" +
      "<div class='cb-stats'><span><b>" + p.total + "</b> נושאים</span>" +
      "<span><b>" + totalQ + "</b> שאלות חזרה</span>" +
      "<span><b>" + p.done + "</b> נלמדו</span></div></div>" +
      "<div class='cb-progress'><div class='hh-ring'><svg width='84' height='84' viewBox='0 0 84 84' aria-hidden='true'>" +
      "<defs><linearGradient id='cb-ring-grad' x1='0' y1='0' x2='1' y2='1'>" +
      "<stop offset='0%' stop-color='#2fd3bd'/><stop offset='100%' stop-color='#e6b34d'/></linearGradient></defs>" +
      "<circle class='ring-bg' cx='42' cy='42' r='34' fill='none' stroke-width='8'/>" +
      "<circle class='ring-fg cb-fg' cx='42' cy='42' r='34' fill='none' stroke-width='8' " +
      "stroke-dasharray='" + circ2 + "' stroke-dashoffset='" + (circ2 * (1 - p.pct / 100)) + "'/></svg>" +
      "<b>" + p.pct + "%</b></div><span>מהקורס נלמד</span></div></section>";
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
      html += "<section class='chapter' id='chapter-" + (gi + 1) + "' style='" + gStyle(g) + "'>" +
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
    if (location.hash) {
      var anchor = document.querySelector(location.hash);
      if (anchor) setTimeout(function () { anchor.scrollIntoView({ behavior: "smooth" }); }, 60);
    }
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
    side.style.display = "";
    document.body.classList.add("has-side");
    var done = loadDone();
    var p = progressOf(c);
    var circ = 2 * Math.PI * 26;
    var html = "<button type='button' class='side-close' aria-label='סגירת תפריט הנושאים'>×</button>" +
      "<h2>" + esc(c.title) + "</h2><p class='side-sub'>סיכומים לפי נושא</p>" +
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
      "<a class='side-home' href='?course=" + c.id + "&chapters=1'>← כל הפרקים בקורס</a>" +
      "<a class='side-home' href='?course=" + c.id + "'>← מסך הקורס</a>" +
      "<a class='side-home' href='./'>→ כל הקורסים</a>";
    side.innerHTML = html;
    syncDrawerA11y();
    side.querySelector(".side-close").addEventListener("click", function () { closeSide(true); });
    side.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () { closeSide(false); });
    });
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
    return "<li data-search='" + esc(topicSearchText(t)) + "'" +
      (done[key] ? " class='done'" : "") + " style='" + gStyle(g) + "'>" +
      "<a href='?course=" + c.id + "&topic=" + t.id + "'" +
      (t.id === active.id ? " class='active'" : "") + ">" +
      "<span class='done-mark'>✓</span><span>" + esc(t.title) + "</span></a></li>";
  }

  function secHead(title, meta) {
    return "<div class='sec-head reveal'><h3>" + title + "</h3><span class='rule'></span>" +
      (meta ? "<span>" + meta + "</span>" : "") + "</div>";
  }


  function stepsOf(t) {
    return (window.TOPIC_STEPS || {})[t.id] || null;
  }
  function chapterText(t) {
    var sd = stepsOf(t);
    if (sd) {
      var sp = [];
      (sd.glossary || []).forEach(function (g) { sp.push(g[0], g[1]); });
      (sd.steps || []).forEach(function (st) {
        sp.push(st.part || "", st.h);
        sp = sp.concat(st.body || []);
        if (st.term) sp.push(st.term[0], st.term[1]);
        sp.push(st.example || "", st.recap || "", st.partSummary || "");
        if (st.art) { sp = sp.concat(st.art.labels || []); sp.push(st.art.caption || ""); }
        if (st.check) sp.push(st.check.q, st.check.a);
      });
      if (t.chapter && t.chapter.case) sp.push(t.chapter.case.title, t.chapter.case.text);
      if (t.chapter && t.chapter.bridge) sp.push(t.chapter.bridge);
      var clin = clinicalOf(t);
      if (clin) {
        sp = sp.concat(clin.approach || [], clin.examFocus || []);
        (clin.approachBullets || []).forEach(function (b) { sp.push(b[0], b[1]); });
        (clin.numbers || []).forEach(function (n) { sp.push(n[0], n[1], n[2]); });
        (clin.distinctions || []).forEach(function (d) { sp.push(d[0], d[1], d[2]); });
        Object.keys(clin.stepBullets || {}).forEach(function (k) {
          clin.stepBullets[k].forEach(function (b) { sp.push(b[0], b[1]); });
        });
      }
      return sp.join(" ").replace(/\*\*/g, "");
    }
    if (!t.chapter) return "";
    var parts = (t.chapter.intro || []).slice();
    (t.chapter.sections || []).forEach(function (sec) {
      parts.push(sec.h); parts = parts.concat(sec.paras || []);
    });
    if (t.chapter.case) parts.push(t.chapter.case.title, t.chapter.case.text);
    if (t.chapter.bridge) parts.push(t.chapter.bridge);
    return parts.join(" ");
  }
  function topicSearchText(t) { return t.title + " " + t.lead + " " + chapterText(t); }
  function readingMinutes(t) {
    var words = chapterText(t).split(/\s+/).filter(Boolean).length;
    return Math.max(2, Math.round(words / 170));
  }
  /* תמונה ריאליסטית עם תוויות עברית מעליה, בתחילת הפרק */
  function photoStageHtml(p) {
    return "<div class='topic-photo-stage'><img src='" + p.src + "' alt='" +
      esc(p.title) + "' loading='lazy'>" +
      (p.labels || []).map(function (l) {
        return "<span class='photo-label' style='left:" + l[1] + "%;top:" + l[2] +
          "%'><i aria-hidden='true'></i>" + esc(l[0]) + "</span>";
      }).join("") + "</div>";
  }
  function photoHtml(t) {
    var p = (window.TOPIC_PHOTOS || {})[t.id];
    if (!p) return "";
    var extraKey = t.id === "glaucoma" ? "normal-fundus" :
      t.id === "retina" ? "oct" : null;
    var extra = extraKey ? (window.EXTRA_PHOTOS || {})[extraKey] : null;
    var html = "<figure class='topic-photo reveal'><h3 class='topic-photo-title'>" +
      esc(p.title) + "</h3><div class='topic-photo-grid" + (extra ? " pair" : "") + "'>" +
      photoStageHtml(p);
    if (extra) html += photoStageHtml(extra);
    html += "</div><figcaption class='topic-photo-caption'>" + esc(p.caption) +
      (extra ? " " + esc(extra.caption) : "") +
      "<small>תמונה ריאליסטית שנוצרה להמחשה לימודית, לא צילום של מטופל אמיתי. האיור הסכמטי בהמשך הפרק מסביר את המנגנון.</small>" +
      "</figcaption></figure>";
    return html;
  }

  function artHtml(t) {
    var art = (window.TOPIC_ART || {})[t.id];
    if (!art) return "";
    return "<figure class='topic-art reveal'><h3 class='topic-art-title'>" +
      esc(art.title) + "</h3><div class='topic-art-stage'>" + art.svg + "</div>" +
      "<figcaption class='topic-art-caption'>" + esc(art.caption) + "</figcaption></figure>";
  }

  function glossaryHtml(sd) {
    if (!sd.glossary || !sd.glossary.length) return "";
    return "<section class='glossary-box reveal' id='glossary'><h3>מושגים שכדאי להכיר לפני שמתחילים</h3>" +
      "<p>אלה המילים שנפגוש בפרק. לא צריך לשנן עכשיו. בכל פעם שמונח חדש יופיע, נסביר אותו שוב במילים פשוטות.</p>" +
      "<dl class='glossary-grid'>" + sd.glossary.map(function (g) {
        return "<div><dt>" + esc(g[0]) + "</dt><dd>" + esc(g[1]) + "</dd></div>";
      }).join("") + "</dl></section>";
  }
  function stepArtHtml(st) {
    if (!st.art || !window.stepArt) return "";
    return "<figure class='step-art'><div class='step-art-stage'>" + window.stepArt(st.art) +
      "</div>" + (st.art.caption ? "<figcaption>" + esc(st.art.caption) + "</figcaption>" : "") +
      "</figure>";
  }
  function leadBulletsHtml(items, cls) {
    if (!items || !items.length) return "";
    return "<ul class='lead-bullets " + (cls || "") + "'>" + items.map(function (b) {
      return "<li><strong>" + rich(b[0]) + "</strong> " + rich(b[1]) + "</li>";
    }).join("") + "</ul>";
  }
  function approachHtml(clin) {
    if (!clin || !clin.approach) return "";
    return "<section class='approach-box reveal' id='approach'>" +
      "<div class='approach-kicker'>גישה קלינית</div>" +
      "<h3>איך ניגשים לנושא הזה במרפאה ובמבחן</h3>" +
      clin.approach.map(function (para) { return "<p>" + rich(para) + "</p>"; }).join("") +
      leadBulletsHtml(clin.approachBullets, "approach-bullets") + "</section>";
  }
  function examHtml(clin) {
    if (!clin) return "";
    var html = "";
    if (clin.numbers && clin.numbers.length) {
      html += "<section class='numbers-box reveal' id='numbers'><h3>מספרים וספים שצריך לדעת</h3>" +
        "<div class='numbers-grid'>" + clin.numbers.map(function (n) {
          return "<div class='number-row'><span class='number-label'>" + rich(n[0]) +
            "</span><strong class='number-value'>" + rich(n[1]) + "</strong>" +
            "<span class='number-meaning'>" + rich(n[2]) + "</span></div>";
        }).join("") + "</div></section>";
    }
    if (clin.distinctions && clin.distinctions.length) {
      html += "<section class='distinctions-box reveal' id='distinctions'><h3>הבחנות שמבלבלות במבחן</h3>" +
        clin.distinctions.map(function (d) {
          return "<div class='distinction'><div class='distinction-pair'><strong>" + rich(d[0]) +
            "</strong><span class='distinction-vs'>מול</span><strong>" + rich(d[1]) +
            "</strong></div><p>" + rich(d[2]) + "</p></div>";
        }).join("") + "</section>";
    }
    if (clin.examFocus && clin.examFocus.length) {
      html += "<section class='exam-box reveal' id='exam'><div class='exam-kicker'>דגשים למבחן</div>" +
        "<h3>מה באמת שואלים על זה</h3><ul class='exam-list'>" +
        clin.examFocus.map(function (f) { return "<li>" + rich(f) + "</li>"; }).join("") +
        "</ul></section>";
    }
    return html;
  }
  function stepsHtml(sd, clin) {
    var html = "<p class='steps-intro'>נלמד את הנושא <strong>צעד אחד בכל פעם</strong>. " +
      "בכל צעד יש רעיון אחד, הסבר קצר, דוגמה ואיור. אם משהו לא ברור, חזרו צעד אחד אחורה לפני שממשיכים.</p>";
    var partNo = 0;
    (sd.steps || []).forEach(function (st, i) {
      if (st.part) {
        partNo += 1;
        html += "<div class='step-part reveal'><small>חלק " + partNo + "</small><h3>" +
          esc(st.part) + "</h3></div>";
      }
      html += "<section class='step-card reveal' id='step-" + i + "'>" +
        "<div class='step-head'><div class='step-num' aria-hidden='true'>" + (i + 1) + "</div>" +
        "<div><div class='step-kicker'>צעד " + (i + 1) + " מתוך " + sd.steps.length + "</div>" +
        "<h4>" + esc(st.h) + "</h4></div></div>" +
        "<div class='step-body'>" +
        (st.body || []).map(function (para) { return "<p>" + rich(para) + "</p>"; }).join("") +
        "</div>" +
        leadBulletsHtml(clin && clin.stepBullets ? clin.stepBullets[String(i)] : null, "step-bullets");
      if (st.term) {
        html += "<div class='step-term'><b>מושג חדש: " + esc(st.term[0]) + "</b>" +
          esc(st.term[1]) + "</div>";
      }
      if (st.example) {
        html += "<div class='step-example'><b>דוגמה שתעזור לזכור</b>" + esc(st.example) + "</div>";
      }
      html += stepArtHtml(st);
      if (st.recap) {
        html += "<div class='step-recap'><b>במשפט אחד</b>" + esc(st.recap) + "</div>";
      }
      if (st.check) {
        html += "<details class='step-check'><summary>בדיקת הבנה: " + esc(st.check.q) +
          "</summary><p>" + esc(st.check.a) + "</p></details>";
      }
      html += "</section>";
      if (st.partSummary) {
        html += "<aside class='part-summary reveal'><b>סיכום החלק</b>" +
          esc(st.partSummary) + "</aside>";
      }
    });
    return html;
  }

  function renderTopic(c, t) {
    document.title = t.title + " | " + c.title;
    var g = groupOf(t.id);
    var idx = c.topics.indexOf(t);
    var html = "<article class='topic' style='" + gStyle(g) + "'>" +
      "<div class='topic-band'><div class='ghost' aria-hidden='true'>" + pad(idx + 1) + "</div>" +
      "<div class='crumb'><a href='./'>כל הקורסים</a> · <a href='?course=" + c.id + "'>" + esc(c.title) + "</a> · " + esc(g.name) +
      " · נושא " + (idx + 1) + " מתוך " + c.topics.length + "</div>" +
      "<h2>" + esc(t.title) + "</h2></div>" + photoHtml(t);
    if (t.chapter) {
      var ch = t.chapter;
      var sd = stepsOf(t);
      if (sd && sd.steps && sd.steps.length) {
        html += "<div class='chapter-meta'><span><b>" + readingMinutes(t) +
          "</b> דקות קריאה</span><span><b>" + sd.steps.length +
          "</b> צעדים קטנים</span><span>מושגים מוסברים, איור בכל צעד</span></div>";
        var clin = clinicalOf(t);
        var tocParts = [];
        sd.steps.forEach(function (st, i) {
          if (st.part) tocParts.push({ part: st.part, i: i });
        });
        html += "<nav class='chapter-toc toc-hier' aria-label='תוכן עניינים של הפרק'>" +
          (clin ? "<a class='toc-main' href='#approach'>גישה קלינית</a>" : "") +
          "<a class='toc-main' href='#glossary'>מושגים</a>" +
          tocParts.map(function (tp) {
            return "<a class='toc-part' href='#step-" + tp.i + "'>" + esc(tp.part) + "</a>";
          }).join("") +
          "<a class='toc-main' href='#summary-art'>איור מסכם</a>" +
          (clin ? "<a class='toc-main' href='#numbers'>מספרים וספים</a>" +
            "<a class='toc-main' href='#exam'>דגשים למבחן</a>" : "") +
          "<a class='toc-main' href='#redflags'>דגלים אדומים</a></nav>" +
          "<details class='toc-steps'><summary>כל הצעדים בפרק</summary><nav class='chapter-toc' aria-label='צעדי הפרק'>" +
          sd.steps.map(function (st, i) {
            return "<a href='#step-" + i + "'>" + (i + 1) + ". " + esc(st.h) + "</a>";
          }).join("") + "</nav></details>";
        html += approachHtml(clin);
        html += glossaryHtml(sd);
        html += stepsHtml(sd, clin);
        html += "<div id='summary-art'>" + secHead("איור מסכם של הנושא", "כל התמונה ביחד") + "</div>";
        html += artHtml(t);
        html += examHtml(clin);
      } else {
        html += "<div class='chapter-meta'><span><b>" + readingMinutes(t) +
          "</b> דקות קריאה</span><span><b>" + ch.sections.length +
          "</b> חלקים בפרק</span><span>איור מסביר בתוך הטקסט</span></div>";
        html += "<nav class='chapter-toc' aria-label='תוכן הפרק'>" +
          ch.sections.map(function (sec, i) {
            return "<a href='#sec-" + i + "'>" + esc(sec.h) + "</a>";
          }).join("") + "</nav>";
        html += "<div class='chapter-body chapter-intro'>" +
          ch.intro.map(function (para) { return "<p>" + esc(para) + "</p>"; }).join("") + "</div>";
        var artPlaced = false;
        ch.sections.forEach(function (sec, i) {
          html += "<section class='chapter-sec' id='sec-" + i + "'><h3><span class='sec-num'>חלק " +
            (i + 1) + " מתוך " + ch.sections.length + "</span>" + esc(sec.h) + "</h3>" +
            "<div class='chapter-body'>" +
            sec.paras.map(function (para) { return "<p>" + esc(para) + "</p>"; }).join("") +
            "</div>";
          if (sec.art && !artPlaced) { html += artHtml(t); artPlaced = true; }
          html += "</section>";
        });
        if (!artPlaced) html += artHtml(t);
      }
      if (ch.case) {
        html += "<aside class='case-box reveal'><div class='case-kicker'>מהמרפאה</div><h3>" +
          esc(ch.case.title) + "</h3><p>" + esc(ch.case.text) + "</p></aside>";
      }
    } else {
      html += "<p class='lead'>" + esc(t.lead) + "</p>" + artHtml(t);
      html += secHead("נקודות מפתח", t.points.length + " נקודות");
      html += "<ul class='points'>";
      t.points.forEach(function (pt, i) {
        html += "<li class='reveal' style='--d:" + Math.min(i, 6) * 60 + "ms' data-n='" +
          pad(i + 1) + "'><span>" + esc(pt) + "</span></li>";
      });
      html += "</ul>";
    }
    if (t.table) {
      html += secHead("השוואה שעושה סדר", "");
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
    if (t.chapter && t.chapter.bridge) {
      html += "<div class='bridge-box reveal'><h3>לאן זה מתחבר</h3><p>" +
        esc(t.chapter.bridge) + "</p></div>";
    }
    if (t.redFlags && t.redFlags.length) {
      html += "<div class='redflags reveal' id='redflags'><div class='rf-ghost' aria-hidden='true'>!</div>" +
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

  /* אתחול לפי כתובת: נחיתה כללית, מסך קורס, פרקים, נושא, תרגול */
  if (!course) {
    renderLanding();
    scrollTop();
    if (courseId) {
      var note = document.createElement("p");
      note.className = "landing-note"; note.setAttribute("role", "alert");
      note.textContent = "הקישור הוביל לקורס שלא קיים. הנה הקורסים שכן יש:";
      var anchor = document.getElementById("courses");
      if (anchor) anchor.prepend(note);
    }
    return;
  }
  if (params.get("practice")) {
    hideSide();
    layout.classList.add("home");
    var titles = {};
    course.topics.forEach(function (t) { titles[t.id] = t.title; });
    window.Practice.render(main, course, titles,
      function (tid) { return gStyle(groupOf(tid)); },
      titles[topicId] ? topicId : null);
    scrollTop();
    return;
  }
  if (!topicId) {
    if (params.get("chapters")) renderCourse(course);
    else renderCourseHome(course);
    scrollTop();
    return;
  }
  var topic = course.topics.filter(function (t) { return t.id === topicId; })[0] || course.topics[0];
  renderSide(course, topic);
  renderTopic(course, topic);
  scrollTop();
  initReveal();
})();
