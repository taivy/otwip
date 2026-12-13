// Script that adds a search box to the left of the menu in the header.
// On phones it's above the menu.
//
// To use, add this line before </body> on any page:
//    <script src="/search.js"></script>
//
// The box only appears on pages with a menu (<nav>) inside <header>.
// Its styles are in shared.css, section SEARCH BOX.
//
// It searches the links on the Index page (/directory.html), so anything
// added there is immediately searchable. Results show up under the box while
// typing; links to pages that aren't made yet show as "coming soon".
// Enter opens the results page (/search.html), which lists every result.

// The page with the list of everything on the site, used to find results
const SEARCH_INDEX_URL = "/directory.html";
const SEARCH_PAGE_URL = "/search.html";
// How many results to show at once
const SEARCH_MAX_RESULTS = 8;
// Search once typing pauses this long (milliseconds)
const SEARCH_DELAY = 200;

const searchForm = document.createElement("form");
searchForm.className = "site-search";
searchForm.setAttribute("role", "search");
// Enter sends the query text to the results page like /search.html?q=...
searchForm.action = SEARCH_PAGE_URL;
searchForm.innerHTML =
  "<label>" +
  '<svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="4.2" cy="4.2" r="3"/><path d="M6.4 6.4 9 9"/></svg>' +
  '<input type="search" name="q" placeholder="Search..." aria-label="Search the site"' +
  ' autocomplete="off" enterkeyhint="search">' +
  "</label>" +
  '<div class="site-search-results" hidden><ul></ul><p role="status"></p></div>';

const searchInput = searchForm.elements.q;
const searchResults = searchForm.querySelector(".site-search-results");
let searchTimer = 0;

const searchNav = document.querySelector("header nav");
if (searchNav) {
  searchNav.prepend(searchForm);
  // Puts the box and the menu side by side (by rules defined in shared.css)
  searchNav.classList.add("has-search");
}

// Start loading the Index as soon as user goes into the box
searchInput.addEventListener("focus", loadSearchIndex);
// Clicking back into the box shows the results for the text in it again
searchInput.addEventListener("click", showSearchResults);

searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(showSearchResults, SEARCH_DELAY);
});

// Enter goes to the results page (set by the form's action), unless the box
// is empty
searchForm.addEventListener("submit", (event) => {
  if (!searchInput.value.trim()) event.preventDefault();
});

// Arrow keys move between the text field and the results (and open them
// again if closed). Escape closes the results (a second one empties the field)
searchForm.addEventListener("keydown", (event) => {
  const stops = [searchInput, ...searchResults.querySelectorAll("a")];
  const current = stops.indexOf(document.activeElement);
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    if (searchResults.hidden) showSearchResults();
    else stops[current + (event.key === "ArrowDown" ? 1 : -1)]?.focus();
  } else if (event.key === "Escape" && !searchResults.hidden) {
    event.preventDefault();
    searchResults.hidden = true;
    searchInput.focus();
  }
});

// A click on a result keeps the focus in the box (without this, Safari
// closes the results before the click arrives)
searchResults.addEventListener("mousedown", (event) => event.preventDefault());

// Close the results after picking one, or when the focus leaves the box
searchResults.addEventListener("click", (event) => {
  if (event.target.closest("a")) searchResults.hidden = true;
});
searchForm.addEventListener("focusout", (event) => {
  if (!searchForm.contains(event.relatedTarget)) searchResults.hidden = true;
});

async function showSearchResults() {
  const query = searchInput.value;
  if (!query.trim()) {
    searchResults.hidden = true;
    return;
  }
  const found = findSearchResults(await loadSearchIndex(), query);
  const shown = found.slice(0, SEARCH_MAX_RESULTS);
  const made = await Promise.all(shown.map((page) => searchPageExists(page.url)));
  // Typed on, or left the box, while waiting: a newer search takes over
  if (searchInput.value !== query || !searchForm.contains(document.activeElement)) return;

  const items = shown.map((page, i) => searchResultItem(page, made[i]));
  if (found.length > shown.length) {
    const all = searchElement("a", "See all " + found.length + " results");
    all.href = searchPageLink(query);
    const item = document.createElement("li");
    item.className = "site-search-all";
    item.append(all);
    items.push(item);
  }
  searchResults.querySelector("ul").replaceChildren(...items);
  searchResults.querySelector("p").textContent = found.length === 0 ? "No results" : "";
  searchResults.hidden = false;
}

