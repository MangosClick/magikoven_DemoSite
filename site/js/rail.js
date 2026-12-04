/* rail.js: horizontal cake rail (madegood #29–32): mouse drag with inertia,
   prev/next buttons, progress line and counter. Touch and keyboard use the
   native horizontal scroll of the track. */
(function () {
  "use strict";
  var MO = window.MO;
  var u = MO.util;
  var FRICTION = 0.94;
  var STOP_SPEED = 0.02;
  var DRAG_THRESHOLD = 6;

  function setupRail(rail) {
    var track = u.qs("[data-rail-track]", rail);
    var items = u.qsa(".rail__item", track);
    var fill = u.qs("[data-rail-fill]", rail);
    var current = u.qs("[data-rail-current]", rail);
    items.forEach(function (it, i) { it.style.setProperty("--i", i); });

    function stride() { return items.length > 1 ? items[1].offsetLeft - items[0].offsetLeft : track.clientWidth; }
    function update() {
      var max = track.scrollWidth - track.clientWidth;
      var visible = track.clientWidth / track.scrollWidth;
      var p = max > 0 ? track.scrollLeft / max : 1;
      fill.parentNode.style.setProperty("--fill", (visible + (1 - visible) * p).toFixed(3));
      var idx = Math.min(items.length, Math.round(track.scrollLeft / stride()) + 1);
      current.textContent = String(idx).padStart(2, "0");
    }
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();

    u.qs("[data-rail-prev]", rail).addEventListener("click", function () { track.scrollBy({ left: -stride(), behavior: u.reduced() ? "auto" : "smooth" }); });
    u.qs("[data-rail-next]", rail).addEventListener("click", function () { track.scrollBy({ left: stride(), behavior: u.reduced() ? "auto" : "smooth" }); });

    if (!u.fine()) return;
    var startX = 0, startLeft = 0, lastX = 0, lastT = 0, velocity = 0, dragging = false, moved = false;
    track.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      dragging = true; moved = false;
      track.classList.remove("is-gliding");
      startX = lastX = e.clientX; startLeft = track.scrollLeft; lastT = performance.now(); velocity = 0;
    });
    window.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > DRAG_THRESHOLD) { moved = true; track.classList.add("is-dragging"); }
      if (!moved) return;
      var now = performance.now();
      velocity = (e.clientX - lastX) / Math.max(1, now - lastT);
      lastX = e.clientX; lastT = now;
      track.scrollLeft = startLeft - dx;
    });
    // card images and links are natively draggable; a native drag fires pointercancel
    // instead of pointerup, which would leave the rail following the mouse
    track.addEventListener("dragstart", function (e) { e.preventDefault(); });
    function cancel() {
      if (!dragging) return;
      dragging = false;
      track.classList.remove("is-dragging");
    }
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("blur", cancel);
    window.addEventListener("pointerup", function () {
      if (!dragging) return;
      dragging = false;
      if (!moved) return;
      // keep links unclickable until the click that ends this drag has passed
      setTimeout(function () { track.classList.remove("is-dragging"); }, 0);
      // snapping stays off while the rail glides, or every frame would be pulled back;
      // the browser snaps to the nearest card once it is switched on again
      track.classList.add("is-gliding");
      var v = -velocity * 16;
      (function glide() {
        if (dragging) return;
        if (Math.abs(v) < STOP_SPEED * 16 || u.reduced()) { track.classList.remove("is-gliding"); return; }
        track.scrollLeft += v;
        v *= FRICTION;
        requestAnimationFrame(glide);
      })();
    });
    track.addEventListener("click", function (e) { if (moved) { e.preventDefault(); moved = false; } }, true);
  }

  MO.define("rail", function () { u.qsa("[data-rail]").forEach(setupRail); });
})();
