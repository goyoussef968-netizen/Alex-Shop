// ================== إعدادات قاعدة البيانات ==================
const SUPABASE_URL='https://uwovnuhwayekvcwkulgx.supabase.co';
const SUPABASE_KEY='sb_publishable_OQlxqtmGtmhQOjRdjFmsNA_sHMpAMUy';
// رقم واتساب الدعم بالكود الدولي من غير + ومن غير أصفار الأول
const SUPPORT_WA='2034367722';
// ===== قياس التحويلات + إنستاباي (فاضية = مفيش تحميل خارجي ومفيش خيار إنستاباي) =====
// املأ اللي عندك بس: GA4 بصيغة G-XXXX، بكسل فيسبوك أرقام، توكن Cloudflare Web Analytics.
// ممنوع أي ID تجريبي/وهمي: الفاضي هنا مقصود لحد ما يوسف يبعت الحقيقي.
const ANALYTICS={ga4:'G-ZSZ7BPVGKK',metaPixel:'',cfToken:''};
// عنوان/رقم إنستاباي اللي العميل يحوّل عليه. فاضي = خيار إنستاباي مخفي من العميل.
const INSTAPAY_HANDLE='01202255463';
const INSTAPAY_LIVE=true; // يتقلب true بعد تركيب SQL في Supabase
// كارت الخدش بعد كل طلب: يتقلب true بعد تركيب supabase-scratch-card.sql في Supabase.
const SCRATCH_LIVE=true;
const PAY_METHODS=['كاش عند الاستلام','فودافون كاش'].concat(INSTAPAY_HANDLE&&INSTAPAY_LIVE?['إنستاباي']:[]);
window.dataLayer=window.dataLayer||[];
function trackEvent(name,params){
 try{
  const d=Object.assign({event:name},params||{});
  window.dataLayer.push(d);
  if(window.gtag)window.gtag('event',name,params||{});
  if(window.fbq){const m={view_item:'ViewContent',add_to_cart:'AddToCart',begin_checkout:'InitiateCheckout',purchase:'Purchase'}[name];
   if(m)window.fbq('track',m,{value:(params&&params.value)||undefined,currency:'EGP',content_ids:(params&&params.items||[]).map(i=>i.item_id),content_type:'product'});}
 }catch(e){}
}
function loadAnalytics(){
 try{
  const ga=String(ANALYTICS.ga4||'').trim(),px=String(ANALYTICS.metaPixel||'').trim(),cf=String(ANALYTICS.cfToken||'').trim();
  if(/^G-[A-Z0-9]{4,}$/i.test(ga)){
   const sc=document.createElement('script');sc.async=true;
   sc.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(ga);document.head.appendChild(sc);
   window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
   window.gtag('js',new Date());window.gtag('config',ga);
  }
  if(/^[0-9]{5,}$/.test(px)&&!window.fbq){
   window.fbq=function(){window.fbq.callMethod?window.fbq.callMethod.apply(window.fbq,arguments):window.fbq.queue.push(arguments)};
   window.fbq.queue=[];window.fbq.loaded=true;window.fbq.version='2.0';
   const sc=document.createElement('script');sc.async=true;sc.src='https://connect.facebook.net/en_US/fbevents.js';document.head.appendChild(sc);
   window.fbq('init',px);window.fbq('track','PageView');
  }
  if(/^[A-Za-z0-9_-]{10,}$/.test(cf)){
   const sc=document.createElement('script');sc.defer=true;
   sc.src='https://static.cloudflareinsights.com/beacon.min.js';
   sc.setAttribute('data-cf-beacon',JSON.stringify({token:cf}));document.head.appendChild(sc);
  }
 }catch(e){}
}
loadAnalytics();
function payToggle(){
 const v=(document.querySelector('input[name=pay]:checked')||{}).value;
 const b=document.getElementById('instapayBox');if(b)b.style.display=(v==='إنستاباي')?'block':'none';
}
// ============================================================
const K_CART='alexshop_cart_v1';
const K_DISC='alexshop_discount';
const K_ORDERS='alexshop_orders';
const K_THEME='alexshop_theme';
const K_AREA='alexshop_area';
const K_SCRATCH='alexshop_scratch_cards';
const DEFAULT_STORES=[]; // المتاجر بتتجاب من قاعدة البيانات بس — مفيش بيانات ثابتة
let STORES=DEFAULT_STORES;
let IMGMAP={};
let STORECAT={};
function setCat(sid,c){STORECAT[sid]=c;render()}
let STORESORT={};let STOREPRICE={};
const PRICE_BUCKETS=[['','كل الأسعار',0,1e9],['u50','تحت 50 ج',0,50],['50','50 – 100 ج',50,100],['100','100 – 200 ج',100,200],['o200','فوق 200 ج',200,1e9]];
function setPrice(sid,v){STOREPRICE[sid]=v;render()}
function priceOk(sid,p){const b=PRICE_BUCKETS.find(x=>x[0]===(STOREPRICE[sid]||''));if(!b||!b[0])return true;return p.price>=b[2]&&(b[3]>=1e9?true:p.price<b[3])}
function openProd(pid,ev){if(ev&&ev.target&&ev.target.closest&&ev.target.closest('button'))return;go('product',pid)}
function setSort(sid,v){STORESORT[sid]=v;render()}
function suggestFrom(){const t=SEARCHQ;go('suggest');setTimeout(()=>{const g=document.getElementById('gText');if(g)g.value=t},0)}
function shareStore(id){const s=getStores().find(x=>x.id===id);if(!s)return;const u=location.origin+'/#s='+encodeURIComponent(id);const t='أليكس شوب: '+s.name+' 🛒 اطلب توصيل لحد باب البيت\n'+u;if(navigator.share){navigator.share({title:'أليكس شوب',text:t}).catch(()=>{})}else window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank','noopener')}
function shareProd(pid){const p=findProd(pid);if(!p)return;const t='شوف '+p.name+' من '+p.storeName+' على أليكس شوب بـ '+fmtM(p.price)+' ج\n'+location.origin+'/#s='+encodeURIComponent(p.storeId)+'&p='+encodeURIComponent(p.id);window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank','noopener')}
function addRecent(sid){try{let r=JSON.parse(localStorage.getItem('alexshop_recent')||'[]');r=[sid].concat(r.filter(x=>x!==sid)).slice(0,5);localStorage.setItem('alexshop_recent',JSON.stringify(r))}catch(e){}}
function recentHtml(){try{const r=JSON.parse(localStorage.getItem('alexshop_recent')||'[]').map(id=>getStores().find(x=>x.id===id)).filter(Boolean);if(!r.length)return'';return '<h3 class="sech" style="margin:14px 0 8px;font-size:.95rem">'+svgIcon('clock')+' شفتهم قريب</h3><div class="rvrow">'+r.map(s=>`<div class="rv" data-c="go" data-a1="store" data-a2="${s.id}">${esc(s.name)}<small>${esc(s.cat)}</small></div>`).join('')+'</div>'}catch(e){return''}}
function haptic(n){try{navigator.vibrate&&navigator.vibrate(n||10)}catch(e){}}
function confetti(){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const cv=document.createElement('canvas');cv.id='cfx';document.body.appendChild(cv);const W=cv.width=innerWidth,H=cv.height=innerHeight,x=cv.getContext('2d');const cols=['#d4af37','#f0d675','#ffffff','#4ade80','#f4506e'];const P=Array.from({length:70},()=>({x:W/2+(Math.random()-.5)*80,y:H*.35,vx:(Math.random()-.5)*9,vy:-Math.random()*9-3,r:Math.random()*5+3,c:cols[Math.random()*5|0],a:Math.random()*6}));let f=0;(function t(){x.clearRect(0,0,W,H);P.forEach(p=>{p.vy+=.28;p.x+=p.vx;p.y+=p.vy;p.a+=.2;x.fillStyle=p.c;x.globalAlpha=Math.max(0,1-f/90);x.save();x.translate(p.x,p.y);x.rotate(p.a);x.fillRect(-p.r,-p.r/2,p.r*2,p.r);x.restore()});if(++f<90)requestAnimationFrame(t);else cv.remove()})()}
// تثبيت التطبيق
let _ip=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();_ip=e;try{if(localStorage.getItem('alexshop_inst'))return}catch(_){}setTimeout(()=>{const b=document.getElementById('instBar');if(b&&_ip){b.classList.add('on');syncChrome()}},6000)});
function instGo(){const b=document.getElementById('instBar');b.classList.remove('on');syncChrome();if(_ip){_ip.prompt();_ip.userChoice.finally(()=>{_ip=null})}try{localStorage.setItem('alexshop_inst','1')}catch(e){}}
function instX(){document.getElementById('instBar').classList.remove('on');syncChrome();try{localStorage.setItem('alexshop_inst','1')}catch(e){}}
window.addEventListener('appinstalled',()=>{try{localStorage.setItem('alexshop_inst','1')}catch(e){}});
if('serviceWorker' in navigator)window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})});
// ===== v18: مفضلة / اطلب تاني / مقترحات / حالة الطلب (كله من بيانات حقيقية على جهاز العميل وقاعدة البيانات) =====
const K_WISH='alexshop_wish';
function getWish(){try{const a=JSON.parse(localStorage.getItem(K_WISH));return Array.isArray(a)?a.filter(x=>typeof x==='string'):[]}catch(e){return[]}}
function setWish(a){try{localStorage.setItem(K_WISH,JSON.stringify(a.slice(0,200)))}catch(e){}}
function isWish(pid){return getWish().includes(pid)}
function toggleWish(pid,ev){
 if(ev)ev.stopPropagation();
 let a=getWish();const on=a.includes(pid);
 a=on?a.filter(x=>x!==pid):[pid,...a];setWish(a);
 const p=findProd(pid);
 toast(on?'اتشال من المفضلة':'♥ اتضاف للمفضلة: '+(p?p.name:''));
 if(state.view==='wish'){render();return}
 document.querySelectorAll('.heart[data-w="'+pid+'"]').forEach(b=>{b.classList.toggle('on',!on);b.innerHTML=on?svgIcon('heart'):svgIcon('heart','on');b.classList.remove('pop');void b.offsetWidth;if(!on)b.classList.add('pop')});
}
function recommend(n){
 const score={},prior={},wish=new Set(getWish()),inCart=new Set(getCart().map(i=>i.id));
 const add=(pid,w)=>{const p=findProd(pid);if(!p||!p.cat)return;const k=p.storeId+'|'+p.cat;score[k]=(score[k]||0)+w};
 wish.forEach(pid=>add(pid,2));
 getCart().forEach(i=>add(i.id,1));
 getOrders().forEach(o=>(o.lines||[]).forEach(l=>{add(l.id,Math.min(6,2*(l.qty||1)));prior[l.id]=1}));
 if(!Object.keys(score).length)return[];
 const out=[];
 for(const s of getStores())for(const p of s.products){
  const pid=s.id+'/'+p.id;if(inCart.has(pid))continue;
  let sc=score[s.id+'|'+p.cat]||0,why='من أقسام بتحبها';
  if(wish.has(pid)){sc+=50;why='♥ في مفضلتك'}
  if(prior[pid]){sc+=100;why='طلبته قبل كده'}
  if(sc>0)out.push({s,p,pid,sc,why});
 }
 out.sort((a,b)=>b.sc-a.sc);
 return out.slice(0,n);
}

