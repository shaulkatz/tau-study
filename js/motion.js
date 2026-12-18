"use strict";
/* תנועה ומחוות: החלקה בין נושאים ושאלות, הטיית כרטיסים, רצועת נושאים חיה. */
(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarse = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  var main = document.getElementById("main");
  if (!main) return;

  /* רצועת נושאים נעה מתחת למסך הפתיחה */
  function addMarquee() {
    var hero = main.querySelector(".hero");
    if (!hero || main.querySelector(".topic-marquee")) return;
    var names = [];
    if (!new URLSearchParams(location.search).get("course")) {
      names = ["רפואת עיניים", "פסיכיאטריה", "נוירולוגיה", "אף אוזן וגרון",
        "שיקום", "מקצוענות ברפואה", "בשורה מרה", "אורולוגיה"];
    } else {
      (window.COURSES || []).forEach(function (c) {
        c.topics.forEach(function (t) { names.push(t.title); });
      });
    }
    if (!names.length) return;
    var seq = names.map(function (n) { return "<span>" + n + "</span><b>·</b>"; }).join("");
    var div = document.createElement("div");
    div.className = "topic-marquee";
    div.setAttribute("aria-hidden", "true");
    div.innerHTML = "<div class='track'>" + seq + seq + "</div>";
    hero.after(div);
  }

  /* הטיה עדינה לכרטיסים בעכבר */
  function addTilt() {
    if (reduced || coarse) return;
    main.querySelectorAll(".topic-card,.course-feature,.practice-cta,.chapter-card,.course-card").forEach(function (card) {
      if (card.dataset.tilt) return;
      card.dataset.tilt = "1";
      card.addEventListener("mousemove", function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.classList.add("tilting");
        card.style.transform = "perspective(900px) rotateY(" + (x * -5) + "deg) rotateX(" +
          (y * 5) + "deg) translateY(-4px)";
      });
      card.addEventListener("mouseleave", function () {
        card.classList.remove("tilting");
        card.style.transform = "";
      });
    });
  }

  /* החלקה: בנושא בין קודם/הבא, בתרגול בין שאלות */
  var startX = 0, startY = 0, tracking = false;
  main.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) return;
    startX = e.touches[0].clientX; startY = e.touches[0].clientY; tracking = true;
  }, { passive: true });
  main.addEventListener("touchend", function (e) {
    if (!tracking) return;
    tracking = false;
    var dx = e.changedTouches[0].clientX - startX;
    var dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) < 72 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    /* RTL: החלקה שמאלה = קדימה, ימינה = אחורה */
    var forward = dx < 0;
    var target = null;
    var nextBtn = document.getElementById("p-next");
    var prevBtn = document.getElementById("p-prev");
    if (nextBtn || prevBtn) {
      target = forward ? nextBtn : prevBtn;
      /* בתרגול לא מדלגים על שאלה שלא נענתה */
      if (forward && nextBtn && document.querySelector(".p-hint")) return;
    } else {
      var nav = main.querySelector(".prev-next");
      if (nav) {
        var links = nav.querySelectorAll("a");
        target = forward ? nav.querySelector("a.next") : links[0];
        if (!forward && target && target.classList.contains("next")) target = null;
      }
    }
    if (target) {
      sessionStorage.setItem("tau-swipe", forward ? "left" : "right");
      target.click();
    }
  }, { passive: true });

  /* רמז החלקה במסך מגע בתחתית נושא */
  function addSwipeHint() {
    if (!coarse) return;
    var nav = main.querySelector(".prev-next");
    if (nav && !main.querySelector(".swipe-hint")) {
      var hint = document.createElement("p");
      hint.className = "swipe-hint";
      hint.textContent = "אפשר להחליק הצידה כדי לעבור בין נושאים";
      nav.before(hint);
    }
  }

  var dir = sessionStorage.getItem("tau-swipe");
  if (dir && !reduced) {
    main.classList.add(dir === "left" ? "swipe-left" : "swipe-right");
    sessionStorage.removeItem("tau-swipe");
  }

  function refresh() { addMarquee(); addTilt(); addSwipeHint(); }
  refresh();
  new MutationObserver(function () { refresh(); })
    .observe(main, { childList: true });
})();
