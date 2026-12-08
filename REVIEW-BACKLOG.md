# Review backlog

Condensed from several code reviews done in Oct–Nov 2026, from an archive of the site that has since
changed. **"Still applies" was last checked against `site/` on 2026-11-22.** Re-check each item before fixing it.

Two zips from those reviews (`otwip-kit.zip`, `otwip-redesign.zip`) proposed full rebuilds, but they
were never uploaded. Use them as reference only. This backlog fixes the existing site step by step instead.

Status: `[ ]` open · `[x]` done · `[~]` no longer applies / decided against.

## Current file layout (2026-11-22)

- Root: `index.html`, `directory.html`, `gallery.html`, `minicomics.html`, `release-order.html`, `not_found.html`
- `prologue/`: `rhinestone.html`, `cast.html`, `Colony.html`, `Labyrinth.html`, `timeline.html`, `bloodlines.html`, `locations.html`, `Bloodlines/rhinestone`
- `epilogue/`: `foxglove.html`, `cast.html`, `bloodlines.html`
- Stylesheets: `style.css`, `indexstyle.css`, `prologue/style.css`, `epilogue/style.css`, `epilogue/ecast-style.css`
  (five near-identical copies). Root pages mostly use `/style.css`. `index.html` uses `indexstyle.css`. Epilogue cast uses `ecast-style.css`.
  - Update 2026-11-23: `index.html` now uses `/style.css`; `indexstyle.css` is only used by `directory.html`.
    The prologue/epilogue sheets now `@import` the new `/shared.css` (see §2).

The reference character-page format is `prologue/rhinestone.html` and `epilogue/foxglove.html`. The site
owner considers this format final, so keep it.

---

## 1. Quick HTML fixes (warm-up, low risk)

- [x] **Foxglove starts the document twice.** `epilogue/foxglove.html` has 2× `<!DOCTYPE html>`. Remove the duplicate opening.
  Fixed by the friend on Neocities (sync `d02b60c`, checked 2026-12-07).
- [ ] **Badger links to Apple.** In `epilogue/cast.html:87`, `href="/epilogue/apple.html"` should point to Badger's page.
- [ ] **Broken link `Animal.html`.** At `prologue/rhinestone.html:140`, check which file is meant (the archive had `Animals.html`). Neocities is case-sensitive.
- [ ] **Google Drive `/view` URL used as an image.** At `prologue/rhinestone.html:99`, a Drive viewer page is not an image. Foxglove already uses the working `img-l.ink/.../1JeojF40...png` URL, so use that.
- [ ] **Nav links drift between pages.** `/minicomics.html` (10×) vs `/mini-comics.html` (1×), and `/release-order.html` (6×) vs `/read-order.html` (3×; the file is `release-order.html`). Make them consistent. Also look for `/page-a`…`/page-d` and placeholder `/` links, and give unfinished destinations a "coming soon" label.
- [ ] **Invalid nesting.** Look for `<div>` inside `<p>` (around floated images), `<p>` directly inside `<ul>` ("View Full Family Tree"), and `<div>` inside `<h1>`.
- [ ] **Invalid image attributes.** Replace `width="100%"`, `height="auto"` and the `heigth` typo with CSS sizing. HTML width/height attributes take plain pixel numbers only.

## 2. Consolidate the stylesheets

