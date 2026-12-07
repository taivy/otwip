// Script that adds two round buttons in the bottom right corner of the page:
//   ↑  back to the top (shows up once page is scrolled down a bit)
//   ↓  jump to the next section (gone at the end of the page)
//
// To use, add this line before </body> on any page:
//    <script src="/jumpnav.js"></script>
//
// Sections are the <h1> and <h2> headings inside <main>.
// If a page uses something else for its headings, name it with data-sections
// (any CSS selector). For example, on minicomics.html every comic title is a
// <div class="marquee-h1">, so there it would be:
//    <script src="/jumpnav.js" data-sections=".marquee-h1"></script>
// A page without any of those headings only gets the ↑ button.
//
// The buttons' styles are in shared.css, section JUMP BUTTONS.

const JUMPNAV_SECTIONS = document.currentScript?.dataset.sections || "main h1, main h2";
// Space left above a heading after jumping to it, in pixels
const JUMPNAV_GAP = 12;

// The box in the corner that holds the buttons
const jumpnav = document.createElement("div");
jumpnav.className = "jumpnav";

function addJumpnavButton(className, label, arrow) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.title = label;
  button.setAttribute("aria-label", label);
  button.innerHTML = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="' + arrow + '"/></svg>';
  jumpnav.append(button);
  return button;
}

const jumpnavTop = addJumpnavButton("jumpnav-top", "Back to top", "M2 1.5H8 M5 8.5V4 M2.5 6.5 5 4 7.5 6.5");
const jumpnavNext = document.querySelector(JUMPNAV_SECTIONS)
  ? addJumpnavButton("jumpnav-next", "Next section", "M5 1.5V8 M2.5 5.5 5 8 7.5 5.5")
  : null;
document.body.append(jumpnav);

// Smooth scrolling, unless the visitor has asked their device for less motion
function jumpnavBehavior() {
  return matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

// The heading the page is still smoothly scrolling to, so a quick second
// click goes one section further instead of to the same heading again
let jumpnavTarget = null;

// The first section heading below the top of the screen, or null
function jumpnavNextSection() {
  // Already at the bottom
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) return null;

  // Leave out hidden headings (like stories in closed tabs)
  const headings = [...document.querySelectorAll(JUMPNAV_SECTIONS)]
    .filter((heading) => heading.getClientRects().length > 0);
  // Start after the heading we are scrolling to (indexOf gives -1 if none, so 0)
  const start = headings.indexOf(jumpnavTarget) + 1;
  return headings.slice(start)
    .find((heading) => heading.getBoundingClientRect().top > JUMPNAV_GAP + 1) || null;
}

// Show or hide the buttons, and put the next section's name on the ↓ button
function updateJumpnav() {
  // ↑ only after scrolling down half a screen
  jumpnavTop.hidden = window.scrollY < window.innerHeight / 2;

  if (!jumpnavNext) return;
  const next = jumpnavNextSection();
  jumpnavNext.hidden = !next;
  if (next) {
    const label = "Next section: " + next.textContent.replace(/\s+/g, " ").trim();
    jumpnavNext.title = label;
    jumpnavNext.setAttribute("aria-label", label);
  }
}

jumpnavTop.addEventListener("click", () => {
  jumpnavTarget = null;
  window.scrollTo({ top: 0, behavior: jumpnavBehavior() });
});

jumpnavNext?.addEventListener("click", () => {
  const next = jumpnavNextSection();
  if (!next) return;
  jumpnavTarget = next;
  window.scrollTo({
    top: window.scrollY + next.getBoundingClientRect().top - JUMPNAV_GAP,
    behavior: jumpnavBehavior(),
  });
  // Forget the target when the scrolling stops. The timer is a backup for
  // browsers without the "scrollend" event
  setTimeout(() => {
    if (jumpnavTarget === next) {
      jumpnavTarget = null;
      updateJumpnav();
    }
  }, 2000);
  updateJumpnav();
});

window.addEventListener("scrollend", () => {
  jumpnavTarget = null;
  updateJumpnav();
});

// Update while scrolling, at most once per frame
let jumpnavFrame = 0;
function scheduleJumpnavUpdate() {
  if (jumpnavFrame) return;
  jumpnavFrame = requestAnimationFrame(() => {
    jumpnavFrame = 0;
    updateJumpnav();
  });
}
window.addEventListener("scroll", scheduleJumpnavUpdate, { passive: true });
window.addEventListener("resize", scheduleJumpnavUpdate);
// The page also changes height when pictures load or a tab opens
new ResizeObserver(scheduleJumpnavUpdate).observe(document.body);

updateJumpnav();
