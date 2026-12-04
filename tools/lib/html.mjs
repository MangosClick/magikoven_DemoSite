// Small, dependency-free HTML helpers shared by the renderers.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const SIZES_FILE = join(here, "..", "..", "src", "data", "image-sizes.json");

/** Widths produced by tools/build_assets.py, per image group: [large, small]. */
export const WIDTHS = Object.freeze({ cakes: [1400, 720], food: [1800, 900], places: [2000, 1000] });

let sizeCache = null;
function imageSizes() {
  if (!sizeCache) sizeCache = JSON.parse(readFileSync(SIZES_FILE, "utf8"));
  return sizeCache;
}

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
/** Escape text for HTML content and attribute values. */
export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ESC[ch]);
}

/** Format a whole-rupee amount the Indian way: 1260 -> "₹1,260". */
export function inr(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) throw new TypeError(`not a price: ${amount}`);
  return `₹${n.toLocaleString("en-IN")}`;
}

/** Turn a string into a URL/id-safe slug. */
export function slugify(text) {
  return String(text).toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-");
}

/**
 * Responsive <img> for an image built by build_assets.py.
 * @param {string} ref  "group/key", e.g. "cakes/red-velvet-whole"
 * @param {object} o    { alt, sizes, cls, eager, root, attrs }
 */
export function img(ref, o = {}) {
  const [group, key] = ref.split("/");
  const widths = WIDTHS[group];
  const dims = imageSizes()[group]?.[key];
  if (!widths || !dims) throw new Error(`unknown image ${ref} (run tools/build_assets.py)`);
  const [large, small] = widths;
  const root = o.root ?? "";
  const base = `${root}assets/img/${group}/${key}`;
  const smallW = Math.min(small, dims.w);
  const attrs = [
    `src="${base}-${small}.webp"`,
    `srcset="${base}-${small}.webp ${smallW}w, ${base}-${large}.webp ${dims.w}w"`,
    `sizes="${esc(o.sizes ?? "100vw")}"`,
    `width="${dims.w}" height="${dims.h}"`,
    `alt="${esc(o.alt ?? "")}"`,
    o.eager ? `fetchpriority="high"` : `loading="lazy"`,
    `decoding="async"`,
  ];
  if (o.cls) attrs.push(`class="${esc(o.cls)}"`);
  if (o.attrs) attrs.push(o.attrs);
  return `<img ${attrs.join(" ")}>`;
}

/** Absolute image URL for meta tags. */
export function imgUrl(siteUrl, ref) {
  const [group, key] = ref.split("/");
  return `${siteUrl}/assets/img/${group}/${key}-${WIDTHS[group][0]}.webp`;
}
