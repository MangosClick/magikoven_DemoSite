/* intro.js: home page opening (casamomo L1–L6, reshaped around the logo).
   Letters of "The Magik" / "Oven" rise in the centre, split apart, the photo
   opens out of the logo's dome, and the words settle into the hero corners.
   Final layout = no transforms, so no-JS and reduced motion get the end state.
   Plays once per tab; any key, click, wheel or touch skips it. */
(function () {
  "use strict";
  var MO = window.MO;
  var u = MO.util;
  var SEEN_KEY = "mo-intro-seen";
  var EASE = "cubic-bezier(.8,.05,0,1)";
  var EASE_LETTER = "cubic-bezier(.55,.05,0,1)";
  var TOTAL_MS = 2200;
  var PACE = TOTAL_MS / 4400; // the letter and photo timings below were set for a 4.4 s intro
  var SKIP_EVENTS = ["keydown", "pointerdown", "wheel", "touchstart"];

  function seen() {
    try { return sessionStorage.getItem(SEEN_KEY) === "1"; } catch (err) { return false; }
  }
  function remember() {
    try { sessionStorage.setItem(SEEN_KEY, "1"); } catch (err) { /* storage blocked: intro may replay, harmless */ }
  }

  MO.define("intro", function () {
    var hero = u.qs("[data-hero]");
    var words = u.qsa("[data-hero-word]");
    if (!hero || words.length !== 2) return;
    // split letters in every case so the markup is stable
    var letters = words.map(function (w) { return u.splitLetters(w, "hero__ch"); });
    if (!document.body.hasAttribute("data-intro") || u.reduced() || seen() || !Element.prototype.animate) return;

    var root = document.documentElement;
    var media = u.qs("[data-hero-media]", hero);
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var ra = words[0].getBoundingClientRect();
    var rb = words[1].getBoundingClientRect();
    var gap = vw * 0.025;
    var total = ra.width + gap + rb.width;
    var s = Math.min(1, (vw * 0.9) / total);
    var left = (vw - total * s) / 2;
    var top = vh / 2 - (ra.height * s) / 2;
    var split = vw * 0.06;
    var a = { x: left - ra.left, y: top - ra.top };
    var b = { x: left + (ra.width + gap) * s - rb.left, y: top - rb.top };

    root.classList.add("is-intro");
    root.style.overflow = "hidden";
    var anims = [];

    function wordFrames(p, dir) {
      var centred = "translate(" + p.x + "px," + p.y + "px) scale(" + s + ")";
      var apart = "translate(" + (p.x + dir * split) + "px," + p.y + "px) scale(" + s + ")";
      return [
        { transform: centred, offset: 0 },
        { transform: centred, offset: 0.39, easing: "cubic-bezier(.85,0,.05,.95)" },
        { transform: apart, offset: 0.66, easing: EASE },
        { transform: "none", offset: 1 },
      ];
    }
    words.forEach(function (w, i) {
      w.style.transformOrigin = "0 0";
      anims.push(w.animate(wordFrames(i === 0 ? a : b, i === 0 ? -1 : 1), { duration: TOTAL_MS, fill: "both" }));
    });
    letters.forEach(function (list, wi) {
      list.forEach(function (ch, i) {
        anims.push(ch.animate(
          [{ opacity: 0, transform: "translateY(70%) skewY(4deg)", filter: "blur(4px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }],
          { duration: 1000 * PACE, delay: (500 + wi * 200 + i * 32) * PACE, easing: EASE_LETTER, fill: "both" }
        ));
      });
    });
    anims.push(media.animate(
      [{ clipPath: "inset(40% 41% 30% 41% round 999px 999px 0 0)", opacity: 0 }, { clipPath: "inset(0% 0% 0% 0% round 0px 0px 0 0)", opacity: 1 }],
      { duration: 1650 * PACE, delay: 2650 * PACE, easing: EASE, fill: "both" }
    ));

    var done = false;
    function finish() {
      if (done) return;
      done = true;
      anims.forEach(function (an) { an.finish(); an.cancel(); });
      words.forEach(function (w) { w.style.transformOrigin = ""; });
      root.classList.remove("is-intro");
      root.style.overflow = "";
      SKIP_EVENTS.forEach(function (ev) { window.removeEventListener(ev, finish); });
      remember();
      MO.refresh();
    }
    SKIP_EVENTS.forEach(function (ev) { window.addEventListener(ev, finish, { passive: true }); });
    Promise.all(anims.map(function (an) { return an.finished; })).then(finish, finish);
  });
})();
