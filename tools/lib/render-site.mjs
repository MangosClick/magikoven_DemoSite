// Shared chrome (head, header, mobile menu, footer) and reusable blocks.
import { esc, img, imgUrl } from "./html.mjs";

export const NAV = Object.freeze([
  { id: "cakes", href: "cakes.html", label: "Cakes" },
  { id: "menu", href: "menu.html", label: "Menu" },
  { id: "story", href: "story.html", label: "Our story" },
  { id: "gallery", href: "gallery.html", label: "Gallery" },
  { id: "visit", href: "visit.html", label: "Visit" },
]);

export const SCRIPTS = Object.freeze([
  "core", "chrome", "reveals", "cursor", "scroll-fx", "intro", "rail", "lean",
  "creations", "fly", "chapters", "shop", "views", "menu", "lightbox", "enquiry",
]);

const FONT_PRELOADS = ["playfair-400", "opensans-400"];

export function mapsUrl(outlet) {
  const q = `The Magik Oven ${outlet.name} ${outlet.lines.join(" ")}`.replace("Magik Oven, ", "");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/** Social links come from site.json; refuse anything that is not https (e.g. javascript:). */
export function httpsUrl(url) {
  if (!/^https:\/\/[^\s"'<>]+$/.test(String(url))) throw new Error(`expected an https:// URL, got ${url}`);
  return url;
}

const REVIEW_HOSTS = Object.freeze(["www.google.com", "www.zomato.com"]);

/** Review links must point at a known review site: https, an allowed host, no embedded credentials. */
export function reviewUrl(url) {
  httpsUrl(url);
  const parsed = new URL(url);
  if (!REVIEW_HOSTS.includes(parsed.host) || parsed.username || parsed.password) {
    throw new Error(`review URL must be https on ${REVIEW_HOSTS.join(" or ")} without credentials, got ${url}`);
  }
  return url;
}

export function telHref(phone) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function head(page, site) {
  const root = page.root ?? "";
  const url = `${site.url}/${page.path === "index.html" ? "" : page.path}`;
  const ogImage = page.ogImage ? imgUrl(site.url, page.ogImage) : `${site.url}/assets/img/og-image.jpg`;
  const title = page.title ? `${page.title} · ${site.name}` : `${site.name} · Palakkad bakery & café since 1944`;
  const preloads = FONT_PRELOADS.map((f) => `<link rel="preload" href="${root}assets/fonts/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join("\n");
  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(page.description)}">
<link rel="canonical" href="${esc(url)}">
<meta name="theme-color" content="#0a0c2c">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}assets/img/logo.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${root}assets/img/icon-180.png">
${preloads}
<link rel="stylesheet" href="${root}css/tokens.css">
<link rel="stylesheet" href="${root}css/base.css">
<link rel="stylesheet" href="${root}css/sections.css">
<link rel="stylesheet" href="${root}css/pages.css">
<script>document.documentElement.classList.add("js")</script>
${page.jsonLd ? `<script type="application/ld+json">${JSON.stringify(page.jsonLd).replace(/</g, "\\u003c")}</script>` : ""}
</head>`;
}

export function header(page) {
  const root = page.root ?? "";
  const links = NAV.map((n) => `<a href="${root}${n.href}"${n.id === page.nav ? ' aria-current="page"' : ""}>${esc(n.label)}</a>`).join("");
  const mlinks = NAV.map((n, i) => `<a href="${root}${n.href}" style="--i:${i}"${n.id === page.nav ? ' aria-current="page"' : ""}>${esc(n.label)}</a>`).join("");
  return `<a class="skip-link" href="#main">Skip to content</a>
<header class="hdr" data-header${page.intro ? " data-intro-hide" : ""}>
  <a class="hdr__brand" href="${root}index.html" aria-label="The Magik Oven, home">
    <img class="hdr__logo" src="${root}assets/img/logo.svg" width="44" height="44" alt="">
    <span class="hdr__word">The <em>Magik</em> Oven</span>
  </a>
  <nav class="hdr__nav" aria-label="Main">${links}</nav>
  <a class="btn btn--small hdr__cta" href="${root}visit.html#order" data-roll>Order a cake <span class="arrow" aria-hidden="true">↗</span></a>
  <button class="hdr__toggle" type="button" aria-expanded="false" aria-controls="mnav" data-menu-toggle><span data-menu-label>Menu</span><span class="hdr__burger" aria-hidden="true"></span></button>
</header>
<div class="mnav" id="mnav" data-mnav>
  <nav class="mnav__links" aria-label="Main">${mlinks}</nav>
  <div class="mnav__foot">
    <a class="btn" href="${root}visit.html#order">Order a cake ↗</a>
    <span>Palakkad, Kerala · since 1944</span>
  </div>
</div>`;
}

function footerOutlets(site) {
  return site.outlets
    .map((o) => `<li class="ftr__outlet"><address>
        <strong class="ftr__place">${esc(o.name.replace("Magik Oven, ", ""))}</strong>
        <span>${o.lines.map(esc).join("<br>")}</span>
        <span class="ftr__links">${o.phone ? `<a class="link-line num" href="${telHref(o.phone)}">${esc(o.phone)}</a>` : ""}<a class="link-line" href="${esc(mapsUrl(o))}" target="_blank" rel="noopener">Directions ↗</a></span>
      </address></li>`)
    .join("");
}

/** The giant wordmark, spelled like the header's: "The Magik Oven" with Magik in the script face.
    Letters rise one by one (madegood #35); the script word rises as one piece so its joins stay intact. */
function signoff() {
  const letters = (word) => [...word].map((ch) => `<span>${esc(ch)}</span>`).join("");
  return `${letters("The")}<span class="sp"></span><span class="ftr__script">Magik</span><span class="sp"></span>${letters("Oven")}`;
}

/* a handful of the logo's stars scattered over the footer sky: [left %, top %, size px, delay s] */
const FOOTER_STARS = [[6, 18, 10, 0], [21, 64, 7, 1.2], [37, 12, 6, 2.1], [52, 48, 9, 0.6], [68, 20, 7, 1.7], [83, 58, 11, 0.3], [94, 14, 6, 2.6]];

export function footer(page, site) {
  const root = page.root ?? "";
  const nav = NAV.map((n) => `<li><a href="${root}${n.href}" data-roll${n.id === page.nav ? ' aria-current="page"' : ""}>${esc(n.label)}</a></li>`).join("");
  const stars = FOOTER_STARS.map(([x, y, s, d]) => `<span class="ftr__star" style="--x:${x}%;--y:${y}%;--s:${s}px;--d:${d}s"></span>`).join("");
  return `<footer class="ftr" data-tone="dark">
  <div class="ftr__sky" aria-hidden="true">${stars}</div>
  <div class="wrap ftr__top">
    <div class="ftr__call">
      <a class="ftr__brand" href="${root}index.html" aria-label="The Magik Oven, home">
        <img class="ftr__logo" src="${root}assets/img/logo.svg" width="96" height="96" alt="">
      </a>
      <h2 class="t-h1 ftr__title">Come, feel<br>the <span class="accent-script">Magik</span>.</h2>
      <p class="ftr__hours">${esc(site.hours)}. ${esc(site.pickup)}.</p>
      <div class="ftr__ctas">
        <a class="btn" href="${root}visit.html#order" data-roll>Order a cake <span class="arrow" aria-hidden="true">↗</span></a>
        <a class="btn btn--line" href="${telHref(site.phone)}" data-roll>Call ${esc(site.phone)}</a>
      </div>
    </div>
    <nav class="ftr__nav" aria-label="Footer"><ul role="list">${nav}</ul></nav>
    <div class="ftr__visit">
      <h2 class="ftr__h">Find us</h2>
      <ul role="list">${footerOutlets(site)}</ul>
    </div>
  </div>
  <div class="wrap ftr__social">
    <a class="link-line" href="${esc(httpsUrl(site.instagram))}" rel="noopener" target="_blank">Instagram ↗</a>
    <a class="link-line" href="${esc(httpsUrl(site.facebook))}" rel="noopener" target="_blank">Facebook ↗</a>
    <a class="link-line" href="mailto:${esc(site.email)}">${esc(site.email)}</a>
    <span class="ftr__tag">${esc(site.tagline)}</span>
  </div>
  <p class="ftr__sign" aria-hidden="true" data-signoff>${signoff()}</p>
  <div class="ftr__gap"></div>
  <div class="ftr__bar"><div class="wrap">
    <span>© <span data-year>2026</span> The Magik Oven · Palakkad, Kerala</span>
    <span class="ftr__clock" data-clock>Palakkad</span>
    <a href="#main" data-to-top>Back to top ↑</a>
  </div></div>
</footer>
<div class="cursor" aria-hidden="true" data-cursor-el><span class="cursor__dot"></span><span class="cursor__label" data-cursor-label></span></div>
<div class="veil" aria-hidden="true"></div>`;
}

export function scripts(page) {
  const root = page.root ?? "";
  return SCRIPTS.map((s) => `<script src="${root}js/${s}.js" defer></script>`).join("\n");
}

/**
 * Leaning list with a pinned photo frame (madegood "areas").
 * rows: [{ title, body (html), photo: "group/key", alt, href? }]
 */
export function leanList(rows, { root = "", label = "" } = {}) {
  const items = rows
    .map((r, i) => {
      const tag = r.href ? "a" : "div";
      const href = r.href ? ` href="${esc(r.href)}"` : "";
      return `<li class="lean__row" data-lean-row>
    <${tag} class="lean__inner"${href}${r.href ? ' data-cursor="Open"' : ""}>
      <span class="lean__num t-label num">${String(i + 1).padStart(2, "0")}</span>
      <span class="lean__text">
        <span class="lean__title">${esc(r.title)}</span>
      </span>
      ${r.body ? `<span class="lean__body">${r.body}</span>` : ""}
      ${img(r.photo, { root, sizes: "(max-width: 900px) 90vw, 1px", alt: "", cls: "lean__thumb" })}
    </${tag}>
  </li>`;
    })
    .join("\n");
  const pics = rows
    .map((r, i) => img(r.photo, { root, sizes: "(max-width: 900px) 1px, 40vw", alt: r.alt ?? "", cls: `lean__pic${i === 0 ? " is-on" : ""}` }))
    .join("\n");
  return `<div class="lean" data-lean>
  <ol class="lean__list" role="list"${label ? ` aria-label="${esc(label)}"` : ""}>
${items}
  </ol>
  <div class="lean__frame" aria-hidden="true">
    <div class="lean__pics">${pics}</div>
    <p class="lean__cap t-label num"><span data-lean-num>01</span> / ${String(rows.length).padStart(2, "0")}</p>
  </div>
</div>`;
}

const pad2 = (n) => String(n).padStart(2, "0");

/**
 * Our creations, laid out like madegood's "Where we work": a pinned photo with a caption on the
 * left, big names on the right; the name at the reading line lights up and swaps the photo.
 * rows: [{ title, detail, count, photo: "group/key", alt, href }]
 */
export function creationsShowcase(rows, { root = "", title = "" } = {}) {
  const names = rows
    .map((r, i) => `<li class="creations__row${i === 0 ? " is-on" : ""}" data-creation data-caption="${esc(`${r.title} · ${r.detail}`)}">
      <a class="creations__link" href="${esc(r.href)}" data-cursor="Open"><span class="creations__name">${esc(r.title)}</span><sup class="creations__count num"><span class="visually-hidden">, </span>${esc(r.count)}<span class="visually-hidden"> to choose from</span></sup></a>
    </li>`)
    .join("\n");
  const pics = rows
    .map((r, i) => img(r.photo, { root, sizes: "(max-width: 900px) 92vw, 30vw", alt: "", cls: `creations__pic${i === 0 ? " is-on" : ""}` }))
    .join("\n");
  return `<div class="creations" data-creations>
  <div class="creations__head">
    <h2 class="t-h2" id="creations-title">${esc(title)}</h2>
    <p class="creations__counter num" aria-hidden="true"><span data-creations-num>01</span> / ${pad2(rows.length)}</p>
  </div>
  <div class="creations__body">
    <div class="creations__pin" aria-hidden="true">
      <div class="creations__frame">${pics}</div>
      <p class="creations__caption" data-creations-caption>${esc(`${rows[0].title} · ${rows[0].detail}`)}</p>
    </div>
    <ol class="creations__list" role="list" aria-labelledby="creations-title">
${names}
    </ol>
  </div>
</div>`;
}

function reviewCard(r, copy) {
  const where = [`${r.source} review`, r.place].filter(Boolean).join(" · ");
  const stars = `${"★".repeat(r.stars)}<span class="ticker__dim">${"★".repeat(5 - r.stars)}</span>`;
  return `<li class="ticker__item"><a class="ticker__link" href="${esc(reviewUrl(r.url))}" target="_blank" rel="noopener"${copy ? ' tabindex="-1"' : ""}>
    <span class="ticker__stars" aria-hidden="true">${stars}</span><span class="visually-hidden">Rated ${esc(r.stars)} out of 5.</span>
    <blockquote>“${esc(r.quote)}”</blockquote>
    <span class="ticker__by"><strong class="ticker__name">${esc(r.name)}</strong><span class="ticker__src">${esc(where)} <span class="arrow" aria-hidden="true">↗</span></span></span><span class="visually-hidden"> (opens in a new tab)</span>
  </a></li>`;
}

export function reviewTicker(site) {
  const row = site.reviews.map((r) => reviewCard(r, false)).join("");
  const copy = site.reviews.map((r) => reviewCard(r, true)).join("");
  // the row is duplicated so the CSS loop is seamless; the copy is hidden from assistive tech and from Tab
  return `<div class="ticker" data-ticker>
  <ul class="ticker__row" role="list">${row}</ul>
  <ul class="ticker__row" role="list" aria-hidden="true">${copy}</ul>
</div>`;
}

export function stats(site) {
  return `<dl class="stats">${site.stats.map((s) => `<div class="stats__item" data-rise><dt class="t-small t-muted">${esc(s.label)}</dt><dd class="stats__value num">${esc(s.value)}</dd></div>`).join("")}</dl>`;
}

export function bakeryJsonLd(site) {
  return {
    "@context": "https://schema.org",
    "@type": "Bakery",
    name: site.name,
    slogan: site.tagline,
    url: site.url,
    telephone: site.phone,
    email: site.email,
    foundingDate: "1944",
    servesCuisine: ["Bakery", "Cakes", "Pizza", "Burgers", "Café"],
    sameAs: [site.instagram, site.facebook],
    department: site.outlets.map((o) => ({
      "@type": "Bakery",
      name: o.name,
      ...(o.phone ? { telephone: o.phone } : {}),
      address: { "@type": "PostalAddress", streetAddress: o.lines[0], addressLocality: "Palakkad", addressRegion: "Kerala", postalCode: "678001", addressCountry: "IN" },
    })),
  };
}
