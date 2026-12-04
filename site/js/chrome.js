/* chrome.js: header tone + away/here, mobile menu, letter roll, page
   transitions, footer clock and back-to-top. */
(function () {
  "use strict";
  var MO = window.MO;
  var u = MO.util;
  var root = document.documentElement;

  var OPEN_HOUR = 11;
  var CLOSE_HOUR = 22;
  var HIDE_AFTER_PX = 120;
  var HIDE_DELTA = 24;
  var SHOW_DELTA = 6;

  /* ---- header: tone follows the section under it; hides on scroll down ---- */
  MO.define("header", function () {
    var hdr = u.qs("[data-header]");
    if (!hdr) return;
    var sections = u.qsa("main [data-tone], footer[data-tone]");
    var lastY = window.scrollY;
    var travel = 0;

    MO.onScroll(function (s) {
      var probe = hdr.offsetHeight / 2;
      for (var i = 0; i < sections.length; i++) {
        var r = sections[i].getBoundingClientRect();
        if (r.top <= probe && r.bottom > probe) {
          hdr.setAttribute("data-tone", sections[i].getAttribute("data-tone"));
          break;
        }
      }
      if (root.classList.contains("is-menu-open")) return;
      var dy = s.y - lastY;
      lastY = s.y;
      travel = Math.sign(dy) === Math.sign(travel) ? travel + dy : dy;
      var away = hdr.classList.contains("is-away");
      if (!away && s.y > HIDE_AFTER_PX && travel > HIDE_DELTA) setAway(true);
      else if (away && (travel < -SHOW_DELTA || s.y < HIDE_AFTER_PX)) setAway(false);
    });

    function setAway(on) {
      hdr.classList.toggle("is-away", on);
      root.classList.toggle("hdr-away", on);
    }
    hdr.addEventListener("focusin", function () { setAway(false); });
  });

  /* ---- mobile menu ---- */
  MO.define("mobile-menu", function () {
    var btn = u.qs("[data-menu-toggle]");
    var panel = u.qs("[data-mnav]");
    if (!btn || !panel) return;
    var label = u.qs("[data-menu-label]", btn);
    panel.inert = true;

    // everything behind the full-screen menu is made inert so focus cannot reach it
    var behind = u.qsa("main, footer, .skip-link");
    function set(open) {
      root.classList.toggle("is-menu-open", open);
      btn.setAttribute("aria-expanded", String(open));
      label.textContent = open ? "Close" : "Menu";
      panel.inert = !open;
      behind.forEach(function (el) { el.inert = open; });
      document.body.style.overflow = open ? "hidden" : "";
      if (open) { var first = u.qs("a", panel); if (first) first.focus({ preventScroll: true }); }
    }
    btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && root.classList.contains("is-menu-open")) { set(false); btn.focus(); }
    });
    panel.addEventListener("click", function (e) { if (e.target.closest("a")) set(false); });
    window.matchMedia("(min-width: 961px)").addEventListener("change", function (e) { if (e.matches) set(false); });
  });

  /* ---- letter roll on buttons and nav (casamomo H1) ---- */
  MO.define("letter-roll", function () {
    if (u.reduced()) return;
    var targets = u.qsa("[data-roll], .hdr__nav a");
    targets.forEach(function (el) {
      var textNode = Array.prototype.find.call(el.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
      if (!textNode) return;
      var text = textNode.textContent.trim();
      if (!el.hasAttribute("aria-label")) el.setAttribute("aria-label", text);
      var roll = document.createElement("span");
      roll.className = "roll";
      roll.setAttribute("aria-hidden", "true");
      Array.prototype.forEach.call(text, function (ch, i) {
        var c = document.createElement("span");
        c.className = "roll__ch";
        c.textContent = ch;
        c.setAttribute("data-ch", ch);
        c.style.setProperty("--i", i);
        roll.appendChild(c);
      });
      var trailing = /\s$/.test(textNode.textContent) ? " " : "";
      el.replaceChild(roll, textNode);
      if (trailing) roll.insertAdjacentText("afterend", trailing);
    });
  });

  /* ---- page transitions (madegood #38) ---- */
  MO.define("transitions", function () {
    var LEAVE_MS = 260;
    document.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest("a[href]");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      var url = new URL(a.href, location.href);
      var samePage = url.pathname === location.pathname && url.search === location.search;
      if (url.origin !== location.origin || samePage || !/^https?:|^file:/.test(url.protocol)) return;
      if (u.reduced()) return;
      e.preventDefault();
      root.classList.add("is-leaving");
      setTimeout(function () { location.href = url.href; }, LEAVE_MS);
    });
    window.addEventListener("pageshow", function () { root.classList.remove("is-leaving"); });
  });

  /* ---- footer: year, Palakkad clock, back to top ---- */
  MO.define("footer", function () {
    var year = u.qs("[data-year]");
    if (year) year.textContent = String(new Date().getFullYear());
    var clock = u.qs("[data-clock]");
    if (clock) {
      var fmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
      var tick = function () {
        var parts = fmt.formatToParts(new Date());
        var h = Number(parts.find(function (p) { return p.type === "hour"; }).value);
        var open = h >= OPEN_HOUR && h < CLOSE_HOUR;
        clock.textContent = "Palakkad " + fmt.format(new Date()) + " · " + (open ? "Open now" : "Closed now");
      };
      tick();
      setInterval(tick, 20000);
    }
    var top = u.qs("[data-to-top]");
    if (top) top.addEventListener("click", function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: u.reduced() ? "auto" : "smooth" });
      var main = document.getElementById("main");
      if (main) { main.setAttribute("tabindex", "-1"); main.focus({ preventScroll: true }); }
    });
  });
})();
