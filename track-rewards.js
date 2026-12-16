// ===== الجوايز: كارت كشط بعد التسليم + التحدي الأسبوعي =====
// السحب على السيرفر، والكوبون بيتعمل على السيرفر، والصفحة بتعرض النتيجة بس.
(function(){
var RW_BUSY=false;
// أيقونات SVG بدل الإيموجي: بعض هواتف أندرويد بتطلع مربع فاضي مكان الرمز
function rwIco(n,cls){ try{ if(window.svgIcon) return '<span class="rw-ic'+(cls?' '+cls:'')+'">'+window.svgIcon(n)+'</span>'; }catch(e){} return ''; }

function rwToken(){
 try{ if(window.cookieMode&&window.cookieMode())return 'cookie'; return localStorage.getItem('alexshop_token')||''; }catch(e){ return ''; }
}
function rwIdent(extra){
 var t=rwToken(), b={};
 if(t==='cookie'){ b.p_token='cookie'; } else { b.p_session=t; }
 if(extra)for(var k in extra)b[k]=extra[k];
 return b;
}
async function rwCall(fn,extra){
 var r=await fetch(SUPABASE_URL+'/rest/v1/rpc/'+fn,{method:'POST',
  headers:{apikey:SUPABASE_KEY,Authorization:'Bearer '+SUPABASE_KEY,'Content-Type':'application/json'},
  body:JSON.stringify(rwIdent(extra))});
 if(!r.ok)throw 0;
 return r.json();
}
function rwPanel(){ return document.getElementById('rewardsPanel'); }

function rwLoginHTML(msg){
 return '<h2 style="margin:0 0 6px">'+rwIco('gift')+' جوايزك</h2>'
  +'<p class="rsub" style="margin:0 0 10px">سجّل دخولك برقم الموبايل وكلمة السر بتاعتك، وجوايزك هتظهر هنا.</p>'
  +'<label for="rwPhone">رقم الموبايل</label>'
  +'<input id="rwPhone" inputmode="tel" placeholder="01xxxxxxxxx" dir="ltr" style="text-align:center">'
  +'<label for="rwPass">كلمة السر</label>'
  +'<input id="rwPass" type="password" placeholder="كلمة السر" style="text-align:center">'
  +'<button class="cta" id="rwLogin" data-c="rwLogin">سجّل دخولك</button>'
  +'<div class="err" id="rwMsg">'+(msg?esc(msg):'')+'</div>';
}

function rwProgressHTML(ch){
 if(!ch||!ch.enabled||!ch.target)return '';
 var pct=Math.min(100,Math.round((ch.count||0)*100/ch.target));
 var done=ch.count>=ch.target;
 var label=ch.claimed
  ? '<div class="rwdone">'+rwIco('sparkle')+' خدت جايزة الأسبوع: <b>'+esc(ch.coupon_code||'')+'</b></div>'
  : (done&&ch.can_claim
      ? '<button class="cta" id="rwClaim" data-c="rwClaim">استلم جايزتك: '+esc(ch.reward_label||'')+'</button>'
      : (done
          ? '<div class="rwsub">وصلت للتارجت — الجايزة هتتفتح أول ما يسمح الحد الأسبوعي.</div>'
          : '<div class="rwsub">فاضل '+(ch.target-ch.count)+' طلب وتاخد '+esc(ch.reward_label||'')+'</div>'));
 return '<div class="rwchal"><div class="rwhead"><b>'+rwIco('trophy')+' تحدي الأسبوع</b>'
  +'<span class="rwcount" dir="ltr">'+ch.count+' / '+ch.target+'</span></div>'
  +'<div class="rwbar"><i style="width:'+pct+'%"></i></div>'
  +'<div class="rwsub">اطلب '+ch.target+' مرات الأسبوع ده (من السبت للجمعة) وخد '+esc(ch.reward_label||'')+'.</div>'
  +label+'</div>';
}

function rwGiftHTML(p,code){
 var name=(p&&p.product_name)||(p&&p.label)||'هدية';
 return '<div class="rwtop">'+rwIco('gift')+' '+esc(name)+'</div>'
  +'<div class="rwsub">هديتك جاهزة — ضيفها من السلة وهتتحسب مجانًا مع طلبك الجاي. مرة واحدة، وله تاريخ انتهاء.</div>'
  +'<button class="cta" data-c="rwGoCart">روح للسلة وضيفها</button>';
}
function rwCardHTML(c){
 if(c.scratched){
  var p=c.prize||{};
  if((p.kind||'')==='gift'||String(c.coupon_code||'').indexOf('GF-')===0) return '<div class="rwcard done">'+rwGiftHTML(p,c.coupon_code)+'</div>';
  return '<div class="rwcard done"><div class="rwtop">'+rwIco('sparkle')+' '+esc(p.label||'جايزتك')+'</div>'
   +'<div class="rwcode">'+esc(c.coupon_code||'')+'</div>'
   +'<div class="rwsub">استخدم الكود في طلبك الجاي — مرة واحدة، وله تاريخ انتهاء.</div>'
   +'<button class="ghostbtn" data-c="rwCopy" data-a1="'+esc(c.coupon_code||'')+'">انسخ الكود</button></div>';
 }
 return '<div class="rwcard" id="rwc'+c.id+'">'
  +'<div class="rwscratch" data-id="'+c.id+'">'
  +'<div class="rwface">'+rwIco('gift','rw-big')+'<div class="rwface2">اكشط هنا</div></div>'
  +'<div class="rwveil" id="rwv'+c.id+'"><span>'+rwIco('sparkle')+' اكشط هنا</span></div>'
  +'</div>'
  +'<div class="rwsub">كارت من طلب AX-'+c.order_id+' — اكشط وشوف جايزتك.</div>'
  +'<button class="ghostbtn" data-c="rwScratch" data-a1="'+c.id+'">اكشط الكارت</button></div>';
}

function rwGiftsHTML(gifts){
 if(!gifts||!gifts.length)return '';
 return '<div class="rwchal"><div class="rwhead"><b>'+rwIco('gift')+' هداياك</b></div>'
  +gifts.map(function(g){
    if(g.available){
      return '<div class="rwgift"><b>'+esc(g.product_name)+'</b>'
       +'<div class="rwsub">جاهزة تتضاف مجانًا في السلة.</div>'
       +'<button class="cta" data-c="rwGoCart">ضيفها من السلة</button></div>';
    }
    return '<div class="rwgift"><b>'+esc(g.product_name)+'</b>'
     +'<div class="rwsub">مش متاحة دلوقتي — تقدر تحوّلها لكوبون بقيمتها ('+Math.round(Number(g.value)||0)+' ج).</div>'
     +'<button class="cta" data-c="rwGiftCoupon" data-a1="'+esc(g.code)+'">حوّلها لكوبون</button></div>';
  }).join('')+'</div>';
}
function rwGoCart(){ location.href='index.html#cart'; }
async function rwGiftCoupon(code){
 if(!code)return;
 try{
  var d=await rwCall('claim_gift_coupon',{p_gift_code:code});
  if(d&&d.ok){ alert('اتحوّلت لكوبون: '+(d.coupon_code||'')); rwLoad(); }
  else if(d&&d.error==='gift_used'){ alert('الهدية دي اتستخدمت بالفعل.'); rwLoad(); }
  else if(d&&d.error==='login_required'){ rwLoad(); }
  else { alert('مش قادرين نحوّلها دلوقتي — جرّب تاني.'); }
 }catch(e){ alert('حصلت مشكلة في الاتصال — جرّب تاني'); }
}
function rwRender(st){
 var p=rwPanel(); if(!p)return;
 if(!st||!st.ok){
  p.innerHTML=rwLoginHTML(st&&st.error==='login_required'?'سجّل دخولك الأول عشان تشوف جوايزك.':'');
  p.style.display='block'; rwBind(); return;
 }
 var cards=(st.cards||[]);
 var pending=cards.filter(function(c){return !c.scratched;});
 var done=cards.filter(function(c){return c.scratched;}).slice(0,3);
 var html='<h2 style="margin:0 0 4px">'+rwIco('gift')+' جوايزك</h2>';
 if(st.cap&&st.cap.remaining<=0)
  html+='<div class="rwwarn">جوائز الأسبوع خلصت. الكروت اللي معاك هتتكشط من جديد يوم السبت.</div>';
 if(pending.length)
  html+='<div class="rwsub" style="margin:2px 0 8px">عندك '+pending.length+' كارت مستني الكشط</div>'+pending.map(rwCardHTML).join('');
 else if(!done.length)
  html+='<div class="rwsub">مفيش كروت جديدة. كل ما طلب يتسلّم، بيوصلك كارت تكشطه.</div>';
 html+=done.map(rwCardHTML).join('');
 html+=rwGiftsHTML(st.gifts||[]);
 html+=rwProgressHTML(st.challenge);
 p.innerHTML=html; p.style.display='block'; rwBind();
}

function rwBind(){
 document.querySelectorAll('.rwscratch').forEach(function(el){ rwArmScratch(el); });
}
function rwMsg(t){
 var m=document.getElementById('rwMsg'); if(!m)return;
 m.textContent=t; m.classList.add('show');
}
async function rwLogin(){
 var ph=String((document.getElementById('rwPhone')||{}).value||'').replace(/\D/g,'');
 var pw=String((document.getElementById('rwPass')||{}).value||'');
 if(!/^01[0-9]{9}$/.test(ph)){rwMsg('اكتب رقم موبايل صحيح.');return}
 if(!pw){rwMsg('اكتب كلمة السر.');return}
 var btn=document.getElementById('rwLogin'); if(btn){btn.disabled=true;btn.textContent='بنسجّل دخولك...'}
 try{
  var r=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({action:'login',phone:ph,password:pw})});
  var d=await r.json().catch(function(){return null});
  if(!d||!d.ok){
   rwMsg((d&&d.error==='too_many_attempts')?'محاولات كتير — استنى شوية':'الرقم أو كلمة السر غلط');
   if(btn){btn.disabled=false;btn.textContent='سجّل دخولك'} return;
  }
  if(d.cookie){ if(window.cookieSessionSave)window.cookieSessionSave(d.phone,d.name||''); }
  else if(d.token){ try{localStorage.setItem('alexshop_token',d.token);localStorage.setItem('alexshop_phone',d.phone||ph)}catch(e){} }
  rwLoad();
 }catch(e){ rwMsg('حصلت مشكلة في الاتصال — جرّب تاني'); if(btn){btn.disabled=false;btn.textContent='سجّل دخولك'} }
}