// ===== v19: العروض + الأكثر مبيعاً + وصل حديثاً (بيانات حقيقية من قاعدة البيانات، والأقسام بتختفي لو مفيش بيانات) =====
let POP={products:[],stores:[]},NEXTEND=0,OFFSYNC=0;
function allProducts(){const o=[];for(const s of getStores())for(const p of s.products)o.push({s,p,pid:s.id+'/'+p.id});return o}
function applyOffers(list){
 for(const s of getStores())for(const p of s.products){if(p.base!==undefined){p.price=p.base;delete p.base}delete p.old;delete p.ends}
 NEXTEND=0;
 const now=Date.now();
 for(const o of (Array.isArray(list)?list:[])){
  const st=getStores().find(x=>x.id===o.store_id);const p=st&&st.products.find(x=>x.id===o.product_id);
  const end=new Date(o.ends_at).getTime();
  if(!p||!(end>now)||!(Number(o.offer_price)>0)||!(Number(o.offer_price)<p.price))continue;
  p.base=p.price;p.old=p.price;p.price=m2(o.offer_price);p.ends=end;
  if(!NEXTEND||end<NEXTEND)NEXTEND=end;
 }
}
async function fetchOffers(){
 try{const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/get_offers',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:'{}'});
  if(!r.ok)return null;return await r.json()}catch(e){return null}
}
async function refreshOffers(){
 const l=await fetchOffers();OFFSYNC=Date.now();
 if(l===null)return;
 const had=NEXTEND;applyOffers(l);
 if(state.view!=='checkout'&&state.view!=='confirm')render();
 if(had&&!NEXTEND)toast('انتهى عرض، الأسعار اتحدّثت');
}
async function loadPop(){
 try{const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/get_popularity',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:'{}'});
  if(!r.ok)return;const d=await r.json();
  if(d&&Array.isArray(d.products)){POP={products:d.products,stores:Array.isArray(d.stores)?d.stores:[]};if(state.view==='home')render()}}catch(e){}
}
function cdText(ms){
 if(ms<=0)return'خلص العرض';
 const d=Math.floor(ms/86400000);if(d>=2)return'⏳ ينتهي بعد '+d+' أيام';
 const h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),x=Math.floor(ms%60000/1000);
 return'⏳ '+String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(x).padStart(2,'0');
}
function tickOffers(){
 const now=Date.now();
 document.querySelectorAll('[data-end]').forEach(e=>{e.textContent=cdText(+e.dataset.end-now)});
 if(NEXTEND&&now>=NEXTEND&&now-OFFSYNC>3000)refreshOffers();
}
setInterval(tickOffers,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-OFFSYNC>120000)refreshOffers()});
function pct(p){return p.old?Math.round((1-p.price/p.old)*100):0}
function rcCard(s,p,pid,why){
 return `<div class="rc" data-rec="${pid}">
  ${IMGMAP[pid]?`<img class="rimg" src="${esc(IMGMAP[pid])}" alt="${esc(p.name)}" loading="lazy" data-c="imgFallback" data-a1="rimg">`:'<div class="rimg">'+svgIcon('bag')+'</div>'}
  <div class="rw">${why}</div><div class="rn">${esc(p.name)}</div>
  <div class="rp">${p.old?`<s class="oldp">${fmtM(p.old)}</s>`:''}${fmtM(p.price)} ج</div>
  ${p.ends?`<div class="rw cd" data-end="${p.ends}">${cdText(p.ends-Date.now())}</div>`:''}
  ${isExtStore(s)?extTagHtml(s):`<button class="addbtn" data-c="qAdd" data-a1="${pid}">ضيف</button>`}</div>`;
}
function strip(title,rows){return rows.length?`<div class="sec"><h2>${title}</h2></div><div class="hscroll">`+rows.map(r=>rcCard(r.s,r.p,r.pid,r.why)).join('')+`</div>`:''}
function offersHtml(){
 const rows=allProducts().filter(x=>x.p.ends).sort((a,b)=>a.p.ends-b.p.ends).slice(0,12).map(x=>({...x,why:svgIcon('fire')+' خصم <bdi dir="ltr">'+pct(x.p)+'%</bdi>'}));
 return strip(svgIcon('fire')+' عروض لفترة محدودة',rows);
}
function bestHtml(){
 const rows=[];
 for(const b of (POP.products||[])){
  const st=getStores().find(x=>x.name===b.store);const p=st&&st.products.find(x=>x.name===b.name);
  if(p)rows.push({s:st,p,pid:st.id+'/'+p.id,why:svgIcon('trophy')+' من الأكثر مبيعاً عندنا'});
 }
 return strip(svgIcon('trophy')+' الأكثر مبيعاً',rows.slice(0,8));
}
function newHtml(){
 const lim=Date.now()-14*86400000;
 const rows=allProducts().map(x=>({...x,t:Date.parse(x.p.added_at)})).filter(x=>x.t>lim&&x.t<=Date.now()+3600000).sort((a,b)=>b.t-a.t).slice(0,10).map(x=>({...x,why:svgIcon('sparkle')+' وصل حديثاً'}));
 return strip(svgIcon('sparkle')+' وصل حديثاً',rows);
}
function recsHtml(){
 let r=[];try{r=recommend(8)}catch(e){}
 return strip('مقترحة ليك',r.map(({s,p,pid,why})=>({s,p,pid,why})));
}
function reorder(i){
 const o=getOrders()[i];if(!o||!Array.isArray(o.lines)||!o.lines.length)return;
 const c=getCart();let added=0,skipped=0;
 for(const l of o.lines){
  const p=findProd(l.id);if(!p){skipped++;continue}
  const q=Math.min(50,Math.max(1,parseInt(l.qty)||1));
  const f=c.find(x=>x.id===l.id);
  if(f)f.qty=Math.min(50,f.qty+q);else c.push({id:l.id,qty:q});
  added++;
 }
 setCart(c);
 toast(added?('🔁 اتضاف '+added+' منتج للسلة'+(skipped?' — '+skipped+' مبقوش متاحين':'')):'المنتجات دي مبقتش متاحة');
 if(added)go('cart');
}
let STRIPC=null;
async function loadStrip(){
 const box0=document.getElementById('ostrip');if(!box0)return;
 let id;try{id=localStorage.getItem('alexshop_last_order')}catch(e){return}
 if(!id||!/^\d+$/.test(id))return;
 // حالة الطلب بقت بتتقرأ بالجلسة مش برقم الموبايل
 const tok=getToken();
 if(!tok){
  box0.innerHTML='<div class="ostrip" data-c="go" data-a1="profile"><div class="ot"><b>طلبك السابق</b><span>سجل دخولك عشان تتابع حالة طلبك</span></div></div>';
  return;
 }
 let o=(STRIPC&&STRIPC.id===id&&Date.now()-STRIPC.t<60000)?STRIPC.o:null;
 if(!o){
  try{
   const r=await fetch('/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(tok==='cookie'?{p_id:parseInt(id,10)}:{p_id:parseInt(id,10),p_token:tok})});
   if(!r.ok)return;o=await r.json();STRIPC={id,t:Date.now(),o};
  }catch(e){return}
 }
 const box=document.getElementById('ostrip');if(!box||!o)return;
 const STEPS=['جديد','مقبول','اتجهز','خرج للتوصيل','اتسلّم'];
 const age=Date.now()-new Date(o.created_at).getTime();
 const done=o.status==='اتسلّم',canc=o.status==='ملغي';
 if(((done||canc)&&age>43200000)||age>259200000)return;
 const idx=STEPS.indexOf(o.status);if(!canc&&idx<0)return;
 const msgs=['اتسجّل وبنراجعه','اتقبل وبنجهزه','اتجهز ومستني الكابتن','خرج للتوصيل، في الطريق ليك '+svgIcon('bike'),'اتسلّم، بالهنا والشفا '+svgIcon('sparkle')];
 box.innerHTML=canc?`<div class="ostrip" data-c="goHref" data-a1="track.html?o=${o.id}"><div class="ot"><b>طلبك AX-${o.id}</b><span>الطلب اتلغى</span></div></div>`
  :`<div class="ostrip" data-c="goHref" data-a1="track.html?o=${o.id}"><div class="ot"><b>طلبك AX-${o.id}</b><span>${msgs[idx]}</span></div><div class="obar">`+STEPS.map((x,k)=>(k?`<u class="${k<=idx?'d':''}"></u>`:'')+`<i class="${k<idx?'d':k===idx?'d c':''}">${k<idx?'✓':''}</i>`).join('')+`</div></div>`;
}

// ===== v17: توست، شريط سلة، بحث فوري، كارت منتج =====
let _tt;
function toast(m){const t=document.getElementById('toast');if(!t)return;t.textContent=m;t.classList.add('show');clearTimeout(_tt);_tt=setTimeout(()=>t.classList.remove('show'),1800)}
function bump(){haptic(10);const e=document.getElementById('cartCount');if(!e)return;e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump')}
// ===== خطوة 47: ردود التجهيز وموافقة العميل على البدائل =====
let ACTIONS=[],ACT_JSON='';
function actPending(a){return (a.items||[]).some(i=>i.answer==='pending')}
async function loadActions(){
 const tk=getToken(); if(!tk){ACTIONS=[];ACT_JSON='';paintNotif();return}
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/my_order_actions',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:tk})});
  const d=r.ok?await r.json().catch(()=>null):null;
  ACTIONS=(d&&d.ok&&Array.isArray(d.orders))?d.orders:[];
 }catch(e){ACTIONS=[]}
 paintNotif();
 const j=JSON.stringify(ACTIONS);
 if(j!==ACT_JSON){ACT_JSON=j;if(state&&state.view==='profile')render()}
}
function paintNotif(){
 const el=document.getElementById('notifBar'); if(!el)return;
 const need=ACTIONS.filter(a=>a.review_status==='awaiting'&&actPending(a));
 if(!need.length){el.style.display='none';el.innerHTML='';return}
 el.style.display='';
 el.innerHTML=svgIcon('bell')+' عندك '+need.length+' طلب فيه اقتراح استبدال محتاج ردك — دوس هنا';
}
async function answerSub(orderId,line,accept,btn){
 if(btn){btn.disabled=true;btn.textContent='لحظة...'}
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/customer_answer',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:getToken(),p_order_id:orderId,p_line:line,p_accept:!!accept})});
  const d=r.ok?await r.json().catch(()=>null):null;
  toast(d&&d.ok?(d.review_status==='approved'?'✓ تمام — هنبدأ نجهز طلبك':'تم الرد'):'حصلت مشكلة — جرّب تاني');
 }catch(e){toast('حصلت مشكلة — جرّب تاني')}
 await loadActions();
 if(state&&state.view==='profile')render();
}
async function answerSubNone(orderId,line,btn){
 if(btn){btn.disabled=true;btn.textContent='لحظة...'}
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/customer_answer_none',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:getToken(),p_order_id:orderId,p_line:line})});
  const d=r.ok?await r.json().catch(()=>null):null;
  toast(d&&d.ok?(d.review_status==='approved'?'✓ تمام — هنبدأ نجهز طلبك':'تم الرد'):'حصلت مشكلة — جرّب تاني');
 }catch(e){toast('حصلت مشكلة — جرّب تاني')}
 await loadActions();
 if(state&&state.view==='profile')render();
}
function actionsCard(){
 const list=ACTIONS.filter(a=>a.review_status==='awaiting'||a.review_status==='prep'||a.review_status==='ready');
 if(!list.length)return '';
 return list.map(a=>{
  const items=(a.items||[]).filter(i=>i.sub_name);
  if(a.review_status==='awaiting'){
   return `<div class="panel" style="margin-bottom:12px;border-color:rgba(212,175,55,.55)">
    <h2 style="margin-bottom:6px">${svgIcon('bell')} طلب AX-${a.order_id} — اقتراح استبدال</h2>
    <div class="meta" style="margin-bottom:8px">المتجر مش لاقي صنف من طلبك واقترح بديل. وافق عليه أو ارفضه.</div>
    ${items.map(i=>`<div class="notecard" style="margin-bottom:8px">
      <div style="font-size:.8rem;color:var(--muted)">الأصلي</div>
      <div style="font-weight:800;margin-bottom:6px">${esc(i.name)} × ${i.qty}</div>
      <div style="font-size:.8rem;color:var(--muted)">البديل المقترح</div>
      <div style="font-weight:800;color:var(--gold2)">${esc(i.sub_name)} — ${fmtM(i.sub_price)} ج</div>
      ${i.answer==='pending'?`<div style="display:flex;gap:8px;margin-top:10px">
        <button class="cta" style="margin:0;flex:1" data-c="answerSub" data-a1="@n:${a.order_id}" data-a2="@n:${i.line}" data-a3="@true" data-a4="@el">موافق على البديل</button>
        <button class="cta ghost" style="margin:0;flex:1" data-c="answerSub" data-a1="@n:${a.order_id}" data-a2="@n:${i.line}" data-a3="@false" data-a4="@el">مش موافق</button></div>
       <button class="cta ghost" style="margin:8px 0 0;width:100%" data-c="answerSubNone" data-a1="@n:${a.order_id}" data-a2="@n:${i.line}" data-a3="@el">بدون بديل</button>`
        :`<div style="margin-top:8px;font-weight:800">${i.answer==='accepted'?svgIcon('check')+' وافقت على البديل':i.answer==='none'?svgIcon('close')+' بدون بديل':svgIcon('close')+' رفضت البديل'}</div>`}
    </div>`).join('')}
   </div>`;
  }
  if(a.review_status==='prep'){
   return `<div class="panel" style="margin-bottom:12px">
    <h2 style="margin-bottom:6px">${svgIcon('fire')} جاري تجهيز طلبك — AX-${a.order_id}</h2>
    <div class="meta">المتجر بيجهّز طلبك دلوقتي. باقي تقديري: <b id="pcd${a.order_id}" style="color:var(--gold2)">—</b></div></div>`;
  }
  return `<div class="panel" style="margin-bottom:12px">
   <h2 style="margin-bottom:6px">${svgIcon('box')} طلبك AX-${a.order_id} جاهز للاستلام أو التسليم</h2>
   <div class="meta">المتجر جهّزه وهيوصلك في أقرب وقت.</div></div>`;
 }).join('');
}
function tickPrep(){
 for(const a of ACTIONS){
  if(a.review_status!=='prep'||!a.prep_ends_at)continue;
  const el=document.getElementById('pcd'+a.order_id); if(!el)continue;
  const left=new Date(a.prep_ends_at).getTime()-Date.now();
  if(left<=0){el.textContent='المتجر خلّص التجهيز';continue}
  const s=Math.floor(left/1000);el.textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
 }
}
setInterval(tickPrep,1000);
setInterval(loadActions,8000);
function cartTotals(){let n=0,sub=0;for(const i of getCart()){const p=findProd(i.id);if(!p)continue;n+=i.qty;sub+=p.price*i.qty}return{n,sub:m2(sub)}}
function refreshMini(){
 const m=document.getElementById('miniCart');if(!m)return;
 const t=cartTotals();
 const show=t.n>0&&(state.view==='home'||state.view==='store');
 m.classList.toggle('on',show);document.body.classList.toggle('hasmini',show);
 if(show)m.innerHTML='<span>'+svgIcon('basket')+' '+t.n+' منتج · '+fmtM(t.sub)+' ج</span><span>عرض السلة ‹</span>';
 syncChrome();
}
// بيقيس ارتفاع الكروم السفلي الحقيقي (تبويبات + اسأل أليكس + شريط السلة)
// وبيحطّه متغيرات CSS، فمساحة المحتوى المحفوظة تحت بتفضل مظبوطة على أي شاشة.
function syncChrome(){
 try{
  const tb=document.querySelector('.tabbar'),fab=document.getElementById('aiFab'),mini=document.getElementById('miniCart'),inst=document.getElementById('instBar');
  const hh=e=>{if(!e)return 0;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden')return 0;const r=e.getBoundingClientRect();return r.height>0?Math.round(r.height):0};
  const st=document.documentElement.style;
  const tbH=hh(tb),fabH=hh(fab),miniH=(mini&&mini.classList.contains('on'))?hh(mini):0;
  const instH=(inst&&inst.classList.contains('on'))?hh(inst):0;
  if(tbH)st.setProperty('--tabh',tbH+'px');
  if(fabH)st.setProperty('--fabh',fabH+'px');
  st.setProperty('--minih',miniH+'px');
  st.setProperty('--insth',instH?instH+10+'px':'0px');
 }catch(e){}
}
window.addEventListener('resize',syncChrome);
window.addEventListener('orientationchange',syncChrome);
function popQ(pid){requestAnimationFrame(()=>{document.querySelectorAll('[data-pid="'+pid+'"] .q').forEach(e=>e.classList.add('pop'))})}
function iconHtml(s,small){const i=String(s.icon||'');if(/^[\w.-]+\.(jpe?g|png|webp)$/i.test(i))return '<img class="slogo'+(small?' sm':'')+'" src="'+esc(i)+'" alt="'+esc(s.name)+'" data-c="imgEmoji" data-a1="store">';return svgIcon('store')}
// المحلات اللي الطلب فيها بيتم على موقعها الرسمي (كارفور دلوقتي): stores.external_url هو المصدر الوحيد.
function isExtStore(s){return !!(s&&s.ext)}
function extHostOf(s){try{return new URL(s.ext).hostname.replace(/^www\./,'')}catch(e){return 'الموقع الرسمي'}}
function endAr(ts){try{return new Intl.DateTimeFormat('ar-EG-u-nu-latn',{weekday:'long',day:'numeric',month:'long',timeZone:'Africa/Cairo'}).format(new Date(ts))}catch(e){return''}}
function extOfferEnd(s){let e=0;for(const p of (s.products||[])){if(p&&p.ends&&(!e||p.ends<e))e=p.ends}return e}
function extBoxHtml(s){const oe=extOfferEnd(s);const priceLine=oe?`في عروض من أليكس شوب على منتجات من المحل ده لحد ${esc(endAr(oe))}، والسعر المشطوب هو سعر الكتالوج.`:`الأسعار اللي تحت هي أسعار ${esc(s.name)} المعلنة، وبتتحدّث مع كتالوج أليكس شوب.`;return `<div style="background:rgba(212,175,55,.07);border:1px solid rgba(212,175,55,.4);border-radius:16px;padding:14px;margin:12px 0;font-size:.86rem;line-height:1.9"><b style="color:var(--gold);display:block;margin-bottom:4px">الطلب من ${esc(s.name)} بيتم على موقع ${esc(s.name)} الرسمي</b><div>أليكس شوب مش بيوصّل طلبات ${esc(s.name)}. اضغط الزرار وهتكمّل طلبك على ${esc(extHostOf(s))}.</div><div>${priceLine}</div></div>`}
function extCtaHtml(s){return `<a class="bigbtn" href="${esc(s.ext)}" target="_blank" rel="noopener noreferrer"><span class="ic">${svgIcon('cart')}</span><span><div class="t">اطلب من موقع ${esc(s.name)} الرسمي</div><div class="d">هتكمّل على ${esc(extHostOf(s))}</div></span></a>`}
function extTagHtml(s){return `<a class="addbtn" href="${esc(s.ext)}" target="_blank" rel="noopener noreferrer">موقع ${esc(s.name)}</a>`}
function normAr(x){return String(x||'').toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim()}
function prodCard(s,p){
 const pid=s.id+'/'+p.id,q=cartQty(pid);
 const act=isExtStore(s)?extTagHtml(s):(q===0&&p.oos?`<button class="addbtn oosb" disabled>نفد</button>`:q===0?`<button class="addbtn" data-c="addToCart" data-a1="${pid}">ضيف</button>`
   :`<div class="stepper"><button data-c="addToCart" data-a1="${pid}">+</button><span class="q">${q}</span><button data-c="decCart" data-a1="${pid}">−</button></div>`);
 return `<div class="prod${p.oos?' oos':''}" data-pid="${pid}">
  ${IMGMAP[pid]?`<img class="pimg" src="${esc(IMGMAP[pid])}" alt="${esc(p.name)} — ${esc(s.name)}" loading="lazy" data-c="imgFallback" data-a1="pimg ph">`:'<div class="pimg ph">'+svgIcon('bag')+'</div>'}
  <button class="heart${isWish(pid)?' on':''}" data-w="${pid}" aria-label="مفضلة" data-c="toggleWish" data-a1="${pid}" data-a2="@event">${isWish(pid)?svgIcon('heart','on'):svgIcon('heart')}</button>
  <div class="info"><div class="name" style="cursor:pointer" data-c="openProd" data-a1="${pid}" data-a2="@event">${esc(p.name)}${p.old?`<span class="offtag"><bdi dir="ltr">-${pct(p)}%</bdi></span>`:''}</div><div class="unit">${esc(p.unit)}</div><div class="price">${p.old?`<s class="oldp">${fmtM(p.old)}</s>`:''}${fmtM(p.price)} ج</div>${p.ends?`<div class="cdl" data-end="${p.ends}">${cdText(p.ends-Date.now())}</div>`:''}</div>
  ${act}
 </div>`}
function searchBox(){return `<div class="sbox"><span class="si">${svgIcon('search')}</span><input id="sq" type="search" autocomplete="off" placeholder="دوّر على منتج..." value="${esc(SEARCHQ)}" data-on="input" data-c="doSearch" data-a1="@val"></div><div id="sres"></div>`}
function doSearch(v,keep){
 SEARCHQ=v;
 const box=document.getElementById('sres');if(!box)return;
 const q=normAr(v);
 if(q.length<2){box.innerHTML='';return}
 const words=q.split(' ');
 const hits=[];
 for(const s of getStores())for(const p of s.products){
  const h=normAr(p.name+' '+(p.unit||'')+' '+(p.cat||''));
  if(words.every(w=>h.includes(w)))hits.push({s,p,starts:normAr(p.name).startsWith(words[0])?0:1});
 }
 hits.sort((a,b)=>a.starts-b.starts);
 if(!hits.length){box.innerHTML='<div class="snone">مفيش نتيجة لـ «'+esc(v)+'» — جرّب كلمة تانية<button class="shbtn" data-c="suggestFrom">'+svgIcon('bulb')+' اقترح علينا نوفّره</button></div>';return}
 box.innerHTML=hits.slice(0,10).map(({s,p})=>{
  const pid=s.id+'/'+p.id,qn=cartQty(pid);
  return `<div class="sr" data-pid="${pid}">${IMGMAP[pid]?`<img class="pimg2" src="${esc(IMGMAP[pid])}" alt="" loading="lazy" data-c="removeSelf">`:''}
   <div class="inf"><div class="n">${esc(p.name)}</div><div class="m">${esc(s.name)} · ${esc(p.unit||'')}</div></div>
   <div class="pr">${p.old?`<s class="oldp">${fmtM(p.old)}</s>`:''}${fmtM(p.price)} ج</div>
   ${isExtStore(s)?extTagHtml(s):(qn===0&&p.oos?`<button class="addbtn oosb" disabled>نفد</button>`:qn===0?`<button class="addbtn" data-c="qAdd" data-a1="${pid}">ضيف</button>`:`<div class="stepper"><button data-c="qAdd" data-a1="${pid}">+</button><span class="q">${qn}</span><button data-c="qDec" data-a1="${pid}">−</button></div>`)}</div>`}).join('')+(hits.length>10?'<div class="snone">وفيه '+(hits.length-10)+' نتيجة تانية — كمّل كتابة عشان تضيّق البحث</div>':'');
}
function qAdd(pid){const _eq=findProd(pid);if(_eq&&!_eq.ext&&!isOos(pid))trackEvent('add_to_cart',{currency:'EGP',value:_eq.price,items:[{item_id:pid,item_name:_eq.name,price:_eq.price,quantity:1}]});if(_eq&&_eq.ext){toast('الطلب من '+_eq.storeName+' بيتم على موقع '+_eq.storeName+' الرسمي');return}if(isOos(pid)&&!cartQty(pid)){toast('المنتج ده نفد حالياً');return}const c=getCart();const f=c.find(i=>i.id===pid);if(f)f.qty++;else c.push({id:pid,qty:1});setCart(c);const p=findProd(pid);toast('✓ اتضاف: '+(p?p.name:''));bump();refreshMini();doSearch(SEARCHQ,true);popQ(pid);document.querySelectorAll('[data-rec="'+pid+'"] .addbtn').forEach(b=>{b.textContent='✓ اتضاف'})}
function qDec(pid){let c=getCart();const f=c.find(i=>i.id===pid);if(!f)return;f.qty--;if(f.qty<=0)c=c.filter(i=>i.id!==pid);setCart(c);refreshMini();doSearch(SEARCHQ,true)}
function trustStrip(){
 const wa=(typeof SUPPORT_WA!=='undefined'&&SUPPORT_WA)?`<a class="tc" target="_blank" rel="noopener" href="https://wa.me/${SUPPORT_WA}?text=${encodeURIComponent('السلام عليكم 👋 عندي استفسار عن أليكس شوب')}"><span class="ti">${svgIcon('chat')}</span>دعم واتساب<small>بنرد عليك</small></a>`:'';
 return `<div class="trust"><div class="tc"><span class="ti">${svgIcon('clock')}</span>توصيل سريع<small>30 لـ 45 دقيقة</small></div><div class="tc"><span class="ti">${svgIcon('wallet')}</span>كاش عند الاستلام<small>أو فودافون كاش أو إنستاباي</small></div>${wa}</div>`;
}
function welcomeBanner(){
 try{if(getOrders().length||getToken())return''}catch(e){return''}
 return '<div class="wbanner">'+svgIcon('gift')+' <b>عميل جديد؟</b> اطلب أول طلب، وبعد ما يوصلك هتلاقي كود خصم <b>100 ج</b> جاهز لطلبك الجاي (لطلبات 350 ج أو أكتر).</div>'}
function skelStores(){return [1,2,3].map(()=>'<div class="skcard"><div class="sk c"></div><div style="flex:1"><div class="sk l" style="width:60%"></div><div class="sk l" style="width:35%"></div></div></div>').join('')}

async function loadStores(){
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/stores?select=*&order=name',{headers:{apikey:SUPABASE_KEY}});
  if(!r.ok)throw 0;
  const d=await r.json();
  LOADING=false;
  if(d.length)STORES=d.map(x=>{const ex=(x.external_url||'').trim()||null;return{id:x.id,name:x.name,cat:x.cat,icon:x.icon,ext:ex,time:ex?'':x.delivery_time,min:x.min_order,from:x.open_from||null,to:x.open_to||null,dfee:(x.delivery_fee===null||x.delivery_fee===undefined)?null:Number(x.delivery_fee),products:x.products||[]}});
  try{const mr=await fetch('images-manifest.json');if(mr.ok)IMGMAP=await mr.json()}catch(e){}
 }catch(e){LOADING=false}
 LOADING=false;
 try{const l=await Promise.race([fetchOffers(),new Promise(r=>setTimeout(()=>r(null),1500))]);OFFSYNC=Date.now();if(l)applyOffers(l)}catch(e){}
 render();
 loadPop();
}
function getStores(){return STORES}
function getCart(){try{return JSON.parse(localStorage.getItem(K_CART))||[]}catch(e){return[]}}
function setCart(c){localStorage.setItem(K_CART,JSON.stringify(c));updateCount();recordCartSoon()}

