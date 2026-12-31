"use strict";

const requestButton = document.querySelector("[data-add-request]");
const requestStatus = document.querySelector("#requestStatus");
const reviewRequest = document.querySelector("#reviewRequest");
const requestedProductId = requestButton.dataset.addRequest;

function syncRequestAction() {
  const product = products.find(item => item.id === requestedProductId);
  requestButton.hidden = !product;
  requestButton.disabled = product?.stock === false || product?.quantity===0;
  requestButton.lastElementChild.textContent = requestButton.disabled ? "Out of stock" : "Add Request";
  return product;
}

const summary=document.createElement('section');
summary.setAttribute('aria-live','polite');
summary.textContent='Checking current price and availability…';
requestButton.closest('.actions').before(summary);
dek450CatalogReady.then(loaded=>{
 const p=syncRequestAction();
 if(!p||!loaded){summary.textContent='Contact sales to confirm current price and stock.';return}
 const line=(key,value)=>{
   const row=document.createElement('p'), title=document.createElement('strong');
   title.textContent=key+'  ';row.append(title,document.createTextNode(value));summary.append(row);
 };
 summary.replaceChildren();
 line('Price',Number.isFinite(p.price)&&p.price>0?new Intl.NumberFormat('en-GH',{style:'currency',currency:'GHS'}).format(p.price):'Request a quote');
 line('Availability',requestButton.disabled?'Out of stock':Number.isInteger(p.quantity)&&p.quantity>0?p.quantity+' in stock':p.stock===true?'In stock':'Confirm with sales');
 if(p.unit&&!Number.isFinite(Number(p.unit)))line('Unit',p.unit);
 for(const key of ['brand','model'])if(p[key]&&!/to confirm|unknown|^n\/a$/i.test(p[key]))line(key==='brand'?'Brand':'Model',p[key]);
 if(p.specification&&!summary.parentElement.innerText.includes(p.specification))line('Current specifications',p.specification);
 if(p.warranty||/equipment|monitor|chair|microscop/i.test(p.name+' '+p.category))line('Warranty and service',p.warranty||'Ask sales to include coverage, exclusions, installation costs and service arrangements in your written quote.');
});

requestButton.addEventListener("click", async () => {
  if (requestButton.getAttribute("aria-busy") === "true") return;
  requestButton.setAttribute("aria-busy", "true");
  requestStatus.textContent = "Adding this product to your request.";
  await dek450CatalogReady;

  const product = syncRequestAction();
  requestButton.removeAttribute("aria-busy");
  if (!product || product.stock === false || product.quantity===0) {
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
