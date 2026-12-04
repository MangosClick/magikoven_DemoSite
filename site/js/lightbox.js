/* lightbox.js: gallery filter and photo viewer (madegood #39–40).
   Uses <dialog> for focus trapping and Escape; arrows step through the
   photos that are currently shown. */
(function () {
  "use strict";
  var MO = window.MO;
  var u = MO.util;

  function largest(img) {
    var set = (img.getAttribute("srcset") || "").split(",").map(function (s) { return s.trim().split(/\s+/)[0]; });
    return set[set.length - 1] || img.currentSrc || img.src;
  }

  MO.define("gallery-filter", function () {
    var grid = u.qs("[data-gal]");
    var buttons = u.qsa("[data-gal-filter]");
    if (!grid || !buttons.length) return;
    var items = u.qsa(".gal__item", grid);
    buttons.forEach(function (b) {
      b.addEventListener("click", function () {
        var cat = b.getAttribute("data-gal-filter");
        buttons.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        items.forEach(function (it) {
          var show = cat === "all" || it.getAttribute("data-cat") === cat;
          var was = !it.hidden;
          it.hidden = !show;
          if (show && !was && !u.reduced()) it.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: 700, easing: "cubic-bezier(.19,1,.22,1)" });
        });
        MO.refresh();
      });
    });
  });

  MO.define("lightbox", function () {
    var dlg = u.qs("[data-lbox]");
    if (!dlg || typeof dlg.showModal !== "function") return;
    var img = u.qs("[data-lbox-img]", dlg);
    var cap = u.qs("[data-lbox-cap]", dlg);
    var count = u.qs("[data-lbox-count]", dlg);
    var list = [];
    var index = 0;
    var opener = null;

    function show(i) {
      index = (i + list.length) % list.length;
      var btn = list[index];
      var thumb = u.qs("img", btn);
      img.src = largest(thumb);
      img.alt = thumb.alt;
      cap.textContent = u.qs(".gal__cap", btn.parentNode).textContent.trim();
      count.textContent = String(index + 1).padStart(2, "0") + " / " + String(list.length).padStart(2, "0");
      // restart the entrance animation
      img.style.animation = "none";
      void img.offsetWidth;
      img.style.animation = "";
    }
    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-lightbox]");
      if (!btn) return;
      list = u.qsa("[data-lightbox]").filter(function (b) { return !b.closest("[hidden]"); });
      opener = btn;
      show(list.indexOf(btn));
      dlg.showModal();
    });
    u.qs("[data-lbox-prev]", dlg).addEventListener("click", function () { show(index - 1); });
    u.qs("[data-lbox-next]", dlg).addEventListener("click", function () { show(index + 1); });
    u.qs("[data-lbox-close]", dlg).addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") show(index + 1);
      if (e.key === "ArrowLeft") show(index - 1);
    });
    dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.classList.contains("lbox__stage")) dlg.close(); });
    dlg.addEventListener("close", function () { if (opener) opener.focus(); });
  });
})();
