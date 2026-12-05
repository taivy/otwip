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

// CSS selector to exclude images
const IMGBOX_SKIP = "header, a, .marquee, .sidebar-marquee, .no-zoom, [aria-hidden='true'], .imgbox";

// Build the modal: <dialog> box, close button, zoomed picture and caption;
// closedby="any" allows the browser close it when clicking outside the box
const imgbox = document.createElement("dialog");
imgbox.className = "imgbox";
imgbox.setAttribute("closedby", "any");
imgbox.innerHTML =
  '<button type="button" class="imgbox-close" aria-label="Close">' +
  '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 1.5 8.5 8.5 M8.5 1.5 1.5 8.5"/></svg>' +
  "</button>" +
  '<img alt="">' +
  '<p class="imgbox-caption"></p>';
document.body.append(imgbox);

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

// Discard the img after closing, so it doesn't reappear in other img box on opening
imgbox.addEventListener("close", () => imgboxImage.removeAttribute("src"));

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
