// Static site build: src/pages/*.html + src/data/*.json -> site/*.html
// Usage: node tools/build.mjs
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { esc, img } from "./lib/html.mjs";
import { cakeRail, cakeGrid, cakeDetail, cakeCard, relatedCakes } from "./lib/render-cakes.mjs";
import { menuTabs, menuBoard } from "./lib/render-menu.mjs";
import { head, header, footer, scripts, leanList, reviewTicker, stats, bakeryJsonLd, mapsUrl, telHref, creationsShowcase } from "./lib/render-site.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");
const OUT = join(ROOT, "site");

const readJson = (name) => JSON.parse(readFileSync(join(SRC, "data", name), "utf8"));

/** Parse the `<!--meta {...}-->` header of a page source. */
export function parsePage(source, file) {
  const match = source.match(/^<!--meta\s+(\{[\s\S]*?\})\s*-->\s*/);
  if (!match) throw new Error(`${file}: missing <!--meta {...}--> header`);
  let meta;
  try {
    meta = JSON.parse(match[1]);
  } catch (err) {
    throw new Error(`${file}: bad meta JSON (${err.message})`);
  }
  if (!meta.description) throw new Error(`${file}: meta.description is required`);
  return { meta, body: source.slice(match[0].length) };
}

function outletRows(site, root) {
  return site.outlets.map((o) => ({
    title: o.name.replace("Magik Oven, ", ""),
    photo: `places/${o.photo}`,
    alt: `${o.name} storefront`,
    body: `<span class="lean__blurb">${esc(o.blurb)}</span>
      <span class="lean__addr">${o.lines.map(esc).join("<br>")}</span>
      <span class="lean__links">${o.phone ? `<a class="link-line num" href="${telHref(o.phone)}">${esc(o.phone)}</a>` : ""}<a class="link-line" href="${esc(mapsUrl(o))}" target="_blank" rel="noopener">Directions ↗</a></span>`,
  }));
}

/** How many items the menu lists across the given section ids. */
function menuCount(menu, ids) {
  const sections = menu.groups.flatMap((g) => g.sections);
  return ids.reduce((n, id) => {
    const s = sections.find((x) => x.id === id);
    if (!s) throw new Error(`unknown menu section ${id}`);
    return n + s.items.length;
  }, 0);
}

function creationRows(root, cakes, menu) {
  // [title, caption detail, photo, link, menu sections counted (null = the cakes)]
  const rows = [
    ["Fresh cream cakes", "baked to order, 1 to 3 kg", "cakes/rainbow-layers", "cakes.html", null],
    ["Pizza", "Palakkad's first, since 1994", "food/peri-peri-pizza", "menu.html#pizza", ["pizza"]],
    ["Burgers & baguettes", "Big M, The Stack, Meatballs", "food/big-m-burger", "menu.html#burgers", ["burgers", "baguettes"]],
    ["Pasta", "Carbonara to Spicy Marinara", "food/napolitana", "menu.html#pasta", ["pasta"]],
    ["Waffles & sundaes", "Belgian chocolate, CP Falooda", "food/waffle", "menu.html#sweet", ["waffles", "sundae"]],
    ["Coffee & shakes", "Freaky Brownie, spiced chai", "food/freaky-brownie", "menu.html#drinks", ["hot", "cold"]],
  ];
  return rows.map(([title, detail, photo, href, ids]) => ({
    title, detail, photo, alt: title, href: `${root}${href}`,
    count: ids ? menuCount(menu, ids) : cakes.length,
  }));
}

