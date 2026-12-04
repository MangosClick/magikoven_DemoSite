// Cake renderers: card, home rail, shop grid, and the per-cake page body.
import { esc, img, inr } from "./html.mjs";

export const CATEGORIES = Object.freeze([
  { id: "chocolate", label: "Chocolate" },
  { id: "classic", label: "Cream classics" },
  { id: "fudge", label: "Fudge & caramel" },
  { id: "fruit", label: "Fruit & cheese" },
]);

const WEIGHTS_KG = [1, 2, 3];
const VIEW_LABELS = { whole: "Whole cake", layers: "Layers inside", top: "From above" };

export function categoryLabel(id) {
  const found = CATEGORIES.find((c) => c.id === id);
  if (!found) throw new Error(`unknown cake category ${id}`);
  return found.label;
}

/** Words the shop search matches against. */
export function searchText(cake) {
  return [cake.name, cake.flavour, cake.type, categoryLabel(cake.category)].join(" ").toLowerCase();
}

export function cakeCard(cake, { root = "", index = 0, sizes = "(max-width: 720px) 86vw, (max-width: 1200px) 45vw, 30vw" } = {}) {
  const hasLayers = Boolean(cake.photos.layers);
  const whole = img(`cakes/${cake.slug}-whole`, { root, sizes, alt: `${cake.name} cake`, cls: "ccard__img ccard__img--whole" });
  const layers = hasLayers
    ? img(`cakes/${cake.slug}-layers`, { root, sizes, alt: "", cls: "ccard__img ccard__img--layers" })
    : "";
  return `<article class="ccard" data-cat="${esc(cake.category)}" data-price="${esc(cake.pricePerKg)}" data-order="${index}" data-search="${esc(searchText(cake))}">
  <a class="ccard__link" href="${root}cakes/${esc(cake.slug)}.html" data-cursor="${hasLayers ? "See the layers" : "Take a look"}">
    <div class="ccard__media${hasLayers ? " has-layers" : ""}">
      ${whole}
      ${layers}
      <div class="ccard__chips"><span class="chip">${inr(cake.pricePerKg)} / kg</span>${hasLayers ? '<span class="chip chip--hint">Hover for layers</span>' : ""}</div>
    </div>
    <div class="ccard__body">
      <h3 class="ccard__name">${esc(cake.name)}</h3>
      <p class="ccard__flavour">${esc(cake.flavour)}</p>
    </div>
  </a>
</article>`;
}

export function cakeRail(cakes, { root = "" } = {}) {
  const picks = cakes.filter((c) => c.signature);
  const items = picks
    .map((c, i) => `<li class="rail__item">${cakeCard(c, { root, index: i, sizes: "(max-width: 720px) 78vw, 34vw" })}</li>`)
    .join("\n");
  return `<div class="rail" data-rail>
  <ul class="rail__track" role="list" data-rail-track tabindex="0" aria-label="Signature cakes, scroll sideways">
${items}
  </ul>
  <div class="rail__foot wrap">
    <span class="rail__count t-label num"><span data-rail-current>01</span> / ${String(picks.length).padStart(2, "0")}</span>
    <span class="rail__bar" aria-hidden="true"><span data-rail-fill></span></span>
    <span class="rail__nav">
      <button class="rail__btn" type="button" data-rail-prev aria-label="Previous cakes">←</button>
      <button class="rail__btn" type="button" data-rail-next aria-label="Next cakes">→</button>
    </span>
  </div>
</div>`;
}

export function cakeFilters() {
  const buttons = [{ id: "all", label: "All cakes" }, ...CATEGORIES]
    .map((c, i) => `<button class="filter" type="button" data-filter="${c.id}" aria-pressed="${i === 0}">${esc(c.label)}</button>`)
    .join("");
  return `<div class="shop-tools" role="search">
  <div class="filters" role="group" aria-label="Filter by kind">${buttons}</div>
  <label class="search">
    <span class="visually-hidden">Search cakes</span>
    <input type="search" placeholder="Search a flavour: mango, coffee, nut…" data-shop-search autocomplete="off">
    <span class="search__line" aria-hidden="true" data-rule></span>
  </label>
  <label class="sort">
    <span class="t-label">Sort</span>
    <select data-shop-sort>
      <option value="featured">Our pick</option>
      <option value="price-asc">Price, low to high</option>
      <option value="price-desc">Price, high to low</option>
      <option value="name">A to Z</option>
    </select>
  </label>
</div>`;
}

