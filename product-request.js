"use strict";

const requestButton = document.querySelector("[data-add-request]");
const requestStatus = document.querySelector("#requestStatus");
const reviewRequest = document.querySelector("#reviewRequest");
const requestedProductId = requestButton.dataset.addRequest;

function syncRequestAction() {
  const product = products.find(item => item.id === requestedProductId);
  requestButton.hidden = !product;
  requestButton.disabled = product?.stock === false;
  requestButton.lastElementChild.textContent = requestButton.disabled ? "Out of stock" : "Add Request";
  return product;
}

syncRequestAction();
dek450CatalogReady.then(syncRequestAction);

requestButton.addEventListener("click", async () => {
  if (requestButton.getAttribute("aria-busy") === "true") return;
  requestButton.setAttribute("aria-busy", "true");
  requestStatus.textContent = "Adding this product to your request.";
  await dek450CatalogReady;

  const product = syncRequestAction();
  requestButton.removeAttribute("aria-busy");
  if (!product || product.stock === false) {
    requestStatus.textContent = "This product is unavailable for online requests. Contact sales for help.";
    return;
  }

  const result = addBasketProduct(requestedProductId);
  if (result === "storage-unavailable") {
    location.href = "../checkout.html?" + new URLSearchParams({item: requestedProductId});
    return;
  }
  requestStatus.textContent = result === "full"
    ? "The maximum quantity for this product is already in your request."
    : product.name + " added to your request.";
  reviewRequest.hidden = false;
});
