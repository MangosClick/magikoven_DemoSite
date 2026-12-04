// Data files are well formed, and the built site has no broken links or images.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, normalize } from "node:path";
import { build } from "../../tools/build.mjs";
import { CATEGORIES } from "../../tools/lib/render-cakes.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const SITE = join(ROOT, "site");
const data = (name) => JSON.parse(readFileSync(join(ROOT, "src", "data", name), "utf8"));
const cakes = data("cakes.json");
const menu = data("menu.json");
const site = data("site.json");
const sizes = data("image-sizes.json");

test("every cake has a unique slug, a known category and a sane price", () => {
  const slugs = new Set();
  const kinds = CATEGORIES.map((c) => c.id);
  for (const c of cakes) {
    assert.match(c.slug, /^[a-z0-9-]+$/, c.slug);
    assert.ok(!slugs.has(c.slug), `duplicate ${c.slug}`);
    slugs.add(c.slug);
    assert.ok(kinds.includes(c.category), `${c.slug}: ${c.category}`);
    assert.ok(Number.isInteger(c.pricePerKg) && c.pricePerKg >= 300 && c.pricePerKg <= 3000, `${c.slug}: ${c.pricePerKg}`);
    for (const field of ["name", "flavour", "type", "note"]) assert.ok(c[field], `${c.slug}.${field}`);
  }
  assert.equal(cakes.length, 27);
});

test("every cake photo was built in both widths", () => {
  for (const c of cakes) {
    assert.ok(c.photos.whole, `${c.slug} needs a whole-cake photo`);
    for (const view of Object.keys(c.photos).filter((v) => c.photos[v])) {
      const key = `${c.slug}-${view}`;
      assert.ok(sizes.cakes[key], `missing size for ${key}`);
      for (const w of [1400, 720]) assert.ok(existsSync(join(SITE, "assets", "img", "cakes", `${key}-${w}.webp`)), `${key}-${w}`);
    }
  }
});

test("every menu item has a name and a numeric price", () => {
  const ids = new Set();
  for (const g of menu.groups) {
    assert.ok(!ids.has(g.id), g.id);
    ids.add(g.id);
    for (const s of g.sections) {
      assert.ok(s.items.length > 0, `${s.id} is empty`);
      for (const item of s.items) {
        assert.ok(item.name, `${s.id}: unnamed item`);
        assert.match(String(item.price), /^\d+$/, `${s.id}/${item.name}: ${item.price}`);
      }
      for (const [, prices] of s.table?.rows ?? []) assert.ok(prices.every(Number.isInteger), s.id);
    }
  }
});

test("site details are complete and the phone numbers are well formed", () => {
  assert.match(site.phone, /^\+91 \d{5} \d{5}$/);
  assert.match(site.whatsapp, /^\d{12}$/);
  assert.match(site.email, /^[^@\s]+@[^@\s]+\.[a-z]+$/);
  assert.equal(site.outlets.length, 3);
  for (const o of site.outlets) {
    if (o.phone) assert.match(o.phone, /^\+91 \d{5} \d{5}$/, o.name);
    assert.ok(sizes.places[o.photo], `${o.name} photo`);
  }
});

test("National Bakery has closed, so it is not listed as an outlet", () => {
  assert.ok(site.outlets.every((o) => !/national bakery/i.test(o.name)));
  const doors = site.stats.find((s) => /doors/i.test(s.label));
  assert.equal(doors.value, String(site.outlets.length));
});

