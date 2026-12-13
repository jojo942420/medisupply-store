"use strict";

const byId = id => document.getElementById(id);
const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));
const categories = new Map(filterButtons.map(button => [button.dataset.filter, button.textContent]));
const catalog = byId("products");
const search = byId("search");
const sort = byId("sort");
const availability = byId("availability");
const pageSize = 12;
let visible = pageSize;
let category = "All";
let isLive = false;
let searchTimer;

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

function productLink(id) {
  return "products/" + encodeURIComponent(id) + ".html";
}

function statusFor(product) {
  if (product.stock === false) return isLive ? "Out of stock" : "Unavailable to request";
  if (isLive && product.stock === true) return "In stock";
  return "Confirm availability";
}

function renderCard(product, index) {
  const name = escapeHtml(product.name);
  const displayName = staticCatalogIds.has(product.id)
    ? '<a href="' + productLink(product.id) + '">' + name + '</a>'
    : name;
  const specificationSource = /^https:\/\//i.test(product.specificationSource || "")
    ? '<a href="' + escapeHtml(product.specificationSource) + '">Specification source</a>' : "";
  const details = !staticCatalogIds.has(product.id) && product.specification
    ? '<details class="card-specs"><summary>Specifications</summary><p>' +
      escapeHtml(product.specification) + '</p>' + specificationSource + '</details>' : "";
  const photo = product.photos[0];
  const ref = [product.brand, product.model].filter(value => typeof value === "string" && value && !value.endsWith("to confirm"));
  const views = product.photos.length > 1
    ? '<span class="photo-count" aria-hidden="true">' + product.photos.length + ' photos</span>' : "";
  const image = '<img src="' + escapeHtml(productPhotoUrl(photo.src)) + '" alt="" loading="lazy" decoding="async">' +
    '<span class="photo-unavailable" hidden>Photo unavailable</span>';
  return '<article class="card" data-product="' + index + '">' +
    '<button class="gallery-open" type="button" data-gallery aria-label="View photos of ' + name + '">' + image + views + '</button>' +
    '<div class="card-body"><p class="card-category">' + escapeHtml(categories.get(product.category) || product.category) + '</p>' +
    '<h3>' + displayName + '</h3>' +
    (ref.length ? '<p class="brand-model">' + escapeHtml(ref.join(" · ")) + '</p>' : "") +
    '<p class="card-description">' + escapeHtml(product.description) + '</p>' + details +
    '<div class="card-footer"><div class="card-summary"><p class="price-label">' + escapeHtml(productPrice(product)) + '</p>' +
    '<p class="stock ' + (product.stock === false ? "out" : isLive && product.stock === true ? "in" : "") + '">' +
    statusFor(product) + '</p></div><button class="shop-button" type="button" data-add' +
    (product.stock === false ? ' disabled aria-label="Unavailable, ' : ' aria-label="Add to basket, ') + name + '">' +
    (product.stock === false ? 'Unavailable' : 'Add to basket') + '</button></div></div></article>';
}

function renderCatalog({append = false, focus = false} = {}) {
  const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const mode = availability.value;
  const items = products.map((product, index) => ({product, index})).filter(({product}) => {
    if (category !== "All" && product.category !== category) return false;
    if (mode === "request" && product.stock === false) return false;
    if (mode === "stock" && product.stock !== true) return false;
    const fields = [product.name, product.category, product.brand, product.model, product.description, product.specification]
      .join(" ").toLowerCase();
    return words.every(word => fields.includes(word));
  });
  if (sort.value === "name") items.sort((a, b) => a.product.name.localeCompare(b.product.name));
  if (sort.value === "price") items.sort((a, b) => {
    const first = hasPrice(a.product) ? a.product.price : Infinity;
    const second = hasPrice(b.product) ? b.product.price : Infinity;
    return first - second || a.index - b.index;
  });
  const shown = Math.min(visible, items.length);
  byId("browse-title").textContent = categories.get(category);
  byId("resultCount").textContent = items.length ? "Showing " + shown + " of " + items.length + " products" : "No products found";
  const first = append ? catalog.children.length : 0;
  const cards = items.slice(first, visible).map(({product, index}) => renderCard(product, index)).join("");
  if (append) catalog.insertAdjacentHTML("beforeend", cards);
  else catalog.innerHTML = cards || '<div class="empty"><p>Try a different search or clear your filters.</p><button type="button" class="shop-button secondary" data-clear>Clear search and filters</button></div>';
  byId("loadProducts").hidden = visible >= items.length;
  if (focus) catalog.children[first]?.querySelector("[data-gallery]")?.focus();
}

