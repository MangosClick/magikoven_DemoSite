/* smooth.js: smooth wheel scrolling, matched to casamomo.at. That site runs
   Framer's "Smooth Scroll" at intensity 15, which is Lenis with duration 1.5 s
   and Lenis's default ease-out-expo. Each wheel tick moves a target; the page
   eases from where it is now to the target over 1.5 s. Touch, keys, the
   scrollbar and in-page jumps stay native. Off under reduced motion and on
   touch screens, like the reference. */
(function () {
  "use strict";
  var MO = window.MO;
  var u = MO.util;
  var DURATION_MS = 1500;
  var LINE_PX = 100 / 6; // Lenis's size for a wheel "line" (deltaMode 1)
  var MOVED_PX = 2; // scrollY this far from the glide's position means something else moved the page
  var SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Tab"];

  function easeOutExpo(t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }

  /** True when the wheel should scroll something inside the page instead (a menu, a dialog). */
  function innerScroller(el, dy) {
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      var oy = getComputedStyle(el).overflowY;
      // > 1 so sideways strips (cake rail, menu tabs) with sub-pixel vertical overflow do not count
      if ((oy === "auto" || oy === "scroll") && el.scrollHeight - el.clientHeight > 1) {
        if (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight) return true;
      }
    }
    return false;
  }

  MO.define("smooth", function () {
    if (u.reduced() || !u.fine()) return;
    var root = document.documentElement;
    var current = window.scrollY, target = current, from = current, start = 0, raf = 0;

    function locked() {
      return root.style.overflow === "hidden" || document.body.style.overflow === "hidden" ||
        root.classList.contains("is-intro") || !!document.querySelector("dialog[open]");
    }
    function frame(now) {
      var t = Math.max(0, Math.min(1, (now - start) / DURATION_MS)); // the first frame's timestamp can precede start
      current = from + (target - from) * easeOutExpo(t);
      window.scrollTo(0, current);
      if (t < 1) { raf = requestAnimationFrame(frame); return; }
      raf = 0;
      current = target;
    }
    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      current = target = window.scrollY;
    }

    window.addEventListener("wheel", function (e) {
      if (e.ctrlKey || e.defaultPrevented || locked()) return; // pinch-zoom, intro, open menu
      var dy = e.deltaY * (e.deltaMode === 1 ? LINE_PX : e.deltaMode === 2 ? window.innerHeight : 1);
      if (Math.abs(e.deltaX) > Math.abs(dy)) return; // sideways swipes (the cake rail) stay native
      if (innerScroller(e.target, dy)) return;
      e.preventDefault();
      if (!raf) current = target = window.scrollY;
      target = u.clamp(target + dy, 0, root.scrollHeight - window.innerHeight);
      from = current;
      start = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    }, { passive: false });

    // scrolling keys, a click or a scrollbar drag take over at once (Shift, Ctrl, Alt alone do not)
    window.addEventListener("keydown", function (e) { if (SCROLL_KEYS.indexOf(e.key) !== -1) stop(); });
    window.addEventListener("pointerdown", stop);
    // anything else that moved the page (anchors, find-in-page, back-to-top) becomes the new start;
    // the glide's own scrollTo lands within the rounding tolerance of `current`
    window.addEventListener("scroll", function () {
      if (!raf) current = target = window.scrollY;
      else if (Math.abs(window.scrollY - current) > MOVED_PX) stop();
    }, { passive: true });
  });
})();
