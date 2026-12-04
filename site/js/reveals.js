/* reveals.js: madegood-style reveals. [data-lines] headings rise word by word
   with a per-line stagger, [data-rise] blocks unblur, [data-rule] lines draw. */
(function () {
  "use strict";
  var MO = window.MO;
  var u = MO.util;

  function prepareLines(el) {
    var words = u.splitWords(el, function (word) {
      var outer = document.createElement("span");
      outer.className = "wd";
      var inner = document.createElement("span");
      inner.className = "wd__in";
      inner.textContent = word;
      outer.appendChild(inner);
      return outer;
    });
    // stagger by measured line so a heading rises line after line
    var line = -1;
    var lastTop = null;
    words.forEach(function (w) {
      var top = w.offsetTop;
      if (lastTop === null || Math.abs(top - lastTop) > 4) { line += 1; lastTop = top; }
      w.firstChild.style.setProperty("--i", line);
    });
  }

  MO.define("reveals", function () {
    var lines = u.qsa("[data-lines]");
    var all = lines.concat(u.qsa("[data-rise], [data-rule], [data-rail]"));
    if (!all.length) return;
    if (u.reduced() || !("IntersectionObserver" in window)) {
      all.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    lines.forEach(prepareLines);
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -12% 0px" });
    all.forEach(function (el) { io.observe(el); });
  });
})();
