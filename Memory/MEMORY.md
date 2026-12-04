PROJECT (2026-12-04): new multi-page website for The Magik Oven, a bakery and café in Palakkad, Kerala, since 1944 (National Bakery 1944; Magik Oven brand 1994, Chef Sri Sudhakar Gupta). Built from scratch in `magikoven-web/`; `site/` is the whole deployable website. Status on 2026-12-04: v1 complete, reviewed and tested, waiting for user feedback.
§
SOURCES in `../` (Desktop/Magic Oven):
- `magikoven-assets/` holds the photos, content, fonts and logo. Inside it: `cake-photos/` (the layered cake shots, use these for cakes), `food-photography/`, `outlets-and-heritage/`, `logo-and-icons/`, `fonts/`, `content/`, `menu-cards/` (2019 boards, the source of the menu prices), `cake-catalogue/`, `banners/`, `design-system/` (the old site's, NOT used).
- `knowledge.md` and `the-magik-oven-research.md`: company facts (outlets, phones, ratings, history), compiled 2026-12-03.
- `casamomo/` and `madegood/`: studies of the two inspiration sites. Component codes in the code comments refer to them, e.g. "casamomo L1–L6", "madegood #27–28".
- https://www.themagikoven.com/ is the content reference only.
§
EXCLUDED, at the user's request (2026-12-04):
- no `documents/`
- no `screenshots/` folder
- no `people/` photos
- the original site's design system is not used
- older attempts `../new-site/` and `../magikoven-site/` are ignored; never build on them
§
DESIGN DIRECTION (decided 2026-12-04): the look and flow take components only from casamomo.at and madegood.space, with Magik Oven brand colours and the night-sky dome-with-stars logo. Multi-page like the original site, never a cramped one-pager (the user insisted).
§
PALETTE (site/css/tokens.css):
- night #0a0c2c, royal #2e3192 (logo blue), red #ee1c25 (logo red)
- cream #f7f0e3, flour #fbf8f2
- crust #d08b4c, crust-ink #93531f (the accessible text/focus colour on light grounds)
- section grounds: `.ground-night`, `.ground-cream`, `.ground-flour`
§
FONTS (site/assets/fonts, subset woff2):
- Playfair Display 400/500 for headings
- "MO Sans" = Open Sans 400/600 plus the ₹ glyph borrowed from Playfair, since Open Sans has none
- Euphoria Script for accents and the signoff
§
PAGES (src/pages → site/), each with a meta header:
- `index.html`: home. Logo-dome intro, hero fade, statement word-fill, arch image grow, signature cake drag rail, "Our creations" (madegood areas layout), "What keeps the oven warm" pillars section, food-photo fly-through ("Come, feel the Magik"), named review ticker + centred stats, outlets, night-sky footer with giant signoff wordmark (updated 2026-12-04, round 2).
- `cakes.html`: all 27 cakes with filter, search and sort (FLIP motion, state kept in the URL); hover shows the layers photo.
- `cakes/<slug>.html`: 27 pages. Whole / layers / top photo tabs, prices for 1, 2 and 3 kg, how to order by phone, related cakes.
- `menu.html`: the café menu card drawn in type only, no photos (user request). Sticky tabs with scroll spy and ornamental star rules.
- `story.html`: 1944 to today in pinned chapters with a step rail; works without JS.
- `gallery.html`: filterable photo grid with a `<dialog>` lightbox.
- `visit.html`: the 3 outlets, how to order a cake, and a 3-step "write to us" form.
- `404.html`
- Also built: `sitemap.xml`, `robots.txt`.
§
BUILD:
- `node tools/build.mjs` (Node 20+, no dependencies) renders `src/pages/*.html` + `src/data/*.json` into `site/`.
- Page tokens: `{{block name}}`, `{{img group/key|alt|sizes|class|eager}}`, `{{site.field}}`, `{{tel}}`, `{{root}}`.
- Renderers live in `tools/lib/`: `html.mjs` (`esc`, `inr`, `slugify`, `img`, `imgUrl`), `render-cakes.mjs`, `render-menu.mjs`, `render-site.mjs` (head, header, footer, scripts, `leanList`, `reviewTicker`, `stats`, `bakeryJsonLd`, `mapsUrl`, `telHref`, `httpsUrl`).
- Assets: `python tools/build_assets.py` (Pillow + fontTools) writes WebP at two widths to `site/assets/img/{cakes,food,places}/<key>-<width>.webp`, plus the subset fonts, logo.svg, icons and og-image. Widths are in `src/data/image-sizes.json`.
- `site/css` and `site/js` are hand-edited in place; the build never touches them. Never hand-edit `site/assets` or the generated `site/*.html`: edit `src/` and rebuild.
§
DATA (src/data):
- `site.json`: name, tagline, phone +91 90202 04646, WhatsApp 919020204646, email magikoven@gmail.com, Instagram/Facebook, hours "Open daily, 11 am – 10 pm", cake pick-up 11 am – 9 pm, 3 outlets (Court Road +91 98957 66646, Stadium Bypass +91 73560 46464, Calicut Bypass +91 62385 70989; National Bakery removed 2026-12-04), reviews (objects: quote, name, stars, source, place, url).
- `cakes.json`: 27 cakes with category, prices and photos.
- `menu.json`: café menu with numeric prices.
- Content edits normally happen here, followed by `npm run build`.
§
CSS FILES:
- `tokens.css`: tokens and @font-face
- `base.css`: reset, type, buttons, chips, reveals, header, mobile menu, footer, cursor
- `sections.css`: home blocks and shared components
- `pages.css`: cakes shop, cake detail, menu card, story, gallery, visit, 404, print
§
JS ARCHITECTURE (site/js):
- Classic `defer` scripts sharing a `window.MO` registry.
- `core.js` provides `MO.define(name, init)`, `MO.onScroll` (one rAF scroll/resize scheduler) and `MO.util` (`qs`, `qsa`, `clamp`, `inView`, `progressPinned`, `progressThrough`, `easeOutCubic`, `splitWords`, `reduced()`, `fine()`).
- Scroll effects only write CSS custom properties (`--hp`, `--o`, `--p`, `--py`, `--up`, `--lean`, `--on`, `--fill`, `--step`); CSS does the drawing.
- Pure helpers are exported UMD-style for node tests (`shop.js`, `enquiry.js`); their DOM half starts with `if (typeof window === "undefined") return;`.
§
JS MODULES and their inspiration:
- `intro.js`: logo-dome opening, casamomo L1–L6. Once per session (`sessionStorage` key `mo-intro-seen`); skipped under reduced motion.
- `scroll-fx.js`: hero fade (casamomo S1), statement fill (casamomo S3 + madegood #23), arch grow (casamomo S4), pillars (casamomo S12), parallax (madegood #18), signoff letters (madegood #35).
- `fly.js`: food-photo fly-through, casamomo S9–S10 (replaced `stars.js`, deleted 2026-12-04).
- `smooth.js`: wheel smooth scroll matched to casamomo (Lenis 1.5 s ease-out-expo); fine pointers only. NOT LOADED since 2026-12-04 (see SCROLL decision); file kept on disk so it can be re-enabled.
- `creations.js`: "Our creations", madegood "Where we work" #27–28.
- `cursor.js`: morphing cursor dot, casamomo H2–H4; fine pointers only.
- `reveals.js`: line and word reveals, madegood.
- `chapters.js`: pinned story chapters, madegood #19–21.
- `lean.js`: leaning list with pinned photo swap, madegood #27–28.
- `rail.js`: drag rail with inertia, madegood #29–32.
- `lightbox.js`: gallery filter and viewer, madegood #39–40.
- `shop.js`: filter, search and sort with FLIP, madegood #40.
- `enquiry.js`: 3-step form, madegood contact steps.
- `chrome.js`: header tone, mobile menu, letter-roll links, page transitions, clock.
- `menu.js`: tab scroll spy.
- `views.js`: cake photo tabs (WAI-ARIA tabs).
§
DECISION 2026-12-04, from the user: National Bakery has closed. Remove it as an outlet everywhere (visit, footer, outlets, stats, cake pages, JSON-LD); the 1944 history (story page, home statement) still names it as where it began.
§
DECISION 2026-12-04, from the user: reviews show the reviewer's name and platform and link to the listing. Use real public reviews only (the old site's testimonials had no names and can't be verified).
§
FEEDBACK ROUND 2 (agent feedback-v2, started 2026-12-04 11:14, COMPLETED 2026-12-04). The user's 10 points: (1) no small eyebrow labels above headings anywhere; (2) scroll smoothness like casamomo; (3) "Our creations" laid out like madegood's "Where we work", no kickers; (4) "What keeps the oven warm" as a full heading with its own section; (5) "Come, feel the Magik": unused food photos zooming past instead of stars; (6) reviews show name + source and link to the listing; (7) centre the stats under the reviews; (8) remove National Bakery as an outlet; (9) enlarge the menu group headings; (10) redo the footer to match the header's vibe.
§
FEEDBACK ROUND 2, research facts:
- casamomo.at scroll = Framer "Smooth Scroll" intensity 15 → `new Lenis({duration: 15/10})` = 1.5 s, default easing `min(1, 1.001 - 2^(-10t))`, wheel only (syncTouch off). Found by fetching the live bundle (shared-lib*.mjs, function `fe`).
- madegood "Where we work" (madegood/site/css/home.css `.areas`, js/home.js `areas()`): head row = label + "01 / 08" over a rule; photo pinned left (cols 1–4, 4/5) with caption "Title · facts" below; huge serif names right (cols 6–12) with superscript counts; rows at opacity .2 except current; bow `--lean`; reading line .5 desktop / .72 mobile; image cross-fade 500 ms.
- Reviews: TripAdvisor blocks bots. Google Maps place IDs: Stadium Bypass ChIJmfvX3OVtqDsR6N1monBD14I (4.0, 2,886), Court Road 15/335 ChIJ3dGfnottqDsRlJq9CJCb1wM (4.2, 289), Calicut Bypass ChIJs2MH55JvqDsRngVRT9l7Ltg (4.2, 1,545). Links use `https://www.google.com/maps/search/?api=1&query=The%20Magik%20Oven&query_place_id=<id>`. Zomato listing: zomato.com/palakkad/the-magik-oven-2-vidyut-nagar/reviews. Chosen: Dr Swetha S, Adarsh Dileep, Saranya, Mathew Alex (Google); Aparna R K, Shiyas Mon (Zomato). Quotes are verbatim excerpts.
- Unused food photos: `2019-02_Food-image-food-36505853-…` looks like a stock photo (skip). `CU0A8522-e`, `CU0A8528-e` (hot-chocolate bowls) and `CU0A8376` (opera, top-left) carry the corner watermark.
§
FEEDBACK ROUND 2, DONE so far:
- `src/data/site.json`: 3 outlets; reviews are objects {quote,name,stars,source,place,url}; "Doors across town" = 3.
- Tests written first (were RED): data-and-build (3 outlets, reviews schema, no eyebrow/lean__kicker in built pages, no National Bakery on visit/cakes/footers, home has ≥8 `.fly__obj` and `data-creations`); render (review cards name/source/https link/`tabindex=-1` on duplicate row, `creationsShowcase`, footer has logo + `ftr__script` Magik + order CTA + aria-current + no t-label, menu `board__label t-h2`, creations counts from data).
- `render-site.mjs`: SCRIPTS = core, smooth, chrome, reveals, cursor, scroll-fx, intro, rail, lean, creations, fly, chapters, shop, views, menu, lightbox, enquiry. New `creationsShowcase(rows,{root,title})`, `reviewCard`/`reviewTicker` (cards are links, stars + dim stars, "Google review · place ↗"), `leanList` without kicker, new footer markup (`.ftr__sky` with 7 `.ftr__star` spans (--x,--y,--s,--d), `.ftr__brand` logo 96px, `.ftr__title` t-h1, `.ftr__ctas` Order a cake + Call, `.ftr__nav` big links with data-roll + aria-current, `.ftr__visit` with `.ftr__h` "Find us" and outlets with Directions links, `.ftr__social` row + tagline, signoff "The" letters + `.ftr__script` Magik (one span) + "Oven").
- `build.mjs`: `menuCount()`, `creationRows(root,cakes,menu)` (cakes 27, pizza #pizza, burgers+baguettes #burgers, pasta #pasta, waffles+sundae #sweet, hot+cold #drinks), outletRows no kicker.
- `render-menu.mjs`: group heading `<h2 class="board__label t-h2">` with `.board__num`.
- Pages: every eyebrow removed (index, cakes, menu, story, visit, 404); index creations section uses the block; pillars is its own `ground-cream` section with `.pillars__head` (h2 t-h1 + muted line); stars section replaced by `.fly[data-fly]` with 10 `figure.fly__obj` (data-x/y/pass/size, some `--arch`) and `.fly__line[data-fly-line]`; "Three doors"; visit outlets head is `h2.t-h1.outlets__title`; National Bakery radio removed; story keeps the 1944 National Bakery chapter.
- `enquiry.js` OUTLETS without National Bakery; README "Three outlets".
- `build_assets.py`: food keys fly-burger, fly-cheese-pizza, fly-falooda, fly-choco-pastry, fly-opera-pastry (crop "top"), fly-iced-coffee, fly-waffle-sundae, fly-crunch-cake, fly-pink-cake, fly-black-forest; built and checked by eye.
- New JS: `smooth.js` (wheel → target, 1.5 s ease-out-expo, skips ctrl/zoom, sideways swipes, inner scrollers, intro/menu/dialog locks; keydown/pointerdown stop; native scroll resyncs), `creations.js` (reading line, --lean, swaps .is-on pic/row, counter, caption; hover/focus pick), `fly.js` (FOCAL 1000, TRAVEL 5000, OVERSAMPLE 4, fade gone by scale 7; sizeUnit from height, posUnit from width; words --wo/--wy; reduced → still frame at 0.5).
§
FEEDBACK ROUND 2, also DONE (2026-12-04 later): `site/js/stars.js` deleted; `sections.css` fully updated (eyebrow/kicker/sec-head/stars rules gone; `.creations*`, `.fly*`, `.pillars__head`, `.pillar--royal` (3rd pillar card now royal; index uses `pillar--royal`), review card styles, centred `.stats`).
§
FEEDBACK ROUND 2, FINISHED 2026-12-04 (by fresh agents at the user's request):
- base.css: `.eyebrow` rules gone; night-sky footer styles (sky dots, twinkling clip-path stars, logo, t-h1 title, big nav with red current dot, "Find us", social row + script tagline, `.ftr__script` Magik in signoff; 960/560 breakpoints). pages.css: eyebrow rules gone, big `.board__label` + small crust `.board__num` (aria-hidden), `.outlets__title` margin. sections.css: `.hero{overflow:clip}` (scaled sticky hero caused 8 px sideways scroll at page bottom).
- ECC reviews: no CRITICAL/HIGH. Fixed after review: smooth.js (t clamped ≥0 so the first frame no longer steps back; only scroll keys stop the glide; an outside scroll >2 px mid-glide stops it; innerScroller needs >1 px overflow); creations.js (hover picks only on a real mouse move, not Chrome's synthetic pointerenter after scrolling); fly.js (OVERSAMPLE 2 under 720 px for GPU memory, with halved radius/shadow; reduced motion places the still frame only on load/resize); creations pin aria-hidden + alt=""; review links say "(opens in a new tab)"; new `reviewUrl()` allows only www.google.com / www.zomato.com and no credentials; `esc(mapsUrl())` in build.mjs; mobile `scroll-margin-top` on creations rows.
- Cake detail pages: uppercase "Cakes / category" label above h1 became a sentence-case breadcrumb nav; "How to order" is `h2.t-h3` (user's no-small-labels rule). `.t-label` is kept only for data labels (cake facts, form step "STEP 1 OF 3", story steps).
- Left as is: footer signoff crops the "g" descender of script Magik (madegood-style line-height crop); `rel="noopener"` without noreferrer; `style-src-attr 'unsafe-inline'` still needed (footer stars --x/--y/--s/--d).
- Owner to confirm: showing six real reviewers' full names and quotes (Google/Zomato terms; could use first name + initial).
§
DECISION 2026-12-04, from the user: SCROLL back to the browser's native scroll, as before round 2 ("have it the previous on how it was initially done", "only the scroll"). Removed "smooth" from SCRIPTS in render-site.mjs and the wheel-glide e2e flow; smooth.js left on disk, unused. To bring the casamomo glide back, re-add "smooth" after "core" in SCRIPTS and rebuild. Checked before reverting: the glide had no bugs (60 fps on real GPU, lands on target, no dead zones); the user simply prefers the native feel. After revert: 68/68 unit, 12/12 e2e.
§
DECISION 2026-12-04, from the user: there is no cart or checkout in v1. Ordering and buying cakes online is v2. Cake pages tell people to call an outlet 48 h ahead.
§
ENQUIRY FORM, which has no backend:
- Three steps: topic → outlet → name, phone and message. It validates, then `window.open`s `https://wa.me/919020204646?text=…`, with mailto magikoven@gmail.com as the fallback.
- Phone: Indian 10-digit, normalised to "+91 98765 43210".
- `clean()` strips control, zero-width and bidi characters.
- Limits: name 2–80 characters, message up to 800.
- A pointer click on a choice auto-advances after `AUTO_ADVANCE_MS` 240, through a single cancellable timer, so a double-click moves exactly one step. Keyboard choices never auto-advance.
§
SECURITY:
- `site/_headers` (Netlify / Cloudflare Pages format) sets a strict CSP, Referrer-Policy, nosniff and Permissions-Policy.
- The CSP allows the one inline script by hash, `sha256-qOhFsq0QMV2REqNwk5hGH5bZE9SkX6gt6yeyKdYPv+U=`. If that script in `render-site.mjs` changes, recompute the hash.
- `style-src-attr 'unsafe-inline'` is required because of the `--i`, `--d`, `--n` and `--pos` style attributes.
- Every interpolated value goes through `esc()`. Social URLs pass through `httpsUrl()`. JSON-LD escapes `<` as `<`.
§
TESTS:
- `npm test` = `node --test "tests/unit/*.test.mjs"`. The quoted glob is required: passing a directory fails on this machine.
- Unit files: `html.test.mjs`, `render.test.mjs`, `browser-helpers.test.mjs`, `data-and-build.test.mjs`. The last one builds, then checks there are no leftover `{{`, all local links, srcsets and #anchors resolve, every img has alt text and dimensions, each page has one h1 and a unique title, and the sitemap is complete.
- Result on 2026-12-04 after feedback round 2: 68/68 passing. Coverage: `npm run test:coverage`.
§
E2E:
- `python tests/e2e/flows.py` (Playwright Python, server on 8917, `MO_BASE` overrides it) runs 10 flows: shop filter and URL state, enquiry → WhatsApp, gallery lightbox, mobile menu, no overflow at 320 px, skip link and focus, reduced motion, rail drag ends cleanly, choice double-click, story without JS, plus (round 2) wheel glide settles on target, creations photo/row/counter swap, review cards link out with a name.
- Result on 2026-12-04 after round 2: 13/13 passing.
- `python tests/e2e/shots.py`: screenshots of every page at 1440 and 390 px into `qa/shots/`, with no console errors.
§
PREVIEW SERVER: `npm run serve`, i.e. `python -m http.server 8917 --bind 127.0.0.1 --directory site`, at http://127.0.0.1:8917/. Port 8765 on this machine belongs to an unrelated process; leave it alone. The site also works opened straight from disk.
§
REVIEWS DONE 2026-12-04: the ECC code-reviewer and security-reviewer agents both ran.
- Security: no CRITICAL or HIGH findings. Low-risk hardening applied: esc everywhere, `httpsUrl`, JSON-LD escaping, the `clean()` bidi strip, and `_headers`.
- Code: the one HIGH was the rail following the mouse after a drag. Also fixed the form double-click skip, mobile-menu focus (main, footer and the skip link go inert while the menu is open), and the story chapters without JS.
§
FIXES AND LESSONS 2026-12-04, CSS:
- `[hidden]` lost to `.btn { display }`; fixed with a global `[hidden]{display:none!important}`.
- The `ul[role=list]` reset outweighed `.wrap`; wrapped it in `:where()`.
- Focus rings on light grounds use crust-ink.
- The footer signoff fits via `clamp(2.5rem, 13.2vw, 15rem)`, with `.sp` spacers at 0.24em.
§
FIXES AND LESSONS 2026-12-04, JS behaviour:
- Rail: card images and links are natively draggable, so a native drag fired `pointercancel` and left the rail following the mouse. Fixed with `dragstart` preventDefault, a `cancel()` on `pointercancel` and `blur`, and an `is-gliding` class that switches scroll-snap off during the inertia glide (snap was pulling every frame back).
- The e2e rail test must wait for the scroll to settle (`settled_scroll`).
- Clock uses `hourCycle: "h23"`.
- `cursor.js` hides on `documentElement` mouseleave.
- `lean.js` and parallax read all rects first, then write, to avoid layout thrash.
§
FIXES AND LESSONS 2026-12-04, tooling on this machine:
- Backslash escapes get mangled by sed, heredocs and Edit. Write files that need literal backslashes from a Python script, building `\` with `chr(92)`.
- Python's `http.server` backlog was too small for Playwright `route.fetch` (ECONNREFUSED). The CSP test used a custom ThreadingHTTPServer on 8918 with `request_queue_size=64` that sends the headers.
- A "Fact-Forcing Gate" hook denies the first edit or creation of each file. State what references the change, what it adds, and the user's verbatim instruction, then retry.
§
CONTENT TWEAKS 2026-12-04, from visual QA:
- Gallery falooda tile uses `--pos: 18% 50%`; the freaky-brownie tile is tall with `--pos: 70% 50%`.
- The lightbox caption is `aria-live`.
- The cakes hero lead says every cake is shown cut open.
- Form step errors are `role=alert`.
§
OPEN ITEMS, known and reported to the user, not fixed:
- Some functions are over 50 lines (the enquiry init is about 95).
- The intro does not wait for `document.fonts.ready`.
- With JS off, mobile has no header nav (the footer links still work).
- Hours, the WhatsApp number and the count "27" are also hardcoded outside the data files (`enquiry.js` `WHATSAPP`, page copy).
- `404.html` uses root "" and breaks when served at a nested URL.
- The 800-character message may be cut in WhatsApp; offered to lower it.
§
BEFORE LAUNCH, the user should check:
- the WhatsApp number +91 90202 04646, set in `enquiry.js` and `site.json`
- menu prices, which come from the 2019 boards
- checkout, deferred to v2
- whether to lower the 800-character message limit
