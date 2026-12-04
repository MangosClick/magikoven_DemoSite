/* fly.js: "Come, feel the Magik", a pinned fly-through (casamomo S9–S10) with
   food photos instead of stars. Each photo sits at depth d = TRAVEL * (pass -
   progress) in front of a camera with focal length FOCAL, so its scale is
   FOCAL / d and it drifts out from the centre as it nears, then zooms past
   the screen at progress = pass. Photos with pass > 1 are still coming at the
   end. The headline rises in, holds, then leaves. Reduced motion shows one
   still frame. */
(function () {
  "use strict";
  var MO = window.MO;
  var u = MO.util;
  var FOCAL = 1000;
  var TRAVEL = 5000;
  var NEAR = 45; // closer than this and the photo has passed the camera
  var OVERSAMPLE = 4; // photos are laid out 4x larger and scaled down, so they stay sharp up close
  var OVERSAMPLE_PHONE = 2; // phones get 2x, which keeps GPU memory down
  var PHONE_MAX_PX = 720;
  var GONE_AT = 7; // a photo has fully faded by this scale, well off screen
  var STILL = 0.5; // progress shown under reduced motion

  MO.define("fly", function () {
    var section = u.qs("[data-fly]");
    if (!section) return;
    var oversample = window.innerWidth < PHONE_MAX_PX ? OVERSAMPLE_PHONE : OVERSAMPLE; // decided once
    var objs = u.qsa(".fly__obj", section).map(function (el) {
      var size = Number(el.getAttribute("data-size")) || 200;
      el.style.width = size * oversample + "px";
      return { el: el, x: Number(el.getAttribute("data-x")) || 0, y: Number(el.getAttribute("data-y")) || 0, pass: Number(el.getAttribute("data-pass")) || 1 };
    });
    var words = u.qsa("[data-fly-line] .w", section);

    function place(p, vw, vh) {
      // sizes follow the screen height, positions its width, so phones keep photos big but close in
      var sizeUnit = Math.max(vw / 1440, (vh / 900) * 0.6);
      var posUnit = vw / 1440;
      objs.forEach(function (o) {
        var d = TRAVEL * (o.pass - p);
        if (d <= NEAR) { o.el.style.opacity = "0"; return; }
        var s = FOCAL / d;
        var alpha = u.clamp((s - 0.1) / 0.15) * u.clamp((GONE_AT - s) / 3);
        o.el.style.opacity = alpha.toFixed(3);
        if (alpha === 0) return;
        o.el.style.transform = "translate(-50%,-50%) translate3d(" + (o.x * s * posUnit).toFixed(1) + "px," +
          (o.y * s * posUnit).toFixed(1) + "px,0) scale(" + (s * sizeUnit / oversample).toFixed(4) + ")";
      });
    }

    function setWords(p) {
      words.forEach(function (wd, i) {
        var enter = u.easeOutCubic(u.clamp((p - 0.04 - i * 0.03) / 0.14));
        var exit = u.clamp((p - 0.76 - i * 0.02) / 0.1);
        wd.style.setProperty("--wo", (enter * (1 - exit)).toFixed(3));
        wd.style.setProperty("--wy", ((1 - enter) - exit * 1.4).toFixed(3));
      });
    }

    if (u.reduced()) {
      words.forEach(function (wd) { wd.style.setProperty("--wo", 1); wd.style.setProperty("--wy", 0); });
      // MO.onScroll also fires on scroll; the still frame only depends on the screen size
      var lastVw = 0, lastVh = 0;
      MO.onScroll(function (s) {
        if (s.vw === lastVw && s.vh === lastVh) return;
        lastVw = s.vw; lastVh = s.vh;
        place(STILL, s.vw, s.vh);
      });
      return;
    }
    MO.onScroll(function (s) {
      var r = section.getBoundingClientRect();
      if (!u.inView(r, s.vh, 0)) return;
      var p = u.progressPinned(r, s.vh);
      place(p, s.vw, s.vh);
      setWords(p);
    });
  });
})();
