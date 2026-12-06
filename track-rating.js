// ===== تقييمات العملاء =====
const RATE_CATS=[
 ['delivery','🛵 التوصيل','سرعة المندوب ومعاملته'],
 ['service','💬 الخدمة','تعامل المحل وخدمة العملاء'],
 ['preparation','👨‍🍳 التحضير','تجهيز الطلب وترتيبه'],
 ['quality','🛒 جودة المنتجات','المنتجات زي ما توقعتها؟'],
 ['app','📱 سهولة الطلب','تجربتك وانت بتطلب من الموقع']];
let RATE_IDENT=null,RATE_SEL={},RATE_BUSY=false;
async function rateRpc(fn,body){
 const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+fn,{method:'POST',
  headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY,'Content-Type':'application/json'},
  body:JSON.stringify(body)});
 if(!r.ok)throw 0; return r.json();
}
function rateIdentBody(){
 return RATE_IDENT&&RATE_IDENT.token?{p_token:RATE_IDENT.token,p_id:null,p_phone:null}
  :{p_token:null,p_id:RATE_IDENT?RATE_IDENT.id:null,p_phone:RATE_IDENT?RATE_IDENT.phone:null};
}
function starsText(v){if(v==null)return '—';const f=Math.round(v);return '★★★★★'.slice(0,f)+'☆☆☆☆☆'.slice(0,5-f)}
function rateFormHTML(rating){
 RATE_SEL={};
 let rows=RATE_CATS.map(c=>{
  const v=rating?rating[c[0]]:null; RATE_SEL[c[0]]=v||0;
  return '<div class="rrow"><div class="rlab">'+c[1]+'<small>'+c[2]+'</small></div>'
   +'<div class="stars" data-cat="'+c[0]+'">'
   +[1,2,3,4,5].map(n=>'<button type="button" data-n="'+n+'" class="'+(v&&n<=v?'on':'')+'" data-c="ratePick" data-a1="'+c[0]+'" data-a2="@n:'+n+'">★</button>').join('')
   +'</div></div>'}).join('');
 return '<div class="ratebox"><h3>⭐ قيّم تجربتك</h3><p class="rsub">رأيك بيفرق معانا وبيساعدنا نطوّر الخدمة على طول</p>'
  +rows
  +'<textarea id="rateComment" rows="2" maxlength="500" placeholder="عندك أي ملحوظة؟ اكتبها هنا (اختياري)">'+(rating&&rating.comment?esc(rating.comment):'')+'</textarea>'
  +'<button class="cta" id="rateSend" data-c="rateSubmit">ابعت التقييم</button>'
  +'<div class="rmsg" id="rateMsg"></div></div>';
}
function ratePick(cat,n){
 RATE_SEL[cat]=n;
 document.querySelectorAll('.stars[data-cat="'+cat+'"] button').forEach(b=>{
  b.classList.toggle('on',parseInt(b.dataset.n,10)<=n)});
}
function ratedHTML(r){
 const chips=RATE_CATS.filter(c=>r[c[0]]!=null).map(c=>'<span>'+c[1]+': '+r[c[0]]+' ★</span>').join('');
 return '<div class="ratebox"><div class="rated-view"><h3 style="margin-bottom:2px">شكرًا على تقييمك! 🎉</h3>'
  +'<div class="big">'+starsText(r.overall)+'</div>'
  +'<div style="color:#6b7280;font-size:.85rem">تقييمك العام: <b>'+r.overall+'</b> من 5</div>'
  +(chips?'<div class="rchips">'+chips+'</div>':'')
  +(r.comment?'<p style="margin:10px 0 2px;color:#374151;font-size:.9rem">“'+esc(r.comment)+'”</p>':'')
  +'<button class="cta ghost" style="margin-top:10px" data-c="rateEdit">✏️ عدّل التقييم</button>'
  +'</div></div>';
}
let RATE_LAST=null;
async function initRating(o,ident){
 const box=document.getElementById('rateBox');
 if(!box)return;
 RATE_IDENT=ident;
 if(!o||o.status!=='اتسلّم'){box.innerHTML='';return}
 box.innerHTML='<div class="ratebox"><p class="rsub" style="margin:0">جاري تحميل التقييم...</p></div>';
 try{
  const d=await rateRpc('get_order_rating',rateIdentBody());
  if(!d||!d.ok){box.innerHTML='';return}
  RATE_LAST=d.rating||null;
  box.innerHTML=d.rated&&d.rating?ratedHTML(d.rating):rateFormHTML(null);
  if(new URLSearchParams(location.search).get('rate')==='1'){
   setTimeout(()=>box.scrollIntoView({behavior:'smooth',block:'center'}),350);}
 }catch(e){box.innerHTML=''}
}
function rateEdit(){
 const box=document.getElementById('rateBox'); if(!box)return;
 box.innerHTML=rateFormHTML(RATE_LAST);
}
async function rateSubmit(){
 if(RATE_BUSY)return;
 const msg=document.getElementById('rateMsg');
 const body=rateIdentBody();
 let any=false;
 RATE_CATS.forEach(c=>{const v=RATE_SEL[c[0]]||0;body['p_'+c[0]]=v?v:null;if(v)any=true});
 if(!any){msg.style.color='#b91c1c';msg.textContent='دوس على النجوم وقيّم حاجة واحدة على الأقل ⭐';return}
 body.p_comment=(document.getElementById('rateComment')||{}).value||'';
 RATE_BUSY=true;
 const btn=document.getElementById('rateSend'); if(btn){btn.disabled=true;btn.textContent='بيتبعت...'}
 try{
  const d=await rateRpc('submit_order_rating',body);
  if(d&&d.ok){
   const g=await rateRpc('get_order_rating',rateIdentBody());
   RATE_LAST=g&&g.rating?g.rating:null;
   const box=document.getElementById('rateBox');
   if(box&&RATE_LAST)box.innerHTML=ratedHTML(RATE_LAST);
   else if(box)box.innerHTML='<div class="ratebox"><div class="rated-view"><h3>شكرًا على تقييمك! 🎉</h3></div></div>';
  }else{
   msg.style.color='#b91c1c';
   msg.textContent=d&&d.error==='not_delivered'?'التقييم بيفتح بعد ما الطلب يوصلك':'حصلت مشكلة — جرّب تاني';
   if(btn){btn.disabled=false;btn.textContent='ابعت التقييم'}
  }
 }catch(e){
  msg.style.color='#b91c1c';msg.textContent='حصلت مشكلة في الاتصال — جرّب تاني';
  if(btn){btn.disabled=false;btn.textContent='ابعت التقييم'}
 }
 RATE_BUSY=false;
}
