/* views.js: cake page photo tabs (whole / layers / from above). WAI-ARIA tabs
   with roving tabindex and arrow keys; the new photo wipes up like a slice. */
(function () {
  "use strict";
  var MO = window.MO;
  var u = MO.util;

  MO.define("views", function () {
    u.qsa("[data-views]").forEach(function (box) {
      var tabs = u.qsa("[role=tab]", box);
      if (tabs.length < 2) return;
      function select(i, focus) {
        tabs.forEach(function (t, j) {
          var on = j === i;
          t.setAttribute("aria-selected", String(on));
          t.tabIndex = on ? 0 : -1;
          var panel = document.getElementById(t.getAttribute("aria-controls"));
          panel.hidden = !on;
          panel.classList.toggle("is-active", on);
        });
        if (focus) tabs[i].focus();
      }
      tabs.forEach(function (t, i) {
        t.addEventListener("click", function () { select(i, false); });
        t.addEventListener("keydown", function (e) {
          var next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
          if (next === undefined) return;
          e.preventDefault();
          select((next + tabs.length) % tabs.length, true);
        });
      });
    });
  });
})();
