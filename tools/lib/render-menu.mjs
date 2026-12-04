// Menu card renderer: the café boards rebuilt as text, no images.
import { esc } from "./html.mjs";

const STAR = '<svg class="orn__star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.6 6.3 6.8.5-5.2 4.4 1.6 6.6L12 16.8l-5.8 3.5 1.6-6.6-5.2-4.4 6.8-.5z"/></svg>';

/** Ornamental rule with a star in the middle, echoing the stars of the logo. */
export const ornament = `<span class="orn" aria-hidden="true"><span class="orn__line"></span>${STAR}<span class="orn__line"></span></span>`;

function itemRow(item) {
  const fav = item.signature ? '<span class="fav" title="House favourite">★<span class="visually-hidden"> house favourite</span></span>' : "";
  const size = item.size ? ` <span class="item__size">${esc(item.size)}</span>` : "";
  return `<li class="item"><span class="item__name">${esc(item.name)}${size}${fav}</span><span class="item__dots" aria-hidden="true"></span><span class="item__price num">${esc(item.price)}</span></li>`;
}

function priceTable(table) {
  const head = table.columns.map((c) => `<th scope="col">${esc(c)}</th>`).join("");
  const rows = table.rows
    .map(([label, prices]) => `<tr><th scope="row">${esc(label)}</th>${prices.map((p) => `<td class="num">${esc(p)}</td>`).join("")}</tr>`)
    .join("");
  return `<table class="board__table"><thead><tr><td></td>${head}</tr></thead><tbody>${rows}</tbody></table>`;
}

function card(section) {
  const long = section.items.length > 9 ? " is-long" : "";
  return `<article class="board__card${long}" id="${esc(section.id)}" aria-labelledby="${esc(section.id)}-title">
  <header class="board__head">
    ${ornament}
    <h3 class="board__title t-script" id="${esc(section.id)}-title">${esc(section.title)}</h3>
    ${section.intro ? `<p class="board__intro">${esc(section.intro)}</p>` : ""}
  </header>
  ${section.table ? priceTable(section.table) : ""}
  <ul class="board__items" role="list">${section.items.map(itemRow).join("")}</ul>
</article>`;
}

export function menuTabs(menu) {
  const links = menu.groups
    .map((g, i) => `<a class="mtabs__link" href="#${esc(g.id)}" data-menu-link="${esc(g.id)}"${i === 0 ? ' aria-current="true"' : ""}>${esc(g.label)}</a>`)
    .join("");
  return `<nav class="mtabs" aria-label="Menu sections" data-menu-tabs><div class="mtabs__inner wrap">${links}</div></nav>`;
}

export function menuBoard(menu) {
  const groups = menu.groups
    .map((g, i) => `<section class="board__group" id="${esc(g.id)}" data-menu-group aria-labelledby="${esc(g.id)}-label">
  <h2 class="board__label t-h2" id="${esc(g.id)}-label"><span class="board__num num" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span> ${esc(g.label)}</h2>
  <div class="board__cards">${g.sections.map(card).join("\n")}</div>
</section>`)
    .join("\n");
  const counter = menu.counter;
  const extras = `<section class="board__group board__group--counter" aria-labelledby="counter-title">
  <div class="counter">
    ${ornament}
    <h2 class="board__title t-script" id="counter-title">${esc(counter.title)}</h2>
    <p class="board__intro">${esc(counter.intro)}</p>
    <ul class="counter__list" role="list">${counter.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
  </div>
</section>`;
  return `<div class="board grain">
  <div class="wrap">
    <p class="board__note t-small"><span class="fav" aria-hidden="true">★</span> House favourite &nbsp;·&nbsp; ${esc(menu.note)}</p>
${groups}
${extras}
  </div>
</div>`;
}
