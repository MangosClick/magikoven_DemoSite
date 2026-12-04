// Renderers: given data, they produce the expected, escaped markup.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CATEGORIES, categoryLabel, searchText, cakeCard, cakeRail, cakeGrid, cakeDetail, relatedCakes } from "../../tools/lib/render-cakes.mjs";
import { menuTabs, menuBoard } from "../../tools/lib/render-menu.mjs";
import { NAV, mapsUrl, telHref, httpsUrl, head, header, footer, scripts, leanList, reviewTicker, stats, bakeryJsonLd, creationsShowcase } from "../../tools/lib/render-site.mjs";
import { parsePage, expand, layout } from "../../tools/build.mjs";

const data = (name) => JSON.parse(readFileSync(new URL(`../../src/data/${name}`, import.meta.url), "utf8"));
const cakes = data("cakes.json");
const menu = data("menu.json");
const site = data("site.json");
const redVelvet = cakes.find((c) => c.slug === "red-velvet");

test("categoryLabel names every category and rejects unknown ones", () => {
  for (const c of CATEGORIES) assert.equal(categoryLabel(c.id), c.label);
  assert.throws(() => categoryLabel("savoury"), /unknown cake category/);
});

test("searchText covers name, flavour, type and category in lower case", () => {
  const s = searchText(redVelvet);
  assert.equal(s, s.toLowerCase());
  assert.match(s, /red velvet/);
  assert.match(s, /cream classics/);
});

test("cakeCard links to the cake page and carries shop data", () => {
  const html = cakeCard(redVelvet, { root: "", index: 3 });
  assert.match(html, /href="cakes\/red-velvet\.html"/);
  assert.match(html, /data-cat="classic"/);
  assert.match(html, /data-price="900"/);
  assert.match(html, /data-order="3"/);
  assert.match(html, /₹900 \/ kg/);
  assert.match(html, /red-velvet-layers/);
});

test("cakeCard escapes hostile names", () => {
  const html = cakeCard({ ...redVelvet, name: `<img src=x onerror=alert(1)>` });
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /&lt;img src=x/);
});

test("cakeRail shows only signature cakes", () => {
  const html = cakeRail(cakes);
  const count = (html.match(/class="ccard[ "]/g) ?? []).length;
  assert.equal(count, cakes.filter((c) => c.signature).length);
});

