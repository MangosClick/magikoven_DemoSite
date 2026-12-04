"""Critical user flows, checked in a real browser.

Usage:  python tests/e2e/flows.py      (server must run on BASE)
Exits non-zero if any flow fails. Each flow prints PASS or FAIL with a reason.
"""

from __future__ import annotations

import os
import sys
from collections.abc import Callable
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import Browser, Page, sync_playwright

BASE = os.environ.get("MO_BASE", "http://127.0.0.1:8917/")
SKIP_INTRO = "try{sessionStorage.setItem('mo-intro-seen','1')}catch(e){}"
DESKTOP = {"width": 1440, "height": 900}
MOBILE = {"width": 390, "height": 844}


def new_page(browser: Browser, viewport: dict, **ctx: object) -> tuple[Page, list[str]]:
    context = browser.new_context(viewport=viewport, **ctx)
    context.add_init_script(SKIP_INTRO)
    page = context.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    return page, errors


def visible_cards(page: Page) -> int:
    return page.locator(".shop-grid .ccard:not([hidden])").count()


def flow_shop_filter(browser: Browser) -> None:
    page, errors = new_page(browser, DESKTOP)
    page.goto(BASE + "cakes.html", wait_until="networkidle")
    assert visible_cards(page) == 27, f"expected 27 cakes, saw {visible_cards(page)}"

    page.click("[data-filter='fruit']")
    fruit = visible_cards(page)
    assert 0 < fruit < 27, f"fruit filter showed {fruit}"
    assert parse_qs(urlparse(page.url).query).get("kind") == ["fruit"], "filter not in URL"

    page.click("[data-filter='all']")
    page.fill("[data-shop-search]", "zzzz")
    page.wait_for_timeout(400)
    assert visible_cards(page) == 0, "nonsense search should match nothing"
    assert page.locator("[data-shop-empty]").is_visible(), "empty state not shown"

    page.click("[data-shop-reset]")
    page.wait_for_timeout(200)
    assert visible_cards(page) == 27, "reset did not restore all cakes"

    page.select_option("[data-shop-sort]", "price-asc")
    prices = page.eval_on_selector_all(".shop-grid .ccard:not([hidden])", "els => els.map(e => +e.dataset.price)")
    assert prices == sorted(prices), "price sort is not ascending"

    # state survives a shared link, and junk in the URL is ignored
    page.goto(BASE + "cakes.html?kind=chocolate&sort=bogus&q=%3Cscript%3E", wait_until="networkidle")
    assert page.get_attribute("[data-filter='chocolate']", "aria-pressed") == "true", "kind not restored from URL"
    assert page.input_value("[data-shop-sort]") == "featured", "bad sort value not rejected"
    assert not errors, errors


def flow_enquiry(browser: Browser) -> None:
    page, errors = new_page(browser, DESKTOP)
    opened: list[str] = []
    page.expose_function("__opened", lambda url: opened.append(url))
    page.add_init_script("window.open = function (u) { window.__opened(u); return null; };")
    page.goto(BASE + "visit.html", wait_until="networkidle")
    form = page.locator("[data-enquiry]")

    assert form.locator("[data-steps-back]").is_hidden(), "Back visible on step 1"
    assert form.locator("[data-step-done]").is_hidden(), "done panel visible before sending"

    form.locator("[data-steps-next]").click()
    assert form.locator("[data-error='topic']").is_visible(), "no error when skipping step 1"

    form.locator("label.choice:has-text('A cake order')").click()
    form.locator("label.choice:has-text('Court Road')").wait_for(state="visible")
    form.locator("label.choice:has-text('Court Road')").click()
    form.locator("input[name='name']").wait_for(state="visible")

    form.locator("input[name='name']").fill("Asha")
    form.locator("input[name='phone']").fill("12345")
    form.locator("[data-steps-send]").click()
    assert form.locator("[data-error='phone']").is_visible(), "bad phone accepted"
    assert not opened, "WhatsApp opened with invalid data"

    form.locator("input[name='phone']").fill("098765 43210")
    form.locator("[data-steps-send]").click()
    page.wait_for_timeout(200)
    assert len(opened) == 1 and opened[0].startswith("https://wa.me/919020204646?text="), opened
    assert "%2B91%2098765%2043210" in opened[0], "phone not normalised in message"
    assert form.locator("[data-step-done]").is_visible(), "done panel not shown"
    assert not errors, errors


