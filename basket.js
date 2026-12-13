"use strict";

const basketKey = "dek450-basket-v1";
const basketLimit = 999;
const currency = new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS" });
const addFeedback = new WeakMap();

function showBasketSuccess(button) {
  const previous = addFeedback.get(button) || {
    label: button.textContent,
    name: button.getAttribute("aria-label")
  };
  clearTimeout(previous.timer);
  button.textContent = "Added to basket";
  if (previous.name) button.setAttribute("aria-label", previous.name.replace("Add to basket", "Added to basket"));
  button.dataset.feedback = "success";
  previous.timer = setTimeout(() => {
    button.textContent = previous.label;
    if (previous.name) button.setAttribute("aria-label", previous.name);
    delete button.dataset.feedback;
    addFeedback.delete(button);
  }, 1500);
  addFeedback.set(button, previous);
}

function hasPrice(product) {
  return Number.isFinite(product.price) && product.price >= 0;
}

function productPrice(product) {
  return hasPrice(product) ? currency.format(product.price) : "Price on request";
}

function basketQuantity(basket = getBasket()) {
  return basket.reduce((count, item) => count + item.quantity, 0);
}

function getBasket() {
  try {
    const saved = JSON.parse(localStorage.getItem(basketKey) || "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter(line =>
      line && products.some(product => product.id === line.id && product.stock !== false) &&
      Number.isInteger(line.quantity) && line.quantity > 0 && line.quantity <= basketLimit
    );
  } catch {
    return [];
  }
}

function addBasketItem(product, quantity = 1) {
  if (!product || product.stock === false) return "unavailable";
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > basketLimit) return "limit";
  const basket = getBasket();
  const line = basket.find(item => item.id === product.id);
  if ((line?.quantity || 0) + quantity > basketLimit) return "limit";
  if (line) line.quantity += quantity;
  else basket.push({id: product.id, quantity});
  return saveBasket(basket) ? "added" : "storage";
}

function basketSubtotalText(basket, productIndex) {
  if (!basket.length) return "";
  const prices = basket.map(item => {
    const product = productIndex.get(item.id);
    return hasPrice(product) ? Math.round(product.price * 100) * item.quantity : null;
  });
  if (prices.some(price => price === null)) return "Sales will confirm your total.";
  const subtotal = prices.reduce((sum, price) => sum + price, 0);
  return "Items subtotal: " + currency.format(subtotal / 100);
}

function saveBasket(basket) {
  try {
    localStorage.setItem(basketKey, JSON.stringify(basket));
    return true;
  } catch {
    return false;
  }
}
