/* shop.js: cake grid filter, search and sort with FLIP motion (madegood #40).
   State lives in the URL (?kind=chocolate&q=mango&sort=price-asc) so a filtered
   view can be shared. The pure helpers are exported for tests. */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.MO = root.MO || {}; root.MO.shop = api; }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var SORTS = ["featured", "price-asc", "price-desc", "name"];
  var MAX_QUERY = 60;

  /** Clean untrusted state (from the URL or inputs) into a known shape. */
  function normaliseState(raw, kinds) {
    var kind = raw && typeof raw.kind === "string" && kinds.indexOf(raw.kind) !== -1 ? raw.kind : "all";
    var q = raw && typeof raw.q === "string" ? raw.q.trim().toLowerCase().slice(0, MAX_QUERY) : "";
    var sort = raw && SORTS.indexOf(raw.sort) !== -1 ? raw.sort : "featured";
    return { kind: kind, q: q, sort: sort };
  }

  /** @param {{cat:string, search:string}} item */
  function matches(item, state) {
    if (state.kind !== "all" && item.cat !== state.kind) return false;
    if (!state.q) return true;
    return state.q.split(/\s+/).every(function (term) { return item.search.indexOf(term) !== -1; });
  }

  /** Returns a new sorted array; never mutates the input. */
  function sortItems(items, sort) {
    var copy = items.slice();
    var by = {
      featured: function (a, b) { return a.order - b.order; },
      "price-asc": function (a, b) { return a.price - b.price || a.order - b.order; },
      "price-desc": function (a, b) { return b.price - a.price || a.order - b.order; },
      name: function (a, b) { return a.name.localeCompare(b.name); },
    }[sort] || function (a, b) { return a.order - b.order; };
    return copy.sort(by);
  }

  function apply(items, state) {
    return sortItems(items.filter(function (it) { return matches(it, state); }), state.sort);
  }

  return { normaliseState: normaliseState, matches: matches, sortItems: sortItems, apply: apply, SORTS: SORTS };
});

(function () {
  "use strict";
  if (typeof window === "undefined") return;
  var MO = window.MO;
  if (!MO || !MO.define) return;
  var u = MO.util;
  var MOVE_MS = 860;
  var ENTER_MS = 760;
  var EASE = "cubic-bezier(.19,1,.22,1)";

  MO.define("shop", function () {
    var grid = u.qs("[data-shop-grid]");
    if (!grid) return;
    var cards = u.qsa(".ccard", grid);
    var buttons = u.qsa("[data-filter]");
    var search = u.qs("[data-shop-search]");
    var sortSel = u.qs("[data-shop-sort]");
    var count = u.qs("[data-shop-count]");
    var empty = u.qs("[data-shop-empty]");
    var term = u.qs("[data-shop-term]");
    var kinds = buttons.map(function (b) { return b.getAttribute("data-filter"); }).filter(function (k) { return k !== "all"; });
    var items = cards.map(function (el) {
      return {
        el: el, cat: el.getAttribute("data-cat"), search: el.getAttribute("data-search"),
        price: Number(el.getAttribute("data-price")), order: Number(el.getAttribute("data-order")),
        name: u.qs(".ccard__name", el).textContent,
      };
    });
    var params = new URLSearchParams(location.search);
    var state = MO.shop.normaliseState({ kind: params.get("kind"), q: params.get("q"), sort: params.get("sort") }, kinds);

    function render(animate) {
      var before = new Map();
      if (animate) items.forEach(function (it) { if (!it.el.hidden) before.set(it.el, it.el.getBoundingClientRect()); });
      var shown = MO.shop.apply(items, state);
      var shownSet = new Set(shown.map(function (it) { return it.el; }));
      items.forEach(function (it) { it.el.hidden = !shownSet.has(it.el); });
      shown.forEach(function (it) { grid.appendChild(it.el); });

      buttons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-filter") === state.kind)); });
      if (search.value.trim().toLowerCase() !== state.q) search.value = state.q;
      sortSel.value = state.sort;
      count.textContent = shown.length === 1 ? "1 cake" : shown.length + " cakes";
      empty.hidden = shown.length > 0;
      term.textContent = state.q || "this filter";

      var qs = new URLSearchParams();
      if (state.kind !== "all") qs.set("kind", state.kind);
      if (state.q) qs.set("q", state.q);
      if (state.sort !== "featured") qs.set("sort", state.sort);
      var next = location.pathname + (qs.toString() ? "?" + qs : "");
      try { history.replaceState(null, "", next); } catch (err) { /* file:// pages may refuse; the filter still works */ }

      if (!animate || u.reduced()) return;
      shown.forEach(function (it) {
        var prev = before.get(it.el);
        if (!prev) {
          it.el.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], { duration: ENTER_MS, easing: EASE });
          return;
        }
        var now = it.el.getBoundingClientRect();
        var dx = prev.left - now.left, dy = prev.top - now.top;
        if (dx || dy) it.el.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }], { duration: MOVE_MS, easing: EASE });
      });
    }

    function set(patch) {
      state = MO.shop.normaliseState(Object.assign({}, state, patch), kinds);
      render(true);
    }
    buttons.forEach(function (b) { b.addEventListener("click", function () { set({ kind: b.getAttribute("data-filter") }); }); });
    var debounce = 0;
    search.addEventListener("input", function () {
      clearTimeout(debounce);
      debounce = setTimeout(function () { set({ q: search.value }); }, 160);
    });
    sortSel.addEventListener("change", function () { set({ sort: sortSel.value }); });
    u.qs("[data-shop-reset]").addEventListener("click", function () { set({ kind: "all", q: "" }); search.focus(); });
    render(false);
  });
})();
