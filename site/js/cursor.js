/* cursor.js: morphing cursor dot (casamomo H2–H4). Fine pointers on wide
   screens only; the native cursor stays visible. */
(function () {
  "use strict";
  var MO = window.MO;
  var u = MO.util;
  var FOLLOW = 0.2;
  var MIN_WIDTH = 810;
  var INTERACTIVE = "a, button, [role=tab], label.choice, select, input, textarea, summary";

  MO.define("cursor", function () {
    var el = u.qs("[data-cursor-el]");
    if (!el || !u.fine() || u.reduced() || window.innerWidth < MIN_WIDTH) return;
    var label = u.qs("[data-cursor-label]", el);
    document.documentElement.classList.add("has-cursor");
    var x = -100, y = -100, tx = -100, ty = -100;
    var running = false;

    function frame() {
      x = u.lerp(x, tx, FOLLOW);
      y = u.lerp(y, ty, FOLLOW);
      el.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      if (Math.abs(tx - x) > 0.1 || Math.abs(ty - y) > 0.1) requestAnimationFrame(frame);
      else running = false;
    }
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX; ty = e.clientY;
      if (!running) { running = true; requestAnimationFrame(frame); }
    }, { passive: true });

    document.addEventListener("pointerover", function (e) {
      var labelled = e.target.closest("[data-cursor]");
      if (labelled) {
        label.textContent = labelled.getAttribute("data-cursor") + " ↗";
        el.classList.add("is-label");
        el.classList.remove("is-link");
        return;
      }
      el.classList.remove("is-label");
      el.classList.toggle("is-link", Boolean(e.target.closest(INTERACTIVE)));
    });
    // pointerleave does not bubble to document; the root element sees the mouse leave the window
    document.documentElement.addEventListener("mouseleave", function () { el.classList.remove("is-label", "is-link"); });
  });
})();