function rwArmScratch(el){
 var id=el.getAttribute('data-id'), veil=document.getElementById('rwv'+id);
 if(!veil)return;
 var down=false, moved=0, fired=false;
 function reveal(){ if(fired)return; fired=true; rwScratch(id); }
 function track(e){
  if(!down)return;
  moved+=12;
  veil.style.opacity=String(Math.max(0,1-moved/150));
  veil.style.transform='scale('+(1-moved/1200)+')';
  if(moved>=150)reveal();
 }
 el.addEventListener('pointerdown',function(e){down=true;track(e)});
 el.addEventListener('pointermove',track);
 el.addEventListener('pointerup',function(){down=false});
 el.addEventListener('pointerleave',function(){down=false});
 el.addEventListener('click',function(){ if(moved<40)reveal(); });
}

async function rwScratch(id){
 if(RW_BUSY)return; RW_BUSY=true;
 var card=document.getElementById('rwc'+id);
 if(card)card.classList.add('scratching');
 try{
  var d=await rwCall('scratch_reward_card',{p_card_id:Number(id)});
  if(!d||!d.ok){
   var m=(d&&d.error==='cap_reached')
     ?'جوائز الأسبوع خلصت — الكارت هيتكشط من جديد يوم السبت.'
     :(d&&d.error==='login_required'?'سجّل دخولك تاني.':'مش قادرين نكشط الكارت دلوقتي — جرّب تاني.');
   if(card)card.classList.remove('scratching');
   if(d&&d.error==='login_required'){rwLoad();return}
   alert(m); RW_BUSY=false; return;
  }
  var p=d.prize||{};
  if(card){
   card.classList.remove('scratching');
   card.classList.add('done');
   if(d.kind==='gift'){
    card.innerHTML=rwGiftHTML(p,d.coupon_code);
   } else if(d.fallback){
    card.innerHTML='<div class="rwtop">'+rwIco('sparkle')+' '+esc(p.label||'مبروك!')+'</div>'
     +'<div class="rwcode">'+esc(d.coupon_code||'')+'</div>'
     +'<div class="rwsub">الهدية دي مش متاحة دلوقتي، فبدّلناها لك بكوبون بقيمتها — استخدمه في طلبك الجاي.</div>'
     +'<button class="ghostbtn" data-c="rwCopy" data-a1="'+esc(d.coupon_code||'')+'">انسخ الكود</button>';
   } else {
    card.innerHTML='<div class="rwtop">'+rwIco('sparkle')+' '+esc(p.label||'مبروك!')+'</div>'
     +'<div class="rwcode">'+esc(d.coupon_code||'')+'</div>'
     +'<div class="rwsub">استخدم الكود في طلبك الجاي — مرة واحدة، وله تاريخ انتهاء.</div>'
     +'<button class="ghostbtn" data-c="rwCopy" data-a1="'+esc(d.coupon_code||'')+'">انسخ الكود</button>';
   }
  }
  rwLoad();
 }catch(e){ if(card)card.classList.remove('scratching'); alert('حصلت مشكلة في الاتصال — جرّب تاني'); }
 RW_BUSY=false;
}

