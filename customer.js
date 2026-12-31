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
#customerPanel{--brand:${pk?'#102e4a':'#004728'};--link:${pk?'#006960':'#984008'};inset:0 0 0 auto;margin:0;width:min(100%,480px);max-width:100%;height:100dvh;max-height:100%;border-radius:0;padding:20px clamp(20px,4vw,40px) max(22px,env(safe-area-inset-bottom));color:#14212a;overscroll-behavior:contain;box-shadow:-12px 0 50px #001c3024}
#customerPanel[open]{display:flex;flex-direction:column}
#customerPanel>*{flex-shrink:0}
#customerPanel::backdrop{background:#10232955;backdrop-filter:blur(3px)}
body:has(#customerPanel[open]){overflow:hidden}
#customerPanel #closeAccount{border:0;margin:0 12px 0 -10px;padding:10px;display:inline-grid;place-items:center;vertical-align:middle}
#customerPanel .accountBar{display:flex;align-items:center;color:var(--brand);font-weight:700;border-bottom:1px solid #e4e9e8;padding-bottom:12px}
#customerPanel h2{font:700 clamp(26px,4vw,32px)/1.15 system-ui;letter-spacing:-.04em;margin:32px 0 12px}
#customerPanel form[method=post]{display:flex;flex-direction:column;flex:1 0 auto}
#customerPanel label{font:600 14px/1.5 system-ui;margin:10px 0}
#customerPanel input{font:400 16px/1.5 system-ui;border-color:#879693;border-radius:7px;min-height:48px;margin:6px 0 0}
#customerPanel button[type=submit]{background:var(--brand);border:0;min-height:50px;border-radius:8px;margin-top:auto;font-size:16px}
#customerPanel #switchAccount,#customerPanel #resetStart{color:var(--link);border:0}
#customerPanel #resetStart{align-self:flex-end;padding:0;margin:0}
#customerPanel button:hover{filter:brightness(.94)}
#customerPanel :focus-visible{outline-color:var(--link)}
#customerPanel p:empty{display:none}
#customerPanel form[method=post]>p:last-of-type{margin-bottom:24px}
@media(prefers-reduced-motion:no-preference){
#customerPanel[open]{animation:accountSlide .24s ease-out}
@keyframes accountSlide{from{transform:translateX(100%)}to{transform:translateX(0)}}}
</style>
<div class="accountBar"><button id="closeAccount" aria-label="Back to shop"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 12H4m7-7-7 7 7 7"/></svg></button>${pk?'PK Green Supply Venture':'DEK450 Pharmacy'}</div>
<h2 id="customerTitle">Customer account</h2>
<form method="post"><label>Email address<input type="email" name="email" required maxlength="254" autocomplete="username"></label>
<label>Password<input name="password" type="password" required minlength="6" maxlength="128" autocomplete="current-password"></label>
<label hidden id="repeatField">Confirm password<input type="password" name="again" minlength="6" maxlength="15" autocomplete="new-password"></label>
<div id="signupMail" hidden><p>Verify your email for ${pk?'quote updates':'order confirmations'}.</p><button type="button" data-send>Send email code</button><label>8-digit email code<input inputmode="numeric" autocomplete="one-time-code" name="otp" maxlength="8" pattern="[0-9]{8}" disabled></label><small role="status"></small></div><p id="joinNote" hidden>After signing in, save a recovery code. You’ll need it to reset your password. Only new activity will appear here.</p>
<p>Sign in to save new ${pk?'quote requests and invoices':'orders for tracking'}. You can also continue as a guest.<details><summary>Using a shared device?</summary>Use guest access. Your session lasts one hour in this tab. Keep your password private.</details></p>
<button type="button" id="resetStart">Forgot password?</button><button type="submit">Sign in</button><button type="button" id="switchAccount">Create account</button></form>
<form method="post" id="recovery" hidden>
<p>Enter your saved recovery code. If you verified your email, we’ll also send a code there. Without your recovery code, we cannot restore your history.</p>
<label>Email address<input type="email" name="email" autocomplete="username" maxlength="254" required></label>
<label>Recovery code<input type="password" name="code" autocomplete="off" required maxlength="48"></label>
<label>New password (6–15 characters)<input name="password" type="password" autocomplete="new-password" required minlength="6" maxlength="15"></label>
<label>Repeat new password<input name="again" type="password" autocomplete="new-password" required minlength="6" maxlength="15"></label>
<div id="resetMail" hidden><p>Confirm your password reset by email.</p><button type="button" data-send>Send email code</button><label>8-digit email code<input inputmode="numeric" autocomplete="one-time-code" name="otp" maxlength="8" pattern="[0-9]{8}" disabled></label><small role="status"></small></div><button type="submit">Reset password</button><button id="resetCancel" type="button">Back to sign in</button></form>
<section hidden><p>New orders placed while signed in appear here. Guest orders and WhatsApp conversations are separate.</p>
<form id="legacyMail" hidden><div id="legacyBox" hidden><p>Verify your email for order confirmations.</p><button type="button" data-send>Send email code</button><label>8-digit email code<input inputmode="numeric" autocomplete="one-time-code" name="otp" maxlength="8" pattern="[0-9]{8}" disabled></label><small role="status"></small></div><button>Verify email</button></form><div id="historyList"></div><button id="older">Older</button> <button id="newer">Newer</button>
<hr><button id="backup">Create recovery code</button>
<p>Save the code in a password manager. It appears once and lets you reset your password and unlock orders. Never share it.</p>
<code id="backupCode" style="overflow-wrap:anywhere;user-select:all"></code>
<hr><button id="signOut">Sign out</button> <button id="eraseAccount">Delete account</button></section>
<p role="status"></p>`;
document.body.append(panel);
const $=q=>panel.querySelector(q), form=$('form'),message=$('p[role=status]'),section=$('section'),submit=$('[type=submit]'),enc=new TextEncoder();
const encode=data=>btoa(String.fromCharCode(...new Uint8Array(data))),decode=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0));
function toggleCode(box,visible){
 box.hidden=!visible;const input=box.querySelector('input');input.disabled=!visible;input.required=visible;
 input.value='';box.querySelector('small').textContent=''
}
panel.querySelectorAll('[data-send]').forEach(btn=>btn.onclick=async()=>{
 const f=btn.form,field=f.elements.email,email=field?field.value:session()?.email;
 if(field&&!field.reportValidity())return;
 const status=btn.parentElement.querySelector('small');
 btn.disabled=true;status.textContent='Sending…';
 try{
 await post('code',{email,purpose:f.id==='recovery'?'reset':'verify'});
 status.textContent='Check your inbox. The code expires in 10 minutes.';
 btn.textContent='Resend code';btn.parentElement.querySelector('input').focus();
 setTimeout(()=>btn.disabled=false,60000)
 }catch(e){status.textContent=e.message;btn.disabled=false}
});
$('#legacyMail').onsubmit=async e=>{
 e.preventDefault();const s=session();if(!s)return;
 try{await post('verify',{email:s.email,otp:e.target.elements.otp.value},s);await show();message.textContent='Email verified.'}
 catch(err){message.textContent=err.message}
};
let join=false,offset=0,seq=0;
function session(){
 try{const v=JSON.parse(sessionStorage.getItem(keyName));if(v?.expiry>Date.now())return v;sessionStorage.removeItem(keyName)}catch{}
 return null
}
function clear(){
 try{sessionStorage.removeItem(keyName)}catch{}
 $('#backupCode').textContent='';seq++;$('#historyList').replaceChildren();form.reset();section.hidden=true;form.hidden=false;trigger.textContent='My account';
}
async function post(path,data={},s=null){
 const response=await fetch(api+'/'+path,{method:'POST',headers:{'content-type':'application/json',...(s?{Authorization:'Bearer '+s.token}:{})},body:JSON.stringify(data),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(16000)});
 if(!response.ok){
 if(s&&response.status===401&&session()?.token===s.token)clear();
 throw Error(response.status===422?'Email code invalid or expired. Request a new code.':response.status===429?'Too many attempts. Try again in 15 minutes.':response.status===401?s?'Session expired. Please sign in.':'Unable to sign in or register. Check your details or try signing in.':'Service unavailable. Please retry.');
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
 await post('save',{email:s.email,order:value,record:encode([...iv,...new Uint8Array(ciphertext)])},s);
 }catch{const note=document.createElement('p');note.textContent='Your order was received, but account history could not be updated. Keep your private receipt or tracking link.';note.setAttribute('role','alert');(document.querySelector('dialog[open]')||document.getElementById('orderSent')||document.body).prepend(note)}
};
async function show(){
 const s=session(),id=++seq;
 form.hidden=!!s;section.hidden=!s;$('#customerTitle').textContent=s?(pk?'Quotes and invoices':'Order history'):join?'Create account':'Sign in to your account';
 $('#historyList').replaceChildren();message.textContent='';
 if(!s){trigger.textContent='My account';return}
 trigger.textContent='My orders';message.textContent='Loading orders…';
 $('#older').hidden=$('#newer').hidden=true;
 try{
 const {entries,verified}=await post('history',{offset},s),key=await importKey(s);
 $('#legacyMail').hidden=verified||!s.email;toggleCode($('#legacyBox'),!verified&&!!s.email);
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
 $('#historyList').append(list);message.textContent=entries.length?'':pk?'No saved requests yet.':'No saved orders yet.';
 $('#older').hidden=entries.length<=20;$('#newer').hidden=!offset;
 }catch(e){message.textContent=e.message}
}
trigger.onclick=e=>{e.preventDefault();offset=0;panel.showModal();panel.scrollTop=0;show()};
$('#closeAccount').onclick=()=>panel.close();
const hint=document.createElement('small');hint.hidden=true;hint.textContent='Use 6–15 characters. For better security, choose a unique password of 12–15 characters.';form.elements.password.before(hint);
for(const f of [form,$('#recovery')]){
 const toggle=document.createElement('button');toggle.type='button';toggle.textContent='Show passwords';
 const fields=[f.elements.password,f.elements.again];
 function visibility(on){for(const el of fields)el.type=on?'text':'password';toggle.textContent=on?'Hide passwords':'Show passwords';toggle.setAttribute('aria-pressed',String(on))}
 toggle.onclick=()=>visibility(fields[0].type==='password');
 toggle.style.cssText='border:none;padding:0;align-self:flex-start;color:var(--link);text-decoration:underline';
 f.elements.again.closest('label').after(toggle);f.addEventListener('reset',()=>visibility(false));
}
const feedback=document.createElement('details');
feedback.innerHTML='<summary style="cursor:pointer;padding:14px 0">Review a completed purchase</summary><p>Send a rating out of five and your comments to staff on WhatsApp. Staff must confirm the purchase and get your permission before publishing an anonymous review. Keep private links, codes and health information out of your message.</p>';
const contact=document.createElement('a');contact.target='_blank';contact.rel='noopener noreferrer';contact.textContent='Share feedback with staff';
contact.href='https://wa.me/233533805134?text='+encodeURIComponent('I would like to review a completed purchase at '+(pk?'PK Green Supply Venture':'DEK450 Pharmacy')+'. Please verify my purchase privately before requesting permission to publish.');
feedback.append(contact);$('#historyList').after(feedback);
const footer=document.querySelector('footer.simple-footer,footer.site-footer');
if(footer){
 const reviews=document.createElement('section');
 reviews.style.cssText='max-width:1150px;margin:24px auto;padding:20px;color:#163835;background:#f5f8f7;border-radius:12px';
 const invite=feedback.cloneNode(true);
 invite.querySelector('summary').textContent='Review your purchase';
 reviews.append(invite);footer.before(reviews);
 fetch('/approved-reviews.json',{credentials:'omit'}).then(r=>r.ok?r.json():[]).then(rows=>{
   const approved=rows.filter(r=>r?.purchaseVerified===true&&r.publicationConsent===true&&Number.isInteger(r.rating)&&r.rating>=1&&r.rating<=5&&typeof r.comment==='string'&&r.comment.trim());
   if(!approved.length)return;
   const title=document.createElement('h2');title.textContent='Verified customer reviews';reviews.prepend(title);
   for(const r of approved.slice(0,6)){
     const quote=document.createElement('blockquote');quote.textContent=r.rating+'/5 · '+r.comment;invite.before(quote);
   }
 }).catch(()=>{});
}
panel.onclose=()=>{seq++;form.reset();$('#historyList').replaceChildren()};
$('#switchAccount').onclick=()=>{
 join=!join;hint.hidden=!join;toggleCode($('#signupMail'),join);$('#resetStart').hidden=join;$('#repeatField').hidden=$('#joinNote').hidden=!join;form.elements.again.disabled=!join;form.elements.again.required=join;
 form.elements.password.autocomplete=join?'new-password':'current-password';
 form.elements.password.maxLength=join?15:128;
 submit.textContent=join?'Create account':'Sign in';$('#switchAccount').textContent=join?'Already registered? Sign in':'Create account';const address=form.elements.email.value;form.reset();form.elements.email.value=address;show();panel.scrollTop=0;form.elements.email.focus({preventScroll:true})
};
const randomHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('');
async function proof(code){
 const data=await crypto.subtle.digest('SHA-256',enc.encode(location.origin+'|recovery|'+code));
 return Array.from(new Uint8Array(data),v=>v.toString(16).padStart(2,'0')).join('')
}
async function passwordKey(password,salt){
 const base=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
 return encode(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:enc.encode(location.origin+salt)},base,256));
}
async function wrap(master,key){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},await importKey({key}),decode(master));
 return encode([...iv,...new Uint8Array(bytes)])
}
async function unwrap(data,key){
 const bytes=decode(data);
 return encode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},await importKey({key}),bytes.slice(12)))
}
const recovery=$('#recovery'),backup=$('#backupCode');
function cancelRecovery(){toggleCode($('#resetMail'),false);recovery.reset();recovery.hidden=true;backup.textContent='';form.hidden=!!session();message.textContent=''}
panel.addEventListener('close',cancelRecovery);
$('#resetStart').onclick=()=>{form.hidden=true;recovery.hidden=false;$('#customerTitle').textContent='Reset password';message.textContent='';recovery.elements.email.focus()};
$('#resetCancel').onclick=()=>{cancelRecovery();show()};
$('#backup').onclick=async()=>{
 const s=session();if(!s)return;
 if(!confirm('Create a single-use recovery code? Any previous recovery code will stop working.'))return;
 const code=encode(crypto.getRandomValues(new Uint8Array(32)));
 $('#backup').disabled=true;
 try{
 await post('backup',{proof:await proof(code),backup:await wrap(s.key,code)},s);
 if(panel.open&&session()?.token===s.token)backup.textContent=code;
 }catch{message.textContent='Could not confirm recovery setup. Try again.'}
 finally{$('#backup').disabled=false}
};
recovery.onsubmit=async e=>{
 e.preventDefault();
 const fields=recovery.elements,email=fields.email.value,password=fields.password.value,code=fields.code.value.trim();
 if(password!==fields.again.value){message.textContent='Passwords do not match.';return}
 const btn=recovery.querySelector('button[type=submit]');btn.disabled=true;
 try{
 const auth={email,proof:await proof(code)};
 const response=await post('recover',auth);
 if(response.verified&&$('#resetMail').hidden){
 toggleCode($('#resetMail'),true);message.textContent='Enter the emailed code, then select Reset password again.';await $('#resetMail').querySelector('button').onclick();return
 }
 const master=await unwrap(response.backup,code),salt=randomHex(24);
 await post('reset',{...auth,otp:fields.otp.value,password,salt,wrapped:await wrap(master,await passwordKey(password,salt))});
 cancelRecovery();$('#customerTitle').textContent='Sign in to your account';message.textContent='Password changed. Sign in and create a fresh recovery code.';
 }catch{message.textContent='Reset not confirmed. Check your email address and unused recovery code, or try again later.'}
 finally{btn.disabled=false}
};
form.onsubmit=async e=>{
 e.preventDefault();if(submit.disabled)return;
 const email=form.elements.email.value,password=form.elements.password.value;
 if(join&&password!==form.elements.again.value){message.textContent='Passwords do not match.';return}
 submit.disabled=$('#switchAccount').disabled=true;message.textContent='Please wait…';
 try{
 sessionStorage.setItem(keyName+'.test','1');sessionStorage.removeItem(keyName+'.test');
 const {token,salt,wrapped}=await post(join?'join':'login',{email,password,otp:form.elements.otp.value});
 const root=await passwordKey(password,salt);
 const key=wrapped?await unwrap(wrapped,root):root;
 if(!panel.open){await post('logout',{},{token});return}
 sessionStorage.setItem(keyName,JSON.stringify({token,key,email,expiry:Date.now()+3540000}));form.reset();offset=0;await show()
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
