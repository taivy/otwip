// Script that adds a "back to top" button in the bottom right corner of the page.
// It shows up once page is scrolled down a bit.
//
// To use, add this line before </body> on any page:
//    <script src="/jumpnav.js"></script>
//
// The button's styles are in shared.css, section BACK TO TOP BUTTON.

const jumpnavTop = document.createElement("button");
jumpnavTop.type = "button";
jumpnavTop.className = "jumpnav-top";
jumpnavTop.title = "Back to top";
jumpnavTop.setAttribute("aria-label", "Back to top");
jumpnavTop.innerHTML =
  '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1.5H8 M5 8.5V4 M2.5 6.5 5 4 7.5 6.5"/></svg>';
document.body.append(jumpnavTop);

// Show the button only after scrolling down half a screen
function updateJumpnav() {
  jumpnavTop.hidden = window.scrollY < window.innerHeight / 2;
}
window.addEventListener("scroll", updateJumpnav, { passive: true });
window.addEventListener("resize", updateJumpnav);
updateJumpnav();

jumpnavTop.addEventListener("click", () => {
  // Smooth scrolling, unless the visitor has asked their device for less motion
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
});
