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
//
// Pictures in a gallery (inside class="gallery") get arrows on the sides of the
// screen to go to the previous and next picture of that gallery, and a counter
// ("3 / 19") under the picture. The left and right arrow keys and swiping on a
// touch screen also work. After the last picture the gallery resets to the first one

// CSS selector to exclude images
const IMGBOX_SKIP = "header, a, .marquee, .sidebar-marquee, .no-zoom, [aria-hidden='true'], .imgbox";

// How many times bigger a click makes the picture, and the most that pinch or
// Ctrl + mouse wheel can zoom it in (1 is the size the box opens with)
const IMGBOX_CLICK_ZOOM = 2;
const IMGBOX_MAX_ZOOM = 4;

// Build the modal markup: <dialog> box, close button, zoomed picture (in a box that
// scrolls when it's zoomed in), caption and arrows to the previous and next picture
// (after the picture, so they show on top of it where they overlap);
// closedby="any" allows the browser close it when clicking outside the box (light dismiss)
const imgbox = document.createElement("dialog");
imgbox.className = "imgbox";
imgbox.setAttribute("closedby", "any");
imgbox.innerHTML =
  '<button type="button" class="imgbox-close" aria-label="Close">' +
  '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 1.5 8.5 8.5 M8.5 1.5 1.5 8.5"/></svg>' +
  "</button>" +
  '<div class="imgbox-view"><img alt="" draggable="false"></div>' +
  // aria-live: screen readers read the new counter after going to another picture
  '<p class="imgbox-caption" aria-live="polite"></p>' +
  '<button type="button" class="imgbox-arrow imgbox-previous" aria-label="Previous picture">' +
  '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M6.5 1.5 3 5 6.5 8.5"/></svg>' +
  "</button>" +
  '<button type="button" class="imgbox-arrow imgbox-next" aria-label="Next picture">' +
  '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M3.5 1.5 7 5 3.5 8.5"/></svg>' +
  "</button>";
document.body.append(imgbox);

const imgboxView = imgbox.querySelector(".imgbox-view");
const imgboxImage = imgbox.querySelector("img");
const imgboxCaption = imgbox.querySelector(".imgbox-caption");
const imgboxPrevious = imgbox.querySelector(".imgbox-previous");
const imgboxNext = imgbox.querySelector(".imgbox-next");

// The pictures the arrows slide through (the gallery),
// and index of one that is in the box now
let imgboxPictures = [];
let imgboxIndex = 0;

function openImgbox(img) {
  const gallery = img.closest(".gallery");
  imgboxPictures = gallery ? [...gallery.querySelectorAll("img.zoomable")] : [img];
  imgboxIndex = imgboxPictures.indexOf(img);
  // No arrows for the only image in gallery or image not in gallery
  imgboxPrevious.hidden = imgboxNext.hidden = imgboxPictures.length < 2;
  showInImgbox(img);
  imgbox.showModal();
}

function stepImgbox(step) {
  const count = imgboxPictures.length;
  // The arrows are hidden in this case, but arrow keys and swipes can reach this
  if (count < 2) return;
  // + count so that going back from the first picture gives the last (-1 % count would be -1)
  imgboxIndex = (imgboxIndex + step + count) % count;
  zoomImgbox(1, 0, 0);
  // Remove the old picture, otherwise the browser keeps showing it until
  // the new one has downloaded, instead of the new one's thumb
  imgboxImage.removeAttribute("src");
  showInImgbox(imgboxPictures[imgboxIndex]);
}

imgboxPrevious.addEventListener("click", () => stepImgbox(-1));
imgboxNext.addEventListener("click", () => stepImgbox(1));

imgbox.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") stepImgbox(-1);
  if (event.key === "ArrowRight") stepImgbox(1);
});

// Swipe left or right on a touch screen to go to the next or previous picture.
// Not while the picture is zoomed in by a tap: then swiping moves the picture.
// (When the whole page is zoomed in by pinching, a swipe isn't counted
let imgboxSwipeStart = null;
imgbox.addEventListener("touchstart", (event) => {
  imgboxSwipeStart = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
imgbox.addEventListener("touchend", (event) => {
  if (!imgboxSwipeStart || imgboxZoom > 1) return;
  const dx = event.changedTouches[0].clientX - imgboxSwipeStart.clientX;
  const dy = event.changedTouches[0].clientY - imgboxSwipeStart.clientY;
  // A swipe is at least 50px long, and more left or right than up or down
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) stepImgbox(dx < 0 ? 1 : -1);
});

function showInImgbox(img) {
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
  // Counter for pictures in a gallery ("3 / 19"), before the caption text
  const counter = imgboxPictures.length > 1 ? `${imgboxIndex + 1} / ${imgboxPictures.length}` : "";
  imgboxCaption.textContent = [counter, text].filter(Boolean).join(" · ");
  imgboxCaption.hidden = imgboxCaption.textContent === "";
  imgbox.setAttribute("aria-label", text || "Full size picture");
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
