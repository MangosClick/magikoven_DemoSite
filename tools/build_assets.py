"""Build web-ready assets for the Magik Oven site from ../magikoven-assets.

Outputs WebP images (two widths each), woff2 fonts and the vector logo into
site/assets. Safe to re-run: files that already exist are skipped unless
--force is given.

Usage:  python tools/build_assets.py [--force]
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = None

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT.parent / "magikoven-assets"
OUT = ROOT / "site" / "assets"
DATA = ROOT / "src" / "data"
FORCE = "--force" in sys.argv

WEBP_QUALITY = 78
# Fraction of the frame removed on the side that carries the corner logo watermark.
WATERMARK_BAND = 0.235

# key -> (folder, file, crop) ; crop is None | "top" | "bottom" (band to remove)
FOOD = {
    "cream-chocolate": ("food-photography", "2019-02_MO-6.jpg", None),
    "burger-fries": ("food-photography", "2019-02_MO-126.jpg", None),
    "cheesecake": ("food-photography", "2019-02_MO-17.jpg", None),
    "freaky-brownie": ("food-photography", "2019-04_MO-238.jpg", None),
    "wow-red-velvet": ("food-photography", "2019-04_MO-237.jpg", None),
    "loaded-fries": ("food-photography", "2019-03_MO-166.jpg", None),
    "paneer-pizza": ("food-photography", "2019-03_MO-174.jpg", None),
    "coolers": ("food-photography", "2019-03_MO-233.jpg", None),
    "waffle": ("food-photography", "2019-03_MO-248.jpg", None),
    "brownie": ("food-photography", "2019-04_MO-206.jpg", None),
    "cappuccino": ("food-photography", "2019-02_MO-120-e1550231314655.jpg", None),
    "black-velvet-whole": ("food-photography", "2019-02_MO-58.jpg", None),
    "red-velvet-top": ("food-photography", "2019-02_MO-59-1.jpg", None),
    "peri-peri-pizza": ("food-photography", "2019-02_CU0A8274.jpg", "top"),
    "meatballs-baguette": ("food-photography", "2019-02_CU0A8285.jpg", "top"),
    "big-m-burger": ("food-photography", "2019-02_CU0A8334.jpg", "top"),
    "french-fries": ("food-photography", "2019-02_CU0A8262.jpg", "top"),
    "chilly-ching": ("food-photography", "2019-02_CU0A8299.jpg", "bottom"),
    "veg-sandwich": ("food-photography", "2019-02_CU0A8215.jpg", "top"),
    "napolitana": ("food-photography", "2019-02_CU0A8454-2.jpg", "top"),
    "carbonara": ("food-photography", "2019-03_CU0A8411.jpg", "bottom"),
    "falooda": ("food-photography", "2019-02_CU0A8511-e1550212041530.jpg", "bottom"),
    "sundae-glasses": ("food-photography", "2019-02_CU0A8305-1.jpg", "bottom"),
    "hot-chocolate": ("food-photography", "2019-03_CU0A8522-1.jpg", "bottom"),
    "cake-counter": ("food-photography", "2019-02_P1070685.jpg", None),
    # unused shots, for the "Come, feel the Magik" fly-through on the home page
    "fly-burger": ("food-photography", "2019-03_01-min.jpg", None),
    "fly-cheese-pizza": ("food-photography", "2019-03_06-min.jpg", None),
    "fly-falooda": ("food-photography", "2019-03_10-min.jpg", None),
    "fly-choco-pastry": ("food-photography", "2019-03_16-min.jpg", None),
    "fly-opera-pastry": ("food-photography", "2019-02_CU0A8376.jpg", "top"),
    "fly-iced-coffee": ("food-photography", "2019-03_12-min.jpg", None),
    "fly-waffle-sundae": ("food-photography", "2019-02_MO-255-e1550211642822.jpg", None),
    "fly-crunch-cake": ("food-photography", "2019-02_MO-43-e1550211562917.jpg", None),
    "fly-pink-cake": ("food-photography", "2019-02_MO-69.jpg", None),
    "fly-black-forest": ("food-photography", "2019-02_MO-93.jpg", None),
}

PLACES = {
    "national-bakery": ("outlets-and-heritage", "2019-03_national_bakery.jpg", None),
    "court-road": ("outlets-and-heritage", "2019-03_shops-min.jpg", None),
    "stadium-bypass": ("outlets-and-heritage", "2019-03_shops-stadium-min.jpg", None),
    "calicut-bypass": ("outlets-and-heritage", "2019-03_shop-calicut-min.jpg", None),
    "storefront-evening": ("outlets-and-heritage", "2019-03_FZ6A1501.jpg", None),
    "storefront-night": ("outlets-and-heritage", "2020-04_3a2fecaf-576e-46d5-a148-1f500c30a3f4.jpg", None),
    "dining-room": ("outlets-and-heritage", "2019-02_Magik-Oven-1.jpg", None),
    "dining-light": ("outlets-and-heritage", "2019-02_Magik-Oven-19-3.jpg", None),
    "dining-wide": ("outlets-and-heritage", "2019-02_Magik-Oven-17.jpg", None),
    "pendant-lights": ("outlets-and-heritage", "2019-02_Magik-Oven-92.jpg", None),
    "star-ceiling": ("outlets-and-heritage", "2019-02_Magik-Oven-113.jpg", None),
    "facade-day": ("outlets-and-heritage", "2019-02_Magik-Oven-25.jpg", None),
    "wall-menu": ("outlets-and-heritage", "2019-02_Magik-Oven-117-1-e1550300993840.jpg", None),
}

FONTS = {
    "playfair-400": "PlayfairDisplay-Regular.ttf",
    "playfair-500": "PlayfairDisplay-Medium.ttf",
    "opensans-400": "OpenSans-Regular.ttf",
    "opensans-600": "OpenSans-SemiBold.ttf",
    "euphoria": "EuphoriaScript-Regular.ttf",
}

# Latin, punctuation, arrows, rupee, stars.
FONT_UNICODES = "U+0020-007E,U+00A0-00FF,U+2013-2014,U+2018-201E,U+2022,U+2026,U+20B9,U+2190-2199,U+2605,U+2606,U+00D7"


def crop_watermark(im: Image.Image, crop: str | None) -> Image.Image:
    if crop is None:
        return im
    w, h = im.size
    band = int(h * WATERMARK_BAND)
    if crop == "top":
        return im.crop((0, band, w, h))
    if crop == "bottom":
        return im.crop((0, 0, w, h - band))
    raise ValueError(f"unknown crop {crop!r}")


def save_webp(im: Image.Image, dest: Path, width: int) -> None:
    if dest.exists() and not FORCE:
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    copy = im.copy()
    if copy.width > width:
        copy = copy.resize((width, round(copy.height * width / copy.width)), Image.LANCZOS)
    copy.save(dest, "WEBP", quality=WEBP_QUALITY, method=6)


def open_rgb(path: Path, draft_width: int) -> Image.Image:
    im = Image.open(path)
    im.draft("RGB", (draft_width, draft_width))
    return ImageOps.exif_transpose(im).convert("RGB")


def build_set(group: str, items: dict, widths: tuple[int, int]) -> dict:
    manifest = {}
    for key, (folder, name, crop) in items.items():
        src = SRC / folder / name
        if not src.exists():
            raise FileNotFoundError(src)
        large, small = widths
        targets = [OUT / "img" / group / f"{key}-{large}.webp", OUT / "img" / group / f"{key}-{small}.webp"]
        if not (all(t.exists() for t in targets) and not FORCE):
            im = crop_watermark(open_rgb(src, large * 2), crop)
            save_webp(im, targets[0], large)
            save_webp(im, targets[1], small)
            print(f"  {group}/{key}")
        with Image.open(targets[0]) as done:
            manifest[key] = {"w": done.width, "h": done.height}
    return manifest


def build_cakes() -> dict:
    cakes = json.loads((DATA / "cakes.json").read_text(encoding="utf-8"))
    items = {}
    for cake in cakes:
        for view, name in cake["photos"].items():
            if name:
                items[f"{cake['slug']}-{view}"] = ("cake-photos", name, None)
    return build_set("cakes", items, (1400, 720))


def build_fonts() -> None:
    (OUT / "fonts").mkdir(parents=True, exist_ok=True)
    for key, name in FONTS.items():
        dest = OUT / "fonts" / f"{key}.woff2"
        if dest.exists() and not FORCE:
            continue
        subprocess.run(
            [sys.executable, "-m", "fontTools.subset", str(SRC / "fonts" / name),
             f"--unicodes={FONT_UNICODES}", "--flavor=woff2", "--layout-features=*",
             f"--output-file={dest}"],
            check=True,
        )
        print(f"  font {key}")


def build_logo() -> None:
    dest = OUT / "img" / "logo.svg"
    if dest.exists() and not FORCE:
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = OUT / "img" / "_logo-raw.svg"
    subprocess.run(["pdftocairo", "-svg", str(SRC / "logo-and-icons" / "2018-07_MAGICOVEN2.pdf"), str(tmp)], check=True)
    svg = tmp.read_text(encoding="utf-8")
    # Trim the print page to the artwork (dome top 102, red bar bottom 465).
    svg = svg.replace('width="566.9291" height="566.9291" viewBox="0 0 566.9291 566.9291"',
                      'viewBox="96 98 375 371" role="img" aria-label="The Magik Oven"')
    dest.write_text(svg, encoding="utf-8")
    tmp.unlink()
    print("  logo.svg")


def build_icons() -> None:
    src = SRC / "logo-and-icons" / "2018-07_Magik-Oven-Logo.jpg"
    im = Image.open(src).convert("RGB")
    art = im.crop((210, 210, 1210, 1210))
    for size in (180, 512):
        dest = OUT / "img" / f"icon-{size}.png"
        if not dest.exists() or FORCE:
            art.resize((size, size), Image.LANCZOS).save(dest, optimize=True)
    og = OUT / "img" / "og-image.jpg"
    if not og.exists() or FORCE:
        hero = open_rgb(SRC / "food-photography" / "2019-02_MO-6.jpg", 2400)
        ImageOps.fit(hero, (1200, 630), Image.LANCZOS).save(og, "JPEG", quality=82, optimize=True)


def main() -> None:
    print("fonts")
    build_fonts()
    print("logo")
    build_logo()
    build_icons()
    manifest = {
        "food": build_set("food", FOOD, (1800, 900)),
        "places": build_set("places", PLACES, (2000, 1000)),
        "cakes": build_cakes(),
    }
    (DATA / "image-sizes.json").write_text(json.dumps(manifest, indent=1), encoding="utf-8")
    print("done")


if __name__ == "__main__":
    main()