// One result: a link to the page with the grey note under it. A page that
// isn't made yet is plain text with "coming soon"
function searchResultItem(page, exists) {
  const el = searchElement(exists ? "a" : "span", page.title);
  if (exists) el.href = page.url;
  else el.append(" ", searchElement("em", "coming soon"));
  if (page.note) el.append(searchElement("small", page.note));
  const item = document.createElement("li");
  item.append(el);
  return item;
}

function searchPageLink(query) {
  return SEARCH_PAGE_URL + "?q=" + encodeURIComponent(query.trim());
}

// The Index's links, loaded once
let searchIndex = null;

function loadSearchIndex() {
  searchIndex ||= fetch(SEARCH_INDEX_URL)
    .then((response) => response.text())
    .then(readSearchIndex)
    .catch(() => {
      // Try again next time
      searchIndex = null;
      return [];
    });
  return searchIndex;
}

// Every link in the Index's lists, with a note: the grey text after it (like
// "Epilogue (character)"), or for a link in the list under another entry,
// that entry's name (like "Brains" for its "Video" and "Zine" links)
function readSearchIndex(html) {
  const index = new DOMParser().parseFromString(html, "text/html");
  // The Index's full address. Its links are relative to it ("vortex.html"
  // there means /vortex.html), not to the page the user is on
  const indexUrl = new URL(SEARCH_INDEX_URL, location.origin);
  return [...index.querySelectorAll(".index-list li > a")].map((link) => {
    const item = link.parentElement;
    const parent = item.parentElement.closest("li");
    const title = link.textContent.replace(/\s+/g, " ").trim();
    const note = (
      item.querySelector(":scope > .page-ref")?.textContent ||
      (parent && (parent.querySelector(":scope > a") || parent.firstChild).textContent) ||
      ""
    ).replace(/\s+/g, " ").trim();
    return {
      title,
      note,
      url: new URL(link.getAttribute("href"), indexUrl).href,
      words: searchWords(title + " " + note),
    };
  });
}

// The links with every typed word in their title or note: titles that start
// with the typed text first, then A to Z. One result per page
function findSearchResults(index, query) {
  const typed = searchWords(query);
  if (!typed) return [];
  const words = typed.split(" ");
  const seen = new Set();
  return index
    .filter((page) => words.every((word) => page.words.includes(word)))
    .sort((a, b) => b.words.startsWith(typed) - a.words.startsWith(typed) || a.title.localeCompare(b.title))
    .filter((page) => !seen.has(page.url) && seen.add(page.url));
}

// Lowercase words without punctuation, so "foxgloves" finds "Foxglove's"
function searchWords(text) {
  return text.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

// Whether a page is made yet. Asks the server for the page's headers only
// (no download), once per page. Only "404 Not Found" counts as not made, so
// a bad connection or another site (YouTube) never shows "coming soon"
const searchChecked = new Map();

function searchPageExists(url) {
  const page = new URL(url);
  if (page.origin !== location.origin) return true;
  if (!searchChecked.has(page.pathname)) {
    const check = fetch(page.pathname, { method: "HEAD" }).then(
      (response) => response.status !== 404,
      () => true,
    );
    searchChecked.set(page.pathname, check);
  }
  return searchChecked.get(page.pathname);
}

function searchElement(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

const searchPage = document.getElementById("search-page-results");
if (searchPage) showSearchPage(new URLSearchParams(location.search).get("q") || "");

async function showSearchPage(query) {
  query = query.trim();
  // Keep the search text in the box
  searchInput.value = query;
  const summary = searchElement("p", "Searching...");
  searchPage.replaceChildren(summary);
  if (!query) {
    summary.textContent = "Type the query in the search box above";
    return;
  }

  const found = findSearchResults(await loadSearchIndex(), query);
  const pagesExist = await Promise.all(found.map((page) => searchPageExists(page.url)));
  if (found.length === 0) {
    const index = searchElement("a", "Index");
    index.href = SEARCH_INDEX_URL;
    summary.replaceChildren('No results for "' + query + '". Try another query, or look in the index page: ', index);
    return;
  }
  summary.textContent = found.length + (found.length === 1 ? " result" : " results");
  const list = document.createElement("ul");
  list.append(...found.map((page, i) => searchResultItem(page, pagesExist[i])));
  searchPage.append(list);
}