function syncUrl() {
  const url = new URL(location.href);
  for (const [key, value, defaultValue] of [
    ["category", category, "All"], ["q", search.value.trim(), ""],
    ["sort", sort.value, "default"], ["availability", availability.value, "all"]
  ]) {
    if (value === defaultValue) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  history.replaceState(null, "", url);
}

function refresh({updateUrl = true} = {}) {
  clearTimeout(searchTimer);
  visible = pageSize;
  filterButtons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.filter === category)));
  renderCatalog();
  if (updateUrl) syncUrl();
}

const initial = new URLSearchParams(location.search);
if (categories.has(initial.get("category"))) category = initial.get("category");
search.value = initial.get("q") || "";
if (initial.get("sort") === "name") sort.value = "name";
if (initial.get("availability") === "request") availability.value = "request";
refresh({updateUrl:false});

filterButtons.forEach(button => button.addEventListener("click", () => {
  category = button.dataset.filter;
  refresh();
}));
document.querySelectorAll("[data-category-link]").forEach(link => {
  link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    category = link.dataset.categoryLink;
    search.value = "";
    availability.value = "all";
    refresh();
    if (location.hash !== "#catalog") location.hash = "catalog";
    byId("catalog-title").focus();
  });
});
byId("searchForm").addEventListener("submit", event => {
  event.preventDefault();
  refresh();
  if (location.hash !== "#catalog") location.hash = "catalog";
  byId("catalog-title").focus();
});
search.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(refresh, 150);
});
sort.addEventListener("change", () => refresh());
availability.addEventListener("change", () => refresh());
byId("loadProducts").addEventListener("click", () => {
  visible += pageSize;
  renderCatalog({append:true, focus:true});
});

const photoDialog = byId("photoDialog");
const photoImage = byId("photoLarge");
let galleryProduct;
let galleryIndex = 0;
let galleryTrigger;

function showGalleryPhoto() {
  const count = galleryProduct.photos.length;
  const photo = galleryProduct.photos[galleryIndex];
  photoImage.hidden = false;
  byId("photoError").hidden = true;
  photoImage.alt = galleryProduct.name + " — " + photo.label;
  photoImage.src = productPhotoUrl(photo.src);
  byId("photoTitle").textContent = galleryProduct.name;
  byId("photoCaption").textContent = count > 1 ? photo.label + " · " + (galleryIndex + 1) + " of " + count : photo.label;
  byId("photoPrevious").hidden = count < 2;
  byId("photoNext").hidden = count < 2;
  byId("photoOriginal").href = photoImage.src;
  const source = byId("photoSource");
  source.hidden = !/^https?:\/\//i.test(photo.source || "");
  if (!source.hidden) source.href = photo.source;
}

function moveGallery(step) {
  const count = galleryProduct.photos.length;
  galleryIndex = (galleryIndex + step + count) % count;
  showGalleryPhoto();
}

byId("photoClose").addEventListener("click", () => photoDialog.close());
photoDialog.addEventListener("close", () => {
  (galleryTrigger?.isConnected ? galleryTrigger : byId("catalog-title")).focus();
});
byId("photoPrevious").addEventListener("click", () => moveGallery(-1));
byId("photoNext").addEventListener("click", () => moveGallery(1));
photoDialog.addEventListener("keydown", event => {
  if (!["ArrowLeft", "ArrowRight"].includes(event.key) || galleryProduct.photos.length < 2) return;
  event.preventDefault();
  moveGallery(event.key === "ArrowLeft" ? -1 : 1);
});
photoImage.addEventListener("error", () => {
  photoImage.hidden = true;
  byId("photoError").hidden = false;
});
catalog.addEventListener("error", event => {
  if (!event.target.matches(".gallery-open img")) return;
  event.target.hidden = true;
  event.target.nextElementSibling.hidden = false;
}, true);

const cart = byId("cart");
const cartDialog = byId("cartDialog");
const cartLines = byId("cartLines");
const cartNotice = byId("cartNotice");
let noticeTimer;
let basketTrigger;

function updateCartCount() {
  const count = basketQuantity();
  byId("cartCount").textContent = count;
  cart.setAttribute("aria-label", "Basket, " + count + (count === 1 ? " item" : " items"));
}

function renderBasket() {
  const basket = getBasket();
  const productIndex = new Map(products.map(product => [product.id, product]));
  cartLines.innerHTML = basket.map(({id, quantity}) => {
    const product = productIndex.get(id);
    const name = escapeHtml(product.name);
    return '<div class="basket-line" data-item="' + escapeHtml(id) + '"><div><strong>' + name + '</strong><p>' +
      escapeHtml(productPrice(product)) + '</p></div><div class="quantity">' +
      '<button type="button" data-button="icon" data-action="decrease" aria-label="Decrease quantity of ' + name + '"' +
      (quantity === 1 ? ' disabled' : '') + '>−</button><span>' + quantity + '</span>' +
      '<button type="button" data-button="icon" data-action="increase" aria-label="Increase quantity of ' + name + '"' +
      (quantity === basketLimit ? ' disabled' : '') + '>+</button></div>' +
      '<button type="button" class="remove" data-button="tertiary" data-action="remove" aria-label="Remove ' + name + '">Remove</button></div>';
  }).join("") || '<p>Your basket is empty.</p>';
  byId("checkoutLink").hidden = !basket.length;
  const total = byId("basketTotal");
  total.textContent = basketSubtotalText(basket, productIndex);
  total.hidden = !basket.length;
  updateCartCount();
}

