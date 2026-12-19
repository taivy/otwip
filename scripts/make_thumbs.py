"""Make small copies (thumbnails) of pictures, so pages with many pictures load fast

The sync workflow runs this after each sync and uploads the files it changed.

1. On the pages in THUMB_PAGES (comic pages and zines), each picture below the
   header gets a srcset with its thumbnail:
       <img src="MC12_1.png">  ->  <img src="MC12_1.png" srcset="thumbs/MC12_1.webp">
   The page then shows (and downloads) only the thumbnail, while src stays the
   full-size picture, which imgbox.js opens on click. A srcset that doesn't match
   src any more (an <img> copied and given a new src) is corrected. Pictures from
   other sites, GIFs and missing files get no srcset.
2. Each thumbnail that a page shows, in srcset or directly (like the minicomics.html
   marquees: <img src="/minicomics/thumbs/MC12_1.webp">), is made if it's missing,
   from the picture with the same name (.png, .jpg or .jpeg) in the folder above
   thumbs/, or else in the site's main folder.

Existing thumbnails are kept (delete one to make it again).

    pip install pillow
    python scripts/make_thumbs.py
"""
import re
from fnmatch import fnmatchcase
from pathlib import Path
from urllib.parse import unquote, urljoin, urlparse

from PIL import Image

SITE = Path(__file__).resolve().parent.parent / "site"
# Pages where pictures get thumbnails and srcset (part 1 above), written like in
# page-scripts.txt. Pages that show thumbs/....webp directly, like minicomics.html,
# don't need to be here: their thumbnails are made anyway (part 2)
THUMB_PAGES = ["minicomics/*.html", "zines/*.html"]
# Full-size picture types thumbnails are made from (Neocities is case-sensitive)
SOURCE_EXTS = [".png", ".jpg", ".jpeg"]

WIDTH = 550
QUALITY = 80

# An <img> tag in three parts: up to the end of src="...", src's value, the rest
IMG = re.compile(r'(<img\b[^>]*?\ssrc="([^"]*)")([^>]*>)', re.I)
SRCSET = re.compile(r'\s+srcset="[^"]*"', re.I)
# A thumbnail's address, like /minicomics/thumbs/MC1_1.webp or thumbs/MC1_1.webp
THUMB_URL = re.compile(r"""[^"'\s,<>=]*thumbs/[^"'\s,<>/]+\.webp""")


def site_file(page: str, url: str) -> Path | None:
    """The file in site/ that an address on a page points to, or None if from external site.
    A relative address like "MC1_1.png" is from the page's own folder, as in the browser."""
    parts = urlparse(urljoin("/" + page, url))
    if parts.scheme or parts.netloc:
        return None
    return SITE / unquote(parts.path).lstrip("/")


def img_with_srcset(page: str, img: re.Match) -> str:
    """An <img> tag (an IMG match) from a page, with srcset set to its thumbnail,
    or without srcset if its picture don't have a working thumbnail"""
    start, src, rest = img.groups()
    start, rest = SRCSET.sub("", start), SRCSET.sub("", rest)
    file = site_file(page, src)
    if file is not None and file.suffix in SOURCE_EXTS and file.is_file():
        # Written like src: "MC1_1.png" -> "thumbs/MC1_1.webp", "/zines/BR1.png" -> "/zines/thumbs/BR1.webp"
        folder, slash, name = src.rpartition("/")
        start += f' srcset="{folder}{slash}thumbs/{Path(name).stem}.webp"'
    return start + rest


def with_srcsets(page: str, html: str) -> str:
    """The page with each picture's srcset set to its thumbnail, below the header"""
    header, header_end, body = html.rpartition("</header>")
    # re.sub passes only the match to the function, so the lambda adds the page
    return header + header_end + IMG.sub(lambda img: img_with_srcset(page, img), body)


def make_thumb(page: str, thumb: Path) -> None:
    """Make a thumbnail that a page shows, from the full-size picture with the same name"""
    sources = [folder / f"{thumb.stem}{ext}" for folder in (thumb.parent.parent, SITE) for ext in SOURCE_EXTS]
    src = next((file for file in sources if file.is_file()), None)
    if src is None:
        print(f"MISSING: {page} shows {thumb.relative_to(SITE)}, but there is no picture "
              f"{thumb.stem} ({', '.join(SOURCE_EXTS)}) to make it from: is the name right?")
        return
    try:
        thumb.parent.mkdir(exist_ok=True)
        with Image.open(src) as im:
            im = im.convert("RGBA")
            # Keep transparency only for images that use it
            if im.getchannel("A").getextrema()[0] == 255:
                im = im.convert("RGB")
            height = round(im.height * WIDTH / im.width)
            im.resize((WIDTH, height), Image.LANCZOS).save(thumb, "WEBP", quality=QUALITY, method=6)
    except Exception as e:
        thumb.unlink(missing_ok=True)
        print(f"FAILED: {src.relative_to(SITE)}: {e}")


def main() -> None:
    for path in sorted(SITE.rglob("*.html")):
        page = path.relative_to(SITE).as_posix()
        # Read and written as bytes, so line endings and any unusual characters stay as they are
        html = path.read_bytes().decode("utf-8", "surrogateescape")
        if any(fnmatchcase(page, pattern) for pattern in THUMB_PAGES):
            new_html = with_srcsets(page, html)
            if new_html != html:
                path.write_bytes(new_html.encode("utf-8", "surrogateescape"))
                print(f"{page}: updated srcset")
                html = new_html
        # File dates are not checked because they are not reliable after a git checkout
        for url in sorted(set(THUMB_URL.findall(html))):
            thumb = site_file(page, url)
            if thumb is not None and not thumb.exists():
                make_thumb(page, thumb)


if __name__ == "__main__":
    main()
