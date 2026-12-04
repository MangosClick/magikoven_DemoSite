# The Magik Oven website

A static, multi-page site for The Magik Oven, a Palakkad bakery and café since 1944. It has no framework and no runtime dependencies. You build it once, and the `site/` folder is the whole website.

## Pages

| Page | What it is |
| --- | --- |
| `index.html` | Home. Logo-dome intro, the story in one paragraph, signature cakes rail, what we make, reviews, outlets |
| `cakes.html` | All 27 cakes, with filter, search and sort. Each card shows the layers on hover |
| `cakes/<slug>.html` | One page per cake: whole, layers and top photos, prices for 1, 2 and 3 kg, and how to order |
| `menu.html` | The café menu card, drawn in type alone (no photos) |
| `story.html` | 1944 to today, in pinned chapters |
| `gallery.html` | Food and café photos with a filter and a lightbox |
| `visit.html` | Three outlets, how to order a cake, and a "write to us" form that opens WhatsApp |
| `404.html` | Not found |

## Build

You need Node 20+ and Python 3.10+ with Pillow and fontTools (only for the asset step).

```bash
npm run assets   # once, or when photos/fonts change: python tools/build_assets.py
npm run build    # pages: node tools/build.mjs
npm run serve    # http://127.0.0.1:8917/
```

The site also works when opened straight from disk (`site/index.html`).

### Where things live

- `src/pages/*.html`: page bodies. Each starts with a `<!--meta {...}-->` header and uses tokens such as `{{block cakeGrid}}`, `{{img food/falooda|alt|sizes}}`, `{{site.phone}}` and `{{tel}}`.
- `src/data/cakes.json`, `menu.json`, `site.json`: cakes, menu prices, outlets, phones, hours and reviews. Most content edits happen here.
- `tools/lib/`: the renderers that turn data into HTML.
- `site/css/` and `site/js/`: styles and scripts. These are edited in place; the build does not touch them.
- `site/assets/`: generated images (WebP at two widths), subset fonts, logo. Do not edit these by hand.

To change a price, edit `src/data/menu.json` or `cakes.json`, then run `npm run build`.

## Tests

```bash
npm test               # unit tests: helpers, renderers, data checks, broken-link check of the build
npm run test:coverage
npm run serve          # in another terminal, then:
npm run test:e2e       # browser flows: shop filter, enquiry form, lightbox, mobile menu, 320px overflow, keyboard, reduced motion
npm run shots          # screenshots of every page at 1440 and 390 wide, into qa/shots/
```

The e2e scripts need `pip install playwright` and `playwright install chromium`. They use `MO_BASE` if the server runs somewhere else.

## Things to know

- **Ordering.** There is no cart or checkout yet; online ordering is planned for v2. Cake pages tell people to call an outlet 48 hours ahead.
- **The enquiry form** has no server. It checks the details, then opens WhatsApp to +91 90202 04646 with the message filled in, with an email fallback to magikoven@gmail.com. Change the number in `site/js/enquiry.js` (`WHATSAPP`) and `src/data/site.json`.
- **Menu prices** come from the café's 2019 menu boards. Check them with the outlets before launch.
- **Motion** respects "reduce motion": the intro is skipped and everything is shown at once. The intro plays once per browser session.
- **Security headers** for Netlify or Cloudflare Pages are in `site/_headers` (a strict Content-Security-Policy plus referrer and nosniff). On another host, copy them into its config. The CSP allows the one inline script by its hash; if you edit that script in `tools/lib/render-site.mjs`, recompute the hash (`sha256` of the script text, base64).
