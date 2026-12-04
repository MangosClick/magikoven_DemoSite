import { test } from "node:test";
import assert from "node:assert/strict";
import { esc, inr, slugify, img, imgUrl, WIDTHS } from "../../tools/lib/html.mjs";

test("esc escapes every HTML-significant character", () => {
  assert.equal(esc(`<a href="x" onclick='y'>&</a>`), "&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;");
});

test("esc turns null and undefined into empty strings and stringifies numbers", () => {
  assert.equal(esc(null), "");
  assert.equal(esc(undefined), "");
  assert.equal(esc(1944), "1944");
});

test("inr formats rupees with Indian digit grouping", () => {
  assert.equal(inr(580), "₹580");
  assert.equal(inr(1260), "₹1,260");
  assert.equal(inr(125000), "₹1,25,000");
  assert.equal(inr("900"), "₹900");
});

test("inr rejects values that are not prices", () => {
  assert.throws(() => inr("free"), TypeError);
  assert.throws(() => inr(undefined), TypeError);
});

test("slugify makes URL-safe ids", () => {
  assert.equal(slugify("Kit Kat Mud Cake"), "kit-kat-mud-cake");
  assert.equal(slugify("Burgers & breads"), "burgers-breads");
  assert.equal(slugify("  Crème Brûlée "), "creme-brulee");
});

test("img builds a lazy responsive image with both widths and real dimensions", () => {
  const html = img("cakes/red-velvet-whole", { alt: `Red "velvet"`, sizes: "50vw", cls: "x" });
  const [large, small] = WIDTHS.cakes;
  assert.match(html, new RegExp(`src="assets/img/cakes/red-velvet-whole-${small}\\.webp"`));
  assert.match(html, new RegExp(`red-velvet-whole-${large}\\.webp \\d+w"`));
  assert.match(html, /width="\d+" height="\d+"/);
  assert.match(html, /alt="Red &quot;velvet&quot;"/);
  assert.match(html, /loading="lazy"/);
  assert.match(html, /class="x"/);
  assert.doesNotMatch(html, /fetchpriority/);
});

test("img marks hero images as high priority and honours the root prefix", () => {
  const html = img("food/falooda", { eager: true, root: "../" });
  assert.match(html, /fetchpriority="high"/);
  assert.doesNotMatch(html, /loading="lazy"/);
  assert.match(html, /src="\.\.\/assets\/img\/food\/falooda-/);
});

test("img fails loudly for an image that was never built", () => {
  assert.throws(() => img("cakes/not-a-cake"), /unknown image/);
  assert.throws(() => img("nope/thing"), /unknown image/);
});

test("imgUrl gives the absolute large image for meta tags", () => {
  assert.equal(imgUrl("https://x.test", "places/dining-room"), `https://x.test/assets/img/places/dining-room-${WIDTHS.places[0]}.webp`);
});
