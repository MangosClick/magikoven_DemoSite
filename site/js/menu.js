/* menu.js: sticky menu tabs that follow the section being read (scroll spy). */
(function () {
  "use strict";
  var MO = window.MO;
  var u = MO.util;

  MO.define("menu-spy", function () {
    var nav = u.qs("[data-menu-tabs]");
    if (!nav || !("IntersectionObserver" in window)) return;
    var links = u.qsa("[data-menu-link]", nav);
    var strip = u.qs(".mtabs__inner", nav);

    function mark(id) {
      links.forEach(function (a) {
        var on = a.getAttribute("data-menu-link") === id;
        if (on) {
          a.setAttribute("aria-current", "true");
          var target = a.offsetLeft - strip.clientWidth / 2 + a.offsetWidth / 2;
          strip.scrollTo({ left: target, behavior: u.reduced() ? "auto" : "smooth" });
        } else {
          a.removeAttribute("aria-current");
        }
      });
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) mark(e.target.id); });
    }, { rootMargin: "-35% 0px -60% 0px" });
    u.qsa("[data-menu-group]").forEach(function (g) { io.observe(g); });
  });
})();
