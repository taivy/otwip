// Script that adds a search box to the left of the menu in the header.
// On phones it's above the menu.
//
// To use, add this line before </body> on any page:
//    <script src="/search.js"></script>
//
// The box only appears on pages with a menu (<nav>) inside <header>.
// Its styles are in shared.css, section SEARCH BOX.
//
// Not finished: the search logic isn't done yet, so pressing Enter
// does nothing for now (see siteSearch below).

const siteSearchNav = document.querySelector("header nav");

if (siteSearchNav) {
  // The whole box is a <label>, so a click anywhere on it (the magnifier
  // too) puts the cursor in the text field
  const form = document.createElement("form");
  form.className = "site-search";
  form.setAttribute("role", "search");
  form.innerHTML =
    "<label>" +
    '<svg viewBox="0 0 10 10" aria-hidden="true"><circle cx="4.2" cy="4.2" r="3"/><path d="M6.4 6.4 9 9"/></svg>' +
    '<input type="search" name="q" placeholder="Search..." aria-label="Search the site"' +
    ' autocomplete="off" enterkeyhint="search">' +
    "</label>";

  siteSearchNav.prepend(form);
  // Puts the box and the menu side by side (by rules defined in shared.css)
  siteSearchNav.classList.add("has-search");

  form.addEventListener("submit", (event) => {
    // Stay on the page instead of reloading it
    event.preventDefault();
    const query = form.elements.q.value.trim();
    if (query) siteSearch(query);
  });
}

// Runs when user presses Enter in the box.
// TODO: find the pages that match the query and show them. The list of pages
// could come from the links on /directory.html
function siteSearch(query) {
  console.log("Search is not built yet. Searched for:", query);
}