test("every review is a real, linkable public review with a name and a source", () => {
  assert.ok(site.reviews.length >= 4);
  for (const r of site.reviews) {
    for (const field of ["quote", "name", "source", "url"]) assert.ok(r[field], `${r.name}.${field}`);
    assert.match(r.url, /^https:\/\//, r.name);
    assert.ok(["Google", "Zomato"].includes(r.source), `${r.name}: ${r.source}`);
    assert.ok(Number.isInteger(r.stars) && r.stars >= 1 && r.stars <= 5, `${r.name}: ${r.stars}`);
  }
});

let pages = [];
before(() => {
  build();
  const top = readdirSync(SITE).filter((f) => f.endsWith(".html"));
  const cakePages = readdirSync(join(SITE, "cakes")).map((f) => `cakes/${f}`);
  pages = [...top, ...cakePages];
});

test("the build writes every page and one page per cake", () => {
  for (const p of ["index.html", "cakes.html", "menu.html", "story.html", "gallery.html", "visit.html", "404.html"]) {
    assert.ok(pages.includes(p), p);
  }
  for (const c of cakes) assert.ok(pages.includes(`cakes/${c.slug}.html`), c.slug);
});

test("no page is left with an unexpanded template token", () => {
  for (const p of pages) assert.doesNotMatch(readFileSync(join(SITE, p), "utf8"), /\{\{/, p);
});

test("every local link, script, stylesheet and image resolves to a file", () => {
  const broken = [];
  for (const p of pages) {
    const html = readFileSync(join(SITE, p), "utf8");
    const refs = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g), ...html.matchAll(/,?\s*([^\s,"]+\.webp)\s+\d+w/g)].map((m) => m[1]);
    for (const ref of refs) {
      if (/^(https?:|mailto:|tel:|#|data:)/.test(ref)) continue;
      const path = ref.split(/[?#]/)[0];
      if (!path) continue;
      const file = normalize(join(SITE, dirname(p), path));
      if (!existsSync(file)) broken.push(`${p} -> ${ref}`);
    }
  }
  assert.deepEqual(broken, []);
});

test("in-page anchors point at ids that exist", () => {
  const broken = [];
  for (const p of pages) {
    const html = readFileSync(join(SITE, p), "utf8");
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) if (!ids.has(id)) broken.push(`${p}#${id}`);
  }
  assert.deepEqual(broken, []);
});

test("every image has alt text and dimensions", () => {
  for (const p of pages) {
    const html = readFileSync(join(SITE, p), "utf8");
    // the lightbox <img> is an empty placeholder that lightbox.js fills in
    for (const [tag] of html.matchAll(/<img\b(?![^>]*data-lbox-img)[^>]*>/g)) {
      assert.match(tag, /\salt="/, `${p}: ${tag.slice(0, 80)}`);
      assert.match(tag, /\swidth="\d+" height="\d+"/, `${p}: ${tag.slice(0, 80)}`);
    }
  }
});

test("each page has one h1 and its own title", () => {
  const titles = new Set();
  for (const p of pages) {
    const html = readFileSync(join(SITE, p), "utf8");
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, p);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(title && !titles.has(title), `${p}: ${title}`);
    titles.add(title);
  }
});

test("no page has the small eyebrow labels above its headings", () => {
  for (const p of pages) assert.doesNotMatch(readFileSync(join(SITE, p), "utf8"), /class="[^"]*\b(eyebrow|lean__kicker)\b/, p);
});

test("cake pages have a plain breadcrumb and a real 'How to order' heading, not small labels", () => {
  const cakePages = pages.filter((x) => x.startsWith("cakes/"));
  assert.equal(cakePages.length, cakes.length);
  for (const p of cakePages) {
    const html = readFileSync(join(SITE, p), "utf8");
    const beforeH1 = html.slice(0, html.indexOf("<h1")).slice(-200); // the element right above the heading
    assert.doesNotMatch(beforeH1, /t-label/, `${p}: a small label sits above the h1`);
    assert.match(beforeH1, /<nav class="crumbs[^"]*" aria-label="Breadcrumb">/, p);
    assert.doesNotMatch(html, /<h2[^>]*\bt-label\b[^>]*>\s*How to order/, p);
    assert.match(html, /<h2 class="t-h3">How to order<\/h2>/, p);
  }
});

test("National Bakery is gone from the visit page, the footer and the cake pages", () => {
  for (const p of pages.filter((x) => x === "visit.html" || x.startsWith("cakes/"))) {
    assert.doesNotMatch(readFileSync(join(SITE, p), "utf8"), /National Bakery/, p);
  }
  for (const p of pages) {
    const footerHtml = readFileSync(join(SITE, p), "utf8").split("<footer")[1];
    assert.doesNotMatch(footerHtml, /National Bakery/, `${p} footer`);
  }
});

test("the home page flies food photos past the camera instead of stars", () => {
  const html = readFileSync(join(SITE, "index.html"), "utf8");
  assert.doesNotMatch(html, /data-stars/);
  assert.ok((html.match(/class="fly__obj/g) ?? []).length >= 8);
  assert.match(html, /data-creations/);
});

test("the sitemap lists every page except 404", () => {
  const xml = readFileSync(join(SITE, "sitemap.xml"), "utf8");
  assert.doesNotMatch(xml, /404/);
  assert.equal((xml.match(/<url>/g) ?? []).length, pages.length - 1);
});
