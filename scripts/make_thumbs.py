"""Compress images to make small thumbs/preview images instead of full-size ones

The script isn't generic, it's made for minicomics page, adjust it if image compression
and thumbs generation is needed for other pages (the part with html sources parsing, regex
and logic for finding the source images) 

    pip install pillow
    python scripts/make_thumbs.py
"""


import re
from pathlib import Path

from PIL import Image

SITE = Path(__file__).resolve().parent.parent / "site"
PAGE = SITE / "minicomics.html"
OUT_DIR = SITE / "minicomics" / "thumbs"
# Where to look for the full-size images that a thumbnail is made from
SOURCE_DIRS = [SITE / "minicomics", SITE]
# Extensions tried for the full-size images, in this order (Neocities is case-sensitive)
SOURCE_EXTS = [".png", ".jpg", ".jpeg"]

# 2x the 275px display width (width each picture has in the marquee)
WIDTH = 550
QUALITY = 80


def make_thumb(src: Path, dst: Path) -> None:
    with Image.open(src) as im:
        im = im.convert("RGBA")
        # Keep transparency only for images that use it
        if im.getchannel("A").getextrema()[0] == 255:
            im = im.convert("RGB")
        height = round(im.height * WIDTH / im.width)
        im.resize((WIDTH, height), Image.LANCZOS).save(dst, "WEBP", quality=QUALITY, method=6)


def find_source(name: str):
    for folder in SOURCE_DIRS:
        for ext in SOURCE_EXTS:
            if (folder / f"{name}{ext}").exists():
                return folder / f"{name}{ext}"
    return None


def main() -> None:
    names = sorted(set(re.findall(r'/minicomics/thumbs/([^"/]+)\.webp', PAGE.read_text())))
    OUT_DIR.mkdir(exist_ok=True)
    made_count = missing = 0
    for name in names:
        src = find_source(name)
        if src is None:
            print(f"MISSING: no source image {name} ({', '.join(SOURCE_EXTS)}) for thumbs/{name}.webp, "
                  f"path is used on for img tag on html page but its source is missing; "
                  f"check if the image is in {SOURCE_DIRS} or if the name is incorrect (or a typo)")
            missing += 1
            continue
        dst = OUT_DIR / f"{name}.webp"
        # File dates are not checked because they are not reliable after a git checkout
        if dst.exists():
            continue
        try:
            make_thumb(src, dst)
        except Exception as e:
            dst.unlink(missing_ok=True)
            print(f"FAILED: {src.name}: {e}")
            missing += 1
            continue
        made_count += 1
    print(f"{len(names)} thumbnails used on minicomics.html: generated {made_count}, "
          f"{len(names) - made_count - missing} skipped, {missing} missing or failed.")


if __name__ == "__main__":
    main()
