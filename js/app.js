"use strict";
/* אתר לימודים: ניווט נושאים, חיפוש, סימון נלמד, מצב כהה.
   הנתונים נטענים מקבצי data/*.js שמגדירים window.COURSES. */
(function () {
  var DONE_KEY = "tau-study-done";
  var THEME_KEY = "tau-study-theme";

  function loadDone() {
    try { return JSON.parse(localStorage.getItem(DONE_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function saveDone(d) { localStorage.setItem(DONE_KEY, JSON.stringify(d)); }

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

  var courses = window.COURSES || [];
  var params = new URLSearchParams(location.search);
  var courseId = params.get("course");
  var topicId = params.get("topic");
  var course = courses.filter(function (c) { return c.id === courseId; })[0];

  var side = document.getElementById("side");
  var main = document.getElementById("main");

  if (!course) { renderHome(); return; }
  var topic = course.topics.filter(function (t) { return t.id === topicId; })[0]
    || course.topics[0];
  renderSide(course, topic);
  renderTopic(course, topic);

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch];
    });
  }

  function renderHome() {
    side.style.display = "none";
    document.querySelector(".layout").style.gridTemplateColumns = "1fr";
    var html = "<h2 style='margin-top:0'>קורסים</h2><div class='course-cards'>";
    courses.forEach(function (c) {
      html += "<a class='course-card' href='?course=" + c.id + "'><h3>" +
        esc(c.title) + "</h3><p>" + esc(c.description) + "</p><p>" +
        c.topics.length + " נושאים</p></a>";
    });
    html += "</div>";
    main.innerHTML = html;
  }

  function renderSide(course, active) {
    var done = loadDone();
    var html = "<h2>" + esc(course.title) + "</h2>" +
      "<input class='search' id='search' type='search' placeholder='חיפוש בנושאים' aria-label='חיפוש בנושאים'>" +
      "<ul class='topic-list' id='topic-list'>";
    course.topics.forEach(function (t) {
      var key = course.id + "/" + t.id;
      html += "<li data-search='" + esc(t.title + " " + t.lead) + "'" +
        (done[key] ? " class='done'" : "") + ">" +
        "<a href='?course=" + course.id + "&topic=" + t.id + "'" +
        (t.id === active.id ? " class='active'" : "") + ">" +
        "<span class='done-mark'>✓</span><span>" + esc(t.title) + "</span></a></li>";
    });
    var doneCount = course.topics.filter(function (t) {
      return done[course.id + "/" + t.id];
    }).length;
    var pct = course.topics.length
      ? Math.round(doneCount / course.topics.length * 100) : 0;
    html += "</ul><div class='progress'>נלמדו " + doneCount + " מתוך " +
      course.topics.length + " נושאים<div class='progress-bar'>" +
      "<div class='progress-fill' style='width:" + pct + "%'></div></div></div>" +
      "<p style='margin:14px 0 0'><a href='./'>כל הקורסים</a></p>";
    side.innerHTML = html;
    document.getElementById("search").addEventListener("input", function (e) {
      var q = e.target.value.trim();
      document.querySelectorAll("#topic-list li").forEach(function (li) {
        li.style.display = !q || li.dataset.search.indexOf(q) !== -1 ? "" : "none";
      });
    });
  }

  function renderTopic(course, t) {
    document.title = t.title + " | " + course.title;
    var html = "<article class='topic'><h2>" + esc(t.title) + "</h2>" +
      "<p class='lead'>" + esc(t.lead) + "</p>";
    html += "<h3>נקודות מפתח</h3><ul>";
    t.points.forEach(function (p) { html += "<li>" + esc(p) + "</li>"; });
    html += "</ul>";
    if (t.table) {
      html += "<h3>טבלת השוואה</h3><table><thead><tr>";
      t.table.head.forEach(function (h) { html += "<th>" + esc(h) + "</th>"; });
      html += "</tr></thead><tbody>";
      t.table.rows.forEach(function (r) {
        html += "<tr>";
        r.forEach(function (c) { html += "<td>" + esc(c) + "</td>"; });
        html += "</tr>";
      });
      html += "</tbody></table>";
    }
    if (t.redFlags && t.redFlags.length) {
      html += "<div class='redflags'><h3>דגלים אדומים</h3><ul>";
      t.redFlags.forEach(function (r) { html += "<li>" + esc(r) + "</li>"; });
      html += "</ul></div>";
    }
    if (t.questions && t.questions.length) {
      html += "<h3>שאלות חזרה</h3>";
      t.questions.forEach(function (qa) {
        html += "<details class='qa'><summary>" + esc(qa.q) +
          "</summary><p>" + esc(qa.a) + "</p></details>";
      });
    }
    var done = loadDone();
    var key = course.id + "/" + t.id;
    html += "<label class='done-row'><input type='checkbox' id='done-box'" +
      (done[key] ? " checked" : "") + "> סיימתי ללמוד את הנושא</label>";
    html += "</article>";
    main.innerHTML = html;
    document.getElementById("done-box").addEventListener("change", function (e) {
      var d = loadDone();
      if (e.target.checked) d[key] = true; else delete d[key];
      saveDone(d);
      renderSide(course, t);
    });
  }
})();