export function cakeGrid(cakes, { root = "" } = {}) {
  const cards = cakes.map((c, i) => cakeCard(c, { root, index: i })).join("\n");
  return `${cakeFilters()}
<p class="shop-count t-small" aria-live="polite" data-shop-count>${cakes.length} cakes</p>
<div class="shop-grid" data-shop-grid>
${cards}
</div>
<div class="shop-empty" data-shop-empty hidden>
  <p class="t-h3">No cake matches “<span data-shop-term></span>”.</p>
  <p class="t-muted">Try chocolate, fruit or coffee, or <button class="link-line" type="button" data-shop-reset>show every cake</button>.</p>
</div>`;
}

function viewTabs(cake) {
  const views = Object.entries(cake.photos).filter(([, file]) => file);
  const tabs = views
    .map(([view], i) => `<button class="views__tab" type="button" role="tab" id="tab-${view}" aria-controls="view-${view}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-view="${view}">${VIEW_LABELS[view]}</button>`)
    .join("");
  const panels = views
    .map(([view], i) => `<figure class="views__panel${i === 0 ? " is-active" : ""}" role="tabpanel" id="view-${view}" aria-labelledby="tab-${view}"${i === 0 ? "" : " hidden"}>
      ${img(`cakes/${cake.slug}-${view}`, { root: "../", sizes: "(max-width: 900px) 100vw, 58vw", alt: `${cake.name}: ${VIEW_LABELS[view].toLowerCase()}`, eager: i === 0 })}
    </figure>`)
    .join("\n");
  return { tabs, panels, count: views.length };
}

function weightRows(cake) {
  return WEIGHTS_KG.map((kg) => `<tr><th scope="row">${kg} kg</th><td>${kg === 1 ? "Serves 4 to 6" : `Serves ${kg * 4} to ${kg * 6}`}</td><td class="num">${inr(cake.pricePerKg * kg)}</td></tr>`).join("");
}

export function cakeDetail(cake, outlets) {
  const { tabs, panels, count } = viewTabs(cake);
  const phones = outlets
    .filter((o) => o.phone)
    .map((o) => `<li><span>${esc(o.name.replace("Magik Oven, ", ""))}</span><a class="link-line num" href="tel:${esc(o.phone.replace(/[^\d+]/g, ""))}">${esc(o.phone)}</a></li>`)
    .join("");
  return `<section class="cake ground-flour" data-tone="light">
  <div class="cake__grid wrap">
    <div class="cake__media" data-views>
      <div class="views__stage">${panels}</div>
      ${count > 1 ? `<div class="views__tabs" role="tablist" aria-label="Photos of ${esc(cake.name)}">${tabs}</div>` : ""}
    </div>
    <div class="cake__info">
      <nav class="crumbs t-small t-muted" aria-label="Breadcrumb"><a class="link-line" href="../cakes.html">Cakes</a> <span aria-hidden="true">/</span> ${esc(categoryLabel(cake.category))}</nav>
      <h1 class="t-h1" data-lines>${esc(cake.name)}</h1>
      <p class="cake__price"><span class="num">${inr(cake.pricePerKg)}</span> <span class="t-muted">per kg</span></p>
      <p class="t-lead cake__note" data-rise>${esc(cake.note)}</p>
      <dl class="facts" data-rise>
        <div><dt class="t-label">Flavour</dt><dd>${esc(cake.flavour)}</dd></div>
        <div><dt class="t-label">Cake</dt><dd>${esc(cake.type)}</dd></div>
        <div><dt class="t-label">Shape</dt><dd>Round, with egg</dd></div>
      </dl>
      <table class="weights" data-rise>
        <caption class="t-label">Sizes</caption>
        <tbody>${weightRows(cake)}</tbody>
      </table>
      <div class="howto" data-rise>
        <h2 class="t-h3">How to order</h2>
        <p>Call your nearest Magik Oven at least <strong>48 hours</strong> before you need it. Pick up between 11 am and 9 pm. Online ordering is on its way.</p>
        <ul class="howto__phones" role="list">${phones}</ul>
      </div>
    </div>
  </div>
</section>`;
}

export function relatedCakes(cake, cakes) {
  const same = cakes.filter((c) => c.slug !== cake.slug && c.category === cake.category);
  const others = cakes.filter((c) => c.slug !== cake.slug && c.category !== cake.category);
  return [...same, ...others].slice(0, 3);
}
