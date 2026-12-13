"use strict";

const cartLink = document.querySelector("#detailCart");
const detailCount = document.querySelector("#detailCartCount");
const productId = document.body.dataset.productId;

function updateDetailCount() {
  const count = basketQuantity();
  detailCount.textContent = count;
  detailCount.hidden = false;
  cartLink.setAttribute("aria-label", "Basket, " + count + (count === 1 ? " item" : " items"));
}

function setupDetail() {
  const findProduct = () => products.find(item => item.id === productId);
  const buy = document.querySelector("#detailBuy");
  const quantity = document.querySelector("#detailQuantity");
  const add = document.querySelector("#detailAdd");
  const notice = document.querySelector("#detailNotice");
  const price = document.querySelector("#detailPrice");
  const stock = document.querySelector("#detailStock");
  const photo = document.querySelector("#detailPhoto");
  const caption = document.querySelector("#detailPhotoCaption");
  const thumbnails = document.querySelector("#detailPhotos");
  const photoError = document.querySelector("#detailPhotoError");

  function imageUrl(image) {
    const source = productPhotoUrl(image.src);
    return source.startsWith("assets/") ? "../" + source : source;
  }

  function renderPhotos(product) {
    const images = product.photos;
    function selectPhoto(index) {
      const image = images[index];
      photo.hidden = false;
      photoError.hidden = true;
      photo.src = imageUrl(image);
      photo.alt = image.label ? product.name + " — " + image.label : product.name;
      caption.textContent = image.label || "";
      caption.hidden = !caption.textContent;
      Array.from(thumbnails.children).forEach((button, position) =>
        button.setAttribute("aria-pressed", String(position === index)));
    }
    thumbnails.replaceChildren();
    thumbnails.hidden = images.length < 2;
    if (images.length > 1) images.forEach((image, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.button = "toggle";
      button.setAttribute("aria-label", "Photo " + (index + 1) + (image.label ? ", " + image.label : ""));
      const preview = document.createElement("img");
      preview.alt = "";
      preview.loading = "lazy";
      preview.src = imageUrl(image);
      preview.addEventListener("error", () => { preview.hidden = true; });
      button.append(preview);
      button.addEventListener("click", () => selectPhoto(index));
      thumbnails.append(button);
    });
    if (images.length) selectPhoto(0);
  }

  photo.addEventListener("error", () => {
    photo.hidden = true;
    photoError.hidden = false;
  });

  function updateOffer(live) {
    const product = findProduct();
    buy.hidden = !product || product.stock === false;
    if (!product) {
      price.textContent = "Price on request";
      stock.textContent = "Contact sales for availability";
      return;
    }
    price.textContent = productPrice(product);
    stock.textContent = product.stock === false ? (live ? "Out of stock" : "Unavailable to request")
      : live && product.stock === true ? "In stock" : "Confirm availability";
  }
  const first = findProduct();
  if (first) renderPhotos(first);
  updateOffer(false);
  dek450CatalogReady.then(live => {
    const active = findProduct();
    if (live && active && JSON.stringify(active.photos) !== JSON.stringify(first?.photos)) renderPhotos(active);
    if (buy.contains(document.activeElement) && (!active || active.stock === false)) cartLink.focus();
    updateOffer(live);
  });

  add.addEventListener("click", () => {
    if (!quantity.reportValidity()) return;
    const outcome = addBasketItem(findProduct(), quantity.valueAsNumber);
    if (outcome === "storage") {
      location.href = "../checkout.html?" + new URLSearchParams({item:productId, quantity:quantity.value});
      return;
    }
    if (outcome !== "added") {
      notice.textContent = outcome === "limit" ? "The maximum quantity for this item is " + basketLimit + "." : "This item is unavailable.";
      return;
    }
    const view = document.createElement("a");
    showBasketSuccess(add);
    view.href = "../checkout.html";
    view.textContent = "View basket";
    notice.replaceChildren("Added to your basket. ", view);
    updateDetailCount();
  });
}

if (productId) setupDetail();
updateDetailCount();
dek450CatalogReady.then(updateDetailCount);
window.addEventListener("pageshow", updateDetailCount);
window.addEventListener("storage", event => {
  if (event.key === null || event.key === basketKey) updateDetailCount();
});
