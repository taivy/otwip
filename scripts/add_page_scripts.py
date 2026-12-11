"""Adds the site's shared scripts to the pages that are missing them

Which scripts go on which pages is set in site/page-scripts.txt (its notes
explain how, and it can be edited on Neocities too). The sync workflow runs
this after downloading the pages, then uploads the pages it changed.

It only adds lines, never removes or changes them. A page that already loads
a script is left alone, even if that line is inside an <!-- HTML comment -->.

    python scripts/add_page_scripts.py
"""
import configparser
import re
from dataclasses import dataclass
from fnmatch import fnmatchcase
from pathlib import Path
from urllib.parse import urljoin, urlparse

SITE = Path(__file__).resolve().parent.parent / "site"
SETTINGS = ("pages", "skip", "only if", "comment")

# The src="..." of each <script> tag (the quotes are optional in HTML)
SCRIPT_SRC = re.compile(r"""<script\b[^>]*?\ssrc\s*=\s*["']?([^"'\s>]+)""", re.I)
# The start of a page's address copied from the browser
SITE_ADDRESS = re.compile(r"^(https?://)?[^/]*neocities\.org")


@dataclass
class Script:
    """One script from page-scripts.txt, with its settings"""

    src: str  # like "/search.js"
    pages: list[str]
    skip: list[str]
    only_if: str  # "only if" in page-scripts.txt
    comment: str

    def belongs_on(self, page: str, html: str) -> bool:
        """Whether the settings say this page should have the script"""
        return self.only_if in html and matches(page, self.pages) and not matches(page, self.skip)


def read_settings() -> list[Script]:
    parser = configparser.ConfigParser(interpolation=None, inline_comment_prefixes=("#",))
    parser.read(SITE / "page-scripts.txt", encoding="utf-8-sig")
    scripts: dict[str, Script] = {}  # by src, so a script listed twice is only added once
    for name in parser.sections():
        settings = parser[name]
        unknown = set(settings) - set(SETTINGS)
        if unknown:
            raise ValueError(f"page-scripts.txt: [{name}] has unknown settings {unknown}, the settings are {SETTINGS}")
        src = "/" + name.strip("/ ")
        scripts[src] = Script(
            src=src,
            pages=page_list(settings.get("pages", "*")),
            skip=page_list(settings.get("skip", "")),
            only_if=settings.get("only if", ""),
            comment=settings.get("comment", "Shared script"),
        )
    return list(scripts.values())


def page_list(text: str) -> list[str]:
    """ "gallery.html, https://otwip.neocities.org/prologue/cast" -> ["gallery.html", "prologue/cast"] """
    return [SITE_ADDRESS.sub("", page.strip()).lstrip("/") for page in re.split(r"[,\n]", text) if page.strip()]


def matches(page: str, patterns: list[str]) -> bool:
    """Whether a page like "prologue/cast.html" fits one of the patterns. A pattern
    may leave out the .html, the way page addresses on Neocities do."""
    return any(fnmatchcase(name, pattern) for name in (page, page.removesuffix(".html")) for pattern in patterns)


def loaded_scripts(page: str, html: str) -> set[str]:
    """The scripts a page loads, as paths like "/search.js". A relative src like
    "search.js" or "../search.js" is from the page's own folder, as in the browser."""
    return {urlparse(urljoin("/" + page, src)).path for src in SCRIPT_SRC.findall(html)}


def add_scripts(html: str, scripts: list[Script]) -> str:
    """The page with the scripts' lines added just before </body>
    (or at the end, if there's no </body>), indented one step more."""
    end = html.lower().rfind("</body>")
    if end == -1:
        end = len(html)
    newline = "\r\n" if "\r\n" in html else "\n"
    body_line = html[html.rfind("\n", 0, end) + 1 : end]  # what's before </body> on its line
    indent = body_line[: len(body_line) - len(body_line.lstrip())]
    lines = ""
    for script in scripts:
        lines += f"   <!-- {script.comment} (added automatically): -->{newline}{indent}"
        lines += f'   <script src="{script.src}"></script>{newline}{indent}'
    return html[:end] + lines + html[end:]


def main() -> None:
    scripts = read_settings()
    pages = sorted(SITE.rglob("*.html"))
    changed = 0
    for path in pages:
        page = path.relative_to(SITE).as_posix()
        # Read and written as bytes, so line endings and any unusual characters stay as they are
        html = path.read_bytes().decode("utf-8", "surrogateescape")
        loaded = loaded_scripts(page, html)
        missing = [script for script in scripts if script.src not in loaded and script.belongs_on(page, html)]
        if missing:
            path.write_bytes(add_scripts(html, missing).encode("utf-8", "surrogateescape"))
            print(f"{page}: added {', '.join(script.src for script in missing)}")
            changed += 1
    print(f"{len(pages)} pages checked, added missing scripts on {changed} pages.")


if __name__ == "__main__":
    main()