- [ ] Five stylesheets are ~95% the same and have drifted apart (for example, h1–h6 are all `2.2em` in `indexstyle.css` but stepped in `style.css`, and padding values differ). Make one shared stylesheet for layout and components. Keep the theme differences (Prologue / Epilogue / home colours) as CSS variables, chosen by a class on `<body>` or a small per-theme file.
  Do this before the CSS fixes below, so each fix is made once. This is the biggest item, so consider splitting it across sessions.
  The friend edits on Neocities and may still point new pages at old files. Delete old stylesheets only after every page has switched, and tell them about the change.
  - [x] Slice 1 (2026-11-23): new `/shared.css` holds layout + non-colour variables. `prologue/style.css` and
    `epilogue/style.css` are now theme files (`@import "/shared.css"` + colours + background); `ecast-style.css`
    imports `epilogue/style.css` + cast-only overrides. No HTML changed. Computed styles of rhinestone, foxglove and
    epilogue cast at 390/820/1300px are identical before/after (only epilogue `background-image: url("")` → `none`).
  - [x] Slice 2: root `style.css` (pink home theme; used by index, gallery, minicomics, release-order, not_found and
    every stub page) and `indexstyle.css` (directory only). They drifted more (1000px layout, stepped headings,
    `main {display:flex}`, paddings 24/15, no image-left/right), so drift goes into the theme file as overrides,
    or gets unified on purpose with the friend's OK.
    Done 2026-11-23: `style.css` (pink) and `indexstyle.css` (grey) are now theme files that `@import "/shared.css"`.
    Every drift was **kept** as an override in the theme file (stepped headings,
    `--padding:24px`, footer 15px, `main{display:flex}`, no link underline, sidebar title/blockquote, grey link
    colours, dropdown z-index). Unifying any of them is a later decision with the friend. `::selection` moved from
    `shared.css` into each theme file. Only visible change: directory on phones now gets `no-sidebar` (12px less gap).
  - [ ] Tell the friend: every page now loads `/shared.css` through its theme file; edit layout there, colours in the
    theme file. Then close this item.

## 3. Cast list grid (`epilogue/cast.html`, `epilogue/ecast-style.css`)

- [ ] `.card-grid` (in `shared.css` since 2026-11-23; was `.wrapper` in `ecast-style.css`) sets `grid-template-columns: repeat(6, 1fr)` and `grid-template-rows: repeat(4, 1fr)`. The mobile rule is still a fixed `repeat(3, 1fr)` with 4 rows. Replace this with
  `grid-template-columns: repeat(auto-fill, minmax(min(130px, 100%), 1fr));` and drop the fixed rows.