def flow_lightbox(browser: Browser) -> None:
    page, errors = new_page(browser, DESKTOP)
    page.goto(BASE + "gallery.html", wait_until="networkidle")
    page.click("[data-gal-filter='drinks']")
    shown = page.locator(".gal__item:not([hidden])").count()
    assert 0 < shown < page.locator(".gal__item").count(), "drinks filter did nothing"

    first = page.locator(".gal__item:not([hidden]) [data-lightbox]").first
    first.click()
    dialog = page.locator("[data-lbox]")
    assert dialog.evaluate("d => d.open"), "lightbox did not open"
    assert page.locator("[data-lbox-count]").inner_text().endswith(f"/ {shown:02d}"), "count ignores the filter"
    page.keyboard.press("ArrowRight")
    assert page.locator("[data-lbox-count]").inner_text().startswith("02"), "arrow key did not advance"
    page.keyboard.press("Escape")
    assert not dialog.evaluate("d => d.open"), "Escape did not close"
    assert first.evaluate("el => el === document.activeElement"), "focus not returned to the photo"
    assert not errors, errors


def flow_mobile_menu(browser: Browser) -> None:
    page, errors = new_page(browser, MOBILE, has_touch=True, is_mobile=True)
    page.goto(BASE + "index.html", wait_until="networkidle")
    toggle = page.locator("[data-menu-toggle]")
    toggle.click()
    assert toggle.get_attribute("aria-expanded") == "true", "menu did not open"
    assert page.locator("#mnav a[href$='menu.html']").is_visible(), "menu links hidden"
    page.keyboard.press("Escape")
    assert toggle.get_attribute("aria-expanded") == "false", "Escape did not close the menu"
    width = page.evaluate("document.documentElement.scrollWidth")
    assert width <= MOBILE["width"], f"page scrolls sideways: {width}px"
    assert not errors, errors


def flow_no_overflow(browser: Browser) -> None:
    for name in ("cakes.html", "menu.html", "story.html", "gallery.html", "visit.html", "cakes/red-velvet.html"):
        page, errors = new_page(browser, {"width": 320, "height": 700})
        page.goto(BASE + name, wait_until="networkidle")
        width = page.evaluate("document.documentElement.scrollWidth")
        assert width <= 320, f"{name} scrolls sideways at 320px: {width}px"
        assert not errors, (name, errors)
        page.context.close()


def flow_keyboard(browser: Browser) -> None:
    page, _ = new_page(browser, DESKTOP)
    page.goto(BASE + "menu.html", wait_until="networkidle")
    page.keyboard.press("Tab")
    first = page.evaluate("document.activeElement.textContent.trim()")
    assert "skip" in first.lower(), f"first Tab stop should be the skip link, got {first!r}"
    outline = page.evaluate("getComputedStyle(document.activeElement).outlineStyle")
    assert outline != "none", "focused skip link has no outline"


def flow_reduced_motion(browser: Browser) -> None:
    page, errors = new_page(browser, DESKTOP, reduced_motion="reduce")
    page.goto(BASE + "story.html", wait_until="networkidle")
    hidden = page.evaluate(
        "[...document.querySelectorAll('[data-rise],[data-reveal]')].filter(e => getComputedStyle(e).opacity === '0').length"
    )
    assert hidden == 0, f"{hidden} elements stay invisible with reduced motion"
    assert not errors, errors


def settled_scroll(page: Page, track) -> float:
    """scrollLeft once the glide and the snap have finished (stable for 300 ms)."""
    last, stable_since = None, 0.0
    for _ in range(60):
        now = track.evaluate("t => t.scrollLeft")
        if now == last:
            stable_since += 100
            if stable_since >= 300:
                return now
        else:
            last, stable_since = now, 0.0
        page.wait_for_timeout(100)
    return last


def flow_rail_drag(browser: Browser) -> None:
    page, errors = new_page(browser, DESKTOP)
    page.goto(BASE + "index.html", wait_until="networkidle")
    track = page.locator("[data-rail-track]")
    track.scroll_into_view_if_needed()
    page.wait_for_timeout(400)
    box = track.locator("img").first.bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x - 160, y, steps=8)
    page.mouse.up()
    moved_to = settled_scroll(page, track)
    assert moved_to > 50, f"drag did not scroll the rail ({moved_to})"
    page.mouse.move(x - 400, y, steps=6)  # no button held: the rail must stay put
    assert abs(settled_scroll(page, track) - moved_to) < 2, "rail follows the mouse after the drag ended"
    assert not errors, errors


