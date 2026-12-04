/* core.js: shared utilities, a single scroll/resize frame scheduler, text
   splitting, and a tiny module registry. Every other script registers with
   MO.define(name, init) and is booted once the DOM is ready. */
(function () {
  "use strict";

  var MO = (window.MO = window.MO || {});
  var reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fineQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

  function clamp(v, min, max) {
    if (min === undefined) min = 0;
    if (max === undefined) max = 1;
    return v < min ? min : v > max ? max : v;
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  /** Wrap each word of el's text in spans, leaving atomic children (img, br, [data-pic]) alone.
      make(word) must return the element to insert. Returns the list of created word elements. */
  function splitWords(el, make) {
    var out = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var parts = child.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = make(part);
            out.push(w);
            frag.appendChild(w);
          });
          child.parentNode.replaceChild(frag, child);
        } else if (child.nodeType === 1 && !child.matches("img, br, svg, [data-pic], .visually-hidden")) {
          walk(child);
        }
      });
    })(el);
    return out;
  }

  /** Split plain text of el into per-character spans with class cls. */
  function splitLetters(el, cls) {
    var text = el.textContent;
    el.textContent = "";
    return Array.prototype.map.call(text, function (ch, i) {
      var s = document.createElement("span");
      s.className = cls;
      s.textContent = ch;
      s.style.setProperty("--i", i);
      el.appendChild(s);
      return s;
    });
  }

  /* ---- frame scheduler: scroll-linked work runs at most once per frame ---- */
  var scrollTasks = [];
  var queued = false;
  var vh = window.innerHeight;
  var vw = window.innerWidth;

  function flush() {
    queued = false;
    var state = { y: window.scrollY, vh: vh, vw: vw };
    for (var i = 0; i < scrollTasks.length; i++) {
      try { scrollTasks[i](state); } catch (err) { console.error("[MO] scroll task failed", err); }
    }
  }
  function request() { if (!queued) { queued = true; requestAnimationFrame(flush); } }
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", function () { vh = window.innerHeight; vw = window.innerWidth; request(); });

  /** Progress of el through the viewport: 0 when its top meets the viewport bottom,
      1 when its bottom meets the viewport top. */
  function progressThrough(rect, viewH) {
    return clamp((viewH - rect.top) / (viewH + rect.height));
  }
  /** Progress through a pinned (sticky) section: 0 when it docks, 1 when it releases. */
  function progressPinned(rect, viewH) {
    var travel = rect.height - viewH;
    return travel > 0 ? clamp(-rect.top / travel) : 0;
  }
  function inView(rect, viewH, margin) {
    var m = margin || 0;
    return rect.bottom > -m && rect.top < viewH + m;
  }

  /* ---- modules ---- */
  var modules = [];
  function define(name, init) { modules.push({ name: name, init: init }); }
  function boot() {
    modules.forEach(function (m) {
      try { m.init(); } catch (err) { console.error("[MO] module " + m.name + " failed to start", err); }
    });
    request();
  }

  MO.util = {
    clamp: clamp, lerp: lerp, qs: qs, qsa: qsa, easeOutCubic: easeOutCubic,
    splitWords: splitWords, splitLetters: splitLetters,
    progressThrough: progressThrough, progressPinned: progressPinned, inView: inView,
    reduced: function () { return reducedQuery.matches; },
    fine: function () { return fineQuery.matches; },
  };
  MO.onScroll = function (fn) { scrollTasks.push(fn); request(); };
  MO.refresh = request;
  MO.define = define;

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else setTimeout(boot, 0);
})();
