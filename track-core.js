// ================== إعدادات قاعدة البيانات ==================
const SUPABASE_URL='https://uwovnuhwayekvcwkulgx.supabase.co';
const SUPABASE_KEY='sb_publishable_OQlxqtmGtmhQOjRdjFmsNA_sHMpAMUy';
// رقم واتساب الدعم بالكود الدولي من غير + ومن غير أصفار الأول — مثال: 201012345678
// لو سيبته فاضي زرار الدعم مش هيظهر
const SUPPORT_WA='201202255463';
// ============================================================
const STEPS=['جديد','مقبول','جاري تجهيز طلبك','جاهز للاستلام أو التسليم','اتجهز','خرج للتوصيل','اتسلّم'];
// أيقونات SVG بدل الإيموجي: بعض هواتف أندرويد بتطلع مربع فاضي مكان الرمز
const ICONS=['box','check','fire','bag','check','bolt','trophy'];
function ico(n,cls){try{return window.svgIcon?window.svgIcon(n,cls):''}catch(e){return ''}}
function esc(s){return String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
function m2(n){return Math.round((Number(n)||0)*100)/100}
function fmtM(n){return String(m2(n))}
function orderNum(v){v=String(v).trim().toUpperCase().replace(/^AX[-\s]?/,'').replace(/\D/g,'');return v?parseInt(v,10):null}
function waNum(p){let d=String(p).replace(/\D/g,'');if(d.startsWith('0'))d='2'+d;return d}
function sessionToken(){
 try{
  if(window.cookieMode&&window.cookieMode())return 'cookie';
  return localStorage.getItem('alexshop_token')||'';
 }catch(e){return ''}
}
const LOGIN_MSG='سجل دخولك الأول عشان تشوف حالة طلبك — بنعرض الطلب لصاحبه بس.';
async function track(){
 const id=orderNum(document.getElementById('fOrder').value);
 const err=document.getElementById('errMsg');err.classList.remove('show');
 document.getElementById('result').innerHTML='';
 if(!id){err.textContent='اكتب رقم الطلب.';err.classList.add('show');return}
 const tok=sessionToken();
 if(!tok){err.textContent=LOGIN_MSG;err.classList.add('show');return}
 const btn=document.getElementById('trackBtn');btn.disabled=true;btn.textContent='بنبحث...';
 try{
  const r=await fetch('/api/track',{method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify(tok==='cookie'?{p_id:id}:{p_id:id,p_token:tok})});
  if(r.status===401){
   err.textContent=LOGIN_MSG;err.classList.add('show');btn.disabled=false;btn.textContent='شوف الحالة';return;
  }
  if(r.status===429){
   let e=null;try{e=await r.json()}catch(_){}
   err.textContent=(e&&e.message)||'محاولات كتير في وقت قصير. استنى شوية وجرب تاني.';
   err.classList.add('show');btn.disabled=false;btn.textContent='شوف الحالة';return;
  }
  if(!r.ok)throw 0;
  const o=await r.json();
  if(!o){err.classList.add('show');return}
  try{localStorage.setItem('alexshop_last_order',String(o.id))}catch(e){}
  renderOrder(o);
 }catch(e){
  err.textContent='حصلت مشكلة في الاتصال. اتأكد من الإنترنت وجرب تاني.';
  err.classList.add('show');
 }
 btn.disabled=false;btn.textContent='شوف الحالة';
}
function renderOrder(o){
 const isCancelled=(o.status==='ملغي');
 const idx=STEPS.indexOf(o.status);
 let html='<div id="approvalBox"></div><div class="panel" style="text-align:center">';
 html+='<p style="color:#666">رقم الطلب:</p><div class="onum">AX-'+o.id+'</div>';
 html+='<div class="meta">'+ico('clock')+' '+new Date(o.created_at).toLocaleString('ar-EG')+'</div>';
 if(!isCancelled)html+='<div class="meta" style="margin-top:6px;font-weight:800">'+ico('clock')+' موعد التوصيل: '+(o.delivery_slot?esc(o.delivery_slot):'في أقرب وقت')+'</div>';
 if(isCancelled){
  html+='<div class="cancelled">'+ico('close')+' الطلب ده اتلغى. لو عندك استفسار كلمنا.</div>';
 }else{
  html+='<div class="steps">'+STEPS.map((s,i)=>
   '<div class="step '+(i<=idx?'done':'')+'"><div class="dot">'+(i<idx?'✓':ICONS[i])+'</div><p>'+s+'</p></div>'
  ).join('')+'</div>';
  if(o.status==='جاري تجهيز طلبك')html+='<div class="meta" style="margin-top:8px">المتجر بيجهّز طلبك دلوقتي '+ico('fire')+'</div>';
  else if(o.status==='جاهز للاستلام أو التسليم')html+='<div class="meta" style="margin-top:8px">طلبك اتجهز ومستني الكابتن يتحرك '+ico('bag')+'</div>';
  else if(idx===0)html+='<div class="meta" style="margin-top:8px">طلبك اتسجّل وبنراجعه '+ico('check')+'</div>';
  else if(idx===1)html+='<div class="meta" style="margin-top:8px">طلبك اتقبل وبنجهزه '+ico('bag')+'</div>';
  else if(idx===2)html+='<div class="meta" style="margin-top:8px">طلبك اتجهز ومستني الكابتن يتحرك '+ico('bag')+'</div>';
  else if(idx===3)html+='<div class="meta" style="margin-top:8px">الطلب خرج للتوصيل، في الطريق ليك '+ico('bolt')+'</div>';
  else if(idx===4)html+='<div class="meta" style="margin-top:8px">اتسلّم! بالهنا والشفا '+ico('trophy')+'</div>';
 }
 if(!isCancelled&&(o.driver_name||o.driver_phone)){
  html+='<div class="driver"><div class="dname">'+ico('bolt')+' المندوب اللي جايلك: <b>'+esc(o.driver_name||'')+'</b></div>';
  if(o.driver_phone){
   html+='<div class="dbtns"><a class="dbtn" href="tel:'+esc(o.driver_phone)+'">'+ico('phone')+' اتصل بالمندوب</a>'
        +'<a class="dbtn wa" target="_blank" rel="noopener" href="https://wa.me/'+waNum(o.driver_phone)+'">'+ico('chat')+' واتساب</a></div>';
  }
  html+='</div>';
 }
 // رقم الطلب + الموبايل بيرجعوا حالة الطلب بس. تفاصيل السلة بتيجي من لينك التوكن.
 if(Array.isArray(o.items)&&o.items.length){
  html+='<div style="text-align:right;margin-top:14px"><b>الأصناف:</b>';
  html+='<div class="items">'+o.items.map(x=>esc(x.name)+' × '+x.qty+' ('+fmtM(x.price*x.qty)+' ج) — '+esc(x.store||'')).join('<br>')+'</div>';
  html+='<div class="tot">الإجمالي: '+fmtM(o.total)+' ج</div>';
  html+='<div class="meta">شامل توصيل '+fmtM(o.fee||0)+' ج'+(o.discount>0?' + خصم −'+fmtM(o.discount)+' ج':'')+'</div></div>';
 }else{
  html+='<div class="meta" style="margin-top:14px">تفاصيل الطلب والأصناف في لينك التتبع اللي وصلك بعد الطلب. لو مش لاقيه كلمنا.</div>';
 }
 html+='<button class="cta" data-c="track">'+ico('refresh')+' تحديث الحالة</button>';
 html+='<div id="rateBox"></div>';
 html+='</div>';
 document.getElementById('result').innerHTML=html;
 initRating(o,{id:orderNum((document.getElementById('fOrder')||{}).value)});
 loadApproval(o.id);
}
// لو جاي من صفحة التأكيد، عبّي رقم الطلب لوحده
try{
 const q=new URLSearchParams(location.search);
 const o=q.get('o');
 if(o)document.getElementById('fOrder').value=o;
 if(o){ if(sessionToken())track(); else {const e=document.getElementById('errMsg');if(e){e.textContent=LOGIN_MSG;e.classList.add('show')}} }
}catch(e){}
// زرار الدعم العائم (بيظهر لو رقم الدعم متسجل فوق)
if(SUPPORT_WA){
 const a=document.createElement('a');
 a.className='fab';
 a.href='https://wa.me/'+SUPPORT_WA+'?text='+encodeURIComponent('السلام عليكم 👋 عندي استفسار عن طلبي من أليكس شوب');
 a.target='_blank';
 a.title='كلم الدعم واتساب';
 // أيقونة SVG بدل الإيموجي: بعض هواتف أندرويد بتطلع مربع فاضي مكان الرمز
 a.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.6 11.7c0 3.9-3.8 7.1-8.6 7.1-1 0-2-.15-2.9-.42L4 20l1.32-3.5a6.7 6.7 0 0 1-1.92-4.8c0-3.9 3.8-7.1 8.6-7.1s8.6 3.2 8.6 7.1z"/><path d="M8.6 11.7h.01M12 11.7h.01M15.4 11.7h.01"/></svg>';
 document.body.appendChild(a);
}
