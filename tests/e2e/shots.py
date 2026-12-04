"""Rendered QA: screenshots at scroll positions + console error capture.

Usage:  python tests/e2e/shots.py [page ...]   (server must run on BASE)
Writes PNGs and report.json into qa/shots/.
"""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = os.environ.get("MO_BASE", "http://127.0.0.1:8917/")
OUT = Path(__file__).resolve().parents[2] / "qa" / "shots"
VIEWPORTS = {"desktop": (1440, 900), "mobile": (390, 844)}
PAGES = ["index.html", "cakes.html", "menu.html", "story.html", "gallery.html", "visit.html", "cakes/red-velvet.html", "404.html"]
STOPS = 7  # screenshots per page, spread over the scroll height
INTRO_MS = (400, 1400, 2400, 3300, 4800)


def shoot(page, name: str, vp: str) -> list[str]:
    errors: list[str] = []
    page.on("console", lambda m: errors.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.goto(BASE + name, wait_until="networkidle")
    page.wait_for_timeout(600)
    height = page.evaluate("document.documentElement.scrollHeight")
    view_h = page.viewport_size["height"]
    slug = name.replace("/", "_").replace(".html", "")
    for i in range(STOPS):
        y = round((height - view_h) * i / (STOPS - 1))
        page.evaluate(f"window.scrollTo(0, {y})")
        page.wait_for_timeout(900)
        page.screenshot(path=str(OUT / f"{vp}-{slug}-{i}.png"))
    return errors


def intro_frames(browser) -> None:
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    page = ctx.new_page()
    page.goto(BASE + "index.html")
    start = page.evaluate("performance.now()")
    for ms in INTRO_MS:
        wait = ms - (page.evaluate("performance.now()") - start)
        if wait > 0:
            page.wait_for_timeout(wait)
        page.screenshot(path=str(OUT / f"intro-{ms}.png"))
    ctx.close()


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    targets = sys.argv[1:] or PAGES + ["intro"]
    report: dict[str, dict[str, list[str]]] = {}
    with sync_playwright() as p:
        browser = p.chromium.launch()
        if "intro" in targets:
            intro_frames(browser)
        for vp, (w, h) in VIEWPORTS.items():
            for name in [t for t in targets if t != "intro"]:
                ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
                ctx.add_init_script("try{sessionStorage.setItem('mo-intro-seen','1')}catch(e){}")
                page = ctx.new_page()
                report.setdefault(name, {})[vp] = shoot(page, name, vp)
                ctx.close()
        browser.close()
    (OUT / "report.json").write_text(json.dumps(report, indent=1), encoding="utf-8")
    bad = {k: v for k, v in report.items() if any(v.values())}
    print(json.dumps(bad, indent=1) if bad else "no console errors")


if __name__ == "__main__":
    main()