// ===== السلة المتروكة: تبليغ السيرفر بسلة العميل المسجل =====
let _cartTimer=null;
function recordCartSoon(){
  clearTimeout(_cartTimer);
  _cartTimer=setTimeout(recordCartNow,4000); // تجميع التغييرات المتتالية
}
function recordCartNow(){
  try{
    const tk=getToken();
    if(!tk)return; // زائر مش مسجل — مفيش تبليغ
    const items=getCart().map(i=>{const p=findProd(i.id);return p?{id:i.id,name:p.name,price:p.price,qty:i.qty}:null}).filter(Boolean);
    fetch(SUPABASE_URL+'/rest/v1/rpc/record_cart',{
      method:'POST',
      headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({
        p_token:tk,
        p_phone:localStorage.getItem('alexshop_phone')||'',
        p_name:localStorage.getItem('alexshop_name')||'',
        p_items:items,
        p_total:cartTotals().sub
      }),
      keepalive:true
    }).catch(()=>{});
  }catch(e){}
}
window.addEventListener('pagehide',()=>{try{recordCartNow()}catch(e){}});
function updateCount(){document.getElementById('cartCount').textContent=getCart().reduce((a,i)=>a+i.qty,0)}
// ===== هدية الجايزة: سطر مستقل في السلة، مجاني، والسيرفر هو اللي بيضيفه في الطلب =====
const K_GIFT='alexshop_gift_v1';
function getGiftLine(){try{return JSON.parse(localStorage.getItem(K_GIFT)||'null')}catch(e){return null}}
function setGiftLine(g){try{ if(g)localStorage.setItem(K_GIFT,JSON.stringify(g)); else localStorage.removeItem(K_GIFT); }catch(e){}}
function giftAdd(code,sid,pid,name){
 const st=getStores().find(x=>x.id===sid);
 const p=st&&st.products?st.products.find(x=>x.id===pid):null;
 setGiftLine({code:code,sid:sid,pid:pid,name:(p&&p.name)||name||'هدية',store:(st&&st.name)||''});
 toast('🎁 الهدية اتضافت للسلة'); render();
}
function giftRemove(){ setGiftLine(null); toast('شيلنا الهدية من السلة'); render(); }
async function loadCartGifts(){
 const box=document.getElementById('giftBox'); if(!box)return;
 const tk=getToken(); if(!tk){box.innerHTML='';return}
 try{
  const body=(tk==='cookie')?{p_token:'cookie'}:{p_session:tk};
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/get_reward_state',{method:'POST',
   headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY,'Content-Type':'application/json'},
   body:JSON.stringify(body)});
  const d=await r.json().catch(()=>null);
  const gifts=(d&&d.ok&&d.gifts)?d.gifts.filter(g=>g.available):[];
  const cur=getGiftLine();
  if(!gifts.length){box.innerHTML='';return}
  box.innerHTML=gifts.map(g=>`<div class="notecard" style="margin:8px 0;display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap">
   <span>${svgIcon('gift')} عندك هدية: <b>${esc(g.product_name)}</b></span>
   ${cur&&cur.code===g.code?'<span style="color:var(--gold2);font-weight:700">اتضافت للسلة</span>'
     :`<button class="ghostbtn" data-c="giftAdd" data-a1="${esc(g.code)}" data-a2="${esc(g.store_id)}" data-a3="${esc(g.product_id)}" data-a4="${esc(g.product_name)}">ضيفها مجانًا</button>`}</div>`).join('');
 }catch(e){}
}
function findProd(pid){for(const s of getStores())for(const p of s.products)if(s.id+'/'+p.id===pid)return{...p,storeId:s.id,storeName:s.name,ext:s.ext||null};return null}
function isOos(pid){const p=findProd(pid);return !!(p&&p.oos)}
function addToCart(pid){const _ep=findProd(pid);if(_ep&&!_ep.ext&&!isOos(pid))trackEvent('add_to_cart',{currency:'EGP',value:_ep.price,items:[{item_id:pid,item_name:_ep.name,price:_ep.price,quantity:1}]});if(_ep&&_ep.ext){toast('الطلب من '+_ep.storeName+' بيتم على موقع '+_ep.storeName+' الرسمي');return}if(isOos(pid)&&!cartQty(pid)){toast('المنتج ده نفد حالياً');return}const c=getCart();const f=c.find(i=>i.id===pid);if(f)f.qty++;else c.push({id:pid,qty:1});setCart(c);render();if(state.view==='store'||state.view==='home'){const p=findProd(pid);toast('✓ اتضاف: '+(p?p.name:''));bump();popQ(pid)}}
function decCart(pid){let c=getCart();const f=c.find(i=>i.id===pid);if(!f)return;f.qty--;if(f.qty<=0)c=c.filter(i=>i.id!==pid);setCart(c);render()}
function cartQty(pid){const f=getCart().find(i=>i.id===pid);return f?f.qty:0}
function storeFee(s){return(s&&typeof s.dfee==='number')?s.dfee:20}
function fee(){const bs=cartByStore();const ids=Object.keys(bs);if(!ids.length)return 20;return Math.max(...ids.map(id=>storeFee(getStores().find(x=>x.id===id))))}
const _pad=n=>String(n).padStart(2,'0');
function cairoNow(){try{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit',hour12:false}).formatToParts(new Date());const h=+p.find(x=>x.type==='hour').value%24,m=+p.find(x=>x.type==='minute').value;return h*60+m}catch(e){const d=new Date();return d.getHours()*60+d.getMinutes()}}
function hm(t){const a=String(t).split(':');return(+a[0])*60+(+a[1]||0)}
function storeOpenNow(s){if(!s||!s.from||!s.to)return true;const f=hm(s.from),t=hm(s.to),n=cairoNow();if(f===t)return true;return f<t?(n>=f&&n<t):(n>=f||n<t)}
function lbl12(t){const m=hm(t),h=Math.floor(m/60),mm=m%60,ap=h>=12?'م':'ص',h12=h%12||12;return h12+(mm?':'+_pad(mm):'')+' '+ap}
function hoursBadge(s){if(!s.from||!s.to||hm(s.from)===hm(s.to))return'';return storeOpenNow(s)?'<span class="badge open">مفتوح لحد '+lbl12(s.to)+'</span>':'<span class="badge closed">مقفول دلوقتي · بيفتح '+lbl12(s.from)+'</span>'}
function cartByStore(){const o={};for(const i of getCart()){const p=findProd(i.id);if(!p)continue;(o[p.storeId]=o[p.storeId]||{sub:0,name:p.storeName}).sub+=p.price*i.qty}return o}
function cartIssues(){const out=[];for(const i of getCart()){const p=findProd(i.id);if(p&&p.ext){out.push({t:'ext',msg:'منتجات '+p.storeName+' بتتطلب من موقع '+p.storeName+' الرسمي — شيلها من السلة عشان تكمّل.'});continue}if(p&&p.oos)out.push({t:'oos',msg:'🚫 '+p.name+' ('+p.storeName+') نفد حالياً. شيله من السلة عشان تكمّل.'})}const bs=cartByStore();for(const id of Object.keys(bs)){const s=getStores().find(x=>x.id===id);if(!s)continue;if(!storeOpenNow(s))out.push({t:'closed',msg:'🔒 '+s.name+' مقفول دلوقتي'+(s.from?' وبيفتح '+lbl12(s.from):'')+'. شيل منتجاته من السلة عشان تكمّل.'});const mn=Number(s.min)||0;if(mn>0&&m2(bs[id].sub)<mn)out.push({t:'min',msg:'الحد الأدنى في '+s.name+' '+fmtM(mn)+' ج. فاضل '+fmtM(m2(mn-bs[id].sub))+' ج.'})}return out}
function cartIssuesHtml(){const is=cartIssues();const bs=Object.keys(cartByStore());let h=is.map(x=>'<div class="cissue">'+esc(x.msg)+'</div>').join('');const f=fee();if(bs.length>1)h+='<div class="cinfo">طلبك من '+bs.length+' محلات. رسوم التوصيل '+fmtM(f)+' ج للطلب كله (أعلى رسوم بين المحلات).</div>';return h}

function getDisc(){try{return JSON.parse(localStorage.getItem(K_DISC))||null}catch(e){return null}}
function setDisc(d){try{if(d)localStorage.setItem(K_DISC,JSON.stringify(d));else localStorage.removeItem(K_DISC)}catch(e){}}
function m2(n){return Math.round((Number(n)||0)*100)/100} // تقريب الفلوس لرقمين عشريين
function fmtM(n){return String(m2(n))}
function discAmount(sub){const d=getDisc();if(!d||sub<=0)return 0;if(d.min&&sub<d.min)return 0;
 if(d.pct){const pc=Math.floor((Math.round(sub*100)*d.pct+50)/100)/100;return m2(Math.min(pc,d.cap||pc,sub+fee()))}
 return m2(Math.min(d.value,sub+fee()))}

// ===== كارت الخدش بعد كل طلب (الكود حقيقي من السيرفر، وبيتحفظ على الجهاز) =====
function getScratchCards(){try{const a=JSON.parse(localStorage.getItem(K_SCRATCH));return Array.isArray(a)?a:[]}catch(e){return[]}}
function saveScratchCards(a){try{localStorage.setItem(K_SCRATCH,JSON.stringify(a.slice(0,20)))}catch(e){}}
function scratchCardByCode(code){const c=String(code||'').trim().toUpperCase();return getScratchCards().find(x=>x.code===c&&!x.used)||null}
function upsertScratchCard(card){
 const a=getScratchCards();const i=a.findIndex(x=>String(x.orderId)===String(card.orderId));
 if(i>=0)a[i]=Object.assign({},a[i],card,{scratched:a[i].scratched||card.scratched,used:a[i].used||card.used});
 else a.unshift(card);
 saveScratchCards(a);
}
function markScratchUsed(code){const c=String(code||'').trim().toUpperCase();if(!c)return;
 saveScratchCards(getScratchCards().map(x=>x.code===c?Object.assign({},x,{used:true,scratched:true}):x));}
function scratchTierValue(total){return total>700?50:(total>=300?10:5)}
async function claimScratchCard(o){
 const box=document.getElementById('scratchBox');if(!box||!SCRATCH_LIVE)return;
 const oid=Number(o.oid||String(o.id||'').replace(/\D/g,''));
 if(!oid||!o.phone){box.style.display='none';return}
 const existing=getScratchCards().find(x=>String(x.orderId)===String(oid));
 if(existing){paintScratchBox(existing);return}
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/claim_scratch_card',{method:'POST',
   headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
   body:JSON.stringify({p_order_id:oid,p_phone:String(o.phone).replace(/\s/g,'')})});
  const d=await r.json().catch(()=>null);
  if(!r.ok||!d||!d.ok||!d.code){box.style.display='none';return} // SQL لسه متركبش: نخفي الكارت من غير كود وهمي
  const card={code:String(d.code).toUpperCase(),value:Number(d.value)||scratchTierValue(o.total),
   orderId:oid,phone:String(o.phone),expiresAt:d.expires_at||null,scratched:false,used:false,ts:Date.now()};
  upsertScratchCard(card);paintScratchBox(card);
 }catch(e){box.style.display='none'}
}
function scratchCardHtml(card,ctx){
 const exp=card.expiresAt?new Date(card.expiresAt).toLocaleDateString('ar-EG',{day:'numeric',month:'long'}):'';
 if(card.used)return `<div class="notecard" style="opacity:.65">${svgIcon('ticket')} كارت طلب AX-${esc(card.orderId)}: <b dir="ltr">${esc(card.code)}</b> (${fmtM(card.value)} ج) — اتستخدم خلاص.</div>`;
 if(card.scratched)return `<div class="notecard">${svgIcon('sparkle')} كود خصمك من طلب AX-${esc(card.orderId)}:
  <div style="font-size:1.25rem;font-weight:800;letter-spacing:2px;color:var(--gold2);margin:6px 0" dir="ltr">${esc(card.code)}</div>
  خصم ${fmtM(card.value)} ج على طلبك الجاي، مرة واحدة${exp?'، وصالح لحد '+exp:''}. الكود محفوظ هنا وفي الإعدادات.
  <div style="display:flex;gap:8px;margin-top:10px">
   <button class="addbtn" style="flex:1" data-c="copyScratch" data-a1="${esc(card.code)}">انسخ الكود</button>
   <button class="addbtn" style="flex:1" data-c="useScratch" data-a1="${esc(card.code)}">استخدمه في طلب</button>
  </div></div>`;
 return `<div class="notecard" id="scratchCard-${esc(card.orderId)}">
  <div style="font-weight:800;margin-bottom:4px">${svgIcon('gift')} كارت خدش هدية على طلبك!</div>
  <div style="color:var(--muted);font-size:.85rem;margin-bottom:10px">اخدش الكارت بصوبعك أو بالماوس وشوف كود الخصم اللي كسبته لطلبك الجاي.</div>
  <div style="position:relative;border-radius:14px;overflow:hidden;background:linear-gradient(135deg,#2a2110,#16161c);border:1px dashed var(--gold2);min-height:120px;display:flex;align-items:center;justify-content:center;text-align:center;padding:16px">
   <div><div style="font-size:1.3rem;font-weight:800;letter-spacing:2px;color:var(--gold2)" dir="ltr">${esc(card.code)}</div>
   <div style="margin-top:4px">خصم ${fmtM(card.value)} ج على طلبك الجاي ${svgIcon('sparkle')}</div></div>
   <canvas class="scratchCv" data-order="${esc(card.orderId)}" style="position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:pointer"></canvas>
  </div>
  <button class="ghostbtn" style="width:100%;margin-top:10px;min-height:44px" data-c="revealScratch" data-a1="@n:${esc(card.orderId)}">اكشف الكود من غير خدش</button>
 </div>`;
}
function paintScratchBox(card){
 const box=document.getElementById('scratchBox');if(!box)return;
 box.innerHTML=scratchCardHtml(card,'confirm');box.style.display='block';armScratchCanvases(box);
}
function armScratchCanvases(root){
 (root||document).querySelectorAll('.scratchCv').forEach(cv=>{
  const rect=cv.parentElement.getBoundingClientRect();
  const dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.max(50,Math.round(rect.width*dpr));cv.height=Math.max(50,Math.round(rect.height*dpr));
  const ctx=cv.getContext('2d');
  const g=ctx.createLinearGradient(0,0,cv.width,cv.height);
  g.addColorStop(0,'#d4af37');g.addColorStop(.5,'#f0d675');g.addColorStop(1,'#b8912a');
  ctx.fillStyle=g;ctx.fillRect(0,0,cv.width,cv.height);
  ctx.fillStyle='#3a2c05';ctx.font='800 '+Math.round(20*dpr)+'px sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('✦ اخدش هنا ✦',cv.width/2,cv.height/2);
  let down=false,moves=0,done=false;
  const pos=e=>{const r=cv.getBoundingClientRect();
   return {x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height}};
  const scratchAt=e=>{
   const q=pos(e);ctx.globalCompositeOperation='destination-out';
   ctx.beginPath();ctx.arc(q.x,q.y,26*dpr,0,Math.PI*2);ctx.fill();
   if(++moves%6===0&&!done){
    try{const img=ctx.getImageData(0,0,cv.width,cv.height).data;let clear=0,tot=0;
     for(let i=3;i<img.length;i+=16*4){tot++;if(img[i]===0)clear++}
     if(tot&&clear/tot>=0.45){done=true;revealScratch(Number(cv.dataset.order))}}catch(_){}
   }
  };
  cv.addEventListener('pointerdown',e=>{down=true;try{cv.setPointerCapture(e.pointerId)}catch(_){}scratchAt(e)});
  cv.addEventListener('pointermove',e=>{if(down)scratchAt(e)});
  cv.addEventListener('pointerup',()=>{down=false});
  cv.addEventListener('pointercancel',()=>{down=false});
 });
}
function revealScratch(orderId){
 const a=getScratchCards();const card=a.find(x=>String(x.orderId)===String(orderId));if(!card)return;
 card.scratched=true;saveScratchCards(a);
 try{haptic([15,40,15]);confetti()}catch(e){}
 if(state.view==='confirm')paintScratchBox(card);else render();
}
function copyScratch(code){
 if(navigator.clipboard&&navigator.clipboard.writeText)
  navigator.clipboard.writeText(code).then(()=>alert('الكود اتنسخ: '+code)).catch(()=>prompt('انسخ الكود:',code));
 else prompt('انسخ الكود:',code);
}
function useScratch(code){
 if(!getCart().length){alert('الكود محفوظ في الإعدادات. ضيف منتجات في السلة الأول وبعدين طبّق الكود من السلة.');go('home');return}
 go('cart');
 setTimeout(()=>{const i=document.getElementById('fDisc');if(i){i.value=code;applyDiscount()}},0);
}
function scratchSettingsHtml(){
 const cards=getScratchCards();
 const body=cards.length?cards.map(c=>scratchCardHtml(c,'settings')).join('')
  :'<div style="color:var(--muted);font-size:.88rem">لسه معندكش كروت. بعد كل طلب هيوصلك كارت خدش هنا: طلب صغير كود 5 ج، متوسط 10 ج، وكبير فوق 700 ج كود 50 ج.</div>';
 return `<div class="panel" id="scratchSettings" style="margin-top:12px">
  <h3 style="margin:0 0 8px">${svgIcon('gift')} كروت الخدش وأكواد الخصم</h3>${body}</div>`;
}
// ===== المظهر (داكن/فاتح) — محفوظ على الجهاز =====
function getTheme(){try{return localStorage.getItem(K_THEME)||'dark'}catch(e){return 'dark'}}
function applyTheme(){document.body.classList.toggle('light',getTheme()==='light')}
function setTheme(t){try{localStorage.setItem(K_THEME,t)}catch(e){}applyTheme();render()}
applyTheme();
// ===== سجل الطلبات المحلي (على جهاز العميل بس — مش على السيرفر) =====
function getOrders(){try{return JSON.parse(localStorage.getItem(K_ORDERS))||[]}catch(e){return[]}}
function saveOrderRec(rec){try{const a=getOrders();a.unshift(rec);localStorage.setItem(K_ORDERS,JSON.stringify(a.slice(0,50)))}catch(e){}}
function tierOf(n){return n>=15?svgIcon('diamond')+' عميل بلاتيني':n>=5?svgIcon('trophy')+' عميل ذهبي':n>=3?svgIcon('star')+' عميل فضي':svgIcon('seedling')+' عميل جديد'}
function getArea(){try{return localStorage.getItem(K_AREA)||''}catch(e){return ''}}
function saveArea(){const v=document.getElementById('fArea').value.trim();try{if(v)localStorage.setItem(K_AREA,v);else localStorage.removeItem(K_AREA)}catch(e){}render()}
function go(v,arg){state={view:v,arg};window.scrollTo(0,0);render();
 if(v==='checkout'){const t=cartTotals();trackEvent('begin_checkout',{currency:'EGP',value:t.sub,items:getCart().map(i=>{const p=findProd(i.id);return p?{item_id:i.id,item_name:p.name,price:p.price,quantity:i.qty}:null}).filter(Boolean)});}
 if(v==='product'){const p=findProd(arg);if(p)trackEvent('view_item',{currency:'EGP',value:p.price,items:[{item_id:arg,item_name:p.name,price:p.price,quantity:1}]});}
}
let state={view:'home'};
let geoLat=null,geoLng=null;
const app=document.getElementById('app');
function esc(s){return String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
function markTab(){
 let v=state.view;
 let t=(v==='profile'||v==='forgot'||v==='support'||v==='settings'||v==='wish')?v:'order';
 document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('on',b.dataset.v===t));
}
let LOADING=true,lastKey='',SEARCHQ='';
function render(){
 const k=state.view+'|'+(state.arg||'');
 _render();
 if(k!==lastKey){lastKey=k;app.classList.remove('pgin');void app.offsetWidth;app.classList.add('pgin')}
  refreshMini();
 if(state.view==='home')loadStrip();
 if((state.view==='home'||state.view==='store')&&SEARCHQ)doSearch(SEARCHQ,true);
}
function _render(){
 updateCount();
 markTab();
 if(state.view==='home'){
  const stores=getStores();
  app.innerHTML=`
  <div id="ostrip"></div>
  <div class="hero">
   <div class="kicker">ALEX SHOP · العجمي</div>
   <h1>كل اللي تحتاجه من محلات منطقتك<br>يوصلك لباب البيت</h1>
   <p>تشكيلة مختارة من أجود المحلات — بقالة وحاجات البيت كلها.<br>اطلب في دقيقة، والتوصيل علينا.</p>
   ${stores.length?`<div class="chips"><span>${svgIcon('store')} ${stores.length} محلات</span><span>${svgIcon('bag')} ${stores.reduce((a,x)=>a+x.products.length,0)} منتج</span><span>${svgIcon('wallet')} كاش أو فودافون كاش أو إنستاباي</span></div>`:''}
   <div class="orn">تجربة تسوّق تليق بيك</div>
  </div>
  ${trustStrip()}
  ${welcomeBanner()}
  ${stores.length?searchBox():''}
  ${offersHtml()}
  <div class="sec"><h2>المحلات</h2></div>
  <div class="storelist">${stores.map(s=>`<div class="store${(!isExtStore(s)&&!storeOpenNow(s))?' isclosed':''}" data-c="go" data-a1="store" data-a2="${s.id}">
   <div class="icon">${iconHtml(s)}</div>
   <div><h3>${esc(s.name)}</h3><div class="meta">${esc(s.cat)}</div>
   <div class="meta">${isExtStore(s)?`<span class="badge">${svgIcon('cart')} الطلب من موقع ${esc(s.name)}</span>`:`${hoursBadge(s)}<span class="badge">${svgIcon('clock')} ${esc(s.time)}</span><span class="badge">حد أدنى ${fmtM(s.min)} ج</span>${s.dfee!==null&&s.dfee!==undefined?'<span class="badge">توصيل '+(s.dfee?fmtM(s.dfee)+' ج':'مجاني')+'</span>':''}`}<span class="badge">${s.products.length} منتج</span>${POP.stores&&POP.stores[0]&&POP.stores[0].store===s.name?'<span class="badge">'+svgIcon('fire')+' الأكثر طلباً</span>':''}</div></div>
  </div>`).join('')||(LOADING?skelStores():'<div class="empty">مفيش محلات لسه</div>')}</div>
  ${recentHtml()}
  ${bestHtml()}
  ${newHtml()}
  ${recsHtml()}
  <a class="bigbtn" data-c="go" data-a1="suggest"><span class="ic">${svgIcon('bulb')}</span><span><div class="t">اقترح منتج</div><div class="d">مش لاقي حاجة؟ قولنا عليها وهنحاول نوفرها</div></span></a>`;
 }
 else if(state.view==='store'){
  const s=getStores().find(x=>x.id===state.arg);if(!s){if(LOADING){app.innerHTML=skelStores();return}return go('home')}
  const cats=[...new Set(s.products.map(p=>p.cat).filter(Boolean))];
  const cur=STORECAT[s.id]||'';
  let plist=cur?s.products.filter(p=>p.cat===cur):s.products.slice();
  const so=STORESORT[s.id]||'';
  plist=plist.filter(p=>priceOk(s.id,p));
  if(so==='asc')plist.sort((a,b)=>a.price-b.price);else if(so==='desc')plist.sort((a,b)=>b.price-a.price);else if(so==='off')plist.sort((a,b)=>(b.old?pct(b):0)-(a.old?pct(a):0));
  addRecent(s.id);
  app.innerHTML=`
  <button class="back" data-c="go" data-a1="home">→ رجوع للمحلات</button>
  <div class="panel"><h2>${iconHtml(s,1)} ${esc(s.name)}</h2>
  <div class="sub">${[`<bdi>${esc(s.cat)}</bdi>`,isExtStore(s)?'':`${svgIcon('clock')} <bdi>${esc(s.time)}</bdi>`,isExtStore(s)?'':`حد أدنى ${fmtM(s.min)} ج`,isExtStore(s)?'':`توصيل ${fmtM(storeFee(s))} ج`].filter(Boolean).map(x=>`<span class="mi">${x}</span>`).join('')}</div>
  ${isExtStore(s)?'':`<div>${hoursBadge(s)}</div>`}<button class="shbtn" data-c="shareStore" data-a1="${s.id}">${svgIcon('share')} شارك المحل على واتساب</button></div>
  ${isExtStore(s)?extBoxHtml(s)+extCtaHtml(s):''}
  ${searchBox()}
  <div class="sortbar"><span class="lbl">ترتيب:</span>${[['','الافتراضي'],['asc','الأرخص'],['desc','الأغلى'],['off','العروض أولاً']].map(a=>`<button class="ctab${so===a[0]?' on':''}" data-c="setSort" data-a1="${s.id}" data-a2="${a[0]}">${a[1]}</button>`).join('')}</div>
  <div class="sortbar"><span class="lbl">السعر:</span>${PRICE_BUCKETS.map(a=>`<button class="ctab${(STOREPRICE[s.id]||'')===a[0]?' on':''}" data-c="setPrice" data-a1="${s.id}" data-a2="${a[0]}">${a[1]}</button>`).join('')}</div>
  ${cats.length?`<div class="cattabs"><button class="ctab${cur?'':' on'}" data-c="setCat" data-a1="${s.id}" data-a2="">الكل</button>${cats.map(c=>`<button class="ctab${cur===c?' on':''}" data-c="setCat" data-a1="${s.id}" data-a2="${c}">${esc(c)}</button>`).join('')}</div>`:''}
  ${plist.length?'<div class="pgrid">'+plist.map(p=>prodCard(s,p)).join('')+'</div>':'<div class="notecard">مفيش منتجات في النطاق ده. جرّب سعر تاني.</div>'}`;
 }
 else if(state.view==='product'){
  const p=findProd(state.arg);if(!p){if(LOADING){app.innerHTML=skelStores();return}return go('home')}
  const st=getStores().find(x=>x.id===p.storeId);const raw=st.products.find(x=>st.id+'/'+x.id===state.arg);
  const pid=state.arg,q=cartQty(pid);
  const sim=st.products.filter(x=>st.id+'/'+x.id!==pid&&((raw.cat&&x.cat===raw.cat)||!raw.cat)).sort((a,b)=>(a.oos?1:0)-(b.oos?1:0)).slice(0,6);
  app.innerHTML=`<button class="back" data-c="go" data-a1="store" data-a2="${st.id}">→ رجوع للمحل</button>
  <div class="panel pdet">${IMGMAP[pid]?`<img class="pimg big" src="${esc(IMGMAP[pid])}" alt="${esc(p.name)}" data-c="imgFallback" data-a1="pimg big ph">`:'<div class="pimg big ph">'+svgIcon('bag')+'</div>'}
  <h2>${esc(p.name)}${p.old?`<span class="offtag"><bdi dir="ltr">-${pct(p)}%</bdi></span>`:''}</h2>
  <div class="sub">${esc(p.unit)} · من <b>${esc(st.name)}</b>${raw.cat?' · '+esc(raw.cat):''}</div>
  <div class="price" style="font-size:1.3rem;margin:10px 0">${p.old?`<s class="oldp">${fmtM(p.old)}</s> `:''}${fmtM(p.price)} ج</div>
  ${isExtStore(st)?extCtaHtml(st):(q===0&&p.oos?'<button class="addbtn oosb" style="width:100%" disabled>نفد</button>':q===0?`<button class="addbtn" style="width:100%" data-c="addToCart" data-a1="${pid}">ضيف للسلة</button>`:`<div class="stepper"><button data-c="addToCart" data-a1="${pid}">+</button><span class="q">${q}</span><button data-c="decCart" data-a1="${pid}">−</button></div>`)}
  </div>
  ${sim.length?`<h3 class="sech">منتجات شبه ده</h3><div class="pgrid">${sim.map(x=>prodCard(st,x)).join('')}</div>`:''}`;
 }
 else if(state.view==='cart'){
  const c=getCart();let sub=0;
  const rows=c.map(i=>{const p=findProd(i.id);if(!p)return'';sub+=p.price*i.qty;
   return `<div class="row"><span class="nm">${esc(p.name)} <small style="color:var(--muted)">(${esc(p.storeName)})</small></span>
   <div class="stepper">${p.ext?'':`<button data-c="addToCart" data-a1="${i.id}">+</button>`}<span class="q">${i.qty}</span><button data-c="decCart" data-a1="${i.id}">−</button></div>
   <b style="min-width:60px;text-align:left">${fmtM(p.price*i.qty)} ج</b></div>`}).join('');
  sub=m2(sub);
  const d=getDisc();
  const disc=c.length?((getToken()||(d&&scratchCardByCode(d.code)))?discAmount(sub):0):0;
  const tot=m2(Math.max(0,sub+(c.length?fee():0)-disc));
  const grp=(()=>{const bs={};c.forEach(i=>{const p=findProd(i.id);if(!p)return;(bs[p.storeId]=bs[p.storeId]||{n:p.storeName,t:0,rs:[]}).t+=p.price*i.qty});const ids=Object.keys(bs);if(ids.length<2)return rows;return ids.map(id=>{const g=bs[id];const st=getStores().find(x=>x.id===id);const mn=(st&&!isExtStore(st))?(Number(st.min)||0):0;const miss=mn>g.t?Math.ceil(mn-g.t):0;const part=c.filter(i=>{const p=findProd(i.id);return p&&p.storeId===id}).map(i=>{const p=findProd(i.id);return `<div class="row"><span class="nm">${esc(p.name)}</span><div class="stepper">${p.ext?'':`<button data-c="addToCart" data-a1="${i.id}">+</button>`}<span class="q">${i.qty}</span><button data-c="decCart" data-a1="${i.id}">−</button></div><b style="min-width:60px;text-align:left">${fmtM(p.price*i.qty)} ج</b></div>`}).join('');return `<div class="cgrp"><div class="cgh"><b>${svgIcon('store')} ${esc(g.n)}</b><span>${fmtM(m2(g.t))} ج${miss?` · <em>ناقص ${miss} ج للحد الأدنى</em>`:''}</span></div>${part}</div>`}).join('')})();
  app.innerHTML=`
  <button class="back" data-c="go" data-a1="home">→ كمّل تسوّق</button>
  <div class="panel"><h2>${svgIcon('basket')} السلة</h2>
  ${c.length?grp+`
   <div class="disc">
    <input id="fDisc" dir="ltr" style="text-align:center" placeholder="كود الخصم" value="${d?esc(d.code):''}">
    <button class="addbtn" id="discBtn" data-c="applyDiscount">طبّق</button>
   </div>
   <div class="err" id="discMsg"></div>
   <div id="giftBox"></div>   <div id="welcomeBox"></div><div id="refRewardBox"></div>
   ${d&&d.min&&sub<d.min?`<div class="err show">كود الخصم ده لطلبات ${fmtM(d.min)} ج أو أكتر (مجموع المنتجات من غير التوصيل). زوّد في السلة عشان يتطبّق.</div>`:''}
   ${cartIssuesHtml()}
   ${(()=>{const g=getGiftLine();if(!g)return '';
     return `<div class="row" style="background:rgba(212,175,55,.10);border:1px dashed rgba(212,175,55,.5);border-radius:12px;padding:8px 6px;margin:8px 0">
      <span class="nm">${svgIcon('gift')} ${esc(g.name)} <small style="color:var(--muted)">(${esc(g.store)})</small><br><small style="color:var(--gold2);font-weight:700">هدية مجانية مع الطلب</small></span>
      <div class="stepper"><span class="q">1</span></div>
      <b style="min-width:60px;text-align:left;color:var(--gold2)">مجانًا</b></div>
      <button class="ghostbtn" style="margin:0 0 8px" data-c="giftRemove">شيل الهدية</button>`})()}
   <div class="totalrow" style="margin-top:10px"><span>المجموع</span><span>${fmtM(sub)} ج</span></div>
   <div class="totalrow"><span>رسوم التوصيل</span><span>${fmtM(fee())} ج</span></div>
   ${disc>0?`<div class="totalrow" style="color:var(--gold2);font-weight:700"><span>خصم (${esc(d.code)}) <a data-c="rmDisc" style="color:var(--red);cursor:pointer">${svgIcon('close')}</a></span><span>−${fmtM(disc)} ج</span></div>`:''}
   <div class="totalrow grand"><span>الإجمالي</span><span>${fmtM(tot)} ج</span></div>
   <button class="cta" ${cartIssues().length?'disabled':''} data-c="go" data-a1="checkout">${cartIssues().length?'راجع التنبيهات فوق':'كمّل الطلب'}</button>`
  :'<div class="emptyst"><div class="big">'+svgIcon('cart')+'</div><h3>السلة فاضية</h3><p>لسه مضفتش حاجة. اختار محل وابدأ اطلب.</p><button class="cta" style="width:auto;padding:12px 28px;display:inline-block" data-c="go" data-a1="home">اتفرج على المحلات</button></div>'}
  </div>`;
  if(c.length){loadWelcome();loadRefReward();loadCartGifts()}
 }
 else if(state.view==='checkout'){
  const guest=!getToken();
  const savedName=(()=>{try{return localStorage.getItem('alexshop_name')||''}catch(e){return ''}})();
  const savedPhone=(()=>{try{return localStorage.getItem('alexshop_phone')||''}catch(e){return ''}})();
  const savedArea=getArea();
  app.innerHTML=`
  <button class="back" data-c="go" data-a1="cart">→ رجوع للسلة</button>
  <div class="panel"><h2>${svgIcon('box')} بيانات التوصيل</h2>
   <label>الاسم</label><input id="fName" placeholder="اسمك الكامل" value="${esc(savedName)}"><div class="err" id="eName">اكتب اسمك</div>
   <label>رقم الموبايل${guest?'':' (من حسابك)'}</label><input id="fPhone" inputmode="tel" placeholder="01xxxxxxxxx" value="${esc(savedPhone)}"${guest?'':' readonly style="opacity:.7"'}><div class="err" id="ePhone">اكتب رقم موبايل صحيح (11 رقم يبدأ بـ 01)</div>
   <label>العنوان بالتفصيل</label><div id="addrChips" class="achips"></div><input id="fAddr" placeholder="المنطقة، الشارع، رقم العمارة والشقة" value="${esc(addrDefault(savedArea))}"><div class="err" id="eAddr">اكتب العنوان</div>
   <div class="asave"><select id="addrLbl" aria-label="نوع العنوان"><option>البيت</option><option>الشغل</option><option>تاني</option></select><button type="button" data-c="addrAdd">${svgIcon('pin')} احفظ العنوان ده على جهازي</button></div>
   <label>الإيميل (اختياري)</label><input id="fEmail" type="email" inputmode="email" dir="ltr" autocomplete="email" placeholder="name@gmail.com" value="${esc(getEmail())}"><div class="err" id="eEmail">اكتب إيميل صحيح أو سيبه فاضي</div>
   ${consentBox('fMk',getMk())}
   <label>موقعك على الخريطة (اختياري)</label>
   <button type="button" class="locbtn" id="locBtn" data-c="useMyLocation">${svgIcon('pin')} ${geoLat!=null?'حدّث مكاني':'استخدم مكاني'}</button>
   <div class="locmsg ${geoLat!=null?'ok':''}" id="locMsg">${geoLat!=null?'✓ اتحدد مكانك — هيتبعت مع طلبك للأدمن والكابتن':''}</div>
   <label>طريقة الدفع</label>
   <div class="pay">
    <label class="opt"><input type="radio" name="pay" value="كاش عند الاستلام" checked data-c="payToggle" data-on="change"><span>${svgIcon('wallet')} كاش عند الاستلام</span></label>
    <label class="opt"><input type="radio" name="pay" value="فودافون كاش" data-c="payToggle" data-on="change"><span>${svgIcon('phone')} فودافون كاش</span></label>
    ${INSTAPAY_HANDLE&&INSTAPAY_LIVE?`<label class="opt"><input type="radio" name="pay" value="إنستاباي" data-c="payToggle" data-on="change"><span>${svgIcon('wallet')} إنستاباي</span></label>`:''}
   </div>
   ${INSTAPAY_HANDLE&&INSTAPAY_LIVE?`<div id="instapayBox" style="display:none" class="notecard">حوّل إجمالي الطلب على إنستاباي: <b dir="ltr">${esc(INSTAPAY_HANDLE)}</b><br>وبعد التحويل اكتب الرقم المرجعي، وهو مطلوب عشان الطلب يكمل.<input id="fPayRef" dir="ltr" placeholder="الرقم المرجعي (مطلوب)" style="margin-top:8px"></div>`:''}
   ${guest?'<div class="notecard">بتطلب كضيف من غير حساب. أكواد الخصم والهدايا ونقاط الولاء للحسابات بس، ما عدا كود كارت الخدش بتاعك بيشتغل كضيف من نفس الجهاز. بعد تأكيد الطلب هنطلب منك تأكيد سريع على واتساب.</div>':''}
   <label>ميعاد التوصيل</label>
   <div class="pay">
    <label class="opt"><input type="radio" name="slotm" value="asap" checked data-c="slotToggle" data-on="change"><span>${svgIcon('bolt')} في أقرب وقت</span></label>
    <label class="opt"><input type="radio" name="slotm" value="pick" data-c="slotToggle" data-on="change"><span>${svgIcon('calendar')} اختار ميعاد</span></label>
   </div>
   <div class="slotrow" id="slotRow" style="display:none"><select id="slDay" data-c="slotFill" data-on="change"><option value="today">النهارده</option><option value="tomorrow">بكره</option></select><select id="slHr"></select></div>
   <div class="err" id="eSlot">الميعاد ده عدّى — اختار ميعاد تاني</div>
   <button class="cta" id="orderBtn" data-c="placeOrder">أكّد الطلب</button>
  </div>`;
  setTimeout(addrPaint,0);
 }
 else if(state.view==='confirm'){
  const o=state.arg;setTimeout(()=>{haptic([15,40,15]);confetti();claimScratchCard(o)},250);
  app.innerHTML=`
  <div class="panel confirm">
   <div class="check">${svgIcon('check')}</div>
   <h2>طلبك اتسجّل يا ${esc(o.name.split(' ')[0])}! ${svgIcon('sparkle')}</h2>
   <p style="color:var(--muted)">رقم الطلب:</p>
   <div class="num">${o.id}</div>
   ${o.discount>0?`<p style="color:var(--gold2);margin-top:8px;font-weight:700">${svgIcon('ticket')} اتحسب ليك خصم −${fmtM(o.discount)} ج</p>`:''}
   <p style="color:var(--muted);margin-top:8px">الإجمالي: <b style="color:var(--text)">${fmtM(o.total)} ج</b> (${esc(o.payment)})</p>
   ${o.slot?`<p style="color:var(--gold2);margin-top:6px;font-weight:700">${svgIcon('calendar')} ميعاد التوصيل: ${esc(o.slot)}</p>`:`<p style="color:var(--muted);margin-top:4px">${svgIcon('clock')} التوصيل خلال 45-60 دقيقة إن شاء الله</p>`}
   ${o.slotFail?`<p style="color:var(--red);font-size:.82rem;margin-top:6px">معرفناش نسجّل الميعاد اللي اخترته — هنتواصل معاك لتحديده.</p>`:''}
   <p style="font-size:.8rem;color:var(--muted);margin-top:12px">هنتواصل معاك على رقمك لتأكيد الطلب.</p>
   ${o.needWa?`<a class="cta" style="display:block;text-align:center;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${SUPPORT_WA}?text=${encodeURIComponent('تأكيد طلب '+o.id+'\nالاسم: '+o.name+'\nالموبايل: '+(o.phone||'')+'\nالإجمالي: '+fmtM(o.total)+' ج ('+o.payment+')'+(o.slot?'\nميعاد التوصيل: '+o.slot:''))}">أكّد طلبك على واتساب</a>
   <p style="font-size:.8rem;color:var(--muted);margin-top:8px">التأكيد على واتساب بيأكد رقم موبايلك وبيسرّع تجهيز الطلب.</p>`:''}
   <div id="scratchBox" style="display:none;margin-top:12px;text-align:right"></div>
   <button class="cta" id="cfTrackBtn" data-c="goHref" data-a1="track.html?o=${o.id}">${svgIcon('box')} تابع حالة طلبك</button>
   <button class="cta ghost" data-c="go" data-a1="home">ارجع للرئيسية</button>
  </div>`;
 }
 else if(state.view==='profile'){
  const tok=getToken();
  const orders=tok?getOrders():[];
  const name=tok?(()=>{try{return localStorage.getItem('alexshop_name')||''}catch(e){return ''}})():'';
  const phone=tok?(()=>{try{return localStorage.getItem('alexshop_phone')||''}catch(e){return ''}})():'';
  const total=m2(orders.reduce((a,o)=>a+(o.total||0),0));
  const since=orders.length?new Date(orders[orders.length-1].ts).toLocaleDateString('ar-EG',{month:'long',year:'numeric'}):'—';
  const initial=name?esc(name.trim()[0]):svgIcon('user');
  app.innerHTML=`
  <div class="ptop">
   <div class="avatar">${initial}</div>
   <div><div class="nm">${name?esc(name):'ضيفنا العزيز'}</div><div class="ph" dir="ltr">${phone?esc(phone):'—'}</div>
    <span class="tier">${tierOf(orders.length)}</span></div>
  </div>
  ${tok?actionsCard():""}
  ${tok?`<div class="panel" style="margin-bottom:12px"><h2 style="margin-bottom:6px">✓ مسجل دخولك</h2>
   <div class="meta" style="margin-bottom:10px">حسابك محفوظ برقمك <b dir="ltr">${esc(phone)}</b> — تقدر تدخل عليه من أي جهاز</div>
   <button class="cta ghost" data-c="doLogout">تسجيل الخروج</button></div>
   <div class="panel" style="margin-bottom:12px"><h2 style="margin-bottom:6px">${svgIcon('mail')} إيميلك</h2>
    <div class="meta" style="margin-bottom:8px">اختياري. هنبعتلك عروض بس لو وافقت تحت، وتقدر تمسحه أو توقف العروض في أي وقت.</div>
    <input id="pEmail" type="email" inputmode="email" dir="ltr" autocomplete="email" placeholder="name@gmail.com" value="${esc(getEmail())}">
    ${consentBox('pMk',getMk())}
    ${getEmail()&&getMk()?`<div class="emhint">${getConf()?'✓ إيميلك مؤكد وهتوصلك العروض':`${svgIcon('clock')} مستني تأكيدك: افتح الإيميل اللي بعتناه ودوس على الزرار`}</div>`:''}
    <div id="pEmailMsg" class="err"></div>
    <button class="cta" id="pEmailBtn" data-c="saveProfileEmail">حفظ الإيميل</button></div>`
  :`<div class="panel" style="margin-bottom:12px"><h2 style="margin-bottom:6px">${authMode==='signup'?svgIcon('sparkle')+' اعمل حساب جديد':svgIcon('lock')+' سجل دخولك'}</h2>
   ${authMode==='signup'?'<label>الاسم</label><input id="aName" placeholder="اسمك">':''}
   <label>رقم الموبايل</label><input id="aPhone" inputmode="tel" placeholder="01xxxxxxxxx" value="${esc(phone)}">
   <label>كلمة السر</label><input id="aPass" type="password" placeholder="${authMode==='signup'?'8 حروف أو أرقام على الأقل':'كلمة السر'}">
   ${authMode==='signup'?`<label>الإيميل</label><input id="aEmail" type="email" inputmode="email" dir="ltr" autocomplete="email" placeholder="name@gmail.com">
   <div class="emhint">هنبعتلك كود 6 أرقام على الإيميل ده عشان نأكد حسابك.</div>${consentBox('aMk',false)}
   <label>كود دعوة (اختياري)</label><input id="aRef" dir="ltr" autocapitalize="characters" placeholder="AXXXXXXX" value="${esc(refFromUrl())}" style="text-align:center">`:''}
   <div class="err" id="eAuth"></div>
   <button class="cta" id="authBtn" data-c="${authMode==='signup'?'doSignup':'doLogin'}">${authMode==='signup'?'إنشاء الحساب':'دخول'}</button>
   ${authMode==='login'?'<button class="forgot" data-c="goForgot">نسيت كلمة السر؟</button>':''}
   <button class="cta ghost" data-c="toggleAuth">${authMode==='signup'?'عندك حساب؟ سجل دخولك':'جديد عندنا؟ اعمل حساب'}</button>
   ${authMode==='signup'?`<div id="aCodeBox" style="display:none;margin-top:14px;border-top:1px solid #e5e7eb;padding-top:12px">
    <label>كود التأكيد</label>
    <input id="aCode" inputmode="numeric" maxlength="6" dir="ltr" autocomplete="one-time-code" placeholder="000000" style="text-align:center;letter-spacing:8px;font-size:20px">
    <div class="emhint" id="aCodeMsg">بعتنالك كود 6 أرقام على إيميلك. اكتبه هنا عشان نكمّل.</div>
    <button class="cta" data-c="doVerifySignup">تأكيد الكود</button>
    <button class="cta ghost" id="aResendBtn" data-c="doResendCode">إعادة إرسال الكود</button>
   </div>`:''}</div>`}
  ${tok?`<div class="stats">
   <div class="stat"><div class="v">${orders.length}</div><div class="k">طلبات</div></div>
   <div class="stat"><div class="v">${fmtM(total)} ج</div><div class="k">إجمالي مشترياتك</div></div>
   <div class="stat"><div class="v">${since}</div><div class="k">عميل منذ</div></div>
  </div>
  <div class="sec"><h2>آخر طلباتك</h2></div>
  ${orders.length?`<div class="panel">
   ${orders.slice(0,5).map((o,oi)=>`<div class="ordrow" data-c="goHref" data-a1="track.html?o=${encodeURIComponent(o.id)}">
    <div><div class="t">${esc(o.id)} · ${esc((o.stores||[]).join('، ')||'أليكس شوب')}</div>
    <div class="d">${new Date(o.ts).toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'})} · ${o.items||0} منتجات</div></div>
    <div class="rb"><span class="amt">${fmtM(o.total)} ج</span>${o.lines&&o.lines.length?`<button class="ghostbtn" data-c="reorderStop" data-a1="@event" data-a2="@n:${oi}">${svgIcon('refresh')} اطلب تاني</button>`:''}<button class="ghostbtn" data-c="stopHref" data-a1="@event" data-a2="track.html?o=${encodeURIComponent(o.id)}&amp;rate=1">${svgIcon('star')} قيّم</button></div></div>`).join('')}
  </div>
  <div class="notecard">دوس على أي طلب عشان تتابع حالته.<br>طلباتك وبياناتك محفوظة على جهازك ده بس — مفيش حد يقدر يشوفها برقمك.</div>`
  :`<div class="empty">لسه مفيش طلبات من الجهاز ده ${svgIcon('seedling')}<br><br><button class="addbtn" data-c="go" data-a1="home">ابدأ أول طلب</button></div>
  <div class="notecard">أول ما تطلب، طلباتك هتتحفظ هنا على جهازك بس — مش على السيرفر.</div>`}`:''}`;
 }
 else if(state.view==='forgot'){
  app.innerHTML=`<button class="back" data-c="go" data-a1="profile">→ رجوع للدخول</button>
  ${fpSent
   ?`<div class="panel"><h2>${svgIcon('mail')} بص على إيميلك</h2>
     <div class="sub">لو الإيميل ده مسجل عندنا، هتلاقي رسالة فيها لينك تعيّن بيه كلمة سر جديدة. اللينك صالح 20 دقيقة وبيتستخدم مرة واحدة.</div>
     <div class="emhint">مش لاقي الرسالة؟ بص في مجلد الـ Spam، أو استنى شوية وجرّب تاني.</div>
     <button class="cta" data-c="go" data-a1="home">ارجع للمتجر</button></div>`
   :`<div class="panel"><h2>${svgIcon('lock')} نسيت كلمة السر</h2>
     <div class="sub">اكتب الإيميل اللي مسجل بيه حسابك، وهنبعتلك لينك تعيّن بيه كلمة سر جديدة.</div>
     <label>الإيميل</label><input id="fpEmail" type="email" inputmode="email" dir="ltr" autocomplete="email" placeholder="name@gmail.com">
     <div class="err" id="fpErr"></div>
     <button class="cta" id="fpBtn" data-c="doForgot">ابعت اللينك</button>
     <div class="emhint">اللينك بيبقى صالح 20 دقيقة وبيتستخدم مرة واحدة.</div></div>`}`;
 }
 else if(state.view==='wish'){
  const items=getWish().map(pid=>{const p=findProd(pid);return p?{s:{id:p.storeId,name:p.storeName},p}:null}).filter(Boolean);
  app.innerHTML=`<div class="panel"><h2>${svgIcon('heart')} المفضلة</h2><div class="sub">المنتجات اللي حفظتها. محفوظة على جهازك ده بس.</div></div>`+
   (items.length?items.map(({s,p})=>prodCard(s,p)).join(''):`<div class="emptyst"><div class="big">${svgIcon('heart')}</div><h3>مفيش حاجة في المفضلة</h3><p>دوس على القلب ♡ في أي منتج عشان تلاقيه هنا بسرعة.</p><button class="cta" style="width:auto;padding:12px 28px;display:inline-block" data-c="go" data-a1="home">اتفرج على المحلات</button></div>`);
 }
 else if(state.view==='support'){
  const waNum=SUPPORT_WA;
  const telLocal=waNum.startsWith('20')?'0'+waNum.slice(2):waNum;
  const savedName=(()=>{try{return localStorage.getItem('alexshop_name')||''}catch(e){return ''}})();
  const savedPhone=(()=>{try{return localStorage.getItem('alexshop_phone')||''}catch(e){return ''}})();
  app.innerHTML=`
  <div class="hero">
   <div class="kicker">الدعم الفني</div>
   <h2>محتاج مساعدة؟<br>إحنا معاك</h2>
   <p>راسلنا من هنا، أو كلمنا واتساب أو اتصل بينا — فريق أليكس شوب بيرد بسرعة.</p>
  </div>
  <div class="panel" style="margin-bottom:12px"><h2 style="margin-bottom:6px">${svgIcon('mail')} راسلنا من هنا</h2>
   <label>الاسم (اختياري)</label><input id="sName" placeholder="اسمك" value="${esc(savedName)}">
   <label>رقم الموبايل</label><input id="sPhone" inputmode="tel" placeholder="01xxxxxxxxx" value="${esc(savedPhone)}">
   <label>رسالتك</label><textarea id="sMsg" rows="3" placeholder="اكتب استفسارك أو مشكلتك…"></textarea>
   <div class="err" id="eSupp"></div>
   <button class="cta" id="suppBtn" data-c="sendSupport">ابعت الرسالة</button>
  </div>
  ${waNum?`<a class="bigbtn" target="_blank" rel="noopener" href="https://wa.me/${waNum}?text=${encodeURIComponent('السلام عليكم 👋 عندي استفسار عن أليكس شوب')}"><span class="ic">${svgIcon('chat')}</span><span><div class="t">واتساب الدعم</div><div class="d">أسرع رد — ابعت رسالتك وهنرد عليك</div></span></a>
  <a class="bigbtn" href="tel:${telLocal}"><span class="ic">${svgIcon('phone')}</span><span><div class="t">اتصال مباشر</div><div class="d" dir="ltr">${telLocal}</div></span></a>`:''}
  <a class="bigbtn" data-c="go" data-a1="suggest"><span class="ic">${svgIcon('bulb')}</span><span><div class="t">اقترح منتج</div><div class="d">مش لاقي حاجة؟ قولنا عليها</div></span></a>
  <a class="bigbtn" href="track.html"><span class="ic">${svgIcon('box')}</span><span><div class="t">مشكلة في طلب؟</div><div class="d">تابع حالة طلبك الأول من صفحة المتابعة</div></span></a>
  `;
 }
 else if(state.view==='suggest'){
  const sp=(()=>{try{return localStorage.getItem('alexshop_phone')||''}catch(e){return ''}})();
  app.innerHTML=`
  <button class="back" data-c="go" data-a1="home">→ رجوع</button>
  <div class="panel"><h2>${svgIcon('bulb')} اقترح منتج</h2>
   <div class="sub" style="color:var(--muted);margin:6px 0 10px">قولنا إيه المنتج اللي نفسك نوفّره، وهنحاول نضيفه.</div>
   <label>اسم المنتج</label><textarea id="gText" rows="2" maxlength="300" placeholder="مثال: جبنة رومي، زيت زيتون…"></textarea>
   <label>المحل (اختياري)</label><input id="gStore" maxlength="100" placeholder="لو عارف المحل">
   <label>رقم موبايلك (اختياري، لو عايزنا نرد عليك)</label><input id="gPhone" inputmode="tel" placeholder="01xxxxxxxxx" value="${esc(sp)}">
   <div class="err" id="eSg"></div>
   <button class="cta" id="sgBtn" data-c="sendSuggest">ابعت الاقتراح</button>
  </div>`;
 }
 else if(state.view==='settings'){
  const theme=getTheme(), area=getArea();
  app.innerHTML=`
  <div class="sec" style="margin-top:8px"><h2>الإعدادات</h2></div>
  <div class="panel">
   <div class="setrow"><div><div class="t">${svgIcon('moon')} مظهر الموقع</div><div class="d">داكن أو فاتح — على ذوقك</div></div>
    <div style="display:flex;gap:6px">
     <button class="${theme==='dark'?'gbtn':'ghostbtn'}" data-c="setTheme" data-a1="dark">داكن</button>
     <button class="${theme==='light'?'gbtn':'ghostbtn'}" data-c="setTheme" data-a1="light">فاتح</button>
    </div></div>
   <div style="padding-top:14px">
    <div class="t" style="font-weight:700;font-size:.92rem">${svgIcon('pin')} منطقتي</div>
    <div class="d" style="font-size:.74rem;color:var(--muted);margin:3px 0 8px">بتتملى تلقائي في عنوان التوصيل لما تطلب</div>
    <div style="display:flex;gap:8px">
     <input id="fArea" placeholder="مثال: العجمي — الهانوفيل" value="${esc(area)}">
     <button class="addbtn" style="white-space:nowrap" data-c="saveArea">حفظ</button>
    </div>
   </div>
  </div>
  ${getToken()?`<div class="panel" id="acctBox" style="margin-top:12px"><h3 style="margin:0 0 8px">${svgIcon('user')} حسابي</h3>
   <label class="d" style="font-size:.78rem;color:var(--muted)">الاسم</label>
   <div style="display:flex;gap:8px;margin:4px 0 12px"><input id="acName" maxlength="100" value="${esc((()=>{try{return localStorage.getItem('alexshop_name')||''}catch(e){return ''}})())}"><button class="addbtn" style="white-space:nowrap" data-c="acSaveName">حفظ</button></div>
   <label class="d" style="font-size:.78rem;color:var(--muted)">تغيير كلمة السر</label>
   <input id="acOld" type="password" autocomplete="current-password" placeholder="كلمة السر الحالية" style="margin:4px 0">
   <input id="acNew" type="password" autocomplete="new-password" placeholder="كلمة السر الجديدة (8 حروف على الأقل)" style="margin:4px 0">
   <button class="addbtn" style="width:100%;margin:6px 0 12px" data-c="acChangePw">تغيير كلمة السر</button>
   <button class="ghostbtn" style="width:100%;min-height:44px" data-c="acLogoutOthers">${svgIcon('lock')} سجّل خروج من باقي الأجهزة</button>
  </div>`:''}
  ${scratchSettingsHtml()}
  ${getToken()?'<div class="panel" id="refBox" style="margin-top:12px"><div class="notecard">...</div></div>':''}
  <a class="bigbtn" href="track.html?rewards=1"><span class="ic">${svgIcon('gift')}</span><span><div class="t">جوايزي</div><div class="d">كارت كشط بعد كل طلب + تحدي الأسبوع</div></span></a>
  <a class="bigbtn" href="track.html"><span class="ic">${svgIcon('box')}</span><span><div class="t">تابع طلبك</div><div class="d">برقم الطلب وموبايلك</div></span></a>
  ${getToken()?'<button class="ghostbtn" style="width:100%;margin-top:12px;min-height:44px" data-c="reqDelete">'+svgIcon('trash')+' اطلب حذف حسابي وبياناتي</button>':''}
  <div class="legal"><a href="privacy.html">سياسة الخصوصية</a><a href="terms.html">شروط الاستخدام</a><a href="help.html">مركز المساعدة</a></div>
  <div class="notecard">أليكس شوب © 2026 · صُنع بحب في العجمي ✦</div>`;
  loadReferral();armScratchCanvases(document.getElementById('scratchSettings'));
 }
}
async function applyDiscount(){
 const inp=document.getElementById('fDisc');
 const code=inp.value.trim();
 if(!code)return;
 if(!getToken()){
  const sc=scratchCardByCode(code);
  if(sc&&SCRATCH_LIVE){setDisc({code:sc.code,value:sc.value,min:0,pct:0,cap:0});render();return}
  setDisc(null);render();
  const m=document.getElementById('discMsg');
  if(m){m.textContent='كضيف، كود كارت الخدش بس هو اللي بيشتغل من نفس الجهاز. باقي أكواد الخصم للحسابات.';m.classList.add('show');}
  return;
 }
 const btn=document.getElementById('discBtn');btn.disabled=true;btn.textContent='بنشيك...';
 let errText=null;
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/check_discount_v2',{method:'POST',
   headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
   body:JSON.stringify({p_code:code,p_token:getToken()||null})});
  if(!r.ok)throw 0;
  const v=await r.json();
  if(v===null||typeof v!=='object'||typeof v.value!=='number'){
   setDisc(null);
   errText='الكود ده مش صح أو مش شغال دلوقتي';
  }else{
   setDisc({code:code.toUpperCase(),value:v.value,min:v.min||0,pct:v.pct||0,cap:v.cap||0});
  }
 }catch(e){
  errText='حصلت مشكلة في الاتصال. اتأكد من الإنترنت وجرب تاني.';
 }
 render();
 if(errText){
  const m=document.getElementById('discMsg');
  if(m){m.textContent=errText;m.classList.add('show');}
 }
}
function rmDisc(){setDisc(null);render()}
async function loadWelcome(){
 const tk=getToken();if(!tk)return;
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/my_welcome_code',{method:'POST',
   headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:tk})});
  if(!r.ok)return;
  const w=await r.json();
  const box=document.getElementById('welcomeBox');
  if(!box||!w||w.state!=='ready')return;
  const cur=getDisc();
  if(cur&&cur.code===String(w.code).toUpperCase())return;
  box.innerHTML='<div class="notecard" style="margin:8px 0">'+svgIcon('gift')+' عندك كود خصم '+fmtM(w.value)+' ج لطلبك الجاي (لطلبات '+fmtM(w.min)+' ج أو أكتر) <button class="addbtn" style="margin-top:6px" data-c="useWelcome" data-a1="'+String(w.code).replace(/[^A-Za-z0-9-]/g,'')+'">استخدم الكود</button></div>';
 }catch(e){}
}
function useWelcome(c){const i=document.getElementById('fDisc');if(i){i.value=c;applyDiscount()}}
async function sendSuggest(){
 const t=document.getElementById('gText').value.trim(),st=document.getElementById('gStore').value.trim(),
       ph=document.getElementById('gPhone').value.trim(),e=document.getElementById('eSg'),btn=document.getElementById('sgBtn');
 e.classList.remove('show');
 if(t.length<3){e.textContent='اكتب اسم المنتج الأول';e.classList.add('show');return}
 if(ph&&!/^01[0-9]{9}$/.test(ph.replace(/\s/g,''))){e.textContent='رقم الموبايل مش صحيح (أو سيبه فاضي)';e.classList.add('show');return}
 btn.disabled=true;btn.textContent='جاري الإرسال...';
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/submit_product_suggestion',{method:'POST',
   headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
   body:JSON.stringify({p_text:t,p_store:st||null,p_phone:ph||null})});
  const d=await r.json().catch(()=>null);
  if(!r.ok||!d||!d.ok)throw ((d&&d.msg)||0);
  document.getElementById('gText').value='';document.getElementById('gStore').value='';
  btn.textContent='✓ وصل اقتراحك — شكراً ليك';
  setTimeout(()=>{btn.disabled=false;btn.textContent='ابعت اقتراح تاني'},3000);
 }catch(x){
  btn.disabled=false;btn.textContent='ابعت الاقتراح';
  e.textContent=(typeof x==='string'&&x)?x:'حصلت مشكلة في الإرسال — جرّب تاني';e.classList.add('show');
 }
}
async function acRpc(name,body){const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});return r.json().catch(()=>null)}
async function acSaveName(){const v=(document.getElementById('acName').value||'').trim();if(!v){toast('اكتب الاسم');return}const d=await acRpc('update_my_name',{p_token:getToken(),p_name:v});if(d&&d.ok){try{localStorage.setItem('alexshop_name',d.name)}catch(e){}toast('اتحفظ الاسم ✓')}else if(d&&d.error==='invalid_session'){toast('جلستك خلصت — سجل دخولك تاني')}else toast('مقدرناش نحفظ الاسم، جرّب تاني')}
async function acChangePw(){const o=document.getElementById('acOld').value,n=document.getElementById('acNew').value;if(!o||!n){toast('املا الخانتين');return}if(n.length<8){toast('كلمة السر الجديدة لازم 8 حروف على الأقل');return}const d=await acRpc('change_my_password',{p_token:getToken(),p_old:o,p_new:n});if(d&&d.ok){document.getElementById('acOld').value='';document.getElementById('acNew').value='';toast('اتغيّرت كلمة السر ✓ وخرجنا باقي الأجهزة')}else{const e=d&&d.error;toast(e==='wrong_password'?'كلمة السر الحالية غلط':e==='too_many_attempts'?'محاولات كتير، جرّب بعد شوية':e==='weak_password'?'كلمة السر الجديدة لازم 8 حروف على الأقل':e==='invalid_session'?'جلستك خلصت — سجل دخولك تاني':'حصلت مشكلة، جرّب تاني')}}
async function acLogoutOthers(){if(!confirm('هنخرّجك من كل الأجهزة التانية. تكمّل؟'))return;const d=await acRpc('logout_other_devices',{p_token:getToken()});toast(d&&d.ok?'اتسجّل الخروج من باقي الأجهزة ✓':'حصلت مشكلة، جرّب تاني')}
function reqDelete(){if(!confirm('هنبعت للدعم طلب حذف حسابك وبياناتك. موافق؟'))return;go('support');setTimeout(()=>{const m=document.getElementById('sMsg');if(m)m.value='طلب حذف الحساب والبيانات: عايز أحذف حسابي وكل بياناتي من أليكس شوب.'},0)}
async function sendSupport(){
 const n=document.getElementById('sName').value.trim(),
       ph=document.getElementById('sPhone').value.trim(),
       m=document.getElementById('sMsg').value.trim(),
       e=document.getElementById('eSupp'),
       btn=document.getElementById('suppBtn');
 e.classList.remove('show');
 if(!/^01[0-9]{9}$/.test(ph.replace(/\s/g,''))){e.textContent='اكتب رقم موبايل صحيح (11 رقم يبدأ بـ 01)';e.classList.add('show');return}
 if(m.length<2){e.textContent='اكتب رسالتك الأول';e.classList.add('show');return}
 btn.disabled=true;btn.textContent='جاري الإرسال...';
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/submit_support_message',{method:'POST',
   headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
   body:JSON.stringify({p_name:n||null,p_phone:ph,p_message:m})});
  const d=await r.json().catch(()=>null);
  if(!r.ok||!d||!d.ok)throw ((d&&d.msg)||0);
  document.getElementById('sMsg').value='';
  try{localStorage.setItem('alexshop_phone',ph);if(n)localStorage.setItem('alexshop_name',n)}catch(_){}
  btn.textContent='✓ وصلت رسالتك — هنرد عليك قريب';
  setTimeout(()=>{btn.disabled=false;btn.textContent='ابعت الرسالة'},4000);
 }catch(x){
  btn.disabled=false;btn.textContent='ابعت الرسالة';
  e.textContent=(typeof x==='string'&&x)?x:'حصلت مشكلة في الإرسال — جرّب تاني أو كلمنا واتساب';
  e.classList.add('show');
 }
}
// ===== حساب العميل (دخول برقم الموبايل وكلمة سر) =====
let authMode='login';
let fpSent=false;
function getToken(){try{if(window.cookieMode&&window.cookieMode())return 'cookie';return localStorage.getItem('alexshop_token')||''}catch(e){return ''}}
// ===== مفتاح الطلب المكرر (idempotency) =====
// نفس السلة ونفس طريقة الدفع ونفس كود الخصم = نفس المفتاح، فأي إعادة إرسال بعد رد ضايع
// بتوصل لنفس الطلب بدل ما تعمل طلب تاني. أي تغيير في السلة بيغيّر التوقيع فيبقى مفتاح جديد.
const IDEM_PARAM = 'p_idem_key';   // آخر معامل في place_order: نص 8..100 حرف، وإلا بيتجاهله
const IDEM_READY = true;           // الدالة في الداتابيز بقت بتستقبله
function cartSig(items,pay,code){
 return JSON.stringify({p:pay||'',c:code||'',i:(items||[]).map(x=>[String(x.id),Number(x.qty)||0]).sort()});
}
function newKey(){
 try{ if(window.crypto&&crypto.randomUUID) return crypto.randomUUID(); }catch(e){}
 return 'k-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
}
function idemKey(sig){
 try{
  const cur=JSON.parse(localStorage.getItem('alexshop_idem')||'null');
  if(cur&&cur.sig===sig&&cur.key) return cur.key;
  const key=newKey();
  localStorage.setItem('alexshop_idem',JSON.stringify({sig:sig,key:key}));
  return key;
 }catch(e){ return newKey(); }
}
function clearIdem(){ try{ localStorage.removeItem('alexshop_idem'); }catch(e){} }
function saveSession(t,ph,n){try{localStorage.setItem('alexshop_token',t);localStorage.setItem('alexshop_phone',ph);if(n)localStorage.setItem('alexshop_name',n)}catch(e){}}
function toggleAuth(){authMode=authMode==='login'?'signup':'login';render()}
function goForgot(){fpSent=false;go('forgot')}
async function doForgot(){
 const inp=document.getElementById('fpEmail'),e=document.getElementById('fpErr'),btn=document.getElementById('fpBtn');
 const em=(inp&&inp.value||'').trim();
 if(e)e.classList.remove('show');
 if(!em||!EMAIL_RE.test(em)){if(e){e.textContent='اكتب إيميل صحيح';e.classList.add('show')}return}
 if(btn){btn.disabled=true;btn.textContent='بنبعت...'}
 let ok=false;
 try{const r=await fetch('/api/password/request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:em})});ok=r.ok}catch(_){}
 if(btn){btn.disabled=false;btn.textContent='ابعت اللينك'}
 if(!ok){if(e){e.textContent='حصلت مشكلة، جرّب تاني بعد شوية';e.classList.add('show')}return}
 fpSent=true;render();
}
function doLogin(){authSubmit('login_customer')}

// ---- أكواد الدعوة (خطوة 46) ----
function refFromUrl(){try{const m=/[?&]ref=(AX[A-Za-z0-9]{6})/.exec(location.search);return m?m[1].toUpperCase():''}catch(e){return ''}}
const REF_ST={pending:'سجّل — مستني أول طلب يتسلّم',rewarded:'✓ طلبه اتسلّم وخدت خصمك',rejected:'مش مؤهل'};
async function loadReferral(){
 const tk=getToken();if(!tk)return;
 const box=document.getElementById('refBox');if(!box)return;
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/my_referral',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:tk})});
  if(!r.ok)return;
  const d=await r.json();if(!d||!d.ok){return}
  const link=location.origin+'/?ref='+d.code;
  const msg='جرّب أليكس شوب، توصيل من محلات العجمي لباب بيتك 🛍\nسجّل بكود دعوتي '+d.code+' وسجّل من هنا: '+link;
  box.innerHTML=`<h2 style="margin-bottom:6px">${svgIcon('gift')} ادعي صحابك واكسب خصم ${d.pct}%</h2>
   <div class="d" style="font-size:.78rem;color:var(--muted);margin-bottom:10px;line-height:1.8">لما حد يسجّل بكودك وأول طلب ليه يتسلّم، بتاخد خصم ${d.pct}% على طلبك الجاي.</div>
   <div class="notecard" style="margin:0 0 10px;font-size:1.1rem;font-weight:800;letter-spacing:2px;color:var(--gold2)" dir="ltr">${esc(d.code)}</div>
   <a class="gbtn" style="display:block;text-align:center;text-decoration:none;padding:11px" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">${svgIcon('chat')} ابعت الدعوة على واتساب</a>
   ${(d.invitees&&d.invitees.length)?`<div style="margin-top:12px;font-size:.85rem">${d.invitees.map(x=>`<div class="setrow"><span>${esc(x.name)}</span><span style="color:var(--muted);font-size:.75rem">${REF_ST[x.status]||''}</span></div>`).join('')}</div>`:'<div class="notecard">لسه محدش سجّل بكودك.</div>'}`;
 }catch(e){}
}
async function loadRefReward(){
 const tk=getToken();if(!tk)return;
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/my_referral',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:tk})});
  if(!r.ok)return;
  const d=await r.json();
  const box=document.getElementById('refRewardBox');
  if(!box||!d||!d.ok)return;
  const w=(d.rewards||[]).find(x=>!x.used);if(!w)return;
  const cur=getDisc();if(cur&&cur.code===String(w.code).toUpperCase())return;
  box.innerHTML='<div class="notecard" style="margin:8px 0">'+svgIcon('gift')+' عندك خصم '+w.pct+'% (لحد '+fmtM(w.cap)+' ج) على الطلب ده، مكافأة دعوتك <button class="addbtn" style="margin-top:6px" data-c="useWelcome" data-a1="'+String(w.code).replace(/[^A-Za-z0-9-]/g,'')+'">استخدمه</button></div>';
 }catch(e){}
}
let pendingSignup=null,resendTimer=null;
function showCodeStep(){
 const b=document.getElementById('aCodeBox');if(b)b.style.display='block';
 const c=document.getElementById('aCode');if(c){c.value='';try{c.focus()}catch(e){}}
 const m=document.getElementById('aCodeMsg');if(m)m.textContent='بعتنالك كود 6 أرقام على '+(pendingSignup?pendingSignup.email:'إيميلك')+'. اكتبه هنا عشان نكمّل.';
 startResendCooldown(60);
}
function startResendCooldown(sec){
 const btn=document.getElementById('aResendBtn');if(!btn)return;
 if(resendTimer){clearInterval(resendTimer);resendTimer=null}
 let left=Math.max(0,Math.round(sec||60));
 if(!left){btn.disabled=false;btn.textContent='إعادة إرسال الكود';return}
 btn.disabled=true;btn.textContent='إعادة الإرسال بعد '+left+' ث';
 resendTimer=setInterval(()=>{left--;if(left<=0){clearInterval(resendTimer);resendTimer=null;btn.disabled=false;btn.textContent='إعادة إرسال الكود'}else{btn.textContent='إعادة الإرسال بعد '+left+' ث'}},1000);
}
async function doResendCode(){
 const p=pendingSignup;if(!p)return;
 const e=document.getElementById('eAuth');e.classList.remove('show');
 try{
  const r=await fetch('/api/signup/start',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:p.name,phone:p.phone,email:p.email,password:p.password})});
  const d=await r.json().catch(()=>null);
  if(!r.ok||!d||!d.ok){
   if(d&&d.error==='slow_down'){startResendCooldown(d.retry_after||60);e.textContent='استنى شوية قبل ما تبعت كود تاني';e.classList.add('show');return}
   const m={too_many:'محاولات كتير — جرّب بعد شوية',busy_try_later:'الإرسال مشغول دلوقتي — جرّب بعد شوية',mail_failed:'مقدرناش نبعت الإيميل — جرّب تاني',phone_taken:'الرقم ده مسجل قبل كده — جرّب تسجل دخولك'}[d&&d.error];
   throw (m||'حصلت مشكلة — جرّب تاني');
  }
  startResendCooldown(60);
  const msg=document.getElementById('aCodeMsg');if(msg)msg.textContent='بعتنالك كود جديد على '+p.email;
 }catch(x){e.textContent=(typeof x==='string'&&x)?x:'حصلت مشكلة — جرّب تاني';e.classList.add('show')}
}
async function doVerifySignup(){
 const p=pendingSignup;
 const e=document.getElementById('eAuth');e.classList.remove('show');
 if(!p){e.textContent='ابدأ التسجيل من الأول';e.classList.add('show');return}
 const el=document.getElementById('aCode');
 const code=(el?el.value:'').replace(/\D/g,'');
 if(code.length!==6){e.textContent='اكتب الكود اللي وصلك في الإيميل (6 أرقام)';e.classList.add('show');return}
 try{
  const r=await fetch('/api/signup/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({phone:p.phone,code:code,password:p.password,name:p.name})});
  const d=await r.json().catch(()=>null);
  if(!r.ok||!d||!d.ok){
   const m={wrong_code:'الكود مش صح — جرّب تاني',code_expired:'الكود انتهت صلاحيته — اطلب كود جديد',too_many_attempts:'محاولات كتير — اطلب كود جديد',no_code:'ابدأ التسجيل من الأول',phone_taken:'الرقم ده مسجل قبل كده — جرّب تسجل دخولك',weak_password:'كلمة السر لازم 8 حروف أو أرقام على الأقل'}[d&&d.error];
   throw (m||'حصلت مشكلة — جرّب تاني');
  }
  if(d.cookie&&window.cookieSessionSave){window.cookieSessionSave(d.phone,d.name||p.name)}else{saveSession(d.token,d.phone,d.name||p.name)}
  const tok=d.cookie?'cookie':d.token;
  try{const oldPh=localStorage.getItem('alexshop_phone');if(oldPh&&oldPh!==d.phone){localStorage.removeItem('alexshop_orders');localStorage.removeItem('alexshop_last_order')}}catch(_){}
  pendingSignup=null;
  if(p.email){try{await saveEmail(tok,p.email,!!p.mk);sendMail(tok,'')}catch(_){}}
  if(p.ref){try{await fetch(SUPABASE_URL+'/rest/v1/rpc/apply_referral',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:tok,p_code:p.ref})})}catch(_){}}
  authMode='login';render();toast('تم تأكيد حسابك ✓');
 }catch(x){e.textContent=(typeof x==='string'&&x)?x:'حصلت مشكلة — جرّب تاني';e.classList.add('show')}
}
function doSignup(){authSubmit('signup_customer')}
async function authSubmit(fn){
 const ph=document.getElementById('aPhone').value.trim().replace(/\s/g,''),
       pw=document.getElementById('aPass').value,
       nmEl=document.getElementById('aName'),
       nm=nmEl?nmEl.value.trim():'',
       emEl=document.getElementById('aEmail'),em=emEl?emEl.value.trim():'',mkEl=document.getElementById('aMk'),mk=!!(mkEl&&mkEl.checked),
       e=document.getElementById('eAuth'),
       btn=document.getElementById('authBtn');
 e.classList.remove('show');
 if(!/^01[0-9]{9}$/.test(ph)){e.textContent='اكتب رقم موبايل صحيح (11 رقم يبدأ بـ 01)';e.classList.add('show');return}
 if(fn==='signup_customer'&&pw.length<8){e.textContent='كلمة السر لازم تكون 8 حروف أو أرقام على الأقل';e.classList.add('show');return}
 if(fn==='signup_customer'&&nm.length<2){e.textContent='اكتب اسمك';e.classList.add('show');return}
 if(fn==='signup_customer'&&!em){e.textContent='اكتب إيميلك — هنبعتلك كود تأكيد عليه';e.classList.add('show');return}
 if(fn==='signup_customer'&&!EMAIL_RE.test(em)){e.textContent='اكتب إيميل صحيح';e.classList.add('show');return}
 if(fn==='signup_customer'&&mk&&!em){e.textContent='اكتب إيميلك الأول لو عايز توصلك العروض';e.classList.add('show');return}
 btn.disabled=true;btn.textContent='لحظة...';
 try{
  if(fn==='signup_customer'){
   // signup no longer creates the account here: we send a 6-digit code to the email first
   const r0=await fetch('/api/signup/start',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:nm,phone:ph,email:em,password:pw})});
   const d0=await r0.json().catch(()=>null);
   if(!r0.ok||!d0||!d0.ok){
    const m0={phone_taken:'الرقم ده مسجل قبل كده — جرّب تسجل دخولك',invalid_phone:'اكتب رقم موبايل صحيح',invalid_email:'اكتب إيميل صحيح',invalid_name:'اكتب اسمك',weak_password:'كلمة السر لازم 8 حروف أو أرقام على الأقل',slow_down:'استنى شوية قبل ما تبعت كود تاني',too_many:'محاولات كتير — جرّب بعد شوية',busy_try_later:'الإرسال مشغول دلوقتي — جرّب بعد شوية',mail_failed:'مقدرناش نبعت الإيميل — جرّب تاني'}[d0&&d0.error];
    btn.disabled=false;btn.textContent='إنشاء الحساب';
    e.textContent=(m0||'حصلت مشكلة — جرّب تاني');e.classList.add('show');return;
   }
   const rf0=document.getElementById('aRef');
   pendingSignup={name:nm,phone:ph,email:em,password:pw,mk:!!(mkEl&&mkEl.checked),ref:rf0?rf0.value.trim():''};
   btn.disabled=false;btn.textContent='إنشاء الحساب';
   showCodeStep();return;
  }
  const body={p_phone:ph,p_password:pw};
  // cookie session first (VULN-05); if that endpoint is missing we fall back to the old RPC
  let r=null,d=null,usedCookie=false;
  try{
   r=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'login',phone:ph,password:pw})});
   d=await r.json().catch(()=>null);
   if(d&&d.cookie===true)usedCookie=true;
  }catch(_){d=null}
  if(!usedCookie&&(!d||typeof d.ok==='undefined')){
   r=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+fn,{method:'POST',
    headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
    body:JSON.stringify(body)});
   d=await r.json().catch(()=>null);
  }
  if(!r.ok||!d||!d.ok){
   const m={wrong_credentials:'الرقم أو كلمة السر مش صح',phone_taken:'الرقم ده مسجل قبل كده — جرّب تسجل دخولك',invalid_phone:'اكتب رقم موبايل صحيح',weak_password:'كلمة السر ضعيفة — استخدم 8 حروف أو أرقام على الأقل ومش رقم موبايلك أو حاجة سهلة',too_many_attempts:'محاولات كتير — جرّب بعد شوية'}[d&&d.error];
   throw (m||'حصلت مشكلة — جرّب تاني');
  }
  try{const oldPh=localStorage.getItem('alexshop_phone');if(oldPh&&oldPh!==d.phone){localStorage.removeItem('alexshop_orders');localStorage.removeItem('alexshop_last_order')}}catch(_){}
  if(usedCookie){if(window.cookieSessionSave)window.cookieSessionSave(d.phone,d.name||nm)}else{saveSession(d.token,d.phone,d.name||nm)}
  const tok=usedCookie?'cookie':d.token;
  authMode='login';render();
 }catch(x){
  btn.disabled=false;btn.textContent=fn==='signup_customer'?'إنشاء الحساب':'دخول';
  e.textContent=(typeof x==='string'&&x)?x:'حصلت مشكلة — جرّب تاني';e.classList.add('show');
 }
}
function doLogout(){
 try{if(window.cookieMode&&window.cookieMode()&&window.cookieLogout)window.cookieLogout()}catch(e){}
 try{['alexshop_sess','alexshop_token','alexshop_name','alexshop_phone','alexshop_last_order','alexshop_orders','alexshop_email','alexshop_mk','alexshop_conf'].forEach(k=>localStorage.removeItem(k))}catch(e){}
 authMode='login';render();
}
async function checkSession(){
 const t=getToken();if(!t)return;
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/get_session',{method:'POST',
   headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
   body:JSON.stringify({p_token:t})});
  const d=await r.json().catch(()=>null);
  if(!d||!d.ok){try{['alexshop_sess','alexshop_token','alexshop_name','alexshop_phone','alexshop_last_order','alexshop_orders','alexshop_email','alexshop_mk','alexshop_conf'].forEach(k=>localStorage.removeItem(k))}catch(e){}render();return}
  try{localStorage.setItem('alexshop_phone',d.phone||'');if(d.name)localStorage.setItem('alexshop_name',d.name);localStorage.setItem('alexshop_email',d.email||'');localStorage.setItem('alexshop_mk',d.marketing?'1':'0');localStorage.setItem('alexshop_conf',d.confirmed?'1':'0')}catch(e){}
 }catch(e){}
}

