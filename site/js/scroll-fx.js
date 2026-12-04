/* scroll-fx.js: scroll-linked effects. Each writes CSS custom properties and
   lets the stylesheet do the drawing.
   - hero fade        (casamomo S1)   --hp on [data-hero]
   - statement fill   (casamomo S3 + madegood #23) per-word --o on [data-fill]
   - arch grow        (casamomo S4)   --p on [data-arch]
   - pillars rise     (casamomo S12)  --p on [data-pillars]
   - parallax         (madegood #18)  --py on [data-parallax]
   - signoff letters  (madegood #35)  --up per letter in [data-signoff] */
(function () {
  "use strict";
  var MO = window.MO;
  var u = MO.util;
  var WORD_MIN = 0.16;
  var FILL_SPREAD = 5;

  MO.define("hero-fade", function () {
    var hero = u.qs("[data-hero]");
    if (!hero || u.reduced()) return;
    var sticky = u.qs("[data-hero-sticky]", hero);
    MO.onScroll(function (s) {
      var p = u.clamp(s.y / s.vh);
      hero.style.setProperty("--hp", p.toFixed(4));
      sticky.style.visibility = p >= 1 ? "hidden" : "";
    });
  });

  MO.define("statement-fill", function () {
    u.qsa("[data-fill]").forEach(function (el) {
      var words = u.splitWords(el, function (word) {
        var s = document.createElement("span");
        s.className = "w";
        s.textContent = word;
        return s;
      });
      if (u.reduced()) { el.querySelectorAll(".w, [data-pic]").forEach(function (n) { n.style.setProperty("--o", 1); }); return; }
      // parts in reading order: words and inline photos
      var parts = u.qsa(".w, [data-pic]", el);
      var n = parts.length;
      MO.onScroll(function (s) {
        var r = el.getBoundingClientRect();
        if (!u.inView(r, s.vh, s.vh * 0.5)) return;
        var start = s.vh * 0.86;
        var end = s.vh * 0.42;
        var p = u.clamp((start - r.top) / (start - end + r.height)) * (n + FILL_SPREAD);
        for (var i = 0; i < n; i++) {
          var on = u.clamp((p - i) / FILL_SPREAD);
          var isPic = parts[i].hasAttribute("data-pic");
          parts[i].style.setProperty("--o", (isPic ? on : WORD_MIN + on * (1 - WORD_MIN)).toFixed(3));
        }
      });
      return words;
    });
  });

  MO.define("arch", function () {
    u.qsa("[data-arch]").forEach(function (el) {
      if (u.reduced()) { el.style.setProperty("--p", 1); return; }
      MO.onScroll(function (s) {
        var r = el.getBoundingClientRect();
        if (!u.inView(r, s.vh, 50)) return;
        // grows while it enters and through the first 70% of the pin, then holds
        var enter = u.clamp((s.vh - r.top) / s.vh) * 0.35;
        var pinned = u.progressPinned(r, s.vh) / 0.7 * 0.65;
        el.style.setProperty("--p", u.clamp(enter + pinned).toFixed(4));
      });
    });
  });

  MO.define("pillars", function () {
    var el = u.qs("[data-pillars]");
    if (!el || u.reduced()) return;
    var cards = u.qsa(".pillar", el);
    MO.onScroll(function (s) {
      var r = el.getBoundingClientRect();
      if (!u.inView(r, s.vh, 100)) return;
      var p = u.easeOutCubic(u.clamp((s.vh - r.top) / (s.vh * 0.95)));
      cards.forEach(function (c) { c.style.setProperty("--p", p.toFixed(4)); });
    });
  });

  MO.define("parallax", function () {
    var els = u.qsa("[data-parallax]");
    if (!els.length || u.reduced()) return;
    var drifts = els.map(function (el) { return parseFloat(el.getAttribute("data-parallax")) || 0.06; });
    MO.onScroll(function (s) {
      // read all rects, then write, to avoid a forced layout per element
      var rects = els.map(function (el) { return el.getBoundingClientRect(); });
      rects.forEach(function (r, i) {
        if (!u.inView(r, s.vh, s.vh * 0.25)) return;
        var t = u.progressThrough(r, s.vh) * 2 - 1;
        els[i].style.setProperty("--py", (t * drifts[i] * 100).toFixed(2) + "%");
      });
    });
  });

  MO.define("signoff", function () {
    var el = u.qs("[data-signoff]");
    if (!el || u.reduced()) return;
    var letters = u.qsa("span:not(.sp)", el);
    var n = letters.length;
    MO.onScroll(function (s) {
      var r = el.getBoundingClientRect();
      if (!u.inView(r, s.vh, 50)) return;
      var reveal = u.clamp((u.clamp((s.vh - r.top) / r.height) - 0.15) / 0.85);
      letters.forEach(function (ch, i) {
        var up = u.easeOutCubic(u.clamp(reveal * 1.9 - (i / n) * 0.9));
        ch.style.setProperty("--up", up.toFixed(3));
      });
    });
  });
})();