async function rwClaim(){
 if(RW_BUSY)return; RW_BUSY=true;
 var btn=document.getElementById('rwClaim'); if(btn){btn.disabled=true;btn.textContent='بنستلم...'}
 try{
  var d=await rwCall('claim_challenge_reward',{});
  if(d&&d.ok){ alert('مبروك! كود الجايزة: '+(d.coupon_code||'')); rwLoad(); }
  else if(d&&d.error==='cap_reached'){ alert('جوائز الأسبوع خلصت — استلم جايزتك يوم السبت.'); }
  else if(d&&d.error==='not_yet'){ alert('لسه مكمّلتش التارجت.'); }
  else if(d&&d.error==='login_required'){ rwLoad(); }
  else { alert('مش قادرين نستلم الجايزة دلوقتي — جرّب تاني.'); }
 }catch(e){ alert('حصلت مشكلة في الاتصال — جرّب تاني'); }
 RW_BUSY=false;
}

function rwCopy(code){
 if(!code)return;
 if(navigator.clipboard&&navigator.clipboard.writeText){
  navigator.clipboard.writeText(code).then(function(){alert('الكود اتنسخ: '+code)}).catch(function(){prompt('انسخ الكود:',code)});
 } else prompt('انسخ الكود:',code);
}

async function rwLoad(){
 var p=rwPanel(); if(!p)return;
 if(!rwToken()){ p.style.display='block'; p.innerHTML=rwLoginHTML(''); rwBind(); return; }
 try{
  var st=await rwCall('get_reward_state',{});
  rwRender(st);
 }catch(e){
  p.style.display='block';
  p.innerHTML='<h2 style="margin:0 0 4px">'+rwIco('gift')+' جوايزك</h2><div class="rwsub">مش قادرين نجيب جوايزك دلوقتي — جرّب تحديث الصفحة.</div>';
 }
}
window.rwLoad=rwLoad;
window.rwGoCart=rwGoCart;
window.rwGiftCoupon=rwGiftCoupon;
window.rwCopy=rwCopy;
window.rwScratch=rwScratch;
window.rwClaim=rwClaim;
window.rwLogin=rwLogin;
document.addEventListener('DOMContentLoaded',function(){
 if(!rwPanel())return;
 rwLoad();
 if(new URLSearchParams(location.search).get('rewards')==='1'){
  setTimeout(function(){var p=rwPanel(); if(p)p.scrollIntoView({behavior:'smooth',block:'center'})},500);
 }
});
})();