// ===== v20: إيميل العميل (اختياري) + موافقة العروض (مش متعلّمة تلقائياً) =====
const EMAIL_RE=/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
function getEmail(){try{return localStorage.getItem('alexshop_email')||''}catch(e){return ''}}
function getConf(){try{return localStorage.getItem('alexshop_conf')==='1'}catch(e){return false}}
function sendMail(t,mode){try{if(window.cookieMode&&window.cookieMode()){fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'welcome',mode:mode||''})}).catch(()=>{})}else{fetch(SUPABASE_URL+'/functions/v1/welcome-email',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify(mode?{token:t,mode:mode}:{token:t})}).catch(()=>{})}}catch(e){}}
function sendConfirm(t){sendMail(t,'confirm')}
function getMk(){try{return localStorage.getItem('alexshop_mk')==='1'}catch(e){return false}}
function consentBox(id,on){return `<label class="consent"><input type="checkbox" id="${id}"${on?' checked':''}><span>أوافق أستلم عروض وأخبار أليكس شوب على إيميلي. هنبعتلك إيميل فيه زرار تأكيد الأول، ومفيش عروض من غيره (اختياري، وتقدر تلغي في أي وقت).</span></label>`}
async function saveEmail(token,email,mk){
 const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/set_my_email',{method:'POST',
  headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
  body:JSON.stringify({p_token:token,p_email:email,p_marketing:!!mk})});
 const d=await r.json().catch(()=>null);
 if(!r.ok||!d||!d.ok)throw new Error((d&&d.error)||'fail');
 try{localStorage.setItem('alexshop_email',d.email||'');localStorage.setItem('alexshop_mk',d.marketing?'1':'0');localStorage.setItem('alexshop_conf',d.confirmed?'1':'0')}catch(e){}
 return d;
}
async function saveProfileEmail(){
 const el=document.getElementById('pEmail'),ck=document.getElementById('pMk'),msg=document.getElementById('pEmailMsg'),btn=document.getElementById('pEmailBtn');
 const v=el.value.trim();
 msg.className='err';msg.style.display='none';
 if(v&&!EMAIL_RE.test(v)){msg.textContent='اكتب إيميل صحيح';msg.style.display='block';return}
 btn.disabled=true;btn.textContent='لحظة...';
 try{
  const d=await saveEmail(getToken(),v,v&&ck.checked);
  const need=!!(v&&d.marketing&&!d.confirmed);
  if(need)sendConfirm(getToken());
  msg.className='emok show';msg.style.display='block';msg.textContent=v?(need?'✓ اتحفظ. هنبعتلك إيميل فيه زرار تأكيد، دوس عليه عشان توصلك العروض':'✓ اتحفظ'):'✓ اتمسح الإيميل';
 }catch(e){msg.className='err';msg.textContent='حصلت مشكلة — جرّب تاني';msg.style.display='block'}
 btn.disabled=false;btn.textContent='حفظ الإيميل';
}
let geoBusy=false;
function useMyLocation(){
 if(geoBusy)return;
 const msg=document.getElementById('locMsg');
 if(!navigator.geolocation){msg.textContent='متصفحك مش بيدعم تحديد الموقع — طلبك هيكمل عادي من غيره';msg.className='locmsg warn';return}
 geoBusy=true;msg.textContent='⏳ بنحدد مكانك… لو ظهر طلب إذن الموقع اضغط «سماح»';msg.className='locmsg';
 const done=(ok,text)=>{geoBusy=false;
  const b=document.getElementById('locBtn'),m=document.getElementById('locMsg');
  if(!b||!m)return; // الصفحة اتقفلت أو اتنقلنا منها — مفيش حاجة تتعمل
  b.innerHTML=svgIcon('pin')+' '+(geoLat!=null?'حدّث مكاني':'استخدم مكاني');
  m.textContent=text;m.className='locmsg '+(ok?'ok':'warn');};
 const failFinal=()=>done(false,geoLat!=null
  ?'مقدرناش نحدّث مكانك دلوقتي — هنستخدم آخر مكان اتحدد ✓ ولو عايز تغيّره جرّب تاني'
  :'مقدرناش نحدد مكانك — جرّب تقف جنب شباك أو تطلع بره ودوس الزرار تاني. طلبك هيكمل عادي من غيره 📦');
 const failPerm=()=>done(false,'الموقع متقفول للمتصفح 🔒 عشان تفتحه في كروم أندرويد: دوس علامة القفل جمب لينك الموقع فوق ← «الأذونات» ← «الموقع» ← «سماح» وارجع دوس الزرار تاني. (آيفون: الإعدادات ← Safari ← الموقع ← «أثناء الاستخدام»). طلبك هيكمل عادي من غيره 📦');
 const tryNet=()=>navigator.geolocation.getCurrentPosition( // محاولة تانية أسرع من الشبكة
   pos2=>{geoLat=+pos2.coords.latitude.toFixed(6);geoLng=+pos2.coords.longitude.toFixed(6);
    done(true,'✓ اتحدد مكانك — هيتبعت مع طلبك للأدمن والكابتن');},
   failFinal,
   {enableHighAccuracy:false,timeout:12000,maximumAge:300000});
 navigator.geolocation.getCurrentPosition(
  pos=>{geoLat=+pos.coords.latitude.toFixed(6);geoLng=+pos.coords.longitude.toFixed(6);
   done(true,'✓ اتحدد مكانك — هيتبعت مع طلبك للأدمن والكابتن');},
  err=>{
   if(err&&err.code===1){failPerm();return}        // رافض الإذن — التعليمات بس اللي هتنفع
   if(err&&(err.code===2||err.code===3)){tryNet();return} // GPS مش متاح أو وقّت — جرّب الشبكة
   failFinal();
  },
  {enableHighAccuracy:true,timeout:12000,maximumAge:0});
}
// the tracking link with its token comes from the order email; the confirm screen links the
// plain tracking page, which answers status only

