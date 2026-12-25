// ===== اقتراح البديل على صفحة التتبع =====
function custTok(){try{if(window.cookieMode&&window.cookieMode())return 'cookie';return localStorage.getItem('alexshop_token')||''}catch(e){return ''}}
let APR=null, APR_ORDER=null, APR_MSG='';
// أيقونات SVG بدل الإيموجي
function aico(n){try{return window.svgIcon?window.svgIcon(n):''}catch(e){return ''}}
async function loadApproval(orderId){
 APR_ORDER=orderId;
 const box=document.getElementById('approvalBox'); if(!box)return;
 if(!custTok()){
  box.innerHTML='<div class="notice">'+aico('bell')+' لو المتجر اقترح بديل لصنف في طلبك، سجّل دخولك من <a href="index.html">الصفحة الرئيسية</a> عشان تشوف الاقتراح وتوافق عليه.</div>';
  return;
 }
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/my_order_actions',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:custTok()})});
  const d=r.ok?await r.json().catch(()=>null):null;
  if(!d||!d.ok){box.innerHTML='';return}
  APR=((d.orders||[]).find(a=>Number(a.order_id)===Number(orderId)))||null;
 }catch(e){APR=null}
 box.innerHTML=approvalHTML();
}
function prepLeft(t){
 if(!t)return '—';
 const left=new Date(t).getTime()-Date.now();
 if(left<=0)return 'المتجر خلّص التجهيز';
 const s=Math.floor(left/1000);
 return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
}
function approvalHTML(){
 const msg=APR_MSG?'<div class="notice" style="background:#dcfce7;border-color:#86efac;color:#166534">'+APR_MSG+'</div>':'';
 const a=APR; if(!a)return msg;
 if(a.review_status==='awaiting'){
  const items=(a.items||[]).filter(i=>i.sub_name);
  if(!items.length)return '';
  return msg+'<div class="panel appr">'
   +'<div class="notice">'+aico('bell')+' فيه اقتراح استبدال مستني ردك — الطلب مش هيتجهز غير لما ترد</div>'
   +'<h2>طلب AX-'+a.order_id+'</h2>'
   +'<div class="meta" style="margin-bottom:10px">المتجر مش لاقي صنف من طلبك واقترح بديل. وافق عليه أو ارفضه.</div>'
   +items.map(i=>'<div class="subcard">'
     +'<div class="orig">الأصلي</div><div class="oname">'+esc(i.name)+' × '+i.qty+'</div>'
     +'<div class="orig">البديل المقترح</div><div class="alt">'+esc(i.sub_name)+' — '+fmtM(i.sub_price)+' ج</div>'
     +(i.answer==='pending'
        ?'<div class="btnrow"><button class="yes" data-c="answerSub" data-a1="@n:'+a.order_id+'" data-a2="@n:'+i.line+'" data-a3="@true" data-a4="@el">موافق على البديل</button>'
         +'<button class="no" data-c="answerSub" data-a1="@n:'+a.order_id+'" data-a2="@n:'+i.line+'" data-a3="@false" data-a4="@el">مش موافق</button></div>'
        :'<div class="ans">'+(i.answer==='accepted'?aico('check')+' وافقت على البديل':aico('close')+' رفضت البديل')+'</div>')
     +'</div>').join('')
   +'</div>';
 }
 if(a.review_status==='prep'){
  return msg+'<div class="panel"><h2>'+aico('fire')+' جاري تجهيز طلبك — AX-'+a.order_id+'</h2>'
   +'<div class="meta">المتجر بيجهّز طلبك دلوقتي. باقي تقديري: <b>'+prepLeft(a.prep_ends_at)+'</b></div></div>';
 }
 return msg;
}
async function answerSub(orderId,line,accept,btn){
 if(btn){btn.disabled=true;btn.textContent='لحظة...'}
 try{
  const r=await fetch(SUPABASE_URL+'/rest/v1/rpc/customer_answer',{method:'POST',headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:custTok(),p_order_id:orderId,p_line:line,p_accept:!!accept})});
  const d=r.ok?await r.json().catch(()=>null):null;
  if(d&&d.ok){
   APR_MSG=(d.review_status==='approved')?aico('check')+' تم — المتجر هيكمّل طلبك على الأساس ده':aico('check')+' تم تسجيل ردك';
   await loadApproval(orderId);
   setTimeout(function(){APR_MSG='';if(APR_ORDER)loadApproval(APR_ORDER)},8000);
   if(d.review_status==='approved'){
    if(window.__tok){await loadByToken(false)} else if(typeof track==='function'){await track()}
   }
  }else{
   if(btn){btn.disabled=false;btn.textContent='موافق على البديل'}
   alert('حصلت مشكلة — جرّب تاني');
  }
 }catch(e){
  if(btn){btn.disabled=false;btn.textContent='موافق على البديل'}
  alert('حصلت مشكلة — جرّب تاني');
 }
}
setInterval(function(){if(!document.hidden&&APR_ORDER)loadApproval(APR_ORDER)},15000);
// تحديث تلقائي لحالة الطلب (بالرابط الآمن بس، كل 30 ثانية، ويقف لما الطلب يخلص)
setInterval(function(){if(!document.hidden&&window.__tok&&window.__st&&window.__st!=='اتسلّم'&&window.__st!=='ملغي'&&!APR_MSG)loadByToken(false)},30000);
