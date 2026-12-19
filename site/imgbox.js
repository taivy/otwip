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
// Pinch on a trackpad or Ctrl + mouse wheel zooms in and out smoothly.
// Drag the zoomed picture with the mouse to move it

// CSS selector to exclude images
const IMGBOX_SKIP = "header, a, .marquee, .sidebar-marquee, .no-zoom, [aria-hidden='true'], .imgbox";

// How many times bigger a click makes the picture, and the most that pinch or
// Ctrl + mouse wheel can zoom it in (1 is the size the box opens with)
const IMGBOX_CLICK_ZOOM = 2;
const IMGBOX_MAX_ZOOM = 4;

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
  // The box opens the full-size picture (img.src), not the small thumb that pages
  // with srcset show (img.currentSrc, made by scripts/make_thumbs.py). The full-size
  // image can take some time to download. Until it loads, the thumb with class
  // "loading" is shown instead, stretched to the size the full-size image
  // will have, from the thumb's proportions
  imgboxImage.src = img.src;
  imgboxImage.style.setProperty("--thumb", `url("${img.currentSrc}")`);
  imgboxImage.style.setProperty("--ratio", img.naturalWidth / img.naturalHeight);
  imgboxImage.classList.toggle("loading", !imgboxImage.complete);
  imgboxImage.alt = text;
  imgboxCaption.textContent = text;
  imgboxCaption.hidden = text === "";
  imgbox.setAttribute("aria-label", text || "Full size picture");
  imgbox.showModal();
}

// Once the full-size image has loaded, its own size sets the box's size, and the
// thumb is removed so it doesn't show through the picture's transparent parts
imgboxImage.addEventListener("load", () => imgboxImage.classList.remove("loading"));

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

// Current zoom of the picture, 1 is the size the box opens with
let imgboxZoom = 1;

// Zoom the picture to "zoom" times the size the box opens with, keeping the
// spot under the pointer (at x, y on the screen) in place
function zoomImgbox(zoom, x, y) {
  // Where the pointer is inside the box
  const box = imgboxView.getBoundingClientRect();
  const pointerX = x - box.left;
  const pointerY = y - box.top;
  // The spot under the pointer is (scrollLeft + pointerX) from the picture's left
  // edge. The picture grows from its top left corner, so after zooming the spot
  // is (zoom / imgboxZoom) times as far from that edge. To keep it under the
  // pointer, scroll the box so that it's again pointerX from the box's edge:
  // scrollLeft = (scrollLeft + pointerX) * zoom / imgboxZoom - pointerX.
  // Same for top. E.g. from 1x (nothing scrolled) to 2x, a spot 300px from the
  // edge moves to 600px: scroll by 300
  const left = (imgboxView.scrollLeft + pointerX) * zoom / imgboxZoom - pointerX;
  const top = (imgboxView.scrollTop + pointerY) * zoom / imgboxZoom - pointerY;
  imgboxZoom = zoom;
  imgboxImage.style.transform = `scale(${zoom})`;
  imgboxImage.classList.toggle("zoomed", zoom > 1);
  imgboxView.scrollLeft = left;
  imgboxView.scrollTop = top;
}

// Click the picture to zoom in, keeping the clicked spot under the pointer;
// click again to zoom back out
imgboxImage.addEventListener("click", (event) => {
  // Mouse release after dragging is not a click (but "click" event is both for press and release)
  if (imgboxDragged) return;
  zoomImgbox(imgboxZoom > 1 ? 1 : IMGBOX_CLICK_ZOOM, event.clientX, event.clientY);
});

// Pinch on a trackpad or Ctrl + mouse wheel zooms in and out smoothly. Browsers
// send both as a "wheel" event with ctrlKey; a plain wheel still scrolls
imgboxImage.addEventListener("wheel", (event) => {
  if (!event.ctrlKey) return;
  // Stop the browser from zooming the whole page instead
  event.preventDefault();
  // Browsers set deltaY of a pinch so that this is how much the fingers zoomed
  const zoom = imgboxZoom * Math.exp(-event.deltaY / 100);
  zoomImgbox(Math.min(Math.max(zoom, 1), IMGBOX_MAX_ZOOM), event.clientX, event.clientY);
});

// Discard the img after closing, so it doesn't reappear in other img box on
// opening, and zoom back out
imgbox.addEventListener("close", () => {
  imgboxImage.removeAttribute("src");
  zoomImgbox(1, 0, 0);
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
