/* creations.js: "Our creations", laid out like madegood's "Where we work"
   (madegood #27–28). The name nearest the reading line lights up, bows less
   than the others, and swaps the pinned photo, the counter and the caption.
   Hover and keyboard focus pick a name too. */
(function () {
  "use strict";
  var MO = window.MO;
  var u = MO.util;
  var DESKTOP = window.matchMedia("(min-width: 900px)");

  function setup(el) {
    var rows = u.qsa("[data-creation]", el);
    var pics = u.qsa(".creations__pic", el);
    var num = u.qs("[data-creations-num]", el);
    var caption = u.qs("[data-creations-caption]", el);
    var current = 0;

    function pick(i) {
      if (i === current) return;
      rows[current].classList.remove("is-on");
      pics[current].classList.remove("is-on");
      rows[i].classList.add("is-on");
      pics[i].classList.add("is-on");
      num.textContent = String(i + 1).padStart(2, "0");
      caption.textContent = rows[i].getAttribute("data-caption");
      current = i;
    }

    // Hover picks a row only after the pointer really moved: after a scroll Chrome fires a synthetic
    // pointerenter/pointermove on a resting cursor, which would fight the reading-line pick.
    var lastX = NaN, lastY = NaN;
    window.addEventListener("pointermove", function (e) { lastX = e.clientX; lastY = e.clientY; }, { passive: true });
    rows.forEach(function (row, i) {
      row.addEventListener("pointermove", function (e) {
        // the window listener runs after this one, so lastX/lastY still hold the previous position
        var moved = e.clientX !== lastX || e.clientY !== lastY;
        if (e.pointerType === "mouse" && moved && DESKTOP.matches) pick(i);
      });
      row.addEventListener("focusin", function () { pick(i); });
    });

    MO.onScroll(function (s) {
      var box = el.getBoundingClientRect();
      if (!u.inView(box, s.vh, 100)) return;
      // madegood reads at the middle of the screen on desktop, lower on phones (the photo pins on top)
      var line = s.vh * (DESKTOP.matches ? 0.5 : 0.72);
      // read every row first, then write, so the writes do not force a layout per row
      var dists = rows.map(function (row) {
        var r = row.getBoundingClientRect();
        return (r.top + r.height / 2 - line) / s.vh;
      });
      var nearest = 0;
      dists.forEach(function (d, i) {
        var lean = u.reduced() ? 0 : 1 - Math.cos(u.clamp(Math.abs(d) * 1.6) * Math.PI / 2);
        rows[i].style.setProperty("--lean", lean.toFixed(3));
        if (Math.abs(d) < Math.abs(dists[nearest])) nearest = i;
      });
      pick(nearest);
    });
  }

  MO.define("creations", function () { u.qsa("[data-creations]").forEach(setup); });
})();