// ===== v30: عناوين محفوظة على الجهاز + مواعيد التوصيل =====
const K_ADDRS='alexshop_addrs';
function addrList(){try{const a=JSON.parse(localStorage.getItem(K_ADDRS)||'[]');return Array.isArray(a)?a.filter(x=>x&&typeof x.a==='string'&&x.a.length>=5).slice(0,6):[]}catch(e){return []}}
function addrSet(l){try{localStorage.setItem(K_ADDRS,JSON.stringify(l.slice(0,6)))}catch(e){}}
function addrDefault(area){const l=addrList();return l.length?l[0].a:area}
function addrPaint(){
 const box=document.getElementById('addrChips');if(!box)return;
 const l=addrList(),cur=(document.getElementById('fAddr')||{value:''}).value.trim();
 box.innerHTML=l.map((x,i)=>`<span style="display:inline-flex;gap:4px"><button type="button" class="achip${x.a===cur?' on':''}" data-c="addrPick" data-a1="@n:${i}">${x.l==='الشغل'?svgIcon('briefcase'):x.l==='البيت'?svgIcon('home'):svgIcon('pin')} ${esc(x.l)}</button>${x.a===cur?`<button type="button" class="achip" aria-label="مسح العنوان" data-c="addrDel" data-a1="@n:${i}">${svgIcon('trash')}</button>`:''}</span>`).join('');
}
function addrPick(i){const l=addrList();if(!l[i])return;document.getElementById('fAddr').value=l[i].a;addrPaint()}
function addrDel(i){const l=addrList();l.splice(i,1);addrSet(l);addrPaint()}
function addrAdd(){
 const v=document.getElementById('fAddr').value.trim(),lb=document.getElementById('addrLbl').value;
 const e=document.getElementById('eAddr');
 if(v.length<5){e.classList.add('show');return}
 e.classList.remove('show');
 const l=addrList().filter(x=>x.a!==v&&x.l!==lb);l.unshift({l:lb,a:v});addrSet(l);addrPaint();
}
function addrAfterOrder(a){ // أول طلب: نحفظ العنوان تلقائي
 try{const l=addrList();if(!l.length&&a.length>=5)addrSet([{l:'البيت',a:a}])}catch(e){}
}
function cairoHour(){try{return +new Intl.DateTimeFormat('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:'Africa/Cairo'}).format(new Date())}catch(e){return new Date().getHours()}}
const SLOTS=[['10-12','10 ص – 12 ظ'],['12-14','12 ظ – 2 م'],['14-16','2 – 4 م'],['16-18','4 – 6 م'],['18-20','6 – 8 م'],['20-22','8 – 10 م']];
function slotToggle(){
 const pick=(document.querySelector('input[name=slotm]:checked')||{}).value==='pick';
 document.getElementById('slotRow').style.display=pick?'flex':'none';
 document.getElementById('eSlot').classList.remove('show');
 if(pick)slotFill();
}
function slotFill(){
 const day=document.getElementById('slDay').value,h=cairoHour(),sel=document.getElementById('slHr');
 const opts=SLOTS.filter(x=>day==='tomorrow'||+x[0].split('-')[1]>h);
 sel.innerHTML=opts.length?opts.map(x=>`<option value="${x[0]}">${x[1]}</option>`).join(''):'<option value="">مفيش مواعيد النهارده — اختار بكره</option>';
}
function slotChoice(){
 if((document.querySelector('input[name=slotm]:checked')||{}).value!=='pick')return null;
 const day=document.getElementById('slDay').value,hr=document.getElementById('slHr').value;
 return hr?{day:day,slot:hr}:false;
}
async function placeOrder(){
 const tk=getToken();
 const guest=!tk;
 const n=document.getElementById('fName').value.trim(),
       ph=document.getElementById('fPhone').value.trim(),
       a=document.getElementById('fAddr').value.trim();
 let ok=true;
 const chk=(cond,id)=>{document.getElementById(id).classList.toggle('show',!cond);if(!cond)ok=false};
 chk(n.length>=2,'eName');chk(/^01[0-9]{9}$/.test(ph.replace(/\s/g,'')),'ePhone');chk(a.length>=5,'eAddr');
 const emV=(document.getElementById('fEmail')||{value:''}).value.trim(),mkV=!!(document.getElementById('fMk')||{}).checked;
 chk(!emV||EMAIL_RE.test(emV),'eEmail');
 const slc=slotChoice();chk(slc!==false,'eSlot');
 if(!ok)return;
 {const paySel=document.querySelector('input[name=pay]:checked');
  if(paySel&&paySel.value==='إنستاباي'){const refEl=document.getElementById('fPayRef');
   if(!refEl||!refEl.value.trim()){alert('حوّل إجمالي الطلب على إنستاباي الأول، واكتب الرقم المرجعي عشان الطلب يكمل.');if(refEl)refEl.focus();return}}}
 {const is=cartIssues();if(is.length){alert(is[0].msg);go('cart');return}}
 const btn=document.getElementById('orderBtn');btn.disabled=true;btn.textContent='جاري إرسال الطلب...';
  try{
 const c=getCart();let sub=0;
 const dead=c.filter(i=>!findProd(i.id));
 if(dead.length){btn.disabled=false;btn.textContent='أكّد الطلب';setCart(c.filter(i=>findProd(i.id)));alert('شيلنا من السلة منتجات مش متاحة دلوقتي. راجع السلة وجرّب تاني.');go('cart');return}
 const items=c.map(i=>{const p=findProd(i.id);sub+=p.price*i.qty;return{id:p.id,name:p.name,price:p.price,qty:i.qty,store:p.storeName,store_id:p.storeId}});
 const pay=document.querySelector('input[name=pay]:checked').value;
 const d=getDisc();
 sub=m2(sub);
 const disc=(guest&&!(d&&scratchCardByCode(d.code)&&SCRATCH_LIVE))?0:discAmount(sub); // الضيف: كارت الخدش بس
 const total=m2(Math.max(0,sub+fee()-disc));
 let svd=null;
  if(!guest&&(emV!==getEmail()||(emV&&mkV!==getMk()))){try{svd=await Promise.race([saveEmail(tk,emV,emV&&mkV),new Promise(z=>setTimeout(()=>z(null),4000))])}catch(e){}}
  const gl=guest?null:getGiftLine();
  const idem=idemKey(cartSig(items,pay,(d?d.code:'')+'|'+(gl?gl.code:'')));
  const payRef=((document.getElementById('fPayRef')||{value:''}).value||'').trim().slice(0,60);
  const orderBody=guest
   ?{p_customer_name:n,p_phone:ph.replace(/\s/g,''),p_address:a,p_payment:pay,p_items:items,p_subtotal:sub,p_fee:fee(),p_total:total,p_lat:geoLat,p_lng:geoLng,p_payment_ref:payRef||null,p_discount_code:(SCRATCH_LIVE&&d&&scratchCardByCode(d.code))?d.code:null}
   :{p_token:tk,p_customer_name:n,p_address:a+((payRef&&pay==='إنستاباي')?' — مرجع إنستاباي: '+payRef:''),p_payment:pay,p_items:items,p_subtotal:sub,p_fee:fee(),p_total:total,p_discount_code:d?d.code:null,p_lat:geoLat,p_lng:geoLng}; // place_order الحالي مبيستقبلش p_payment_ref، فالمرجع بيروح في العنوان للأدمن
  if(!guest)orderBody.p_gift_code=(gl&&gl.code)?gl.code:null;
  if(IDEM_READY&&idem&&idem.length>=8&&idem.length<=100)orderBody[IDEM_PARAM]=idem;
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+(guest?'place_guest_order':'place_order'),{method:'POST',
   headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
   body:JSON.stringify(orderBody)});
   if(!r.ok){
    const e=await r.json().catch(()=>null);
    const em=String((e&&e.message)||''),ed=String((e&&e.details)||'');
    btn.disabled=false;btn.textContent='أكّد الطلب';
    if(/code_invalid|code_min_not_met/.test(em)){setDisc(null);alert(em.includes('code_min_not_met')?'كود الخصم ده لطلبات 350 ج أو أكتر من المنتجات':'كود الخصم ده مش شغال دلوقتي. شيله وكمّل الطلب.');go('cart');return}
    if(em.includes('out_of_stock')){alert('المنتج '+ed+' نفد حالياً. شيله من السلة وكمّل.');go('cart');return}
    if(em.includes('store_external')){alert('منتجات '+ed+' بتتطلب من موقعه الرسمي. شيلها من السلة وكمّل.');go('cart');return}
    if(/store_closed|min_not_met/.test(em)){alert(em.includes('store_closed')?('المحل '+ed+' قفل دلوقتي. شيل منتجاته أو ارجع بعدين.'):('الحد الأدنى في '+ed.split('|')[0]+' '+(ed.split('|')[1]||'')+' ج. زوّد في السلة.'));go('cart');return}
    if(em.includes('unknown_item')){alert('في منتج في السلة مش متاح دلوقتي. شيله من السلة وجرّب تاني.');go('cart');return}
    if(em.includes('empty_cart')){alert('السلة فاضية. اختار منتجات الأول.');go('cart');return}
    if(em.includes('gift_invalid')){setGiftLine(null);alert('الهدية دي اتستخدمت قبل كده أو انتهت. شيلناها من السلة — كمّل الطلب.');go('cart');return}
    if(em.includes('gift_unavailable')){setGiftLine(null);alert('الهدية ('+ed+') مش متاحة دلوقتي. شيلناها من السلة، وتقدر تحوّلها لكوبون بقيمتها من صفحة الجوايز.');go('cart');return}
    if(guest&&(r.status===404||/place_guest_order|Could not find the function|PGRST202/i.test(em+ed))){alert('طلب الضيف لسه مش مفعّل على الموقع. سجل دخولك أو اعمل حساب وكمّل طلبك، أو كلمنا واتساب.');return}
    if(/guest_rate_limited|too_many_guest_orders/.test(em)){alert('طلبات ضيف كتير من الرقم أو الجهاز ده في وقت قصير. استنى شوية أو سجل دخولك.');return}
    if(em.includes('login_required')){try{localStorage.removeItem('alexshop_token')}catch(_){};alert('جلستك خلصت — سجل دخولك تاني');go('profile');return}
    if(em.includes('orders_paused')){alert('استلام الطلبات الجديدة متوقف مؤقتاً. جرّب تاني بعد شوية.');return}
    if(em.includes('too_many_pending')){alert('عندك 3 طلبات أو أكتر لسه ما اتسلمتش. استنى لما يوصلوا أو يتلغوا، وبعدها تقدر تطلب تاني.');return}
    if(em.includes('busy_try_later')){alert('الموقع زحمة دلوقتي والطلبات كتير. جرّب تاني بعد دقايق.');return}
    if(em.includes('too_many_orders')){alert('عملت طلبات كتير في آخر ساعة. جرّب تاني بعد شوية.');return}
    throw 0
   }
  const newId=await r.json();
  clearIdem();
  let slotTxt='',slotFail=false;
  if(slc&&guest){slotFail=true}
  if(slc&&!guest){
   try{
    const sr=await fetch(SUPABASE_URL+'/rest/v1/rpc/set_order_slot',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
     body:JSON.stringify({p_token:tk,p_order_id:newId,p_day:slc.day,p_slot:slc.slot})});
    const sd=await sr.json().catch(()=>null);
    if(sr.ok&&sd&&sd.ok){const lab=(SLOTS.find(x=>x[0]===slc.slot)||[])[1]||'';slotTxt=(slc.day==='today'?'النهارده ':'بكره ')+lab}else slotFail=true;
   }catch(e){slotFail=true}
  }
  if(d&&disc>0)markScratchUsed(d.code);
  setCart([]);setDisc(null);setGiftLine(null);geoLat=null;geoLng=null;
  if(svd&&svd.marketing&&!svd.confirmed)sendConfirm(tk);
  try{
   localStorage.setItem('alexshop_phone',ph);
   localStorage.setItem('alexshop_name',n);
   addrAfterOrder(a);
   localStorage.setItem('alexshop_last_order',String(newId));
   saveOrderRec({id:'AX-'+newId,ts:Date.now(),total:total,items:items.reduce((s,i)=>s+i.qty,0),stores:[...new Set(items.map(i=>i.store))],lines:c.map(i=>({id:i.id,qty:i.qty}))});
  }catch(e){}
  trackEvent('purchase',{currency:'EGP',value:total,transaction_id:'AX-'+newId,items:items.map(i=>({item_id:i.id,item_name:i.name,price:i.price,quantity:i.qty}))});
  go('confirm',{id:'AX-'+newId,oid:newId,guest:guest,name:n,phone:ph,total:total,payment:pay,discount:disc,slot:slotTxt,slotFail:slotFail,needWa:guest||getOrders().length<=1});
 }catch(e){
  btn.disabled=false;btn.textContent='أكّد الطلب';
  alert('حصلت مشكلة في إرسال الطلب. اتأكد من الإنترنت وجرب تاني.');
 }
}

// ===== v21: إلغاء الاشتراك من رابط الإيميل (?unsub=...) =====
(async function(){
 let t='';try{t=new URLSearchParams(location.search).get('unsub')||''}catch(e){}
 if(!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(t))return;
 const bx=document.createElement('div');
 bx.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:20px';
 bx.innerHTML='<div style="background:#16161c;color:#fff;border:1px solid #d4af37;border-radius:18px;padding:26px 22px;max-width:360px;text-align:center;line-height:1.9;font-family:inherit"><div id="unM">لحظة...</div><button id="unB" style="margin-top:16px;background:#d4af37;color:#111;border:none;border-radius:12px;padding:10px 26px;font-weight:800;font-family:inherit;display:none" data-c="removeSelf" data-a1="2">تمام</button></div>';
 document.body.appendChild(bx);
 const m=document.getElementById('unM'),b=document.getElementById('unB');
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/unsubscribe_email',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:t})});
  const d=await r.json().catch(()=>null);
  m.textContent=(r.ok&&d&&d.ok)?'✓ تم إلغاء اشتراكك. مش هتوصلك عروض ولا أخبار على الإيميل تاني. إيميلات طلبك (تأكيد الطلب وتحديثاته والتتبع) هتفضل توصلك زي ما هي.':'حصلت مشكلة — جرّب تاني بعد شوية.';
  if(r.ok&&d&&d.ok){try{localStorage.setItem('alexshop_mk','0')}catch(e){}}
 }catch(e){m.textContent='حصلت مشكلة في الاتصال — جرّب تاني.'}
 b.style.display='inline-block';
 try{history.replaceState(null,'',location.pathname)}catch(e){}
})();