test("cakeGrid has filters, search, sort, count and an empty state", () => {
  const html = cakeGrid(cakes);
  for (const hook of ["data-filter=\"all\"", "data-shop-search", "data-shop-sort", "data-shop-count", "data-shop-empty", "data-shop-reset"]) {
    assert.ok(html.includes(hook), hook);
  }
  assert.equal((html.match(/data-cat="/g) ?? []).length, cakes.length);
});

test("cakeDetail lists sizes, prices and only outlets with a phone", () => {
  const html = cakeDetail(redVelvet, site.outlets);
  assert.match(html, /<h1[^>]*>Red Velvet<\/h1>/);
  assert.match(html, /₹1,800/);
  assert.match(html, /₹2,700/);
  assert.match(html, /role="tablist"/);
  const phones = site.outlets.filter((o) => o.phone);
  assert.equal((html.match(/href="tel:/g) ?? []).length, phones.length);
  assert.doesNotMatch(html, /add to cart|checkout/i);
});

test("relatedCakes prefers the same category, skips itself and returns three", () => {
  const related = relatedCakes(redVelvet, cakes);
  assert.equal(related.length, 3);
  assert.ok(related.every((c) => c.slug !== redVelvet.slug));
  assert.equal(related[0].category, redVelvet.category);
});

test("menuTabs links every menu group and marks the first", () => {
  const html = menuTabs(menu);
  for (const g of menu.groups) assert.ok(html.includes(`href="#${g.id}"`), g.id);
  assert.equal((html.match(/aria-current/g) ?? []).length, 1);
});

test("menuBoard renders every item with its price and no images", () => {
  const html = menuBoard(menu);
  const items = menu.groups.flatMap((g) => g.sections.flatMap((s) => s.items));
  for (const item of items) assert.ok(html.includes(String(item.price)), item.name);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /<table/);
  assert.ok(html.includes(menu.counter.title));
});

test("telHref and mapsUrl build safe links", () => {
  assert.equal(telHref("+91 90202 04646"), "tel:+919020204646");
  const url = mapsUrl(site.outlets[1]);
  assert.match(url, /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
  assert.doesNotMatch(url, / /);
});

test("head carries title, description, canonical URL and structured data", () => {
  const page = { id: "menu", path: "menu.html", title: "Menu", description: "A <b>menu</b>", jsonLd: { name: "</script><x>" } };
  const html = head(page, site);
  assert.match(html, /<title>[^<]*Menu/);
  assert.match(html, /content="A &lt;b&gt;menu&lt;\/b&gt;"/);
  assert.match(html, /rel="canonical" href="[^"]+\/menu\.html"/);
  assert.match(html, /application\/ld\+json/);
  assert.doesNotMatch(html, /<\/script><x>/, "JSON-LD must not be able to close its script tag");
  assert.doesNotMatch(head({ ...page, jsonLd: undefined }, site), /ld\+json/);
});

test("header marks the current page, footer and scripts render", () => {
  const html = header({ id: "story", nav: "story", root: "" });
  assert.match(html, /href="story\.html"[^>]*aria-current="page"/);
  for (const n of NAV) assert.ok(html.includes(`href="${n.href}"`), n.href);
  assert.match(footer({ root: "" }, site), /data-signoff/);
  assert.match(scripts({ root: "../" }), /src="\.\.\/js\/core\.js"/);
});

test("leanList, reviewTicker and stats render their data", () => {
  const lean = leanList([{ title: "Pizza", photo: "food/peri-peri-pizza", alt: "Pizza", href: "menu.html" }]);
  assert.match(lean, /Pizza/);
  assert.match(lean, /href="menu\.html"/);
  assert.doesNotMatch(lean, /kicker/);
  assert.ok(reviewTicker(site).includes(esc4(site.reviews[0].quote.slice(0, 20))));
  for (const s of site.stats) assert.ok(stats(site).includes(s.label));
  const ld = bakeryJsonLd(site);
  assert.ok(JSON.stringify(ld).includes(site.phone.replace(/\s/g, "")) || JSON.stringify(ld).includes(site.phone));
});

test("each review card names the reviewer and the source, and opens the listing", () => {
  const html = reviewTicker(site);
  const [row, copy] = html.split('<ul class="ticker__row" role="list" aria-hidden="true">');
  for (const r of site.reviews) {
    assert.ok(row.includes(esc4(r.name)), r.name);
    assert.ok(row.includes(`href="${esc4(r.url)}"`), r.url);
    assert.ok(row.includes(`${r.source} review`), r.source);
    assert.ok(row.includes(`Rated ${r.stars} out of 5`), r.name);
  }
  assert.match(row, /target="_blank" rel="noopener"/);
  // the duplicated row only keeps the loop seamless: its links must not take focus
  const copyLinks = copy.match(/<a\b[^>]*>/g) ?? [];
  assert.equal(copyLinks.length, site.reviews.length);
  assert.ok(copyLinks.every((a) => a.includes('tabindex="-1"')));
});

test("reviewTicker escapes hostile review text and refuses non-https links", () => {
  const evil = { ...site, reviews: [{ quote: "<script>x</script>", name: "<b>n</b>", source: "Google", stars: 5, url: "https://www.google.com/maps" }] };
  assert.doesNotMatch(reviewTicker(evil), /<script>|<b>n/);
  assert.throws(() => reviewTicker({ ...site, reviews: [{ ...evil.reviews[0], url: "javascript:alert(1)" }] }), /https/);
});

test("review links accept only Google and Zomato hosts and no embedded credentials", () => {
  const withUrl = (url) => reviewTicker({ ...site, reviews: [{ ...site.reviews[0], url }] });
  for (const bad of ["https://www.google.com.evil.tld/maps", "https://evil.tld/www.google.com", "https://user:pw@www.google.com/maps", "https://www.google.com@evil.tld/"]) {
    assert.throws(() => withUrl(bad), /review URL/, bad);
  }
  assert.doesNotThrow(() => withUrl("https://www.zomato.com/palakkad/the-magik-oven-2-vidyut-nagar/reviews"));
});

test("review links say they open a new tab, and the creations photo stack is hidden from screen readers", () => {
  const links = reviewTicker(site).match(/<a class="ticker__link"[\s\S]*?<\/a>/g);
  assert.equal(links.length, site.reviews.length * 2);
  assert.ok(links.every((a) => a.includes('<span class="visually-hidden"> (opens in a new tab)</span>')));
  const html = creationsShowcase([{ title: "Pizza", detail: "d", count: 1, photo: "food/peri-peri-pizza", alt: "A pizza", href: "menu.html" }], { title: "Our creations" });
  assert.match(html, /<div class="creations__pin" aria-hidden="true">/);
  assert.doesNotMatch(html, /alt="A pizza"/);
  assert.match(html, /<img[^>]*alt=""/);
});

test("creationsShowcase pins one photo beside large names, with a counter and caption", () => {
  const rows = [
    { title: "Fresh cream cakes", detail: "Baked to order", count: 27, photo: "cakes/rainbow-layers", alt: "Rainbow cake", href: "cakes.html" },
    { title: "Pizza", detail: "Palakkad's first", count: 17, photo: "food/peri-peri-pizza", alt: "Pizza", href: "menu.html#pizza" },
  ];
  const html = creationsShowcase(rows, { title: "Our creations" });
  assert.match(html, /data-creations/);
  assert.match(html, /<h2[^>]*>Our creations<\/h2>/);
  assert.match(html, /<span data-creations-num>01<\/span> \/ 02/);
  assert.equal((html.match(/data-creation /g) ?? []).length, 2);
  assert.match(html, /href="menu\.html#pizza"/);
  assert.match(html, />27</);
  assert.equal((html.match(/class="creations__pic/g) ?? []).length, 2);
  assert.equal((html.match(/is-on/g) ?? []).length, 2, "first row and first photo start lit");
  assert.match(html, /Fresh cream cakes · Baked to order/);
  assert.doesNotMatch(html, /t-label|kicker|eyebrow/);
});

test("the footer matches the header: logo, script wordmark, order button, no small labels", () => {
  const html = footer({ root: "", nav: "menu" }, site);
  assert.match(html, /src="assets\/img\/logo\.svg"/);
  assert.match(html, /class="ftr__script">Magik</);
  assert.match(html, /href="visit\.html#order"/);
  for (const n of NAV) assert.ok(html.includes(`href="${n.href}"`), n.href);
  assert.match(html, /href="menu\.html"[^>]*aria-current="page"/);
  assert.doesNotMatch(html, /t-label/);
  assert.doesNotMatch(html, /National Bakery/);
  for (const o of site.outlets) assert.ok(html.includes(mapsUrl(o).replace(/&/g, "&amp;")), o.name);
});

test("menu group headings are full headings, not small labels", () => {
  const html = menuBoard(menu);
  assert.doesNotMatch(html, /board__label t-label/);
  assert.match(html, /<span class="board__num num" aria-hidden="true">01<\/span>/);
  for (const g of menu.groups) assert.match(html, new RegExp(`<h2 class="board__label t-h2" id="${g.id}-label">`));
});

test("the creations block counts cakes and menu items from the data", () => {
  const out = expand("{{block creations}}", { root: "", site, cakes, menu });
  assert.ok(out.includes(`>${cakes.length}<`));
  const pizzas = menu.groups.flatMap((g) => g.sections).find((s) => s.id === "pizza").items.length;
  assert.ok(out.includes(`>${pizzas}<`));
});

function esc4(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

test("parsePage reads the meta header and rejects broken pages", () => {
  const { meta, body } = parsePage('<!--meta {"title":"T","description":"D"}-->\n<p>x</p>', "t.html");
  assert.equal(meta.title, "T");
  assert.equal(body, "<p>x</p>");
  assert.throws(() => parsePage("<p>x</p>", "a.html"), /missing/);
  assert.throws(() => parsePage("<!--meta {bad}-->", "b.html"), /bad meta JSON/);
  assert.throws(() => parsePage('<!--meta {"title":"T"}-->', "c.html"), /description/);
});

test("expand fills blocks, images, site fields and links", () => {
  const ctx = { root: "", site, cakes, menu };
  const out = expand('{{block stats}}{{img food/falooda|Falooda|50vw||eager}}{{site.email}} <a href="{{tel}}">x</a> {{root}}', ctx);
  assert.ok(out.includes(site.stats[0].label));
  assert.match(out, /alt="Falooda"[^>]*fetchpriority="high"/);
  assert.ok(out.includes(site.email));
  assert.match(out, /href="tel:\+919020204646"/);
  assert.throws(() => expand("{{block nope}}", ctx), /unknown block/);
  assert.throws(() => expand("{{site.password}}", ctx), /unknown site field/);
});

test("layout wraps a page in the shared chrome", () => {
  const html = layout({ id: "gallery", path: "gallery.html", title: "Gallery", description: "Photos", root: "" }, site, "<p>hi</p>");
  assert.match(html, /^<!DOCTYPE html>/i);
  assert.match(html, /<main id="main">\s*<p>hi<\/p>/);
  assert.match(html, /<\/html>\s*$/);
});

test("httpsUrl accepts https links and refuses javascript: or plain http", () => {
  assert.equal(httpsUrl("https://instagram.com/magikoven"), "https://instagram.com/magikoven");
  assert.throws(() => httpsUrl("javascript:alert(1)"), /https/);
  assert.throws(() => httpsUrl("http://example.com"), /https/);
  assert.throws(() => httpsUrl('https://x.com/" onmouseover="x'), /https/);
});

test("menu price table cells are escaped", () => {
  const evil = { ...menu, groups: [{ id: "g", label: "G", sections: [{ id: "s", title: "S", items: [{ name: "x", price: "1" }], table: { columns: ["A"], rows: [["1 pc", ["<b>9</b>"]]] } }] }] };
  assert.doesNotMatch(menuBoard(evil), /<b>9<\/b>/);
});
