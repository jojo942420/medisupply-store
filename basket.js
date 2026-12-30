"use strict";

const basketKey = "dek450-basket-v1";

function getBasket() {
  try {
    const saved = JSON.parse(localStorage.getItem(basketKey) || "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter(line =>
      line && products.some(product => product.id === line.id && product.stock !== false) &&
      Number.isInteger(line.quantity) && line.quantity > 0 && line.quantity <= 999
    );
  } catch {
    return [];
  }
}

function saveBasket(basket) {
  try {
    localStorage.setItem(basketKey, JSON.stringify(basket));
    return true;
  } catch {
    return false;
  }
}

function addBasketProduct(id) {
  const basket = getBasket();
  const line = basket.find(entry => entry.id === id);
  if (line?.quantity >= 999) return "full";
  if (line) line.quantity++;
  else basket.push({id, quantity: 1});
  if (!saveBasket(basket)) return "storage-unavailable";
  queueMicrotask(openRequestCheckout);
  return "added";
}

const requestCheckoutURL = new URL("checkout.html", document.currentScript.src);
function openRequestCheckout() {
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) {
    location.assign(requestCheckoutURL);
    return;
  }
  if (document.getElementById("requestCheckout")) return;
  const panel = document.createElement("dialog");
  panel.id = "requestCheckout";
  panel.setAttribute("aria-label", "Checkout");
  panel.innerHTML = `<style>
    #requestCheckout{width:min(1060px,96vw);max-width:none;height:92vh;height:92dvh;max-height:none;padding:0;border:0;border-radius:18px;overflow:hidden;background:white;margin:auto}
    #requestCheckout[open]{display:flex;flex-direction:column}
    #requestCheckout::backdrop{background:#002b2ac2}
    #requestCheckout div{background:#003e3e;display:flex;align-items:center;justify-content:space-between;padding:8px 14px;gap:8px}
    #requestCheckout button,#requestCheckout a{font:600 14px system-ui;color:white;min-height:44px;display:flex;align-items:center}
    #requestCheckout button{cursor:pointer;background:#c1f45a;color:#003e3e;padding:0 14px;border:0;border-radius:24px}
    #requestCheckout iframe{width:100%;flex:1;border:0;min-height:0}
  </style><div><button type="button" autofocus>Continue shopping</button><a>Full checkout ↗</a></div><iframe title="Checkout"></iframe>`;
  const frame = panel.querySelector("iframe");
  panel.querySelector("a").href = requestCheckoutURL;
  panel.querySelector("button").onclick = () => panel.close();
  frame.onload = () => {
    const doc = frame.contentDocument;
    if (!doc) return;
    doc.querySelectorAll('a[href^="index.html"]').forEach(link => {
      if (link.hash === "#pickup") link.target = "_blank";
      else link.onclick = e => { e.preventDefault(); panel.close(); };
    });
  };
  frame.src = requestCheckoutURL;
  const root = document.documentElement;
  const overflow = root.style.overflow;
  panel.onclose = () => {
    root.style.overflow = overflow;
    panel.remove();
    if (typeof updateBasketCount === "function") updateBasketCount();
  };
  document.body.append(panel);
  panel.showModal();
  root.style.overflow = "hidden";
}