/** Replace {{...}} tokens in a page body. */
export function expand(body, ctx) {
  const { root, site, cakes, menu } = ctx;
  const blocks = {
    cakeRail: () => cakeRail(cakes, { root }),
    cakeGrid: () => cakeGrid(cakes, { root }),
    menuTabs: () => menuTabs(menu),
    menuBoard: () => menuBoard(menu),
    outlets: () => leanList(outletRows(site, root), { root, label: "Our outlets" }),
    creations: () => creationsShowcase(creationRows(root, cakes, menu), { root, title: "Our creations" }),
    reviews: () => reviewTicker(site),
    stats: () => stats(site),
  };
  return body
    .replace(/\{\{block (\w+)\}\}/g, (_, name) => {
      if (!blocks[name]) throw new Error(`unknown block ${name}`);
      return blocks[name]();
    })
    .replace(/\{\{img ([^}]+)\}\}/g, (_, spec) => {
      const [ref, alt = "", sizes = "100vw", cls = "", flag = ""] = spec.split("|").map((s) => s.trim());
      return img(ref, { root, alt, sizes, cls, eager: flag === "eager" });
    })
    .replace(/\{\{site\.(\w+)\}\}/g, (_, key) => {
      if (!(key in site)) throw new Error(`unknown site field ${key}`);
      return esc(site[key]);
    })
    .replace(/\{\{tel\}\}/g, telHref(site.phone))
    .replace(/\{\{root\}\}/g, root);
}

export function layout(page, site, main) {
  return `${head(page, site)}
<body data-page="${esc(page.nav ?? page.id)}"${page.intro ? " data-intro" : ""}>
${header(page)}
<main id="main">
${main}
</main>
${footer(page, site)}
${scripts(page)}
</body>
</html>
`;
}

function buildPages(ctx) {
  const dir = join(SRC, "pages");
  const written = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".html"))) {
    const { meta, body } = parsePage(readFileSync(join(dir, file), "utf8"), file);
    const page = { ...meta, id: file.replace(".html", ""), path: file, root: "" };
    if (page.id === "index") page.jsonLd = bakeryJsonLd(ctx.site);
    const html = layout(page, ctx.site, expand(body, { ...ctx, root: "" }));
    writeFileSync(join(OUT, file), html);
    written.push(file);
  }
  return written;
}

function cakeJsonLd(cake, site) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${cake.name} cake`,
    description: cake.note,
    brand: { "@type": "Brand", name: site.name },
    image: `${site.url}/assets/img/cakes/${cake.slug}-whole-1400.webp`,
    offers: { "@type": "Offer", priceCurrency: "INR", price: cake.pricePerKg, unitText: "kg", availability: "https://schema.org/InStoreOnly" },
  };
}

function buildCakePages(ctx) {
  mkdirSync(join(OUT, "cakes"), { recursive: true });
  return ctx.cakes.map((cake) => {
    const root = "../";
    const page = {
      id: `cake-${cake.slug}`, nav: "cakes", root, path: `cakes/${cake.slug}.html`,
      title: `${cake.name} cake`, description: `${cake.name}: ${cake.note} ₹${cake.pricePerKg} per kg at The Magik Oven, Palakkad.`,
      ogImage: `cakes/${cake.slug}-whole`, jsonLd: cakeJsonLd(cake, ctx.site),
    };
    const related = relatedCakes(cake, ctx.cakes).map((c, i) => cakeCard(c, { root, index: i, sizes: "(max-width: 720px) 86vw, 30vw" })).join("\n");
    const main = `${cakeDetail(cake, ctx.site.outlets)}
<section class="related ground-cream section" data-tone="light">
  <div class="wrap">
    <div class="related__head"><h2 class="t-h2" data-lines>More from the counter</h2><a class="btn btn--line" href="../cakes.html">All 27 cakes <span class="arrow" aria-hidden="true">→</span></a></div>
    <div class="related__grid">${related}</div>
  </div>
</section>`;
    writeFileSync(join(OUT, page.path), layout(page, ctx.site, main));
    return page.path;
  });
}

function buildSitemap(site, paths) {
  const urls = paths
    .filter((p) => p !== "404.html")
    .map((p) => `  <url><loc>${site.url}/${p === "index.html" ? "" : p}</loc></url>`)
    .join("\n");
  writeFileSync(join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
  writeFileSync(join(OUT, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
}

export function build() {
  const ctx = { site: readJson("site.json"), cakes: readJson("cakes.json"), menu: readJson("menu.json") };
  const pages = buildPages(ctx);
  const cakePages = buildCakePages(ctx);
  buildSitemap(ctx.site, [...pages, ...cakePages]);
  return { pages, cakePages };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { pages, cakePages } = build();
  console.log(`built ${pages.length} pages + ${cakePages.length} cake pages`);
}
