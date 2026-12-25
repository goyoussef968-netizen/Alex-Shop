// ===== ترقية التتبع: رابط آمن بالتوكن + Timeline بالمراحل السبع =====
const STAGES7=[
 {label:'تم استلام طلبك',icon:'box',db:'جديد'},
 {label:'جارٍ مراجعة الطلب',icon:'search',db:'جديد'},
 {label:'تم تأكيد الطلب',icon:'check',db:'مقبول'},
 {label:'جاري تجهيز طلبك',icon:'bag',db:'اتجهز'},
 {label:'الطلب في الطريق إليك',icon:'bolt',db:'خرج للتوصيل'},
 {label:'تم تسليم طلبك بنجاح',icon:'trophy',db:'اتسلّم'}];
// أيقونات SVG بدل الإيموجي
function tico(n){try{return window.svgIcon?window.svgIcon(n):''}catch(e){return ''}}
const STATUS_IDX={'جديد':1,'مقبول':2,'جاري تجهيز طلبك':3,'جاهز للاستلام أو التسليم':3,'اتجهز':3,'خرج للتوصيل':4,'اتسلّم':5};
function stageTime(o,s){
 if(s.db==='جديد')return o.created_at;
 const h=(o.history||[]).find(x=>x.status===s.db);
 return h?h.at:null;
}
function timelineHTML(o){
 const cur=STATUS_IDX[o.status];
 if(cur==null)return '';
 const doneCount=(o.status==='اتسلّم')?6:cur;
 return '<div class="tl">'+STAGES7.map((s,i)=>{
  const cls=i<doneCount?'done':(i===doneCount?'cur':'todo');
  const t=stageTime(o,s);
  const when=i<doneCount&&t?new Date(t).toLocaleString('ar-EG'):(i===doneCount?(t?new Date(t).toLocaleString('ar-EG'):'الآن — بنشتغل على طلبك'):'');
  return '<div class="tlrow '+cls+'"><div class="tldot">'+(i<doneCount?tico('check'):tico(s.icon))+'</div><div class="tlbody"><div class="tlt">'+s.label+'</div>'+(when?'<div class="tlwhen">'+tico('clock')+' '+when+'</div>':'')+'</div></div>';
 }).join('')+'</div>';
}
function renderTokenOrder(o){
 const isCancelled=(o.status==='ملغي');
 let html='<div id="approvalBox"></div><div class="panel" style="text-align:center">';
 html+='<p style="color:#666">رقم الطلب:</p><div class="onum">AX-'+o.id+'</div>';
 html+='<div class="meta">'+tico('clock')+' '+new Date(o.created_at).toLocaleString('ar-EG')+'</div>';
 if(!isCancelled)html+='<div class="meta" style="margin-top:6px;font-weight:800">'+tico('clock')+' موعد التوصيل: '+(o.delivery_slot?esc(o.delivery_slot):'في أقرب وقت')+'</div>';
 if(isCancelled){
  html+='<div class="cancelled">'+tico('close')+' الطلب ده اتلغى. لو عندك استفسار كلمنا.</div>';
 }else{
  html+=timelineHTML(o);
 }
 if(!isCancelled&&(o.driver_name||o.driver_phone)){
  html+='<div class="driver"><div class="dname">'+tico('bolt')+' المندوب اللي جايلك: <b>'+esc(o.driver_name||'')+'</b></div>';
  if(o.driver_phone){
   html+='<div class="dbtns"><a class="dbtn" href="tel:'+esc(o.driver_phone)+'">'+tico('phone')+' اتصل بالمندوب</a>'
        +'<a class="dbtn wa" target="_blank" rel="noopener" href="https://wa.me/'+waNum(o.driver_phone)+'">'+tico('chat')+' واتساب</a></div>';
  }
  html+='</div>';
 }
 html+='<div style="text-align:right;margin-top:14px"><b>الأصناف:</b>';
 html+='<div class="items">'+(o.items||[]).map(x=>esc(x.name)+' × '+x.qty+' ('+fmtM(x.price*x.qty)+' ج) — '+esc(x.store||'')).join('<br>')+'</div>';
 html+='<div class="tot">الإجمالي: '+fmtM(o.total)+' ج</div>';
 html+='<div class="meta">شامل توصيل '+fmtM(o.fee||0)+' ج'+(o.discount>0?' + خصم −'+fmtM(o.discount)+' ج':'')+'</div></div>';
 html+='<button class="cta" data-c="refreshTrack">'+tico('refresh')+' تحديث الحالة</button>';
 html+='<div id="rateBox"></div>';
 html+='</div>';
 document.getElementById('result').innerHTML=html;
 initRating(o,{token:new URLSearchParams(location.search).get('t')});
 loadApproval(o.id);
}
async function fetchByToken(tok){
 const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/get_order_by_token',{method:'POST',
  headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
  body:JSON.stringify({p_token:tok})});
 if(!r.ok)return null;
 return await r.json();
}
async function loadByToken(first){
 const res=document.getElementById('result');
 if(first)res.innerHTML='<div class="panel" style="text-align:center">بنحمّل حالة طلبك...</div>';
 try{
  const o=await fetchByToken(window.__tok);
  if(!o){
   const lp=document.getElementById('lookupPanel');if(lp)lp.style.display='';
   res.innerHTML='<div class="panel" style="text-align:center"><div class="cancelled">الرابط ده مش شغال أو الطلب مش موجود. جرّب برقم الطلب من النموذج، أو سجل دخولك بنفس الحساب اللي طلبت بيه.</div></div>';
   return;
  }
  renderTokenOrder(o);window.__st=o.status;
 }catch(e){
  res.innerHTML='<div class="panel" style="text-align:center">حصلت مشكلة في الاتصال. حدّث الصفحة وجرب تاني.</div>';
 }
}
function refreshTrack(){ if(window.__tok)loadByToken(false); else track(); }
// وضع الرابط الآمن (?t=...)
try{
 const t=new URLSearchParams(location.search).get('t');
 if(t&&/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(t)){
  window.__tok=t;
  const lp=document.getElementById('lookupPanel');if(lp)lp.style.display='none';
  loadByToken(true);
 }
}catch(e){}
