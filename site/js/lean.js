/* lean.js: leaning list with pinned photo swap (madegood #27–28). Rows bow
   away from the viewport centre; the row nearest the centre lights up and its
   photo shows in the pinned frame. Desktop only; mobile shows inline photos. */
(function () {
  "use strict";
  var MO = window.MO;
  var u = MO.util;
  var DESKTOP = window.matchMedia("(min-width: 901px)");

  function setupLean(el) {
    var rows = u.qsa("[data-lean-row]", el);
    var inners = rows.map(function (r) { return r.firstElementChild; });
    var pics = u.qsa(".lean__pic", el);
    var num = u.qs("[data-lean-num]", el);
    var active = -1;

    function activate(i) {
      if (i === active) return;
      active = i;
      inners.forEach(function (inner, j) { inner.style.setProperty("--on", j === i ? 1 : 0); });
      pics.forEach(function (p, j) { p.classList.toggle("is-on", j === i); });
      if (num) num.textContent = String(i + 1).padStart(2, "0");
    }
    // hover or focus also picks the row, for pointer and keyboard users
    inners.forEach(function (inner, i) {
      inner.addEventListener("pointerenter", function () { if (DESKTOP.matches) activate(i); });
      inner.addEventListener("focusin", function () { activate(i); });
    });

    MO.onScroll(function (s) {
      if (!DESKTOP.matches) return;
      var box = el.getBoundingClientRect();
      if (!u.inView(box, s.vh, 100)) return;
      var best = 0, bestDist = Infinity;
      // read every row first, then write, so the writes do not force a layout per row
      var dists = rows.map(function (row) {
        var r = row.getBoundingClientRect();
        return (r.top + r.height / 2 - s.vh * 0.5) / s.vh;
      });
      dists.forEach(function (d, i) {
        var lean = u.reduced() ? 0 : 1 - Math.cos(u.clamp(Math.abs(d) * 1.6) * Math.PI / 2);
        inners[i].style.setProperty("--lean", lean.toFixed(3));
        if (Math.abs(d) < bestDist) { bestDist = Math.abs(d); best = i; }
      });
      activate(best);
    });
    activate(0);
  }

  MO.define("lean", function () { u.qsa("[data-lean]").forEach(setupLean); });
})();