// ===== v23: تأكيد الإيميل من رابط الإيميل (?confirm=...) =====
(async function(){
 let t='';try{t=new URLSearchParams(location.search).get('confirm')||''}catch(e){}
 if(!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(t))return;
 const bx=document.createElement('div');
 bx.style.cssText='position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;padding:20px';
 bx.innerHTML='<div style="background:#16161c;color:#fff;border:1px solid #d4af37;border-radius:18px;padding:26px 22px;max-width:360px;text-align:center;line-height:1.9;font-family:inherit"><div id="cfM">لحظة...</div><button id="cfB" style="margin-top:16px;background:#d4af37;color:#111;border:none;border-radius:12px;padding:10px 26px;font-weight:800;font-family:inherit;display:none" data-c="removeSelf" data-a1="2">تمام</button></div>';
 document.body.appendChild(bx);
 const m=document.getElementById('cfM'),b=document.getElementById('cfB');
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/confirm_email',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:t})});
  const d=await r.json().catch(()=>null);
  m.textContent=(r.ok&&d&&d.ok)?'✓ تمام، إيميلك اتأكد. هتوصلك عروض أليكس شوب، وتقدر تلغي في أي وقت.':'حصلت مشكلة — جرّب تاني بعد شوية.';
  if(r.ok&&d&&d.ok){try{localStorage.setItem('alexshop_conf','1')}catch(e){}}
 }catch(e){m.textContent='حصلت مشكلة في الاتصال — جرّب تاني.'}
 b.style.display='inline-block';
 try{history.replaceState(null,'',location.pathname)}catch(e){}
})();
{const b=document.createElement('div');b.id='instBar';b.innerHTML='<span class="ic" style="font-size:1.4rem">'+svgIcon('install')+'</span><span class="t">ثبّت أليكس شوب على موبايلك وافتحه بضغطة</span><button class="go" data-c="instGo">ثبّت التطبيق</button><button class="x" aria-label="إغلاق" data-c="instX">✕</button>';document.body.appendChild(b)}
{const m=/[#&]s=([^&]+)/.exec(location.hash||'');const pm=/[#&]p=([^&]+)/.exec(location.hash||'');
 if(m&&pm)state={view:'product',arg:decodeURIComponent(m[1])+'/'+decodeURIComponent(pm[1])};
 else if(m)state={view:'store',arg:decodeURIComponent(m[1])}
{const h=location.hash||'';if(/(^|[#&])cart\b/.test(h))state={view:'cart'}}}
render();
loadStores();
checkSession();
loadActions();
