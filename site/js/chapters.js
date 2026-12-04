/* chapters.js: pinned history chapters with a step rail (madegood #19–21).
   Scrolling through the section moves through the chapters; the rail fills
   and its steps jump to a chapter. */
(function () {
  "use strict";
  var MO = window.MO;
  var u = MO.util;

  MO.define("chapters", function () {
    var section = u.qs("[data-chapters]");
    if (!section) return;
    var chapters = u.qsa("[data-chapter]", section);
    var pics = u.qsa(".chapters__pic", section);
    var steps = u.qsa("[data-chapter-step]", section);
    var n = chapters.length;
    var active = -1;

    function show(i) {
      if (i === active) return;
      active = i;
      chapters.forEach(function (c, j) { c.classList.toggle("is-on", j === i); c.setAttribute("aria-hidden", String(j !== i)); });
      pics.forEach(function (p, j) { p.classList.toggle("is-on", j === i); });
      steps.forEach(function (s, j) { s.classList.toggle("is-on", j === i); s.setAttribute("aria-current", j === i ? "step" : "false"); });
    }

    steps.forEach(function (step, i) {
      step.addEventListener("click", function () {
        var travel = section.offsetHeight - window.innerHeight;
        var top = section.getBoundingClientRect().top + window.scrollY + travel * ((i + 0.5) / n);
        window.scrollTo({ top: top, behavior: u.reduced() ? "auto" : "smooth" });
      });
    });

    MO.onScroll(function (s) {
      var r = section.getBoundingClientRect();
      if (!u.inView(r, s.vh, 50)) return;
      var p = u.progressPinned(r, s.vh) * n;
      show(Math.min(n - 1, Math.floor(p)));
      steps.forEach(function (st, i) { st.style.setProperty("--fill", u.clamp(p - i).toFixed(3)); });
    });
    show(0);
  });
})();