- [ ] The cards use `.image-right` (a float meant for in-text pictures) plus `width="200"`. Give each card its own class, with one `<a>` wrapping the image and the name. Use `img { width:100%; aspect-ratio:1; object-fit:contain|cover }`.
- [ ] 63 images on the page but only 1 `alt`. Add alt text (the character's name is enough). Many cards reuse Albacore's image as a placeholder, so consider showing an initial or a neutral placeholder instead.
- [ ] `prologue/cast.html` has no cards yet. Build it with the same pattern once the grid works.
- [ ] Check the whole cast page carefully. One review said it had the full Foxglove sidebar pasted in and hidden with `display:none`.

## 4. Character page layout (rhinestone / foxglove)

- [ ] `.layout { width: 1300px }` (`epilogue/style.css:103`, `prologue/style.css:103`) makes any screen 801–1300px wide scroll sideways. Change it to `width:100%; max-width:1300px`.
- [ ] The sidebar is a fixed `--sidebar-width: 400px` with a single `800px` breakpoint (written twice, at `:572/:626` and `:582/:636`). Use a flexible article column (`minmax(0,1fr)`) and a bounded sidebar. Stack them earlier, at the width where the article gets cramped. Merge the duplicate media queries.
- [ ] Story pictures sit in 3 nested divs, floated twice, with `width="250"` and class names that disagree (`image-left` inside a right float). Switch to `<figure class="pic left|right"><img alt="..."><figcaption>`, floating at about 250px from 600px up and full width below that. Give sections `display: flow-root` so floats don't leak into the next heading.
- [ ] `max-width: auto; max-height: auto` (`.image-left/.image-right` in every stylesheet) is invalid and ignored. Use `max-width:100%; height:auto`.
- [ ] Mobile reading order: the whole sidebar (Appears In, Relationships, gallery) comes before the story. Better order on phones: infobox (portrait, facts), then the story, then the rest of the sidebar.
- [ ] After this works, make `_templates/character.html` (outside `site/`, or ask) as a fill-in copy, so new pages don't start from an old page.

## 5. Navigation dropdowns

- [ ] The "Prologue"/"Epilogue" triggers are `<strong>` with hover-only menus (present on 8 pages). They can't be focused with the keyboard or opened reliably by tapping. Use `<details>/<summary>`, or buttons with `aria-expanded` plus Esc to close.
- [ ] Nav and footer are pasted into every page and have drifted (see 1). Decide whether to keep them pasted, with a check script, or generate them from one JS file (one review's kit used `assets/site.js`; the downside is the menu needs JavaScript). **Ask me or the friend first**, because this changes how they edit pages.

## 6. Colour contrast

- [ ] Body text is below the WCAG AA 4.5:1 contrast minimum. Epilogue `--text-color: #5E874B` on `#2A272A` is 3.55:1. Prologue `#6a6bbd` on `#18062E` is 4.03:1.
  Candidates that keep the same hue: Epilogue `#7da867` (5.4:1), `#7fb069` (5.9:1) or `#93D980` (8.8:1). Prologue `#8586d6` (5.8:1), `#8e8fdc` (6.4:1) or `#AAA9E3` (8.6:1).
  Leave the old value in a comment, and let the friend pick the shade.
- [ ] Don't shrink body text from 15px to 14px on phones. The sidebar's line spacing is also tight.

## 7. Smaller CSS issues

- [ ] `a:selection { }` (`prologue/style.css:82`, `epilogue/style.css:82`, `indexstyle.css:86`) isn't valid. Remove it, since `::selection` already covers it.
- [~?] The missing `;` after `selection: #00FFFF`, which also cancelled `text-decoration: none`, is no longer found by grep. Probably fixed already. Confirm, then close.
- [~?] Root `main { display:flex }` (which put index sections side by side) is not in the current `style.css`. Check `index.html` / `indexstyle.css` rendering, then close.
- [ ] `justify-content: center` on `.sidebar-title` does nothing, because it isn't a flex container. Use `text-align` and remove the inline `style="text-align:center"` wrappers.
- [ ] `grid-area: aside` names an area that doesn't exist.
- [ ] About 80 copies of `style="color:#93d980; text-align:center"` inline. Replace them with classes (`.center`, `.accent`, `figcaption`).
- [ ] Optional: Monaco only exists on Macs, so other systems fall back to a different font. Consider a regular font for long story text.

## 8. Images and media

- [ ] Replace `<marquee>` galleries (`foxglove.html`, `rhinestone.html`) with a static grid or a swipeable strip that readers control.
- [ ] Alt text: check every image on the character pages. One review counted 20 of 26 Foxglove images with no alt, because the text was on a wrapper's `title` instead. Also check for alt/title text copied from Rhinestone onto Foxglove (`alt="Rhinestone"` on the portrait, the Epilogue logo with `title="Prologue logo"`).
- [ ] Hotlinked art (Toyhouse, Fandom `static.wikia.nocookie.net`, img-l.ink) can disappear. Suggest uploading copies, as .webp or compressed .jpg around 800px wide. Character icons are about 200 KB PNGs. This needs the friend's decision.
- [ ] Favicon: `index.html` links `favicon.ico` relatively, and there's no such file. Use `/favicon.ico` and upload one.

## 9. Headings, titles, metadata

- [ ] Every article section uses `<h1>`. Use the character name as the only `<h1>` and `<h2>` for sections, with sizes that step down.
- [ ] Generic `<title>`: `OTEP` appears 9×, `My Page` 7×, and descriptions say "My personal website!". Give each page its own title (for example "Foxglove — Epilogue — OTEP") and a real description.

## 10. File names

- [ ] Capitalised names (`prologue/Colony.html`, `prologue/Labyrinth.html`, `prologue/Bloodlines/` beside `bloodlines.html`), and possibly apostrophes in zine URLs (`lion's-roar.html`). Rename to lowercase with no apostrophes and update every link. Renaming can break shared links and the friend's habits, so **ask first**.

## 11. Missing pages

- [ ] Build the top-bar pages from a few reusable page types: a card directory (cast, gallery, writings and comics lists), a reading page (stories and comics), and a reference page (locations, timeline, read order, A–Z index). Gallery, Writings and Minicomics exist as stubs or are missing. Footer links (TOS, FAQ, Contact, Credits) point nowhere.
- [ ] The home page nav differs from the character pages (it leaves out Writings).

## 12. Site search

- [ ] Search is possible on Neocities, but it has to run in the visitor's browser. Right now there are `#search-form` styles and no search. The friend said it "slides into the template" and "works off file names", so **first ask which script or tutorial they plan to use**. A filename search still needs a list of pages from somewhere.
  Options: (a) a hand-written or generated JSON/JS index of pages with title, URL, tags and summary, searched in JS; (b) Pagefind (full text, built locally, but check the file types against the free-plan whitelist); (c) Google Programmable Search or a DuckDuckGo `site:` box (easiest, but it has ads, sends visitors off-site, and only finds pages after they're indexed). Text inside comic images is never searchable without transcripts. Decide whether excerpts may show spoilers.
  - 2026-12-07 — Friend's answer: the box goes to the left of the menu, in the same row, and the search could read the
    page list they wrote on `/directory.html` (every entry is an `.index-list a`, its kind in `.page-ref`). That is option (a),
    with `directory.html` as the index, fetched in the browser.
  - [x] Slice 1, UI only (2026-12-07, branch `search-bar`): new `/search.js` puts a `<form role="search">` (magnifier + text
    field, all one `<label>`) at the start of the header `<nav>` and gives the nav the class `has-search`. CSS section SEARCH BOX
    in `shared.css` (theme colours, dashed border, clear × in the link colour). The nav is a wrapping flex row, so the box and
    the menu are centred together and the menu wraps below the box when they don't fit (about 1060px wide now). At 800px and
    below (the site's phone breakpoint) the box always has its own row and takes the full width. This is a
    breakpoint-free version of an earlier 3-column grid with a 1100px breakpoint, which kept the menu exactly centred but
    depended on the menu's width. Box height = one text line (line-height 1.2, like the menu links) + 0.25em padding, as tall
    as a menu link. Enter does nothing yet: `siteSearch()` in `search.js` is a stub that logs to the console.
    `<script src="/search.js">` added before `</body>` on the 36 pages with a menu (not `not_found.html`; `credits.html`
    came with the 12-08 sync and got it when rebasing).
    Checked in headless Chrome: 320–1600px on foxglove, all 35 pages at 390/1000/1366. Header height is unchanged when the
    box fits in the menu row (directory +8px, from its 5px border) and ~36px taller when it doesn't; the menu's line breaks
    are unchanged. Tab order, magnifier click, Enter and × work; no new console errors.
  - [ ] Slice 2: the search itself (read `/directory.html`, match, show results). The unused `#search-form`/`#search-input`
    rules in `prologue/style.css` can go then.

---

## Open questions for the site owner

- Is "Read Order" the real reading order? Should the file be `read-order.html` or `release-order.html`?
- Are the four stories in "Appears In" comics, written pieces, or both?
- Is "Index" an A–Z list of everything, or the zine list it is now?
- Which characters belong to which era (Prologue/Epilogue)?
- Split the gallery by character or by era?
- Keep the footer links (TOS/FAQ/Contact/Credits) or hide them until those pages are written?
- Foxglove's biography, Appears In and Relationships are copies of Rhinestone's. Is that placeholder text?

## Found later

<!-- Add new issues found while fixing the items above. -->

- 2026-11-23 — Stub pages (`prologue/Colony.html`, `Labyrinth.html`, `timeline.html`, `locations.html`, `cast.html`,
  `bloodlines.html`, `epilogue/bloodlines.html`) are one identical file that links the root pink `/style.css`, not
  their section's theme. Switch them to `./style.css` when they get real content.
- 2026-11-23 — `epilogue/ecast-style.css` has the only *valid* `a::selection` rule (cyan selected link text); the
  other sheets have the invalid `a:selection`. Decide in §7 whether to keep it on all pages or drop it.
- 2026-11-23 — Friend's Neocities edit to `shared.css` (sync `68f980a`) deleted the SIDEBARS section and moved the
  cast's 6-col `.wrapper` grid into it, so Rhinestone/Foxglove lost sidebar styling and their story pictures (also
  `.wrapper`) became 6-col grids. Fixed same day (see Done log).
- 2026-11-23 — No-sidebar pages: `.layout` is always two-column (`shared.css`, `style.css`); only `ecast-style.css`,
  `gallerystyle.css` and `indexstyle.css` override it, so `release-order.html`/`not_found.html` keep an empty 400px
  column. Fixed same day with an explicit `no-sidebar` class (see Done log).
- 2026-11-23 — `style.css` and `indexstyle.css` still have `.wrapper` rules that nothing uses. Drop them in §2 slice 2.
- 2026-11-23 — §7's "root `main { display:flex }` is gone" is wrong: it is still in `style.css` (`main` rule).
- 2026-11-24 — `minicomics.html` loads 28 full-size PNGs (1902×1080, 51 MB total, 40 MB of it Minicomic 3) to show
  200×100 thumbnails. Suggest small thumbnail copies for the marquees (friend's decision, see §8).
- 2026-11-24 — `minicomics.html`: Minicomic 4 and 5 strips reuse Minicomic 1's images and link to `minicomics/1.html`
  (placeholders); no `minicomics/*.html` pages exist yet. No `<!DOCTYPE html>`. Frames are squashed to 2:1 (`width="200"` + CSS
  `height: 100px`; the art is 16:9).
- 2026-11-27 — Friend's new sidebar "Character Gallery" marquee on `epilogue/foxglove.html` (fixed, see Done log).
  Flags for the friend: the images and alt text are Rhinestone's (copy-paste?); every link is `href="/" target="_blank"`;
  the title links to `/foxglove/gallery.html`, which doesn't exist. `prologue/rhinestone.html` still uses an old
  `<marquee>` tag (and the Drive URL from §1); it can switch to the `.sidebar-marquee` markup.
- 2026-11-29 — `minicomics.html` thumbnails (11-24 note above): done, merged in PR #9 (see Done log).
- 2026-11-29 — `minicomics.html`: the "Minicomic 16" heading links to `minicomics/14.html` (copy-paste?). Only
  `minicomics/1.html` exists; headings 1–2 open in a new tab, 3–21 don't. Marquee images have no `alt`.
- 2026-11-29 — Storage (free plan limit is 1 GB): `site/` is 409 MB, 405 MB of it the 21 comics' 296 full-size PNGs
  (avg 1.37 MB, 14 pages per comic). 86 comics at that rate ≈ 1.66 GB. Measured on a 30-page sample: lossless WebP
  (identical pixels) is ×0.51 → ~0.85 GB for 86 comics (tight); WebP quality 90 is ×0.14 → ~0.23 GB. Or the
  Supporter plan (50 GB). Friend's decision. Converting means `.png` → `.webp` in the comic pages and in
  `make_thumbs.py`'s source lookup.
- 2026-12-01 — Sync brought new pages `epilogue/outskirts.html`, `prologue/rock-pillars.html` and `the-heart.html`
  (root, pink `style.css`), plus `.sidebar-grid` and `.wiki-page` in `shared.css`. `prologue/Colony.html` now has
  content and uses `./style.css`, so the 11-23 stub note no longer applies to it. "Current file layout" above is out of date.
- 2026-12-01 — Imgbox captions come from `alt`, or else a wrapper's `title`. Most zoomable pictures have neither
  (every card on cast/Colony/outskirts/rock-wall/locations, Labyrinth, the-heart), so they open with no caption.
  Adding alt text (§3, §8) fixes both.
- 2026-12-02 — Sync `f88ea80` added `epilogue/cave-system.html`, `cave-cult.html`, `calabar-group.html`,
  `foxglove-group.html`, `rhyolite-group.html`, `prologue/bear-group.html` and `prologue/wolf-pack.html`.
  Sync `deb49e0` added `vortex.html` (root).
- 2026-12-05 — Syncs up to `31e4392` added Minicomics 22–86 to `minicomics.html` with full-size paths in the marquees
  (`/minicomics/MCxx_y.png`, 321 MB for the page) instead of `/minicomics/thumbs/MCxx_y.webp`, so CI made no thumbnails.
  Comics 55–59 and 62 are `.jpg`, which `make_thumbs.py` didn't look for. Links and script fixed same day (see Done log). `site/` is now
  805 MB (715 MB of it `minicomics/`), close to the free plan's 1 GB (see the 11-29 storage note).
- 2026-12-07 — The sync after PR #14 (`jumpnav-next`) had `conflict_download` on `shared.css` and `minicomics/1.html`: the friend had edited both on Neocities (header nav margin; minicomic 1 now uses `1minicomics.css`), so their copies won and the two-button CSS was lost while the new `jumpnav.js` was uploaded. Live, ↓ was an unstyled button beside the layout (and squeezed it on phones). Restored the JUMP BUTTONS section on branch `jumpnav-css-restore`, keeping the friend's nav margin. `minicomics/1.html` again loads `./jumpnav.js` in `<head>` (a harmless 404; the correct line before `</body>` is also there): left for the friend, since they are editing that page. Lesson: tell the friend before merging a change to `shared.css`, so they don't edit it at the same time.
- 2026-12-07 — §4's first bullet may not apply any more: foxglove at 820/1100/1280px has no sideways scroll, because `body`
  is `display: flex`, so `.layout` (width 1300px) shrinks to fit. Re-check before fixing.
- 2026-12-08 — `index.html`, `directory.html` and `minicomics.html` have no `<!DOCTYPE html>`, so browsers render them in
  quirks mode (small layout differences from the other pages, e.g. no gap under inline images). Add the doctype line.
- 2026-12-08 — The header's menu row sits below the middle: 8px above, 16px below on index at 1366px (the search box's
  border makes it visible). Causes: `header nav { margin-top: 0.5em; margin-bottom: -0.5em }` (8px above, 24 − 8 = 16px
  below), plus a 6–7px text-line gap under the inline logo on the 32 pages with a doctype. Tried on `search-bar`:
  margins `calc(var(--padding) / ±2)` + `.header-title img { display: block }` (12/12 or 13/13 on all pages). Reverted
  for now. Done 2026-12-09 on its own branch (see Done log).
- 2026-12-09 — `epilogue/foxglove/gallery.html` (syncs `3e953f6`, `6440288`, new collapsible `.gallery-toggle` sections)
  links 200 zine images; 162 of them (BR, HH, LR pages) are not in `site/zines/` and are 404 on the live site too. Not
  uploaded yet? Ask the friend.

## Done log

<!-- YYYY-MM-DD — item — one-line note -->
- 2026-11-23 — §2 slice 1 — prologue/epilogue/cast sheets now import `/shared.css`; zero computed-style change.
- 2026-11-23 — sidebar/`.wrapper` repair — sidebars back in `shared.css`; `.wrapper` split into `.img-wrapper` (story pictures) and `.card-grid` (cast, now in `shared.css`); removed `width: var;`. Computed styles: character pages = slice 1, other pages = unchanged.
- 2026-11-23 — no-sidebar layout — `.layout.no-sidebar` in `shared.css` + `style.css`; class added to release-order, gallery, minicomics, epilogue/cast, directory; `.layout` overrides removed from `ecast-style.css`/`gallerystyle.css`. Release Order now full width at 801px+; below 800px no-sidebar pages lose the 12px empty-row gaps (header→main 24→12px).
- 2026-11-23 — §2 slice 2 — root `style.css` + `indexstyle.css` now import `/shared.css`; all drift kept as overrides; computed styles unchanged except directory phone gap (`no-sidebar`) and an inert `justify-content` on index sidebar titles.
- 2026-11-23 — note for §7/friend: `indexstyle.css` `.index-list a { color: var; }` is invalid (ignored by browsers).
- 2026-11-27 — sidebar marquee — `.sidebar-marquee` (`shared.css`) now gives every image the height of a 16:9 picture as wide as the box (`calc(100cqw * 9 / 16)`, the box is an inline-size container) with `width: auto`, has its own `@keyframes sidebar-marquee` (gallerystyle keeps `marquee`) and pauses on hover. Foxglove's marquee images lost `width="100%" height="auto"` and got a duplicate set (`aria-hidden`) for a seamless loop. Box ~375→205px tall at 390/820/1300px; minicomics marquees unchanged.
- 2026-11-24 — marquee speed (friend request, not a review item) — new `/marquee.js` sets duration = distance / speed (40px/s) per `.marquee-content`; loaded on minicomics + gallery (gallery has no strips yet). CSS 35s kept as no-JS fallback. Was 19/38/119px/s, now 40 on all strips at 390/820/1300/1600.
- 2026-11-29 — minicomics marquee crashes (friend report) — merged in PR #9 (branch `minicomic-image-thumbs`). 102 WebP thumbnails (550px wide, 1.5 MB) in `site/minicomics/thumbs/`, only for the pictures the marquees use; `minicomics.html` points there. `gallerystyle.css`: `.marquee` gets `content-visibility: auto` + `contain-intrinsic-size: auto 204px`, marquee imgs `aspect-ratio: auto 1902 / 1080`. `scripts/make_thumbs.py` makes missing thumbnails for the paths in `minicomics.html`; the sync workflow runs it after each sync and uploads new ones (Python 3.12 → 3.13). Page images 132 MB → 1.5 MB; headless Chrome at 390px/DPR 3: +205 → +91 MB over a blank page. Layout identical at 390/820/1300px. Crash not reproduced; friend to confirm on her device.
- 2026-12-01 — imgbox (user request, not a review item) — click/tap (or Tab + Enter) a picture to see it full size in an overlay. New `/imgbox.js` builds a `<dialog class="imgbox" closedby="any">`; skips header logos, linked pictures, `.marquee`/`.sidebar-marquee` strips, `aria-hidden` and `.no-zoom`. Closes with ×, Esc, a click anywhere or the back gesture; focus returns to the picture. CSS section IMGBOX in `shared.css` uses the theme variables. `<script src="/imgbox.js">` added before `</body>` on every page except `not_found.html` (26 pages after the 12-02 syncs). Layout identical to before at 390/820/1300px on the first 18 pages; no console errors. 2026-12-02: renamed from `lightbox` (file, classes, section). Tell the friend: keep that line on new pages; `class="no-zoom"` opts a picture out. 2026-12-05 (branch `imgbox-fixes`): clicks on the picture, caption or box no longer close it, only ×, Esc, the dark backdrop or back (JS fallback for browsers without `closedby`, i.e. Safari); zoom-out cursor moved to `::backdrop`. The × is now an inline SVG centred with flex (the `×` letter sat 1–2.6px low in Monaco and moves with the fallback font); button now square (1.3em, was 1.4 × 1.2em from the letter's width and line height). Checked in headless Chrome at 390/820/1366px, with and without `closedby`.
- 2026-12-05 — minicomics 22–86 thumbnails (user request, not a review item) — 658 marquee `src`s in `minicomics.html` (visible + `aria-hidden` sets) now point to `/minicomics/thumbs/MCxx_y.webp`; the 328 missing thumbnails are left for the sync workflow to make (check its run after the push). `make_thumbs.py` now also looks for `.jpg`/`.jpeg` sources (comics 55–59, 62). Page images 321 MB → ~6 MB (measured with a local test run, thumbnails deleted). Only `src` changed (CRLF kept), so layout is unchanged. Tell the friend: for new strips, write the `thumbs/….webp` path and CI makes the file.
- 2026-12-05 — writings tab links (user request, not a review item; branch `writings-tab-hash-links`) — `writings.html#place-right` (and the other story ids) now opens that story: the inline script reads `location.hash` on load and on `hashchange` (in-page links, back/forward), shows the matching `.tab` and scrolls to it; ids that aren't a `.tab` (e.g. `#content` from the skip link) are ignored. Tab buttons keep `onclick="openTab('id')"` and now also put `#id` in the address bar (`replaceState`, so no extra history entries and no jump). Removed the duplicate ids on each story's `<h1>` (same as its tab `div`). Shown tab now uses the CSS `display: flex` (like the first story on load) instead of `block`: only the 6px gap under each story picture goes. Checked in headless Chrome at 390/820/1366px; no console errors. Tell the friend: a new story needs `<div id="name" class="tab" style="display:none">` and `<button onclick="openTab('name')">`, and `writings.html#name` links to it.
- 2026-12-06 — back to top button (user request, not a review item; branch `jump-nav`) — new `/jumpnav.js` adds a round ↑ button fixed to the bottom right corner, shown after half a screen of scrolling; it scrolls smoothly to the top (instantly with reduced motion). CSS section BACK TO TOP BUTTON in `shared.css` (theme colours, dashed border, 44px). Only on `epilogue/foxglove.html` for now, as the example. A "next section" ↓ button was built too, then left out for now on request. Checked in headless Chrome at 390/820/1366px: hidden at the top, shown after scrolling, back at y=0 after a tap. No new console errors (the one 404 is the old `favicon.ico`, §8). Tell the friend: add `<script src="/jumpnav.js"></script>` before `</body>` on each page.
- 2026-12-07 — next section button (user request, not a review item; branch `jumpnav-next`) — `/jumpnav.js` now also adds a ↓ button under ↑: it scrolls to the next `main h1`/`h2` below the top of the screen (its name is in the tooltip) and is hidden at the end. Other headings: `data-sections="…"` on the script tag (e.g. `.marquee-h1` on minicomics). Pages without such headings only get ↑. A second tap during the smooth scroll goes one section further. Both buttons sit in a `.jumpnav` box (`shared.css`, section JUMP BUTTONS); a hidden button keeps its place (`visibility: hidden`) so ↑ never slides under a finger tapping ↓, and the box lets clicks through to the page. `minicomics/1.html` loaded `./jumpnav.js` in `<head>` (wrong path, and too early for `document.body`), so it had no button; moved to `<script src="/jumpnav.js">` before `</body>`. Checked in headless Chrome: foxglove at 390/820/1366px (↓ visits every section, ↑ back to top, double tap), minicomics/1 and 3 at 390px, a page with no headings, reduced motion. No console errors besides the old favicon 404. Tell the friend: the script line goes before `</body>`, with `/` at the start (`/jumpnav.js`, not `./jumpnav.js`).
- 2026-12-09 — header menu row centring (user request, not a review item; branch `header-row-centering`) — `header nav` margins are now `calc(var(--padding) / 2)` above and `calc(var(--padding) / -2)` below (were the friend's `0.5em` / `-0.5em`), so the row has half the header padding on both sides. `.header-title img { display: block }` removes the 6–7px text-line gap under the logo on the 32 pages with a doctype (no gap in quirks mode, so index/directory/minicomics already had none). Row with the search box at 1366px: 12/12 (pink) or 13/13 on all 36 pages (was 8/16 to 15/18). Header 6.8px shorter on doctype pages, unchanged on the other 3. On phones the bottom looks ~7px bigger (the links' tap padding). Tell the friend: their `header nav` margin rule changed.
