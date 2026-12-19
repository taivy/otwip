// Script to make images on page expand with click
// To use, add this line before </body> on any page:
//    <script src="/imgbox.js"></script>
//
// Every picture works automatically, except:
//  - pictures that are links
//  - logo in the header
//  - pictures in marquee (.marquee and .sidebar-marquee)
//  - pictures with class or inside something with class="no-zoom"
//
// The caption under the image is image's alt text or the title of the box around it
//
// Click on the picture in the box zooms it in, second click zooms out.
// Drag the zoomed picture with the mouse to move it

// CSS selector to exclude images
const IMGBOX_SKIP = "header, a, .marquee, .sidebar-marquee, .no-zoom, [aria-hidden='true'], .imgbox";

// Build the modal markup: <dialog> box, close button, zoomed picture (in a box that
// scrolls when it's zoomed in) and caption;
// closedby="any" allows the browser close it when clicking outside the box (light dismiss)
const imgbox = document.createElement("dialog");
imgbox.className = "imgbox";
imgbox.setAttribute("closedby", "any");
imgbox.innerHTML =
  '<button type="button" class="imgbox-close" aria-label="Close">' +
  '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 1.5 8.5 8.5 M8.5 1.5 1.5 8.5"/></svg>' +
  "</button>" +
  '<div class="imgbox-view"><img alt="" draggable="false"></div>' +
  '<p class="imgbox-caption"></p>';
document.body.append(imgbox);

const imgboxView = imgbox.querySelector(".imgbox-view");
const imgboxImage = imgbox.querySelector("img");
const imgboxCaption = imgbox.querySelector(".imgbox-caption");

function openImgbox(img) {
  const text = img.alt || img.closest("[title]")?.title || "";
  imgboxImage.src = img.src;
  imgboxImage.alt = text;
  imgboxCaption.textContent = text;
  imgboxCaption.hidden = text === "";
  imgbox.setAttribute("aria-label", text || "Full size picture");
  imgbox.showModal();
}

// Close with the "X" button
imgbox.querySelector(".imgbox-close").addEventListener("click", () => imgbox.close());

// Replicate closedby="any" for browsers that don't support it (Safari): click
// on the backdrop closes the dialog, click on the dialog doesn't.
// The coordinate check to detect whether the click was outside the dialog box
// is needed because "target" is "imgbox" both when click is on box padding and on backdrop
imgbox.addEventListener("click", (event) => {
  if (event.target !== imgbox) return;
  const box = imgbox.getBoundingClientRect();
  const outside =
    event.clientX < box.left || event.clientX > box.right ||
    event.clientY < box.top || event.clientY > box.bottom;
  if (outside) imgbox.close();
});

// Drag the picture with the mouse to move it when zoomed in
// (touch screens have built-in support)
let imgboxDragStart = null;
let imgboxDragged = false;
imgboxImage.addEventListener("pointerdown", (event) => {
  imgboxDragged = false;
  if (event.pointerType !== "mouse" || event.button !== 0) return;
  imgboxDragStart = {
    x: event.clientX, y: event.clientY,
    left: imgboxView.scrollLeft, top: imgboxView.scrollTop,
  };
  // Keep receiving mouse moves events on the image when the mouse leaves the image
  // (also prevents missing the drag end if pointer released outside the picture, and 
  // closing the modal the release is on backdrop, image is capture target and  it's 
  // event handlers are applied instead)
  imgboxImage.setPointerCapture(event.pointerId);
});
imgboxImage.addEventListener("pointermove", (event) => {
  if (!imgboxDragStart) return;
  const dx = event.clientX - imgboxDragStart.x;
  const dy = event.clientY - imgboxDragStart.y;
  imgboxView.scrollLeft = imgboxDragStart.left - dx;
  imgboxView.scrollTop = imgboxDragStart.top - dy;
  // A small move of the mouse while clicking is counted as a click, not drag
  if (Math.abs(dx) > 3 || Math.abs(dy) > 3) imgboxDragged = true;
});
// Mouse button released -> reset drag
imgboxImage.addEventListener("lostpointercapture", () => (imgboxDragStart = null));

// Click the picture to zoom in, keeping the clicked spot under the pointer;
// click again to zoom back out
imgboxImage.addEventListener("click", (event) => {
  // Mouse release after dragging is not a click (but "click" event is both for press and release)
  if (imgboxDragged) return;
  // Read the click position before zooming: the browser would measure it on
  // the zoomed picture otherwise
  const { offsetX, offsetY } = event;
  if (imgboxImage.classList.toggle("zoomed")) {
    // How much the picture grew: its size on screen (zoomed) divided by its
    // size before zooming. The zoom itself is set in shared.css (.imgbox img.zoomed)
    const zoom = imgboxImage.getBoundingClientRect().width / imgboxImage.offsetWidth;
    // The picture grows from its top left corner, so a spot clicked offsetX
    // from the left edge moves to offsetX * zoom. Before zooming it was offsetX
    // from the left edge of the box (nothing was scrolled yet), so to keep it
    // there under the pointer the box scrolls by the difference:
    // offsetX * zoom - offsetX = offsetX * (zoom - 1). Same for top and offsetY.
    // E.g. at 2x zoom, a spot 300px from the edge moves to 600px: scroll by 300
    imgboxView.scrollLeft = offsetX * (zoom - 1);
    imgboxView.scrollTop = offsetY * (zoom - 1);
  }
});

// Discard the img after closing, so it doesn't reappear in other img box on
// opening, and zoom back out
imgbox.addEventListener("close", () => {
  imgboxImage.removeAttribute("src");
  imgboxImage.classList.remove("zoomed");
});

document.querySelectorAll("img").forEach((img) => {
  if (img.closest(IMGBOX_SKIP)) return;

  img.classList.add("zoomable");
  // lets keyboard users reach the picture with Tab
  img.tabIndex = 0;

  img.addEventListener("click", () => openImgbox(img));
  img.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      // Stop Space from scrolling the page
      event.preventDefault();
      openImgbox(img);
    }
  });
});