function openBasket(trigger = cart) {
  basketTrigger = trigger;
  renderBasket();
  byId("basketMessage").textContent = "";
  cartDialog.showModal();
}
cartDialog.addEventListener("close", () => {
  (basketTrigger?.isConnected ? basketTrigger : cart).focus();
});

cart.addEventListener("click", event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openBasket();
});
cartDialog.querySelectorAll("[data-close]").forEach(button =>
  button.addEventListener("click", () => cartDialog.close()));
cartLines.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const id = button.closest("[data-item]").dataset.item;
  const basket = getBasket();
  const item = basket.find(line => line.id === id);
  if (!item) return;
  const action = button.dataset.action;
  if (action === "remove") basket.splice(basket.indexOf(item), 1);
  else item.quantity = Math.min(basketLimit, Math.max(1, item.quantity + (action === "increase" ? 1 : -1)));
  if (!saveBasket(basket)) {
    byId("basketMessage").textContent = "We couldn’t update the basket. Try again.";
    return;
  }
  renderBasket();
  byId("basketMessage").textContent = action === "remove" ? "Item removed." : "Quantity updated.";
  const line = Array.from(cartLines.children).find(row => row.dataset.item === id);
  const target = line?.querySelector('[data-action="' + action + '"]:not(:disabled)') ||
    line?.querySelector("button:not(:disabled)") || cartLines.querySelector(".remove") || cartDialog.querySelector("[data-close]");
  target.focus();
});

catalog.addEventListener("click", event => {
  if (event.target.closest("[data-clear]")) {
    category = "All";
    search.value = "";
    availability.value = "all";
    sort.value = "default";
    refresh();
    byId("catalog-title").focus();
    return;
  }
  const control = event.target.closest("[data-add], [data-gallery]");
  if (!control) return;
  const product = products[Number(control.closest("[data-product]").dataset.product)];
  if (control.hasAttribute("data-gallery")) {
    galleryProduct = product;
    galleryTrigger = control;
    galleryIndex = 0;
    showGalleryPhoto();
    photoDialog.showModal();
    return;
  }
  const result = addBasketItem(product);
  if (result === "added") showBasketSuccess(control);
  if (result === "storage") {
    location.href = "checkout.html?" + new URLSearchParams({item:product.id});
    return;
  }
  clearTimeout(noticeTimer);
  const message = result === "added" ? product.name + " added to basket. "
    : result === "limit" ? "The maximum quantity for this item is " + basketLimit + ". " : "This item is unavailable.";
  cartNotice.textContent = message;
  if (result === "added" || result === "limit") {
    const link = document.createElement("a");
    link.href = "checkout.html";
    link.textContent = "View basket";
    link.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openBasket(link);
    });
    cartNotice.append(link);
  }
  noticeTimer = setTimeout(() => {
    if (!cartNotice.contains(document.activeElement)) cartNotice.textContent = "";
  }, 7000);
  updateCartCount();
});

updateCartCount();
window.addEventListener("pageshow", updateCartCount);
window.addEventListener("storage", event => {
  if (event.key !== null && event.key !== basketKey) return;
  if (cartDialog.open) renderBasket();
  else updateCartCount();
});
dek450CatalogReady.then(loaded => {
  if (!loaded) return;
  isLive = true;
  const stock = availability.querySelector('[value="stock"]');
  const price = sort.querySelector('[value="price"]');
  stock.hidden = stock.disabled = !products.some(product => product.stock === true);
  price.hidden = price.disabled = !products.some(hasPrice);
  if (!stock.disabled && initial.get("availability") === "stock" && availability.value === "all") availability.value = "stock";
  if (!price.disabled && initial.get("sort") === "price" && sort.value === "default") sort.value = "price";
  if (cartDialog.open) renderBasket();
  else updateCartCount();
  const focused = document.activeElement.closest("[data-product]");
  const focusId = focused?.querySelector("h3 a")?.getAttribute("href");
  const focusSelector = document.activeElement.matches("[data-add]") ? "[data-add]:not(:disabled)"
    : document.activeElement.matches("[data-gallery]") ? "[data-gallery]" : "h3 a";
  renderCatalog();
  if (focusId) {
    const replacement = Array.from(catalog.querySelectorAll("article")).find(card => card.querySelector("h3 a")?.getAttribute("href") === focusId);
    (replacement?.querySelector(focusSelector) || byId("catalog-title")).focus({preventScroll:true});
  }
});