def flow_choice_double_click(browser: Browser) -> None:
    page, errors = new_page(browser, DESKTOP)
    page.goto(BASE + "visit.html", wait_until="networkidle")
    form = page.locator("[data-enquiry]")
    form.locator("label.choice:has-text('A cake order')").dblclick()
    page.wait_for_timeout(700)
    assert form.locator("[data-step]").nth(1).is_visible(), "double-click did not land on step 2"
    assert form.locator("[data-error='outlet']").is_hidden(), "double-click skipped ahead and flagged step 2"
    assert not errors, errors


def flow_story_without_js(browser: Browser) -> None:
    page, _ = new_page(browser, DESKTOP, java_script_enabled=False)
    page.goto(BASE + "story.html", wait_until="load")
    hidden = page.evaluate("[...document.querySelectorAll('[data-chapter]')].filter(c => getComputedStyle(c).visibility !== 'visible').length")
    assert hidden == 0, f"{hidden} story chapters are invisible without JavaScript"


def poll(page: Page, expression: str, attempts: int = 40, step_ms: int = 100) -> object:
    """Re-evaluate until the expression is truthy (or give up and return its last value)."""
    value = None
    for _ in range(attempts):
        value = page.evaluate(expression)
        if value:
            return value
        page.wait_for_timeout(step_ms)
    return value


def flow_creations_swap(browser: Browser) -> None:
    page, errors = new_page(browser, DESKTOP)
    page.goto(BASE + "index.html", wait_until="networkidle")
    rows = page.locator("[data-creations] [data-creation]")
    assert rows.count() >= 4, f"only {rows.count()} creation rows"
    before = page.locator("[data-creations-num]").inner_text()
    page.evaluate(
        """() => {
          const row = document.querySelectorAll('[data-creations] [data-creation]')[3];
          const r = row.getBoundingClientRect();
          window.scrollTo({ top: window.scrollY + r.top + r.height / 2 - window.innerHeight / 2, behavior: 'instant' });
        }"""
    )
    on = poll(page, "document.querySelectorAll('[data-creations] [data-creation]')[3].classList.contains('is-on')")
    assert on, "row 4 never became current when it sat mid-screen"
    assert page.locator("[data-creations] .creations__pic").nth(3).evaluate("e => e.classList.contains('is-on')"), "its photo did not swap in"
    assert rows.nth(0).evaluate("e => !e.classList.contains('is-on')"), "row 1 stayed current"
    after = page.locator("[data-creations-num]").inner_text()
    assert after == "04" and after != before, f"counter showed {after!r} (was {before!r})"
    assert not errors, errors


def flow_review_links(browser: Browser) -> None:
    page, errors = new_page(browser, DESKTOP)
    page.goto(BASE + "index.html", wait_until="networkidle")
    links = page.locator(".ticker__row:not([aria-hidden]) .ticker__link")
    assert links.count() >= 4, f"only {links.count()} review links"
    for i in range(links.count()):
        link = links.nth(i)
        href = link.get_attribute("href") or ""
        assert href.startswith("https://"), f"review {i} href is {href!r}"
        assert link.get_attribute("target") == "_blank", f"review {i} does not open a new tab"
        assert "noopener" in (link.get_attribute("rel") or ""), f"review {i} lacks rel=noopener"
        name = link.locator(".ticker__name").inner_text().strip()
        assert len(name) >= 2, f"review {i} shows no reviewer name"
    assert not errors, errors


FLOWS: list[tuple[str, Callable[[Browser], None]]] = [
    ("shop filter, search, sort, URL state", flow_shop_filter),
    ("enquiry form to WhatsApp", flow_enquiry),
    ("gallery filter and lightbox", flow_lightbox),
    ("mobile menu", flow_mobile_menu),
    ("no sideways scroll at 320px", flow_no_overflow),
    ("keyboard skip link and focus", flow_keyboard),
    ("reduced motion shows everything", flow_reduced_motion),
    ("rail drag ends cleanly", flow_rail_drag),
    ("double-click on a choice moves one step", flow_choice_double_click),
    ("story chapters readable without JavaScript", flow_story_without_js),
    ("creations swap photo, row and counter", flow_creations_swap),
    ("review cards link to the listing with a name", flow_review_links),
]


def main() -> int:
    failed = 0
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for label, flow in FLOWS:
            try:
                flow(browser)
                print(f"PASS  {label}")
            except Exception as err:  # a Playwright timeout is a failed flow, not a crashed run
                failed += 1
                print(f"FAIL  {label}: {err}")
        browser.close()
    print(f"\n{len(FLOWS) - failed}/{len(FLOWS)} flows passed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
