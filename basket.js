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
function openRequestCheckout(){
  const panel=document.createElement('aside');
  if(!panel.showPopover){location.assign(requestCheckoutURL);return}
  document.getElementById('requestCheckout')?.remove();
  panel.id='requestCheckout';
  panel.setAttribute('popover','auto');
  panel.setAttribute('aria-label','Request basket');
  panel.innerHTML=`<style>
  #requestCheckout{position:fixed;inset:12px 12px auto auto;margin:0;padding:18px;border:1px solid #cdded9;border-radius:18px;width:min(390px,calc(100vw - 24px));box-sizing:border-box;max-height:85dvh;overflow:auto;box-shadow:0 12px 50px #00292530;color:#073835;background:white;font:500 15px/1.45 system-ui}
  #requestCheckout section{display:grid;grid-template-columns:54px 1fr;gap:12px;border-top:1px solid #dce9e4;padding:12px 0;overflow-wrap:anywhere}
  #requestCheckout img{width:54px;height:54px;object-fit:contain}
  #requestCheckout button,#requestCheckout a{color:#003e3e;background:#edf5f1;border:none;padding:0 10px;border-radius:10px;cursor:pointer;min-height:44px;min-width:44px;font:600 14px system-ui;text-align:center}
  #requestCheckout a{background:#c1f45a;text-decoration:none;display:grid;place-items:center;margin-top:8px}
  #requestCheckout footer{background:white;position:sticky;bottom:0;padding:4px 0}
  #requestCheckout output{padding:0 10px}
  #requestCheckout section button{margin:6px 4px 0 0}
  </style><strong>Request basket</strong><div></div><p role="status"></p><footer><button type="button" style="width:100%">Continue shopping</button><a>Review request →</a></footer>`;
  const link=panel.querySelector('a'),status=panel.querySelector('p'),list=panel.querySelector('div');
  link.href=requestCheckoutURL;
  panel.querySelector('button').onclick=()=>panel.hidePopover();
  panel.ontoggle=()=>{if(!panel.matches(':popover-open'))panel.remove()};
  const money=value=>'GH₵ '+value.toFixed(2);
  function draw(){
    let total=0,quotes=0;
    const lines=getBasket();
    list.replaceChildren();
    for(const line of lines){
      const product=products.find(p=>p.id===line.id),row=document.createElement('section');
      row.innerHTML='<img alt=""><div><strong></strong><br><span></span><br><button type="button">−</button><output></output><button type="button">+</button><button type="button">Remove</button></div>';
      const src=product.photos?.[0]?.src;
      if(src)row.querySelector('img').src=typeof productPhotoUrl==='function'?productPhotoUrl(src):new URL(src,requestCheckoutURL);
      row.querySelector('strong').textContent=product.name;
      row.querySelector('output').textContent=line.quantity;
      const priced=Number.isFinite(product.price);
      if(priced)total+=product.price*line.quantity;else quotes++;
      row.querySelector('span').textContent=priced?money(product.price*line.quantity):'Quote needed';
      row.querySelectorAll('button').forEach((btn,i)=>{
        btn.setAttribute('aria-label',['Decrease ','Increase ','Remove '][i]+product.name);
        btn.disabled=i===0&&line.quantity===1||i===1&&line.quantity>=999;
        btn.onclick=()=>{
          const current=getBasket(),entry=current.find(e=>e.id===line.id);
          if(!entry){draw();return}
          entry.quantity=i===2?0:Math.min(999,Math.max(1,entry.quantity+(i?1:-1)));
          if(!saveBasket(current.filter(e=>e.quantity))){status.textContent='Could not save this change.';return}
          if(typeof updateBasketCount==='function')updateBasketCount();
          const notice=document.getElementById('cartNotice');if(notice)notice.replaceChildren();
          const index=[...list.children].indexOf(row);
          draw();
          (list.children[index]?.querySelectorAll('button')[i]||panel.querySelector('footer button')).focus();
        };
      });
      list.append(row);
    }
    link.style.display=lines.length?'grid':'none';
    status.textContent=!lines.length?'Your basket is empty.':(quotes<lines.length?'Priced items: '+money(total)+'. ':'')+(quotes?'Sales will quote unpriced items. ':'')+'Delivery confirmed separately.';
  }
  document.body.append(panel);draw();panel.showPopover();
}
