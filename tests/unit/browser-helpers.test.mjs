// Pure helpers from the browser scripts (site/js/shop.js, site/js/enquiry.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const shop = require("../../site/js/shop.js");
const enquiry = require("../../site/js/enquiry.js");

const KINDS = ["chocolate", "classic", "fudge", "fruit"];
const ITEMS = Object.freeze([
  { name: "Red Velvet", cat: "classic", search: "red velvet vanilla cream classics", price: 900, order: 0 },
  { name: "Mango", cat: "fruit", search: "mango vanilla fruit", price: 750, order: 1 },
  { name: "Black Forest", cat: "classic", search: "black forest vanilla chocolate", price: 580, order: 2 },
  { name: "Nutella", cat: "chocolate", search: "nutella hazelnut chocolate", price: 1260, order: 3 },
]);

test("normaliseState keeps known values and lowercases the query", () => {
  assert.deepEqual(shop.normaliseState({ kind: "fruit", q: "  Mango ", sort: "price-asc" }, KINDS), { kind: "fruit", q: "mango", sort: "price-asc" });
});

test("normaliseState rejects unknown or hostile values from the URL", () => {
  assert.deepEqual(shop.normaliseState({ kind: "<script>", q: 42, sort: "drop table" }, KINDS), { kind: "all", q: "", sort: "featured" });
  assert.deepEqual(shop.normaliseState(null, KINDS), { kind: "all", q: "", sort: "featured" });
  assert.equal(shop.normaliseState({ q: "x".repeat(500) }, KINDS).q.length, 60);
});

test("matches filters by kind and needs every search word", () => {
  const all = { kind: "all", q: "", sort: "featured" };
  assert.equal(ITEMS.filter((i) => shop.matches(i, all)).length, 4);
  assert.deepEqual(ITEMS.filter((i) => shop.matches(i, { ...all, kind: "classic" })).map((i) => i.name), ["Red Velvet", "Black Forest"]);
  assert.deepEqual(ITEMS.filter((i) => shop.matches(i, { ...all, q: "vanilla chocolate" })).map((i) => i.name), ["Black Forest"]);
  assert.equal(ITEMS.filter((i) => shop.matches(i, { ...all, q: "pineapple" })).length, 0);
});

test("sortItems returns a new array in each order and never mutates", () => {
  const before = ITEMS.map((i) => i.name);
  assert.deepEqual(shop.sortItems(ITEMS, "price-asc").map((i) => i.price), [580, 750, 900, 1260]);
  assert.deepEqual(shop.sortItems(ITEMS, "price-desc").map((i) => i.price), [1260, 900, 750, 580]);
  assert.deepEqual(shop.sortItems(ITEMS, "name").map((i) => i.name), ["Black Forest", "Mango", "Nutella", "Red Velvet"]);
  assert.deepEqual(shop.sortItems(ITEMS, "unknown").map((i) => i.order), [0, 1, 2, 3]);
  assert.notEqual(shop.sortItems(ITEMS, "featured"), ITEMS);
  assert.deepEqual(ITEMS.map((i) => i.name), before);
});

test("apply filters then sorts", () => {
  const shown = shop.apply(ITEMS, { kind: "classic", q: "", sort: "price-asc" });
  assert.deepEqual(shown.map((i) => i.name), ["Black Forest", "Red Velvet"]);
});

test("normalisePhone accepts Indian numbers in the usual spellings", () => {
  for (const raw of ["9876543210", "98765 43210", "+91 98765 43210", "919876543210", "098765-43210", "(98765) 43210"]) {
    assert.equal(enquiry.normalisePhone(raw), "+91 98765 43210", raw);
  }
});

test("normalisePhone rejects anything that is not a 10-digit number", () => {
  for (const raw of ["12345", "98765432101", "abcdefghij", "+1 555 123 4567", "", null, undefined, 9876543210]) {
    assert.equal(enquiry.normalisePhone(raw), null, String(raw));
  }
});

const GOOD = Object.freeze({ topic: "A cake order", outlet: "Court Road", name: "Asha Menon", phone: "98765 43210", message: "" });

test("validateStep checks one step at a time", () => {
  assert.deepEqual(enquiry.validateStep(0, GOOD), {});
  assert.ok(enquiry.validateStep(0, { ...GOOD, topic: "Bribes" }).topic);
  assert.ok(enquiry.validateStep(1, { ...GOOD, outlet: null }).outlet);
  assert.deepEqual(enquiry.validateStep(2, GOOD), {});
});

test("validateStep explains bad contact details", () => {
  const e = enquiry.validateStep(2, { ...GOOD, name: " a ", phone: "123" });
  assert.match(e.name, /name/);
  assert.match(e.phone, /10-digit/);
  assert.match(enquiry.validateStep(2, { ...GOOD, name: "x".repeat(81) }).name, /80/);
  assert.match(enquiry.validateStep(2, { ...GOOD, message: "y".repeat(801) }).message, /800/);
});

test("feedback needs a message, other topics do not", () => {
  assert.ok(enquiry.validateStep(2, { ...GOOD, topic: "Feedback" }).message);
  assert.equal(enquiry.validateStep(2, { ...GOOD, topic: "Feedback", message: "Lovely cake" }).message, undefined);
});

test("validateAll gathers errors from every step", () => {
  assert.deepEqual(Object.keys(enquiry.validateAll({})).sort(), ["name", "outlet", "phone", "topic"]);
  assert.deepEqual(enquiry.validateAll(GOOD), {});
});

test("buildMessage writes a tidy plain-text message without control characters", () => {
  const text = enquiry.buildMessage({ ...GOOD, name: "  Asha\u0007   Menon ", message: "Two kg, please.\u0000" });
  assert.equal(text, "Hello Magik Oven, this is Asha Menon.\nAbout: A cake order\nOutlet: Court Road\nPhone: +91 98765 43210\n\nTwo kg, please.");
  assert.doesNotMatch(enquiry.buildMessage(GOOD), /\n\n/);
});

test("whatsappUrl encodes the text and refuses a malformed number", () => {
  assert.equal(enquiry.whatsappUrl("919020204646", "Hi & bye\n?"), "https://wa.me/919020204646?text=Hi%20%26%20bye%0A%3F");
  assert.throws(() => enquiry.whatsappUrl("+91 90202", "x"), /digits only/);
  assert.throws(() => enquiry.whatsappUrl("evil.com/", "x"));
});

test("mailtoUrl encodes subject and body", () => {
  assert.equal(enquiry.mailtoUrl("a@b.in", "Enquiry: A cake order", "Line 1\nLine 2"), "mailto:a@b.in?subject=Enquiry%3A%20A%20cake%20order&body=Line%201%0ALine%202");
});

test("clean-up removes invisible bidi and zero-width marks that could disguise a message", () => {
  const rlo = String.fromCodePoint(0x202e);
  const zwsp = String.fromCodePoint(0x200b);
  const nel = String.fromCodePoint(0x85);
  const text = enquiry.buildMessage({ ...GOOD, name: `Asha${rlo} Menon${zwsp}`, message: `Two kg${nel}` });
  assert.ok(text.startsWith("Hello Magik Oven, this is Asha Menon."));
  assert.ok(![rlo, zwsp, nel].some((ch) => text.includes(ch)));
});
