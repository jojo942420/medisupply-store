(()=>{
'use strict';
const api='https://br-wild-truth-bd6upfbt-shophistory.compute.c-8.us-east-2.aws.neon.tech', pk=location.hostname==='pkgreene.com', keyName='privateOrders.v1';
const trigger=document.querySelector('[data-customer]');
if(!trigger)return;
const panel=document.createElement('dialog');
panel.id='customerPanel';
panel.setAttribute('aria-labelledby','customerTitle');
panel.innerHTML=`<style>
#customerPanel{position:fixed;inset:0;margin:auto;width:min(94vw,460px);padding:24px;max-height:90dvh;overflow:auto;border:none;border-radius:18px;background:#fff;color:#113d36;font:16px/1.5 system-ui;box-sizing:border-box}
#customerPanel::backdrop{background:#002b2aab}
#customerPanel h2{margin:12px 0;font-size:26px;color:inherit}
#customerPanel small,#customerPanel p{display:block;color:#38524c;font-size:14px;margin:10px 0}
#customerPanel button,#customerPanel input{font:inherit;min-height:44px;border:1px solid #a5bab3;padding:9px 12px;border-radius:10px;background:white;color:inherit;margin:4px 0}
#customerPanel input{width:100%;box-sizing:border-box}
#customerPanel button{cursor:pointer;font-weight:600;font-size:14px}
#customerPanel button[type=submit]{background:#125648;color:white;width:100%}
#customerPanel label{display:block;margin:12px 0}
#customerPanel button:disabled{opacity:.6}
#customerPanel [hidden]{display:none!important}
#customerPanel a{display:block;color:#075348;padding:12px 0;text-decoration:underline;overflow-wrap:anywhere;border-bottom:1px solid #dbe4df}
#customerPanel [role=status]{color:#963a21}
#customerPanel :focus-visible{outline:3px solid #197952;outline-offset:2px}
</style>
<button id="closeAccount" style="float:right">Close</button>
<small>${pk?'PK Green':'Dek450 Pharmacy'}</small>
<h2 id="customerTitle">Customer account</h2>
<form method="post"><label>Email address<input type="email" name="email" required maxlength="254" autocomplete="username"></label>
<label>Password<input name="password" type="password" required minlength="15" maxlength="128" autocomplete="current-password"></label>
<label hidden id="repeatField">Repeat password<input type="password" name="again" autocomplete="new-password"></label>
<p id="joinNote" hidden>Choose 15–128 characters and save your password. There is no password reset. Email is a sign-in name only. No previous purchases are linked.</p>
<p>Optional. Signing in saves encrypted links for new online orders at this store. Anyone with your password can open them. The session lasts one hour in this tab. For a shared device, use guest checkout.</p>
<button type="submit">Sign in</button><button type="button" id="switchAccount">Create account</button></form>
<section hidden><p>New orders placed while signed in appear here. Guest orders and WhatsApp conversations are separate.</p>
<div id="historyList"></div><button id="older">Older</button> <button id="newer">Newer</button>
<hr><button id="signOut">Sign out</button> <button id="eraseAccount">Delete account</button></section>
<p role="status"></p>`;
document.body.append(panel);
const $=q=>panel.querySelector(q), form=$('form'),message=$('[role=status]'),section=$('section'),submit=$('[type=submit]'),enc=new TextEncoder();
const encode=data=>btoa(String.fromCharCode(...new Uint8Array(data))),decode=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0));
let join=false,offset=0,seq=0;
function session(){
 try{const v=JSON.parse(sessionStorage.getItem(keyName));if(v?.expiry>Date.now())return v;sessionStorage.removeItem(keyName)}catch{}
 return null
}
function clear(){
 try{sessionStorage.removeItem(keyName)}catch{}
 seq++;$('#historyList').replaceChildren();form.reset();section.hidden=true;form.hidden=false;trigger.textContent='My account';
}
async function post(path,data={},s=null){
 const response=await fetch(api+'/'+path,{method:'POST',headers:{'content-type':'application/json',...(s?{Authorization:'Bearer '+s.token}:{})},body:JSON.stringify(data),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(16000)});
 if(!response.ok){
 if(s&&response.status===401&&session()?.token===s.token)clear();
 throw Error(response.status===429?'Too many attempts. Try again in 15 minutes.':response.status===401?s?'Session expired. Please sign in.':'Unable to sign in or register. Check your details or try signing in.':'Service unavailable. Please retry.');
 }
 return response.json()
}
const importKey=s=>crypto.subtle.importKey('raw',decode(s.key),'AES-GCM',false,['encrypt','decrypt']);
function urlFor(value){
 if(typeof value!=='string')return null;
 if(pk)return /^https:\/\/br-wild-truth-bd6upfbt-dek450store\.compute\.c-8\.us-east-2\.aws\.neon\.tech\/invoice\/[a-f0-9]{48}$/.test(value)?value:null;
 return /^[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(value)?'/shop/?history=1#order='+value:null
}
window.saveCustomerOrder=async(value,reference)=>{
 const s=session();if(!s)return;
 try{
 if(!urlFor(value))throw Error();
 const iv=crypto.getRandomValues(new Uint8Array(12)),data=enc.encode(JSON.stringify([value,String(reference).slice(0,60)]));
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},await importKey(s),data);
 await post('save',{record:encode([...iv,...new Uint8Array(ciphertext)])},s);
 }catch{const note=document.createElement('p');note.textContent='Your order was received, but account history could not be updated. Keep your private receipt or tracking link.';note.setAttribute('role','alert');(document.querySelector('dialog[open]')||document.getElementById('orderSent')||document.body).prepend(note)}
};
async function show(){
 const s=session(),id=++seq;
 form.hidden=!!s;section.hidden=!s;$('#customerTitle').textContent=s?'Order history':join?'Create account':'Customer sign-in';
 $('#historyList').replaceChildren();message.textContent='';
 if(!s){trigger.textContent='My account';return}
 trigger.textContent='My orders';message.textContent='Loading orders…';
 $('#older').hidden=$('#newer').hidden=true;
 try{
 const {entries}=await post('history',{offset},s),key=await importKey(s);
 const list=document.createDocumentFragment();
 for(const entry of entries.slice(0,20)){
 try{
 const bytes=decode(entry.envelope);
 const [value,ref]=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))));
 const href=urlFor(value);if(!href)throw Error();
 const a=document.createElement('a');a.href=href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=new Date(entry.saved).toLocaleDateString('en-GB')+' · '+(pk?'View invoice':'Track order')+' · '+ref.slice(0,8);list.append(a);
 }catch{list.append('One receipt could not be opened.')}
 }
 if(id!==seq||s.token!==session()?.token)return;
 $('#historyList').append(list);message.textContent=entries.length?'':'No saved orders yet.';
 $('#older').hidden=entries.length<=20;$('#newer').hidden=!offset;
 }catch(e){message.textContent=e.message}
}
trigger.onclick=e=>{e.preventDefault();offset=0;panel.showModal();show()};
$('#closeAccount').onclick=()=>panel.close();
panel.onclose=()=>{seq++;form.reset();$('#historyList').replaceChildren()};
$('#switchAccount').onclick=()=>{
 join=!join;$('#repeatField').hidden=$('#joinNote').hidden=!join;form.elements.again.disabled=!join;form.elements.again.required=join;
 form.elements.password.autocomplete=join?'new-password':'current-password';
 submit.textContent=join?'Create account':'Sign in';$('#switchAccount').textContent=join?'Already registered? Sign in':'Create account';form.reset();show()
};
form.onsubmit=async e=>{
 e.preventDefault();if(submit.disabled)return;
 const email=form.elements.email.value,password=form.elements.password.value;
 if(join&&password!==form.elements.again.value){message.textContent='Passwords do not match.';return}
 submit.disabled=$('#switchAccount').disabled=true;message.textContent='Please wait…';
 try{
 sessionStorage.setItem(keyName+'.test','1');sessionStorage.removeItem(keyName+'.test');
 const {token,salt}=await post(join?'join':'login',{email,password});
 const base=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
 const key=encode(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:enc.encode(location.origin+salt)},base,256));
 if(!panel.open){await post('logout',{},{token});return}
 sessionStorage.setItem(keyName,JSON.stringify({token,key,expiry:Date.now()+3540000}));form.reset();offset=0;await show()
 }catch(e){message.textContent=e.message}finally{submit.disabled=$('#switchAccount').disabled=false}
};
$('#older').onclick=()=>{offset+=20;show()};$('#newer').onclick=()=>{offset=Math.max(0,offset-20);show()};
$('#signOut').onclick=()=>{const s=session();clear();panel.close();if(s)post('logout',{},s).catch(()=>{})};
$('#eraseAccount').onclick=async()=>{
 const s=session();if(!s||!confirm('Delete this account and all saved links? This is permanent. Store transaction records remain.'))return;
 try{await post('delete',{},s);clear();panel.close()}catch(e){message.textContent=e.message}
};
if(session())trigger.textContent='My orders';
setInterval(()=>{if(!session()&&!section.hidden){clear();panel.close()}},30000);
})();
