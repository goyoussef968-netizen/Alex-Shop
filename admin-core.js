// ================== إعدادات قاعدة البيانات ==================
const SUPABASE_URL='https://uwovnuhwayekvcwkulgx.supabase.co';
const SUPABASE_KEY='sb_publishable_OQlxqtmGtmhQOjRdjFmsNA_sHMpAMUy';
// ============================================================
let TOKEN=null, REFRESH=null;
let EMAILS=[], mailBusy=false, OFFERS=[], ORDERS=[], STORES=[], CODES=[], DRIVERS=[], MSGS=[], SUGG=[], cur='orders', selStore=null;
const DRV_URL=location.href.replace(/[^\/]*$/,'driver.html?t=');
function waNum(p){let d=String(p||'').replace(/\D/g,'');if(d.startsWith('0'))d='2'+d;return d}
function copyTxt(t,okMsg){
 if(navigator.clipboard&&navigator.clipboard.writeText){
 navigator.clipboard.writeText(t).then(()=>alert(okMsg)).catch(()=>prompt('انسخ اللينك ده:',t));
 }else prompt('انسخ اللينك ده:',t);
}
const app=document.getElementById('app');
const STATUSES=['جديد','مقبول','جاري تجهيز طلبك','جاهز للاستلام أو التسليم','اتجهز','خرج للتوصيل','اتسلّم','ملغي'];
function esc(s){return String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
function m2(n){return Math.round((Number(n)||0)*100)/100}
function fmtM(n){return String(m2(n))}
function hdrs(json){const h={apikey:SUPABASE_KEY};if(TOKEN)h.Authorization='Bearer '+TOKEN;if(json)h['Content-Type']='application/json';return h}
async function api(path,opts){
 let r=await fetch(SUPABASE_URL+path,opts);
 if(r.status===401&&REFRESH){
 const ok=await refreshToken();
 if(ok)r=await fetch(SUPABASE_URL+path,opts);else{logout();throw 0}
 }
 return r;
}
async function login(){
 const em=document.getElementById('email').value.trim(),pw=document.getElementById('pw').value;
 const btn=document.getElementById('loginBtn');btn.disabled=true;btn.textContent='جاري الدخول...';
 document.getElementById('loginErr').classList.remove('show');
 try{
 const r=await fetch(SUPABASE_URL+'/auth/v1/token?grant_type=password',{method:'POST',
 headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
 body:JSON.stringify({email:em,password:pw})});
 if(!r.ok)throw 0;
 const d=await r.json();
 TOKEN=d.access_token;REFRESH=d.refresh_token;
 sessionStorage.setItem('alexshop_admin',JSON.stringify({t:TOKEN,r:REFRESH}));
 showPanel();
 }catch(e){
 document.getElementById('loginErr').classList.add('show');
 }
 btn.disabled=false;btn.textContent='دخول';
}
async function refreshToken(){
 try{
 const r=await fetch(SUPABASE_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',
 headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
 body:JSON.stringify({refresh_token:REFRESH})});
 if(!r.ok)return false;
 const d=await r.json();
 TOKEN=d.access_token;REFRESH=d.refresh_token;
 sessionStorage.setItem('alexshop_admin',JSON.stringify({t:TOKEN,r:REFRESH}));
 return true;
 }catch(e){return false}
}
function logout(){
 TOKEN=null;REFRESH=null;sessionStorage.removeItem('alexshop_admin');
 document.getElementById('panel').style.display='none';
 document.getElementById('gate').style.display='block';
}
document.getElementById('pw').addEventListener('keydown',e=>{if(e.key==='Enter')login()});

// ---- زرار إيقاف/تشغيل الطلبات (خطوة 45) ----
let PAUSED=null;
function paintPause(){
 const b=document.getElementById('tPause');if(!b)return;
 if(PAUSED===null){b.style.display='none';return}
 b.style.display='';
 b.textContent=PAUSED?'▶ الطلبات موقوفة: شغّلها':' إيقاف الطلبات';
 b.style.background=PAUSED?'#dc2626':'';b.style.color=PAUSED?'#fff':'';
}
async function loadPause(){
 try{
 const r=await api('/rest/v1/rpc/admin_get_orders_paused',{method:'POST',headers:hdrs(true),body:'{}',signal:AbortSignal.timeout(15000)});
 if(!r.ok){PAUSED=null;paintPause();return}
 const d=await r.json();
 PAUSED=(d&&d.ok)?!!d.orders_paused:null;
 }catch(e){PAUSED=null}
 paintPause();
}
async function togglePause(){
 if(PAUSED===null)return;
 const want=!PAUSED;
 if(!confirm(want?'تأكيد: إيقاف استلام الطلبات الجديدة على الموقع؟':'تأكيد: تشغيل الطلبات تاني؟'))return;
 try{
 const r=await api('/rest/v1/rpc/admin_set_orders_paused',{method:'POST',headers:hdrs(true),body:JSON.stringify({p_paused:want}),signal:AbortSignal.timeout(15000)});
 const d=await r.json().catch(()=>null);
 if(!r.ok||!d||!d.ok)throw 0;
 PAUSED=!!d.orders_paused;paintPause();
 }catch(e){alert('معرفتش أغيّر الحالة، جرّب تاني')}
}
async function showPanel(){
 document.getElementById('gate').style.display='none';
 document.getElementById('panel').style.display='block';
 await Promise.all([loadOrders(),loadStores(),loadCodes(),loadDrivers(),loadSupport(),loadSugg(),loadOffers(),loadEmails(),loadStaff(),loadRewards()]);
 render();
 loadPause();
}
function tab(t){
 cur=t;
 document.getElementById('tOrders').className=t==='orders'?'on':'';
 document.getElementById('tStores').className=t==='stores'?'on':'';
 document.getElementById('tCodes').className=t==='codes'?'on':'';
 document.getElementById('tRewards').className=t==='rewards'?'on':'';
 document.getElementById('tOffers').className=t==='offers'?'on':'';
 document.getElementById('tMail').className=t==='mail'?'on':'';
 document.getElementById('tRatings').className=t==='ratings'?'on':'';
 document.getElementById('tSupport').className=t==='support'?'on':'';
 document.getElementById('tSugg').className=t==='sugg'?'on':'';
 document.getElementById('tDrivers').className=t==='drivers'?'on':'';
 document.getElementById('tRefs').className=t==='refs'?'on':'';
 document.getElementById('tStaff').className=t==='staff'?'on':'';
 document.getElementById('tStats').className=t==='stats'?'on':'';
 document.getElementById('tAlerts').className=t==='alerts'?'on':'';
 if(t==='alerts')loadAlerts();
 render();
}
async function loadOrders(){
 try{
 const r=await api('/rest/v1/orders?order=created_at.desc',{headers:hdrs()});
 if(!r.ok)throw 0;
 ORDERS=await r.json();
 }catch(e){}
 if(cur==='orders')render();
 loadEmailLogs();
 loadOrderRatings();
}
async function loadStores(){
 try{
 const r=await api('/rest/v1/stores?select=*&order=name',{headers:hdrs()});
 if(!r.ok)throw 0;
 STORES=(await r.json()).map(x=>({id:x.id,name:x.name,cat:x.cat,icon:x.icon,time:x.delivery_time,min:x.min_order,from:x.open_from?String(x.open_from).slice(0,5):'',to:x.open_to?String(x.open_to).slice(0,5):'',dfee:(x.delivery_fee===null||x.delivery_fee===undefined)?'':x.delivery_fee,products:x.products||[]}));
 }catch(e){}
 if(cur==='stores')render();
}
async function loadCodes(){
 try{
 const r=await api('/rest/v1/discount_codes?select=*&order=created_at.desc',{headers:hdrs()});
 if(!r.ok)throw 0;
 CODES=await r.json();
 }catch(e){}
 if(cur==='codes')render();
}
async function loadDrivers(){
 try{
 const r=await api('/rest/v1/drivers?select=*&order=created_at',{headers:hdrs()});
 if(!r.ok)throw 0;
 DRIVERS=await r.json();
 }catch(e){}
 if(cur==='drivers')render();
}
function render(){cur==='alerts'?renderAlerts():cur==='stats'?renderStats():cur==='staff'?renderStaff():cur==='refs'?renderRefs():cur==='orders'?renderOrders():cur==='offers'?renderOffers():cur==='mail'?renderMail():cur==='stores'?renderStores():cur==='drivers'?renderDrivers():cur==='support'?renderSupport():cur==='rewards'?renderRewards():cur==='ratings'?renderRatings():cur==='sugg'?renderSugg():renderCodes()}

// ---- التجهيز: حسابات المتاجر (خطوة 47) ----
let STAFF=null,STAFFERR=false,STAFFLOADING=false;
async function loadStaff(){
 if(STAFFLOADING)return;STAFFLOADING=true;STAFFERR=false;
 try{
 const r=await api('/rest/v1/rpc/admin_staff_list',{method:'POST',headers:hdrs(true),body:'{}'});
 const d=r.ok?await r.json():null;
 if(d&&d.ok){STAFF=d.staff||[]}else{STAFF=null;STAFFERR=true}
 }catch(e){STAFF=null;STAFFERR=true}
 STAFFLOADING=false;
 if(cur==='staff')render();
}
let ALERTS=null;
async function loadAlerts(){
 try{const r=await api('/rest/v1/rpc/admin_alerts',{method:'POST',headers:hdrs(true),body:'{}'});const d=await r.json();ALERTS=d&&d.ok?d:{ok:false}}catch(e){ALERTS={ok:false}}
 if(cur==='alerts')renderAlerts();
}
function renderAlerts(){
 const A=ALERTS;const col={high:'#e06666',medium:'#d4a937',low:'#8aa'};
 app.innerHTML=`<div class="panel"><div class="refreshbar"><h2> التنبيهات</h2><button class="btn sm gray" onclick="loadAlerts()"> تحديث</button></div>
 ${!A?'<p class="hint">بيتحمّل...</p>':!A.ok?'<p class="hint">مقدرناش نحمّل التنبيهات. سجّل دخول تاني وجرّب.</p>':(A.alerts.length?A.alerts.map(a=>`<div class="order" style="border-inline-start:4px solid ${col[a.severity]||'#888'}"><div>${esc(a.text)}</div></div>`).join(''):'<div class="order">✓ مفيش مشاكل دلوقتي</div>')+`<p class="hint">طلبات جديدة في آخر 24 ساعة: ${A.new_orders}. بيتفحص: طلبات واقفة، إيميلات فاشلة، محاولات دخول مشبوهة، إيقاف الطلبات، رسائل الدعم.</p>`}</div>`;
}
function statRows(days){
 const from=days===0?new Date(new Date().setHours(0,0,0,0)):new Date(Date.now()-days*864e5);
 return ORDERS.filter(o=>o.status!=='ملغي'&&new Date(o.created_at)>=from);
}
function statSum(a){return a.reduce((t,o)=>t+(parseFloat(o.total)||0),0)}
function renderStats(){
 const per=[['النهارده',0],['آخر 7 أيام',7],['آخر 30 يوم',30]];
 const cards=per.map(([l,d])=>{const a=statRows(d);const t=statSum(a);return `<div class="statc"><div class="sl">${l}</div><div class="sv">${fmtM(t)} ج</div><div class="ss">${a.length} طلب${a.length?' · متوسط '+fmtM(t/a.length)+' ج':''}</div></div>`}).join('');
 const valid=ORDERS.filter(o=>o.status!=='ملغي');
 const sc={};ORDERS.forEach(o=>{sc[o.status]=(sc[o.status]||0)+1});
 const prod={},store={},hr={};
 valid.forEach(o=>{
 const h=new Date(o.created_at).toLocaleString('en-GB',{hour:'2-digit',hour12:false,timeZone:'Africa/Cairo'});hr[h]=(hr[h]||0)+1;
 (Array.isArray(o.items)?o.items:[]).forEach(i=>{const q=parseInt(i.qty)||0,v=(parseFloat(i.price)||0)*q;const k=(i.name||'')+'|'+(i.store||'');prod[k]=prod[k]||{n:i.name,s:i.store,q:0,v:0};prod[k].q+=q;prod[k].v+=v;const sk=i.store||'—';store[sk]=store[sk]||{q:0,v:0};store[sk].q+=q;store[sk].v+=v});
 });
 const top=Object.values(prod).sort((a,b)=>b.q-a.q).slice(0,10);
 const tstores=Object.entries(store).sort((a,b)=>b[1].v-a[1].v);
 const hrs=Object.entries(hr).sort((a,b)=>b[1]-a[1]).slice(0,5);
 const cust={};valid.forEach(o=>{cust[o.phone]=(cust[o.phone]||0)+1});
 const rep=Object.values(cust).filter(n=>n>1).length;
 const cm={};valid.forEach(o=>{const c=cm[o.phone]=cm[o.phone]||{p:o.phone,n:o.customer_name,c:0,t:0};c.c++;c.t+=parseFloat(o.total)||0});
 const topc=Object.values(cm).sort((a,b)=>b.t-a.t).slice(0,5);
 const wk={};statRows(7).forEach(o=>(Array.isArray(o.items)?o.items:[]).forEach(i=>{const k=(i.name||'')+'|'+(i.store||'');wk[k]=wk[k]||{n:i.name,s:i.store,q:0};wk[k].q+=parseInt(i.qty)||0}));
 const fast=Object.values(wk).filter(p=>p.q>=3).sort((a,b)=>b.q-a.q).slice(0,8);
 app.innerHTML=`<div class="panel"><div class="refreshbar"><h2> الإحصائيات</h2><button class="btn sm gray" onclick="loadOrders().then(renderStats)"> تحديث</button></div>
 <div class="statg">${cards}</div>
 <p class="hint">الأرقام من الطلبات غير الملغية بس. إجمالي الطلبات: ${ORDERS.length} · عملاء طلبوا أكتر من مرة: ${rep} من ${Object.keys(cust).length}</p>
 <h3>حالات الطلبات</h3><div class="chips">${Object.entries(sc).map(([k,v])=>`<span class="chip">${esc(k)}: ${v}</span>`).join('')||'—'}</div>
 <h3>أكتر 10 منتجات مطلوبة</h3>${top.length?`<table class="tbl"><tr><th>المنتج</th><th>المحل</th><th>الكمية</th><th>المبيعات</th></tr>${top.map(p=>`<tr><td>${esc(p.n)}</td><td>${esc(p.s)}</td><td>${p.q}</td><td>${fmtM(p.v)} ج</td></tr>`).join('')}</table>`:'<p class="hint">لسه مفيش طلبات.</p>'}
 <h3>المبيعات حسب المحل</h3>${tstores.length?`<table class="tbl"><tr><th>المحل</th><th>القطع</th><th>المبيعات</th></tr>${tstores.map(([n,x])=>`<tr><td>${esc(n)}</td><td>${x.q}</td><td>${fmtM(x.v)} ج</td></tr>`).join('')}</table>`:'—'}
 <h3>أكتر العملاء شراءً</h3>${topc.length?`<table class="tbl"><tr><th>العميل</th><th>الطلبات</th><th>الإجمالي</th></tr>${topc.map(c=>`<tr><td>${esc(c.n||'—')} <small>${esc(c.p)}</small></td><td>${c.c}</td><td>${fmtM(c.t)} ج</td></tr>`).join('')}</table>`:'—'}
 <h3>منتجات بتتباع بسرعة (راجع مخزونها)</h3>${fast.length?`<table class="tbl"><tr><th>المنتج</th><th>المحل</th><th>آخر 7 أيام</th><th>في اليوم</th></tr>${fast.map(p=>`<tr><td>${esc(p.n)}</td><td>${esc(p.s)}</td><td>${p.q}</td><td>${(p.q/7).toFixed(1)}</td></tr>`).join('')}</table><p class="hint">مفيش بيانات مخزون في الموقع، فده بيوريلك الأسرع مبيعاً عشان تتأكد إنه متوفر.</p>`:'<p class="hint">لسه مفيش مبيعات كفاية في آخر 7 أيام.</p>'}
 <h3>أكتر ساعات الطلب</h3><div class="chips">${hrs.map(([h,n])=>`<span class="chip">${esc(h)}:00 · ${n} طلب</span>`).join('')||'—'}</div>
 <h3>تصدير</h3><button class="btn sm" onclick="exportOrdersCsv()"> تحميل الطلبات CSV</button></div>`;
}
function exportOrdersCsv(){
 const q=v=>{let t=String(v==null?'':v);if(/^[=+\-@]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'};
 const rows=[['رقم','التاريخ','الحالة','المبلغ','التوصيل','الخصم','الدفع','المناديب']].concat(ORDERS.map(o=>['AX-'+o.id,o.created_at,o.status,o.total,o.fee,o.discount,o.payment,o.driver_name||'']));
 const blob=new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\n')],{type:'text/csv;charset=utf-8'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='orders.csv';document.body.appendChild(a);a.click();a.remove();
}
function renderStaff(){
 if(STAFF===null&&!STAFFERR&&!STAFFLOADING)loadStaff();
 app.innerHTML=`<div class="panel">
 <div class="refreshbar"><h2> تجهيز الطلبات</h2><button class="btn sm gray" onclick="loadStaff()"> تحديث</button></div>
 <div class="note">كل حساب هنا بيدخل لوحة التجهيز من صفحة <b>prep.html</b> برقمه وكلمة السر، وبيشوف طلبات <b>كل المتاجر</b> — إلا لو حددتله متجر واحد — من غير رقم العميل أو عنوانه.</div>
 <div class="note" style="background:rgba(52,211,153,.08);border-color:rgba(52,211,153,.35);color:#a7f3d0">لينك لوحة التجهيز: <b dir="ltr">prep.html</b> — ابعت اللينك ده لحساب المتجر.</div>
 ${STAFFERR?'<div class="empty">مفيش حسابات تجهيز لسه (أو خطوة 47 لسه متفعلتش).</div>':''}
 ${STAFF===null&&!STAFFERR?'<div class="empty">بنحمّل...</div>':''}
 ${STAFF&&STAFF.length?`<table><thead><tr><th>الاسم</th><th>المتجر</th><th>الموبايل</th><th>آخر دخول</th><th>الحالة</th><th></th></tr></thead><tbody>
 ${STAFF.map(x=>`<tr><td>${esc(x.name)}</td><td>${x.all_stores?'<b style="color:var(--gold2)">كل المتاجر</b>':esc(x.store_name||x.store_id)}</td><td dir="ltr">${esc(x.phone)}</td>
 <td>${x.last_login?new Date(x.last_login).toLocaleString('ar-EG'):'—'}</td>
 <td>${x.active?'<b style="color:var(--ok)">شغال</b>':'<b style="color:var(--bad)">موقوف</b>'}</td>
 <td><button class="btn sm ${x.active?'red':'gray'}" onclick="setStaffActive(${x.id},${x.active?'false':'true'})">${x.active?'إيقاف':'تشغيل'}</button></td></tr>`).join('')}
 </tbody></table>`:'<div class="empty">لسه مفيش حسابات.</div>'}
 <details open><summary>➕ إضافة حساب تجهيز</summary>
 <div class="grid2" style="margin-top:10px">
 <div><label>الاسم</label><input id="stName" placeholder="اسم المسؤول"></div>
 <div><label>الموبايل</label><input id="stPhone" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx"></div>
 <div><label>كلمة السر (6 حروف أو أكتر)</label><input id="stPw" type="password" placeholder="كلمة السر"></div>
 <div><label>المتجر (سيبها على «كل المتاجر» لو بيجهّز لكل المحلات)</label><select id="stStore"><option value="">كل المتاجر (افتراضي)</option>${STORES.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></div>
 </div>
 <button class="btn" style="margin-top:12px" onclick="addStaff()">إضافة الحساب</button>
 <div id="stMsg" style="font-size:.82rem;margin-top:8px;color:var(--mu)"></div>
 </details></div>`;
}
async function addStaff(){
 const n=document.getElementById('stName').value.trim(),ph=document.getElementById('stPhone').value.trim(),
 pw=document.getElementById('stPw').value,sid=document.getElementById('stStore').value,
 m=document.getElementById('stMsg');
 m.textContent='بنضيف...';
 try{
 const r=await api('/rest/v1/rpc/admin_staff_add',{method:'POST',headers:hdrs(true),body:JSON.stringify({p_name:n,p_phone:ph,p_password:pw,p_store_id:(sid||null)})});
 const d=r.ok?await r.json():null;
 if(d&&d.ok){m.textContent=sid?'✓ اتضاف على المتجر':'✓ اتضاف على كل المتاجر';document.getElementById('stName').value='';document.getElementById('stPhone').value='';document.getElementById('stPw').value='';loadStaff()}
 else{const e=d&&d.error;m.textContent=e==='phone_taken'?'الرقم ده متسجل قبل كده':e==='weak_password'?'كلمة السر قصيرة':e==='invalid_phone'?'رقم الموبايل غلط':e==='no_store'?'اختار متجر':'حصلت مشكلة'}
 }catch(e){m.textContent='حصلت مشكلة في الاتصال'}
}
async function setStaffActive(id,on){
 try{
 const r=await api('/rest/v1/rpc/admin_staff_set_active',{method:'POST',headers:hdrs(true),body:JSON.stringify({p_id:id,p_active:on})});
 const d=r.ok?await r.json():null;
 if(!d||!d.ok)alert('حصلت مشكلة');
 loadStaff();
 }catch(e){alert('حصلت مشكلة')}
}
// ---- الدعوات (قراءة بس، خطوة 46) ----
let REFS=null,REFSERR=false,REFSLOADING=false;
async function loadRefs(){
 if(REFSLOADING)return;REFSLOADING=true;REFSERR=false;
 try{
 const r=await api('/rest/v1/rpc/admin_referral_overview',{method:'POST',headers:hdrs(true),body:'{}',signal:AbortSignal.timeout(15000)});
 const d=r.ok?await r.json():null;
 if(d&&d.ok)REFS=d;else{REFS=null;REFSERR=true}
 }catch(e){REFS=null;REFSERR=true}
 REFSLOADING=false;
 if(cur==='refs')render();
}
const REF_LBL={pending:' مستني',rewarded:'✓ اتكافأ',rejected:'⛔ مرفوض'};
const REF_WHY={same_address:'نفس العنوان',cap:'حد المكافآت',expired:'انتهت المدة'};
function renderRefs(){
 if(REFS===null&&!REFSERR&&!REFSLOADING)loadRefs();
 const t=REFS&&REFS.totals;
 app.innerHTML=`<div class="panel">
 <div class="refreshbar"><h2> الدعوات</h2><button class="btn sm gray" onclick="loadRefs()"> تحديث</button></div>
 ${REFSERR?'<div class="empty">الدعوات لسه متفعلتش (خطوة 46) أو حصلت مشكلة في التحميل.</div>':!REFS?'<div class="empty">بنحمّل...</div>':`
 <div class="note">الكل: <b>${t.referrals}</b> · مستني: <b>${t.pending}</b> · اتكافأ: <b>${t.rewarded}</b> · مرفوض: <b>${t.rejected}</b> · مكافآت اتستخدمت: <b>${t.rewards_used}</b></div>
 ${REFS.recent.length?REFS.recent.map(x=>`<div class="order">
 <div class="top"><span class="id">${esc(x.referred_name||'—')} <small dir="ltr">${esc(x.referred_phone)}</small></span><b>${REF_LBL[x.status]||esc(x.status)}${x.reason?' · '+esc(REF_WHY[x.reason]||x.reason):''}</b></div>
 <div class="meta">دعاه: ${esc(x.referrer_name||'—')} <span dir="ltr">${esc(x.referrer_phone)}</span> · ${new Date(x.created_at).toLocaleString('ar-EG')}${x.reward_used===true?' · الخصم اتستخدم':x.reward_used===false?' · الخصم لسه متاح':''}</div>
 </div>`).join(''):'<div class="empty">لسه مفيش دعوات.</div>'}`}
 </div>`;
}
async function loadSupport(){
 const r=await api('/rest/v1/support_messages?select=*&order=created_at.desc',{headers:hdrs()});
 if(r.ok)MSGS=await r.json();
 if(cur==='support')render();
}
function waMsg(o,k){
 const n=(o.customer_name||'').trim(),id='AX-'+o.id,hi='أهلاً '+(n?n+' ':'')+' ';
 const t={ok:hi+'طلبك رقم '+id+' من أليكس شوب اتقبل وبنجهّزه دلوقتي ✓',
 out:hi+'طلبك رقم '+id+' خرج للتوصيل وهيوصلك قريب.',
 here:hi+'المندوب وصل عندك بطلبك رقم '+id+' ياريت تستقبله.',
 late:hi+'بنعتذر، طلبك رقم '+id+' هيتأخر شوية عن الميعاد'+(o.delivery_slot?' ('+o.delivery_slot+')':'')+'. شكراً على صبرك '}[k];
 return 'https://wa.me/'+waNum(o.phone)+'?text='+encodeURIComponent(t);
}
async function setPaidAdmin(id,paid,btn){
 if(btn){btn.disabled=true;btn.textContent='...'}
 try{
 const r=await api('/rest/v1/rpc/admin_set_paid',{method:'POST',headers:hdrs(true),body:JSON.stringify({p_order_id:id,p_paid:!!paid})});
 const d=await r.json().catch(()=>null);
 if(!d||!d.ok){alert(d&&d.error==='forbidden'?'مش مسموح':'حصلت مشكلة — جرّب تاني')}
 await loadOrders();
 }catch(e){alert('حصلت مشكلة — جرّب تاني')}
 if(btn){btn.disabled=false}
}
function renderOrders(){
 app.innerHTML=`<div class="panel">
 <div class="refreshbar"><h2> الطلبات (${ORDERS.length})</h2>
 <button class="btn sm gray" onclick="loadOrders()"> تحديث</button></div>
 ${ORDERS.length?ORDERS.map(o=>`
 <div class="order">
 <div class="top"><span class="id">AX-${o.id}</span>
 <select class="st" onchange="setStatus(${o.id},this.value)">
 ${STATUSES.map(s=>`<option ${s===o.status?'selected':''}>${s}</option>`).join('')}</select></div>
 <div class="meta"> ${esc(o.customer_name)} · ${esc(o.phone)} · ${esc(o.payment)}</div>
 <div class="meta"> ${o.paid_at?('مدفوع — '+esc(o.paid_by||'')+' · '+new Date(o.paid_at).toLocaleString('ar-EG')):'مش مدفوع'}
 <button class="btn sm ${o.paid_at?'gray':''}" style="margin-inline-start:8px" onclick="setPaidAdmin(${o.id},${o.paid_at?'false':'true'},this)">${o.paid_at?'إلغاء التحصيل':'تم التحصيل'}</button></div>
 <div class="meta"> ${esc(o.address)}</div>
 ${o.location_lat!=null&&o.location_lng!=null?`<div class="meta"> <a href="https://maps.google.com/?q=${o.location_lat},${o.location_lng}" target="_blank" rel="noopener" style="color:#2563eb;font-weight:700">افتح موقع العميل على الخريطة</a></div>`:''}
 <div class="meta"> ${new Date(o.created_at).toLocaleString('ar-EG')}</div>
 <div class="meta" style="color:var(--gold2);font-weight:700">⏰ موعد التوصيل: ${o.delivery_slot?esc(o.delivery_slot):'في أقرب وقت'}</div>
 <div class="wamsg"><span class="meta"> رسالة للعميل (واتساب — بتتفتح وانت تبعتها):</span>
 <a class="btn sm" target="_blank" rel="noopener" href="${waMsg(o,'ok')}">✓ اتقبل</a>
 <a class="btn sm" target="_blank" rel="noopener" href="${waMsg(o,'out')}"> خارج للتوصيل</a>
 <a class="btn sm" target="_blank" rel="noopener" href="${waMsg(o,'here')}"> وصل</a>
 <a class="btn sm gray" target="_blank" rel="noopener" href="${waMsg(o,'late')}"> تأخير</a></div>
 ${o.status==='مقبول'?`<button class="btn sm" style="margin-top:8px;background:#0891b2" onclick="setStatus(${o.id},'اتجهز')">✓ الطلب اتجهز — التعيين أوتوماتيك</button>`:''}
 <div class="items">${(o.items||[]).map(x=>`${esc(x.name)} × ${x.qty} (${fmtM(x.price*x.qty)} ج) — ${esc(x.store)}`).join('<br>')}</div>
 ${o.discount>0?`<div class="meta" style="color:#15803d;font-weight:700"> خصم: −${fmtM(o.discount)} ج${o.discount_code?' ('+esc(o.discount_code)+')':''}</div>`:''}
 <div class="tot">الإجمالي: ${fmtM(o.total)} ج (شامل توصيل ${fmtM(o.fee)} ج)</div>
 <div class="meta" id="mail-${o.id}">✉ الإيميل: ...</div>
 <button class="btn sm gray" style="margin:2px 0 8px" onclick="resendMail(${o.id})"> إعادة إرسال إيميل التأكيد</button>
 <div class="meta" id="rate-${o.id}"></div>
 <div class="drv">
 <select id="ds-${o.id}" class="st" style="width:100%">
 <option value="" ${(!o.driver_id&&!o.driver_name)?'selected':''}>— بدون مندوب —</option>
 ${DRIVERS.filter(d=>d.active||d.id===o.driver_id).map(d=>`<option value="${d.id}" ${d.id===o.driver_id?'selected':''}> ${esc(d.name)}${d.phone?' ('+esc(d.phone)+')':''}</option>`).join('')}
 ${(!o.driver_id&&o.driver_name)?`<option value="" selected disabled>(مسجل يدوي: ${esc(o.driver_name)})</option>`:''}
 </select>
 <button class="btn sm" onclick="setDriver(${o.id})">حفظ المندوب</button>
 </div>
 </div>`).join(''):'<div class="empty">مفيش طلبات لسه. أول ما عميل يطلب من الموقع هيظهر هنا.</div>'}
 </div>`;
}
async function setStatus(id,v){
 const o=ORDERS.find(x=>x.id===id);if(o)o.status=v;
 try{
 const r=await api('/rest/v1/orders?id=eq.'+id,{method:'PATCH',headers:hdrs(true),body:JSON.stringify({status:v})});
 if(!r.ok)throw 0;
 }catch(e){alert('حصلت مشكلة في تحديث الحالة');loadOrders()}
}
async function setDriver(id){
 const v=document.getElementById('ds-'+id).value;
 const d=DRIVERS.find(x=>x.id===v);
 const body=d?{driver_id:d.id,driver_name:d.name,driver_phone:d.phone||null}
 :{driver_id:null,driver_name:null,driver_phone:null};
 try{
 const r=await api('/rest/v1/orders?id=eq.'+id,{method:'PATCH',headers:hdrs(true),body:JSON.stringify(body)});
 if(!r.ok)throw 0;
 const o=ORDERS.find(x=>x.id===id);if(o)Object.assign(o,body);
 alert(d?('اتحفظ ✓ الطلب بقى مع '+d.name+' — لو مبعتلوش اللينك قبل كده، انسخه من تاب المناديب')
 :'اتشال المندوب من الطلب ✓');
 }catch(e){alert('حصلت مشكلة في حفظ المندوب')}
}
function renderDrivers(){
 app.innerHTML=`<div class="panel">
 <div class="refreshbar"><h2> المناديب (${DRIVERS.length})</h2>
 <button class="btn sm gray" onclick="loadDrivers()"> تحديث</button></div>
 <div class="note">كل مندوب ليه <b>لينك خاص بيه</b>: بيفتحه يشوف الطلبات اللي عليه بس ويحدّث حالتها (خرج للتوصيل ← اتسلّم). اللينك زي كلمة سر — متبعتوش غير للمندوب نفسه.</div>
 ${DRIVERS.length?`<table><tr><th>المندوب</th><th>الموبايل</th><th>الحالة</th><th>التاحة</th><th></th></tr>
 ${DRIVERS.map(d=>`<tr>
 <td><b>${esc(d.name)}</b></td>
 <td dir="ltr">${esc(d.phone||'—')}</td>
 <td>${d.active?'✓ شغال':' متوقف'}</td>
 <td>${d.on_duty?' متاح':' مش متاح'}</td>
 <td style="white-space:nowrap">
 <button class="btn sm" onclick="copyTxt(DRV_URL+'${d.token}','اللينك اتنسخ ✓ ابعته للمندوب')">نسخ اللينك</button>
 <button class="btn sm gray" onclick="rotateDriver('${d.id}','${esc(d.name)}')"> لينك جديد</button>
 ${d.phone?`<a class="btn sm" style="text-decoration:none;display:inline-block" target="_blank" rel="noopener" href="https://wa.me/${waNum(d.phone)}?text=${encodeURIComponent('لينك صفحة طلباتك في أليكس شوب (ليك انت بس، متبعتوش لحد):\n'+DRV_URL+d.token)}">ابعت واتساب</a>`:''}
 <button class="btn sm gray" onclick="toggleDriver('${d.id}',${!d.active})">${d.active?'أوقف':'شغّل'}</button>
 </td></tr>`).join('')}
 </table>`:'<div class="empty">مفيش مناديب لسه. ضيف أول مندوب من تحت.</div>'}
 <details open><summary>➕ ضيف مندوب جديد</summary>
 <div class="grid2">
 <div><label>اسم المندوب</label><input id="ndName" placeholder="مثال: كابتن أحمد"></div>
 <div><label>موبايل المندوب</label><input id="ndPhone" dir="ltr" inputmode="tel" placeholder="01xxxxxxxxx"></div>
 </div>
 <button class="btn" style="margin-top:10px" onclick="addDriver()">ضيف المندوب</button>
 </details>
 </div>`;
}
async function addDriver(){
 const n=document.getElementById('ndName').value.trim();
 const p=document.getElementById('ndPhone').value.trim();
 if(!n)return alert('اكتب اسم المندوب');
 try{
 const r=await api('/rest/v1/drivers',{method:'POST',headers:{...hdrs(true),Prefer:'return=representation'},body:JSON.stringify({name:n,phone:p||null})});
 if(!r.ok)throw 0;
 const rows=await r.json();
 await loadDrivers();
 if(rows&&rows[0]&&rows[0].token){
 copyTxt(DRV_URL+rows[0].token,'اتضاف ✓ واللينك اتنسخ — ابعته للمندوب دلوقتي');
 }else{
 alert('اتضاف ✓ انسخ اللينك من الجدول');
 }
 }catch(e){alert('حصلت مشكلة في إضافة المندوب')}
}
async function rotateDriver(id,name){
 if(!confirm('تجديد لينك '+name+'؟\nاللينك القديم هيقف على طول ومش هيشتغل تاني.'))return;
 try{
 const r=await api('/rest/v1/rpc/driver_rotate_token',{method:'POST',headers:hdrs(true),body:JSON.stringify({p_driver_id:String(id)})});
 const d=await r.json().catch(()=>null);
 if(!r.ok||!d||!d.ok||!d.token){alert('حصلت مشكلة في تجديد اللينك — جرب تاني');return}
 await loadDrivers();
 copyTxt(DRV_URL+d.token,'اتجدد ✓ اللينك الجديد اتنسخ. ابعته للمندوب، والقديم بقى مش شغال.');
 }catch(e){alert('حصلت مشكلة في تجديد اللينك')}
}
async function toggleDriver(id,on){
 if(!on&&!confirm('إيقاف المندوب؟ لينكه هيقف على طول ومش هيقدر يفتح صفحته.'))return;
 try{
 const r=await api('/rest/v1/drivers?id=eq.'+id,{method:'PATCH',headers:hdrs(true),body:JSON.stringify({active:on})});
 if(!r.ok)throw 0;
 await loadDrivers();
 }catch(e){alert('حصلت مشكلة في تحديث المندوب')}
}
// ---- الجوائز: كارت الكشط والتحدي الأسبوعي ----
let RWS=null, RWDRAFT=null, RWERR=false;
async function loadRewards(){
 try{
 const r=await api('/rest/v1/rpc/admin_get_reward_settings',{method:'POST',headers:hdrs(true),body:'{}',signal:AbortSignal.timeout(15000)});
 const d=r.ok?await r.json():null;
 if(d&&d.ok){RWS=d;RWDRAFT=JSON.parse(JSON.stringify(d.settings||{}))}else{RWS=null;RWERR=true}
 }catch(e){RWS=null;RWERR=true}
 if(cur==='rewards')render();
}
function rwKinds(){return [['amount','خصم بمبلغ'],['free_delivery','توصيل مجاني'],['gift','هدية']]}
function rwProductOptions(p){
 const cur=(p&&p.store_id&&p.product_id)?(p.store_id+'|'+p.product_id):'';
 let out='<option value="">— اختار منتج —</option>';
 STORES.forEach(function(st){
 (st.products||[]).forEach(function(pr){
 const v=st.id+'|'+pr.id;
 out+='<option value="'+esc(v)+'"'+(v===cur?' selected':'')+'>'+esc(st.name+' — '+pr.name+' ('+fmtM(pr.price)+' ج)')+'</option>';
 });
 });
 return out;
}
function rwKindChange(){ rwCollect(); renderRewards(); }
function rwCollect(){
 if(!RWDRAFT)return null;
 const rows=[];
 document.querySelectorAll('#rwPrizes tr[data-i]').forEach(tr=>{
 const g=n=>tr.querySelector('[data-f="'+n+'"]');
 const kind=(g('kind')||{}).value||'amount';
 const prod=(g('product')||{}).value||'';
 const row={label:((g('label')||{}).value||'').trim(), kind:kind,
 value:Number((g('value')||{}).value||0),
 weight:Number((g('weight')||{}).value||0)};
 if(kind==='gift'&&prod.indexOf('|')>0){
 const sid=prod.split('|')[0], pid=prod.slice(prod.indexOf('|')+1);
 const st=STORES.find(x=>x.id===sid), pr=st&&st.products?st.products.find(x=>x.id===pid):null;
 row.store_id=sid; row.product_id=pid;
 row.product_name=pr?pr.name:''; if(pr)row.value=Number(pr.price)||0;
 }
 rows.push(row);
 });
 RWDRAFT.prizes=rows;
 RWDRAFT.weekly_cap=Number((document.getElementById('rwCap')||{}).value||25);
 RWDRAFT.coupon_expiry_days=Number((document.getElementById('rwDays')||{}).value||14);
 RWDRAFT.enabled=!!(document.getElementById('rwOn')||{}).checked;
 const ch=RWDRAFT.challenge||{};
 ch.enabled=!!(document.getElementById('rwChOn')||{}).checked;
 ch.target=Number((document.getElementById('rwChTarget')||{}).value||0);
 ch.reward=ch.reward||{};
 ch.reward.label=((document.getElementById('rwChLabel')||{}).value||'').trim();
 ch.reward.kind=(document.getElementById('rwChKind')||{}).value||'free_delivery';
 ch.reward.value=Number((document.getElementById('rwChVal')||{}).value||0);
 RWDRAFT.challenge=ch;
 return RWDRAFT;
}
function rwAddPrize(){ rwCollect(); RWDRAFT.prizes=RWDRAFT.prizes.concat([{label:'',kind:'amount',value:10,weight:10}]); renderRewards(); }
function rwDelPrize(i){ rwCollect(); RWDRAFT.prizes=RWDRAFT.prizes.filter((_,k)=>k!==i); renderRewards(); }
async function rwSave(){
 const d=rwCollect();
 const btn=document.getElementById('rwSave');
 if(btn){btn.disabled=true;btn.textContent='بنحفظ...'}
 try{
 const r=await api('/rest/v1/rpc/admin_set_reward_settings',{method:'POST',headers:hdrs(true),
 body:JSON.stringify({p_settings:d}),signal:AbortSignal.timeout(15000)});
 const out=r.ok?await r.json():null;
 if(!out||!out.ok){alert('مش اتحفظ: '+(out&&out.error?rwErr(out.error):'خطأ في السيرفر'))}
 else{ RWS=out; RWDRAFT=JSON.parse(JSON.stringify(out.settings)); alert('اتحفظ ✓'); render(); }
 }catch(e){ alert('مش اتحفظ — جرّب تاني') }
 if(btn){btn.disabled=false;btn.textContent='حفظ الإعدادات'}
}
function rwErr(e){
 const m={prize_label_required:'كل جايزة لازم يكون ليها اسم',prize_kind_invalid:'نوع الجايزة غلط',
 prize_weight_invalid:'احتمال الجايزة لازم يكون أكبر من صفر',prize_value_invalid:'قيمة الجايزة لازم تكون أكبر من صفر',
 cap_invalid:'الحد الأسبوعي لازم بين 1 و500',expiry_invalid:'مدة صلاحية الكوبون بين 1 و90 يوم',
 target_invalid:'عدد طلبات التحدي لازم بين 1 و30',challenge_reward_required:'اكتب اسم جايزة التحدي',
 too_many_prizes:'أقصى عدد جوايز 12',bad_prizes:'لازم جايزة واحدة على الأقل',
 prize_product_required:'اختار المنتج اللي هيتوهب من الكتالوج',
 prize_product_invalid:'المنتج اللي اخترته مش موجود في الكتالوج'};
 return m[e]||e;
}
function renderRewards(){
 if(!RWS){ app.innerHTML='<div class="panel"><div class="empty">'+(RWERR?'مش قادرين نجيب إعدادات الجوايز — جرّب تحديث':'بنحمّل...')+'</div></div>'; return; }
 const s=RWDRAFT||RWS.settings||{};
 const st=RWS.stats||{};
 const prizes=s.prizes||[];
 const tot=prizes.reduce((a,p)=>a+Math.max(Number(p.weight)||0,0),0)||1;
 const ch=s.challenge||{};
 const chReward=ch.reward||{};
 app.innerHTML=`<div class="panel">
 <div class="refreshbar"><h2> الجوائز</h2>
 <button class="btn sm gray" onclick="loadRewards()"> تحديث</button></div>
 <div class="grid2" style="margin-bottom:10px">
 <div><label>جوائز الأسبوع اللي اتوزّعت</label><div dir="ltr" style="text-align:right"><b>${st.issued_this_week||0}</b> / ${st.cap||s.weekly_cap||0}</div></div>
 <div><label>كروت اتكشطت الأسبوع ده</label><div><b>${st.cards_scratched_this_week||0}</b></div></div>
 </div>
 <div class="grid2">
 <div><label>الجوايز شغالة؟</label><div><input type="checkbox" id="rwOn" ${s.enabled?'checked':''} style="width:auto;min-height:auto"> <span style="font-size:.85rem">اقفلها في أي وقت من غير ما تشيل حاجة</span></div></div>
 <div><label>الحد الأسبوعي للجوايز (كوبونات)</label><input id="rwCap" type="number" min="1" max="500" value="${s.weekly_cap||25}"></div>
 </div>
 <div class="grid2">
 <div><label>صلاحية كوبون الجايزة (أيام)</label><input id="rwDays" type="number" min="1" max="90" value="${s.coupon_expiry_days||14}"></div>
 <div><label>ملاحظة</label><div style="font-size:.85rem;color:#6b7280">كل كوبون بيتصدر لصاحبه بس، مرة واحدة، وبيوقف بعد تاريخ الانتهاء.</div></div>
 </div>
 <h3 style="margin:16px 0 6px">جوائز كارت الكشط</h3>
 <div style="font-size:.85rem;color:#6b7280;margin-bottom:6px">الاحتمال بيتحسب من الوزن: الوزن ÷ مجموع الأوزان. غيّر الأرقام زي ما تحب.</div>
 <table id="rwPrizes"><tr><th>اسم الجايزة</th><th>النوع</th><th>المنتج (للهدية)</th><th>القيمة (جنيه)</th><th>الوزن</th><th>الاحتمال</th><th></th></tr>
 ${prizes.map((p,i)=>`<tr data-i="${i}">
 <td><input data-f="label" value="${esc(p.label||'')}" placeholder="خصم 10 جنيه"></td>
 <td><select data-f="kind" onchange="rwKindChange()">${rwKinds().map(k=>`<option value="${k[0]}" ${p.kind===k[0]?'selected':''}>${k[1]}</option>`).join('')}</select></td>
 <td>${p.kind==='gift'?`<select data-f="product" style="min-width:220px">${rwProductOptions(p)}</select>`:'<span style="color:#9ca3af;font-size:.8rem">—</span>'}</td>
 <td><input data-f="value" type="number" min="0" step="1" value="${Number(p.value)||0}" style="width:90px"></td>
 <td><input data-f="weight" type="number" min="1" step="1" value="${Number(p.weight)||0}" style="width:90px"></td>
 <td>${Math.round((Number(p.weight)||0)*100/tot)}%</td>
 <td><button class="btn sm red" onclick="rwDelPrize(${i})">حذف</button></td></tr>`).join('')}
 </table>
 <button class="btn sm gray" style="margin-top:8px" onclick="rwAddPrize()">➕ ضيف جايزة</button>

 <h3 style="margin:18px 0 6px"> التحدي الأسبوعي</h3>
 <div class="grid2">
 <div><label>التحدي شغال؟</label><div><input type="checkbox" id="rwChOn" ${ch.enabled?'checked':''} style="width:auto;min-height:auto"> <span style="font-size:.85rem">الأسبوع من السبت للجمعة</span></div></div>
 <div><label>عدد الطلبات المطلوبة</label><input id="rwChTarget" type="number" min="1" max="30" value="${ch.target||3}"></div>
 </div>
 <div class="grid2">
 <div><label>اسم جايزة التحدي</label><input id="rwChLabel" value="${esc(chReward.label||'توصيل مجاني')}"></div>
 <div><label>نوع جايزة التحدي</label><select id="rwChKind">${rwKinds().map(k=>`<option value="${k[0]}" ${chReward.kind===k[0]?'selected':''}>${k[1]}</option>`).join('')}</select></div>
 </div>
 <div class="grid2">
 <div><label>قيمة جايزة التحدي (جنيه)</label><input id="rwChVal" type="number" min="0" step="1" value="${Number(chReward.value)||0}"></div>
 <div></div>
 </div>
 <button class="btn" id="rwSave" style="margin-top:14px" onclick="rwSave()">حفظ الإعدادات</button>

 <h3 style="margin:18px 0 6px">آخر الجوايز اللي اتوزّعت</h3>
 ${(RWS.recent&&RWS.recent.length)?`<table><tr><th>الكود</th><th>الرقم</th><th>النوع</th><th>الجايزة</th><th>استُخدم؟</th><th>التاريخ</th></tr>
 ${RWS.recent.map(x=>`<tr><td dir="ltr"><b>${esc(x.code)}</b></td><td dir="ltr">${esc(x.phone)}</td>
 <td>${x.source==='challenge'?'تحدي':'كارت كشط'}</td><td>${esc(x.label||'')}</td>
 <td>${x.used?'✓':'—'}</td><td>${new Date(x.created_at).toLocaleString('ar-EG')}</td></tr>`).join('')}</table>`
 :'<div class="empty">لسه مفيش جوايز اتوزّعت.</div>'}
 </div>`;
}

function renderCodes(){
 app.innerHTML=`<div class="panel">
 <div class="refreshbar"><h2> أكواد الخصم (${CODES.length})</h2>
 <button class="btn sm gray" onclick="loadCodes()"> تحديث</button></div>
 ${CODES.length?`<table><tr><th>الكود</th><th>قيمة الخصم</th><th>الحالة</th><th></th></tr>
 ${CODES.map(c=>`<tr>
 <td><b dir="ltr">${esc(c.code)}</b></td>
 <td>${fmtM(c.value)} ج</td>
 <td>${c.active?'✓ شغال':' متوقف'}</td>
 <td><button class="btn sm gray" data-code-act="toggle" data-code="${esc(c.code)}" data-active="${!c.active}">${c.active?'أوقف':'شغّل'}</button>
 <button class="btn sm red" data-code-act="del" data-code="${esc(c.code)}">حذف</button></td></tr>`).join('')}
 </table>`:'<div class="empty">مفيش أكواد لسه. ضيف أول كود من تحت.</div>'}
 <details open><summary>➕ ضيف كود جديد</summary>
 <div class="grid2">
 <div><label>الكود (حروف إنجليزي وأرقام)</label><input id="ncCode" dir="ltr" placeholder="ALEX10"></div>
 <div><label>قيمة الخصم (جنيه)</label><input id="ncVal" type="number" min="1" step="1" placeholder="10"></div>
 </div>
 <button class="btn" style="margin-top:10px" onclick="addCode()">ضيف الكود</button>
 </details>
 </div>`;
 app.querySelectorAll('[data-code-act]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const code=btn.getAttribute('data-code')||'';
   if(btn.getAttribute('data-code-act')==='toggle') toggleCode(code,btn.getAttribute('data-active')==='true');
   else delCode(code);
  });
 });
}
async function addCode(){
 let code=document.getElementById('ncCode').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');
 const v=parseFloat(document.getElementById('ncVal').value);
 if(!code)return alert('اكتب الكود بالإنجليزي (حروف وأرقام بس)');
 if(isNaN(v)||v<=0)return alert('اكتب قيمة الخصم بالجنيه');
 try{
 const r=await api('/rest/v1/discount_codes',{method:'POST',headers:{...hdrs(true),Prefer:'resolution=merge-duplicates'},body:JSON.stringify({code:code,value:v,active:true})});
 if(!r.ok)throw 0;
 await loadCodes();
 }catch(e){alert('حصلت مشكلة في إضافة الكود')}
}
async function toggleCode(code,on){
 try{
 const r=await api('/rest/v1/discount_codes?code=eq.'+encodeURIComponent(code),{method:'PATCH',headers:hdrs(true),body:JSON.stringify({active:on})});
 if(!r.ok)throw 0;
 await loadCodes();
 }catch(e){alert('حصلت مشكلة في تحديث الكود')}
}
async function delCode(code){
 if(!confirm('تحذف الكود '+code+'؟'))return;
 try{
 const r=await api('/rest/v1/discount_codes?code=eq.'+encodeURIComponent(code),{method:'DELETE',headers:hdrs()});
 if(!r.ok)throw 0;
 await loadCodes();
 }catch(e){alert('حصلت مشكلة في حذف الكود')}
}

// ===== العروض (الخصم بيتطبق على السيرفر، والموقع بيعرض عداد حقيقي لحد وقت الانتهاء) =====

// ===== الإيميلات: قايمة العملاء اللي سابوا إيميل + إرسال (المفتاح على السيرفر بس، مش في الصفحة) =====
async function loadEmails(){
 try{
 const r=await api('/rest/v1/rpc/admin_customer_emails',{method:'POST',headers:hdrs(true),body:'{}'});
 if(r.ok)EMAILS=await r.json();
 }catch(e){}
 if(cur==='mail')render();
}
function renderMail(){
 const opted=EMAILS.filter(c=>c.marketing_opt_in).length;
 app.innerHTML=`<div class="panel">
 <div class="refreshbar"><h2>✉ الإيميلات</h2>
 <button class="btn sm gray" onclick="loadEmails()"> تحديث</button></div>
 <div class="note">عملاء سابوا إيميل: <b>${EMAILS.length}</b> — منهم أكدوا من الإيميل وهتوصلهم العروض: <b>${opted}</b>، ومنهم مستنيين التأكيد: <b>${EMAILS.filter(c=>c.requested&&!c.marketing_opt_in).length}</b>. الإرسال للمؤكدين بس. الحد الأقصى 40 إيميل في المرة (وبيقل لو إيميلات الطلبات النهارده كتير)، وجيميل بيسمح بـ 100 إيميل في اليوم: 20 محجوزين للترحيب والتأكيد والباقي مشترك بين إيميلات الطلبات والعروض.</div>
 <label>العنوان</label><input id="mSub" maxlength="150" placeholder="مثلاً: عرض اليوم من أليكس شوب">
 <label>الرسالة (نص عادي)</label><textarea id="mBody" rows="6" maxlength="5000" style="width:100%;padding:9px 11px;border:1.5px solid #d1d5db;border-radius:9px;font-size:.95rem;font-family:inherit" placeholder="اكتب رسالتك هنا"></textarea>
 <div class="empty" style="padding:8px 0;font-size:.8rem">كل إيميل بيوصل معاه رابط إلغاء اشتراك تلقائي. جرّب «إرسال تجريبي» الأول، بيوصل لإيميل حسابك أنت بس.</div>
 <div style="display:flex;gap:8px;flex-wrap:wrap">
 <button class="btn gray" id="mTest" onclick="sendMail('test')">إرسال تجريبي لإيميلي</button>
 <button class="btn" id="mSend" onclick="sendMail('send')"${opted?'':' disabled'}>إرسال للموافقين (${Math.min(opted,40)})</button>
 </div></div>
 <div class="panel"><h2 style="margin-bottom:8px">القايمة (${EMAILS.length})</h2>
 ${EMAILS.length?`<table><tr><th>الموبايل</th><th>الاسم</th><th>الإيميل</th><th>الحالة</th></tr>
 ${EMAILS.map(c=>`<tr><td dir="ltr">${esc(c.phone)}</td><td>${esc(c.name||'—')}</td><td dir="ltr">${esc(c.email)}</td><td>${c.marketing_opt_in?'✓ مؤكد':(c.requested?' مستني التأكيد':'—')}</td></tr>`).join('')}</table>`:'<div class="empty">لسه مفيش حد سايب إيميل.</div>'}
 </div>`;
}
async function sendMail(mode){
 if(mailBusy)return;
 const sub=document.getElementById('mSub').value.trim(),body=document.getElementById('mBody').value.trim();
 if(!sub)return alert('اكتب العنوان');
 if(!body)return alert('اكتب الرسالة');
 if(mode==='send'){
 const n=Math.min(EMAILS.filter(c=>c.marketing_opt_in).length,40);
 if(!n)return alert('مفيش حد موافق على العروض');
 if(!confirm('هتبعت الإيميل ده لـ '+n+' عميل موافقين على العروض. تأكيد؟'))return;
 }
 mailBusy=true;
 const b1=document.getElementById('mTest'),b2=document.getElementById('mSend');b1.disabled=b2.disabled=true;
 try{
 const r=await api('/functions/v1/send-email',{method:'POST',headers:hdrs(true),body:JSON.stringify({mode:mode,subject:sub,text:body})});
 const d=await r.json().catch(()=>null);
 if(!r.ok||!d||!d.ok){
 console.error('send-email',r.status,d);
 alert('حصلت مشكلة في الإرسال\n('+r.status+') '+(d&&d.error?String(d.error).slice(0,200):''));
 }else{
 alert(mode==='test'?'اتبعت إيميل تجريبي لـ '+d.to:'اتبعت '+d.sent+' إيميل'+(d.failed?' — فشل '+d.failed:''));
 }
 }catch(e){alert('حصلت مشكلة في الاتصال، جرّب تاني')}
 mailBusy=false;if(cur==='mail'){render();if(mode==='test'){document.getElementById('mSub').value=sub;document.getElementById('mBody').value=body}}
}
// ===== حالة إيميلات الطلبات + إعادة الإرسال =====
let EMAILLOGS=[];
async function loadEmailLogs(){
 try{
 const r=await api('/rest/v1/rpc/admin_order_emails',{method:'POST',headers:hdrs(true),body:'{}'});
 if(!r.ok)return;
 const d=await r.json();
 if(!d||!d.ok)return;
 EMAILLOGS=d.logs||[];
 ORDERS.forEach(o=>paintMailLine(o.id));
 }catch(e){}
}
function mailStateTxt(l){
 if(!l)return '—';
 if(l.state==='sent')return 'اتبعت ✓'+(l.sent_at?' '+new Date(l.sent_at).toLocaleString('ar-EG'):'');
 if(l.state==='queued')return 'بيتبعت ';
 if(l.state==='skipped')return 'اتخطى (مفيش إيميل)';
 if(l.state==='failed')return 'فشل ✕ '+esc(l.error||'');
 return l.state;
}
function paintMailLine(id){
 const el=document.getElementById('mail-'+id);if(!el)return;
 const mine=EMAILLOGS.filter(l=>l.order_id===id);
 if(!mine.length){el.textContent='✉ الإيميل: مفيش إرسالات مسجلة';return}
 const conf=mine.find(l=>l.kind==='confirmation'&&!l.manual)||mine.find(l=>l.kind==='confirmation');
 const lastStatus=mine.find(l=>l.kind==='status');
 let t='✉ التأكيد: '+mailStateTxt(conf);
 if(lastStatus)t+=' · تحديث ('+esc(lastStatus.status_value)+'): '+mailStateTxt(lastStatus);
 el.innerHTML=t;
}
async function resendMail(id){
 if(!confirm('إعادة إرسال إيميل تأكيد الطلب AX-'+id+' للعميل؟'))return;
 try{
 const r=await api('/rest/v1/rpc/admin_resend_order_email',{method:'POST',headers:hdrs(true),body:JSON.stringify({p_order_id:id})});
 const d=await r.json().catch(()=>null);
 if(r.ok&&d&&d.ok){alert('اتبعت ✓');loadEmailLogs()}
 else if(d&&d.error==='no_customer_email')alert('العميل ده مسابش إيميل — مش هينفع نبعتله');
 else alert('حصلت مشكلة في الإرسال');
 }catch(e){alert('حصلت مشكلة في الاتصال')}
}
async function loadOffers(){
 try{
 const r=await api('/rest/v1/offers?select=*&order=ends_at',{headers:hdrs()});
 if(!r.ok)throw 0;
 OFFERS=await r.json();
 }catch(e){}
 if(cur==='offers')render();
}
function offerProd(o){
 const st=STORES.find(x=>x.id===o.store_id);
 const p=st&&st.products.find(x=>x.id===o.product_id);
 return {st,p};
}
function offerState(o){
 const now=Date.now(),a=new Date(o.starts_at).getTime(),b=new Date(o.ends_at).getTime();
 if(!o.active)return ' متوقف';
 if(now>=b)return '⌛ خلص';
 if(now<a)return ' لسه مبدأش';
 return '✓ شغال';
}
function offProdOptions(){
 const sid=document.getElementById('noStore').value;
 const st=STORES.find(x=>x.id===sid);
 document.getElementById('noProd').innerHTML=st?st.products.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+' — '+esc(p.unit)+' ('+fmtM(p.price)+' ج)</option>').join(''):'';
}
function renderOffers(){
 app.innerHTML=`<div class="panel">
 <div class="refreshbar"><h2> العروض (${OFFERS.length})</h2>
 <button class="btn sm gray" onclick="loadOffers()"> تحديث</button></div>
 ${OFFERS.length?`<table><tr><th>المنتج</th><th>السعر الحالي</th><th>سعر العرض</th><th>الحالة</th><th>بينتهي</th><th></th></tr>
 ${OFFERS.map(o=>{const {st,p}=offerProd(o);return `<tr>
 <td><b>${p?esc(p.name):'(منتج اتحذف)'}</b><br><small>${st?esc(st.name):''}</small></td>
 <td>${p?fmtM(p.price)+' ج':'—'}</td>
 <td><b>${fmtM(o.offer_price)} ج</b>${p&&p.price>0?'<br><small>خصم '+Math.round((1-o.offer_price/p.price)*100)+'%</small>':''}</td>
 <td>${offerState(o)}</td>
 <td><small>${new Date(o.ends_at).toLocaleString('ar-EG')}</small></td>
 <td><button class="btn sm gray" onclick="toggleOffer(${o.id},${!o.active})">${o.active?'أوقف':'شغّل'}</button>
 <button class="btn sm red" onclick="delOffer(${o.id})">حذف</button></td></tr>`}).join('')}
 </table>`:'<div class="empty">مفيش عروض لسه. الموقع مش بيعرض قسم عروض غير لما يبقى فيه عرض شغال.</div>'}
 <details open><summary>➕ ضيف عرض جديد</summary>
 <div class="grid2">
 <div><label>المتجر</label><select id="noStore" onchange="offProdOptions()">${STORES.map(s=>'<option value="'+esc(s.id)+'">'+esc(s.name)+'</option>').join('')}</select></div>
 <div><label>المنتج</label><select id="noProd"></select></div>
 <div><label>سعر العرض (جنيه)</label><input id="noPrice" type="number" step="0.5" min="0.5"></div>
 <div><label>العرض بينتهي بعد</label><select id="noHours">
 <option value="3">3 ساعات</option><option value="6">6 ساعات</option><option value="12">12 ساعة</option>
 <option value="24" selected>24 ساعة</option><option value="48">48 ساعة</option><option value="72">3 أيام</option><option value="168">أسبوع</option></select></div>
 </div>
 <div class="empty" style="padding:8px 0;font-size:.8rem">سعر العرض لازم يكون أقل من السعر الحالي. لو في عرض تاني على نفس المنتج هيتبدل بالجديد. لما العرض يخلص السعر بيرجع لسعره العادي لوحده.</div>
 <button class="btn" onclick="addOffer()">ضيف العرض</button>
 </details>
 </div>`;
 offProdOptions();
}
async function addOffer(){
 const sid=document.getElementById('noStore').value,pid=document.getElementById('noProd').value;
 const price=parseFloat(document.getElementById('noPrice').value),hours=parseInt(document.getElementById('noHours').value,10);
 const st=STORES.find(x=>x.id===sid),p=st&&st.products.find(x=>x.id===pid);
 if(!p)return alert('اختار المتجر والمنتج');
 if(isNaN(price)||price<=0)return alert('اكتب سعر العرض');
 if(price>=p.price)return alert('سعر العرض لازم يكون أقل من السعر الحالي ('+fmtM(p.price)+' ج)');
 const now=new Date(),ends=new Date(now.getTime()+hours*3600000);
 if(!confirm('عرض على «'+p.name+'»: من '+fmtM(p.price)+' ج إلى '+fmtM(price)+' ج لمدة '+hours+' ساعة. تأكيد؟'))return;
 try{
 const r=await api('/rest/v1/offers?on_conflict=store_id,product_id',{method:'POST',headers:{...hdrs(true),Prefer:'resolution=merge-duplicates'},body:JSON.stringify({store_id:sid,product_id:pid,offer_price:price,starts_at:now.toISOString(),ends_at:ends.toISOString(),active:true})});
 if(!r.ok){const t=await r.text();console.error('offers',r.status,t);return alert('حصلت مشكلة في إضافة العرض\n('+r.status+') '+t.slice(0,180))}
 await loadOffers();
 }catch(e){alert('حصلت مشكلة في إضافة العرض')}
}
async function toggleOffer(id,on){
 try{
 const r=await api('/rest/v1/offers?id=eq.'+id,{method:'PATCH',headers:hdrs(true),body:JSON.stringify({active:on})});
 if(!r.ok){const t=await r.text();console.error('offers',r.status,t);return alert('حصلت مشكلة في تحديث العرض\n('+r.status+') '+t.slice(0,180))}
 await loadOffers();
 }catch(e){alert('حصلت مشكلة في تحديث العرض')}
}
async function delOffer(id){
 if(!confirm('تحذف العرض ده؟'))return;
 try{
 const r=await api('/rest/v1/offers?id=eq.'+id,{method:'DELETE',headers:hdrs()});
 if(!r.ok){const t=await r.text();console.error('offers',r.status,t);return alert('حصلت مشكلة في حذف العرض\n('+r.status+') '+t.slice(0,180))}
 await loadOffers();
 }catch(e){alert('حصلت مشكلة في حذف العرض')}
}
async function loadSugg(){
 try{const r=await api('/rest/v1/product_suggestions?select=*&order=created_at.desc&limit=300',{headers:hdrs()});
 if(r.ok)SUGG=await r.json();}catch(e){}
 if(cur==='sugg')render();
}
function renderSugg(){
 const nw=SUGG.filter(m=>!m.handled).length;
 app.innerHTML=`<div class="panel">
 <div class="refreshbar"><h2> اقتراحات المنتجات (${SUGG.length})${nw?` — <span style="color:#dc2626">${nw} جديدة</span>`:''}</h2>
 <button class="btn sm gray" onclick="loadSugg()"> تحديث</button></div>
 ${SUGG.length?SUGG.map(m=>`
 <div class="order" style="${m.handled?'opacity:.7':'border-right:4px solid #d4af37'}">
 <div class="top"><span class="id">${esc(m.suggestion)}</span><span class="meta"> ${new Date(m.created_at).toLocaleString('ar-EG')}</span></div>
 ${m.store?`<div class="meta"> ${esc(m.store)}</div>`:''}
 ${m.phone?`<div class="meta"> <span dir="ltr">${esc(m.phone)}</span></div>`:'<div class="meta">من غير رقم</div>'}
 <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
 ${m.phone?`<a class="btn sm" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${waNum(m.phone)}?text=${encodeURIComponent('أهلاً شكراً على اقتراحك في أليكس شوب: '+m.suggestion)}"> رد واتساب</a>`:''}
 ${m.handled?'':'<button class="btn sm gray" onclick="suggDone('+m.id+')">✓ تمام</button>'}
 <button class="btn sm red" onclick="suggDel(${m.id})"> مسح</button>
 </div>
 </div>`).join(''):'<div class="empty">مفيش اقتراحات لسه. أول ما عميل يقترح منتج من الموقع هيظهر هنا.</div>'}
 </div>`;
}
async function suggDone(id){
 try{const r=await api('/rest/v1/product_suggestions?id=eq.'+id,{method:'PATCH',headers:hdrs(true),body:JSON.stringify({handled:true})});
 if(!r.ok)throw 0;const m=SUGG.find(x=>x.id===id);if(m)m.handled=true;}catch(e){alert('حصلت مشكلة — جرّب تاني')}
 render();
}
async function suggDel(id){
 if(!confirm('مسح الاقتراح ده؟'))return;
 try{const r=await api('/rest/v1/product_suggestions?id=eq.'+id,{method:'DELETE',headers:hdrs()});
 if(!r.ok)throw 0;SUGG=SUGG.filter(x=>x.id!==id);}catch(e){alert('حصلت مشكلة — جرّب تاني')}
 render();
}
function renderSupport(){
 const unread=MSGS.filter(m=>!m.is_read).length;
 app.innerHTML=`<div class="panel">
 <div class="refreshbar"><h2> رسائل الدعم (${MSGS.length})${unread?` — <span style="color:#dc2626">${unread} جديدة</span>`:''}</h2>
 <button class="btn sm gray" onclick="loadSupport()"> تحديث</button></div>
 ${MSGS.length?MSGS.map(m=>`
 <div class="order" style="${m.is_read?'opacity:.7':'border-right:4px solid #d4af37'}">
 <div class="top"><span class="id">${esc(m.name||'زائر')}</span><span class="meta"> ${new Date(m.created_at).toLocaleString('ar-EG')}</span></div>
 <div class="meta"> <span dir="ltr">${esc(m.phone)}</span></div>
 <div class="items">${esc(m.message)}</div>
 <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
 <a class="btn sm" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${waNum(m.phone)}?text=${encodeURIComponent('أهلاً '+(m.name||'')+' معاك دعم أليكس شوب — بخصوص رسالتك:')}"> رد واتساب</a>
 <a class="btn sm gray" style="text-decoration:none" href="tel:${esc(m.phone)}"> اتصال</a>
 ${m.is_read?'':'<button class="btn sm gray" onclick="markRead('+m.id+')">✓ اتقرت</button>'}
 </div>
 </div>`).join(''):'<div class="empty">مفيش رسائل دعم لسه. أول ما عميل يبعت من صفحة الدعم هيظهر هنا.</div>'}
 </div>`;
}
async function markRead(id){
 const m=MSGS.find(x=>x.id===id);if(m)m.is_read=true;
 try{
 const r=await api('/rest/v1/support_messages?id=eq.'+id,{method:'PATCH',headers:hdrs(true),body:JSON.stringify({is_read:true})});
 if(!r.ok)throw 0;
 }catch(e){if(m)m.is_read=false;alert('حصلت مشكلة — جرّب تاني')}
 render();
}
function renderStores(){
 app.innerHTML=`
 <div class="panel">
 <h2 style="margin-bottom:10px"> المتاجر (${STORES.length})</h2>
 <table><tr><th>المتجر</th><th>القسم</th><th>وقت التوصيل</th><th>حد أدنى</th><th>مواعيد / توصيل</th><th></th></tr>
 ${STORES.map(s=>`<tr>
 <td><b>${s.icon||''} ${esc(s.name)}</b><br><small style="color:#888">${s.products.length} منتج</small></td>
 <td>${esc(s.cat)}</td><td>${esc(s.time||'—')}</td><td>${fmtM(s.min)} ج</td>
 <td><small>${s.from&&s.to?esc(s.from)+' ← '+esc(s.to):'مفتوح دايماً'}<br>توصيل: ${s.dfee===''?'20 ج (افتراضي)':fmtM(s.dfee)+' ج'}</small></td>
 <td><button class="btn sm" onclick="selSet='${s.id}';render()">إعدادات</button> <button class="btn sm" onclick="editStore('${s.id}')">منتجات</button>
 <button class="btn sm red" onclick="delStore('${s.id}')">حذف</button></td></tr>`).join('')}
 </table>
 <details><summary>➕ ضيف متجر جديد</summary>
 <div class="grid2">
 <div><label>اسم المتجر</label><input id="nsName"></div>
 <div><label>القسم</label><input id="nsCat" placeholder="مثال: بقالة"></div>
 <div><label>وقت التوصيل</label><input id="nsTime" placeholder="30-45 دقيقة"></div>
 <div><label>الحد الأدنى (جنيه)</label><input id="nsMin" type="number" value="50"></div>
 </div>
 <button class="btn" style="margin-top:10px" onclick="addStore()">ضيف المتجر</button>
 </details>
 </div>
 ${selSet?renderStoreSet(STORES.find(s=>s.id===selSet)):''}
 ${selStore?renderProducts(STORES.find(s=>s.id===selStore)):''}`;
}
let selSet=null;
function renderStoreSet(s){
 if(!s)return'';
 return `<div class="panel"><h2 style="margin-bottom:10px"> إعدادات: ${esc(s.name)}</h2>
 <div class="grid2">
 <div><label>بيفتح الساعة</label><input id="ssFrom" type="time" value="${esc(s.from)}"></div>
 <div><label>بيقفل الساعة</label><input id="ssTo" type="time" value="${esc(s.to)}"></div>
 <div><label>الحد الأدنى (جنيه)</label><input id="ssMin" type="number" min="0" value="${esc(String(s.min??0))}"></div>
 <div><label>رسوم التوصيل (جنيه)</label><input id="ssFee" type="number" min="0" max="500" step="1" placeholder="فاضي = 20" value="${esc(String(s.dfee))}"></div>
 </div>
 <p style="color:#888;font-size:.8rem;margin-top:8px">سيب المواعيد فاضية لو المحل مفتوح طول الوقت. لو القفل بعد نص الليل اكتبه عادي (مثلاً 09:00 لـ 01:00). التوقيت بتوقيت القاهرة. الحد الأدنى والتوصيل بيتطبقوا على الطلب من السيرفر. الطلب من أكتر من محل بياخد أعلى رسوم توصيل.</p>
 <button class="btn" style="margin-top:10px" onclick="saveStoreSet('${s.id}')">حفظ</button>
 <button class="btn gray" style="margin-top:10px" onclick="selSet=null;render()">اقفل</button></div>`;
}
async function saveStoreSet(id){
 const f=document.getElementById('ssFrom').value,t=document.getElementById('ssTo').value;
 if((f&&!t)||(!f&&t))return alert('اكتب وقت الفتح ووقت القفل مع بعض، أو سيبهم فاضيين');
 const fe=document.getElementById('ssFee').value.trim();
 const fee=fe===''?null:parseFloat(fe);if(fee!==null&&(isNaN(fee)||fee<0||fee>500))return alert('رسوم التوصيل لازم تكون من 0 لـ 500');
 const mn=parseFloat(document.getElementById('ssMin').value);if(isNaN(mn)||mn<0)return alert('الحد الأدنى غلط');
 try{
 const r=await api('/rest/v1/stores?id=eq.'+id,{method:'PATCH',headers:hdrs(true),body:JSON.stringify({open_from:f||null,open_to:t||null,delivery_fee:fee,min_order:mn})});
 if(!r.ok)throw 0;
 selSet=null;await loadStores();alert('✓ اتحفظ');
 }catch(e){alert('حصلت مشكلة في الحفظ')}
}
function renderProducts(s){
 if(!s)return'';
 return `<div class="panel">
 <h2 style="margin-bottom:10px"> منتجات: ${esc(s.name)}</h2>
 <table><tr><th>المنتج</th><th>الوحدة</th><th>السعر</th><th>المتاح</th><th></th></tr>
 ${s.products.map(p=>`<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.unit)}</td><td>${fmtM(p.price)} ج</td>
 <td><button class="btn sm ${p.oos?'red':''}" onclick="toggleOos('${s.id}','${p.id}')">${p.oos?'نفد ✕':'متوفر ✓'}</button></td>
 <td><button class="btn sm red" onclick="delProd('${s.id}','${p.id}')">حذف</button></td></tr>`).join('')}
 </table>
 <details open><summary>➕ ضيف منتج</summary>
 <div class="grid2">
 <div><label>اسم المنتج</label><input id="npName"></div>
 <div><label>الوحدة</label><input id="npUnit" placeholder="كيلو / قطعة / علبة"></div>
 <div><label>السعر (جنيه)</label><input id="npPrice" type="number" step="0.5"></div>
 </div>
 <button class="btn" style="margin-top:10px" onclick="addProd('${s.id}')">ضيف المنتج</button>
 </details>
 <button class="btn gray" style="margin-top:10px" onclick="selStore=null;render()">اقفل</button>
 </div>`;
}
function editStore(id){selStore=id;render()}
async function addStore(){
 const n=document.getElementById('nsName').value.trim();if(!n)return alert('اكتب اسم المتجر');
 const row={id:'s'+Date.now(),name:n,cat:document.getElementById('nsCat').value.trim()||'عام',icon:'',
 delivery_time:document.getElementById('nsTime').value.trim()||'30-45 دقيقة',
 min_order:parseFloat(document.getElementById('nsMin').value)||0,products:[]};
 try{
 const r=await api('/rest/v1/stores',{method:'POST',headers:hdrs(true),body:JSON.stringify(row)});
 if(!r.ok)throw 0;
 await loadStores();
 }catch(e){alert('حصلت مشكلة في إضافة المتجر')}
}
async function delStore(id){
 if(!confirm('تحذف المتجر وكل منتجاته؟'))return;
 try{
 const r=await api('/rest/v1/stores?id=eq.'+id,{method:'DELETE',headers:hdrs()});
 if(!r.ok)throw 0;
 if(selStore===id)selStore=null;
 await loadStores();
 }catch(e){alert('حصلت مشكلة في حذف المتجر')}
}
async function saveProducts(s){
 const r=await api('/rest/v1/stores?id=eq.'+s.id,{method:'PATCH',headers:hdrs(true),body:JSON.stringify({products:s.products})});
 if(!r.ok)throw 0;
}
async function addProd(sid){
 const st=STORES.find(x=>x.id===sid);if(!st)return;
 const n=document.getElementById('npName').value.trim(),u=document.getElementById('npUnit').value.trim(),
 pr=parseFloat(document.getElementById('npPrice').value);
 if(!n||!u||isNaN(pr))return alert('كمّل بيانات المنتج');
 st.products.push({id:'p'+Date.now(),name:n,unit:u,price:pr,added_at:new Date().toISOString()});
 try{await saveProducts(st);await loadStores()}catch(e){alert('حصلت مشكلة في إضافة المنتج');await loadStores()}
}
async function toggleOos(sid,pid){
 const st=STORES.find(x=>x.id===sid);if(!st)return;const p=st.products.find(x=>x.id===pid);if(!p)return;
 if(p.oos)delete p.oos;else p.oos=true;
 try{await saveProducts(st);await loadStores()}catch(e){alert('حصلت مشكلة في تحديث التوفر');await loadStores()}
}
async function delProd(sid,pid){
 const st=STORES.find(x=>x.id===sid);if(!st)return;
 st.products=st.products.filter(p=>p.id!==pid);
 try{await saveProducts(st);await loadStores()}catch(e){alert('حصلت مشكلة في حذف المنتج');await loadStores()}
}
// لو كان مسجل دخول قبل كده في نفس الجلسة
try{
 const s=JSON.parse(sessionStorage.getItem('alexshop_admin'));
 if(s&&s.t){TOKEN=s.t;REFRESH=s.r;showPanel()}
}catch(e){}

// ===== تقييمات العملاء =====
let RATINGS=null, ORATINGS={}, RLOADING=false, RFAIL=false;
const RATE_LBL={delivery:' التوصيل',service:' الخدمة',preparation:' التحضير',quality:' جودة المنتجات',app:' الموقع',overall:'★ العام'};
function starsStr(v){if(v==null)return '—';const f=Math.round(v);return '★'.repeat(f)+'☆'.repeat(5-f)}
async function loadOrderRatings(){
 try{
 const r=await api('/rest/v1/rpc/admin_order_ratings',{method:'POST',headers:hdrs(true),body:'{}',signal:AbortSignal.timeout(15000)});
 if(!r.ok)return;
 const d=await r.json();
 if(d&&d.ok){ORATINGS=d.ratings||{};paintOrderRatings()}
 }catch(e){}
}
function paintOrderRatings(){
 ORDERS.forEach(o=>{
 const el=document.getElementById('rate-'+o.id); if(!el)return;
 const r=ORATINGS[String(o.id)];
 if(!r){el.innerHTML='';return}
 el.innerHTML='★ التقييم: <b>'+r.overall+'</b>/5 '+starsStr(r.overall)
 +(['delivery','service','preparation','quality','app'].filter(k=>r[k]!=null).map(k=>' · '+RATE_LBL[k]+' '+r[k]).join(''))
 +(r.comment?' · “'+esc(String(r.comment).slice(0,60))+'”':'');
 });
}
async function loadRatings(){
 if(RLOADING)return;
 RLOADING=true;RFAIL=false;
 try{
 const r=await api('/rest/v1/rpc/admin_rating_stats',{method:'POST',headers:hdrs(true),body:'{}',signal:AbortSignal.timeout(15000)});
 if(r.ok){const d=await r.json(); if(d&&d.ok)RATINGS=d; else RFAIL=true}else RFAIL=true;
 }catch(e){RFAIL=true}
 RLOADING=false;
 if(cur==='ratings')render();
}
function reloadRatings(){RATINGS=null;RFAIL=false;renderRatings()}
function rateBar(k,v){
 const pct=v==null?0:Math.round(v/5*100);
 return '<div style="display:flex;align-items:center;gap:8px;margin:5px 0"><span style="min-width:110px;font-weight:700;font-size:.88rem">'+RATE_LBL[k]+'</span>'
 +'<span style="flex:1;background:#e5e7eb;border-radius:8px;height:12px;overflow:hidden"><span style="display:block;height:100%;width:'+pct+'%;background:#f59e0b;border-radius:8px"></span></span>'
 +'<b style="min-width:64px;font-size:.88rem">'+(v==null?'—':v+' / 5')+'</b></div>';
}
function renderRatings(){
 if(!RATINGS){
 if(RFAIL){app.innerHTML='<div class="panel"><div class="refreshbar"><h2>★ التقييمات</h2><button class="btn sm gray" onclick="reloadRatings()"> جرّب تاني</button></div><div class="empty">مقدرتش أحمّل التقييمات. جرّب تاني.</div></div>';return}
 app.innerHTML='<div class="panel"><div class="refreshbar"><h2>★ التقييمات</h2></div><div class="empty">جاري التحميل...</div></div>';loadRatings();return}
 const a=RATINGS.avg||{};
 app.innerHTML=`<div class="panel">
 <div class="refreshbar"><h2>★ تقييمات العملاء (${RATINGS.count})</h2>
 <button class="btn sm gray" onclick="reloadRatings()"> تحديث</button></div>
 ${RATINGS.count?`
 <div style="text-align:center;padding:10px 0 4px"><div style="font-size:2rem;letter-spacing:2px;color:#f59e0b">${starsStr(a.overall)}</div>
 <div style="font-weight:800;font-size:1.15rem">التقييم العام: ${a.overall==null?'—':a.overall} من 5</div>
 <div style="color:#6b7280;font-size:.85rem">من ${RATINGS.count} تقييم</div></div>
 <div style="max-width:520px;margin:8px auto">${['delivery','service','preparation','quality','app'].map(k=>rateBar(k,a[k])).join('')}</div>
 ${RATINGS.drivers&&RATINGS.drivers.length?`<h3 style="margin:16px 0 6px"> تقييم المناديب (التوصيل)</h3>
 <table><tr><th>المندوب</th><th>طلبات متقيّمة</th><th>توصيل</th><th>عام</th></tr>
 ${RATINGS.drivers.map(d=>`<tr><td>${esc(d.driver_name)}</td><td>${d.rated_orders}</td><td>${d.avg_delivery==null?'—':d.avg_delivery} ★</td><td>${d.avg_overall==null?'—':d.avg_overall} ★</td></tr>`).join('')}</table>`:''}
 <h3 style="margin:16px 0 6px"> أحدث التقييمات</h3>
 ${RATINGS.recent&&RATINGS.recent.length?RATINGS.recent.map(r=>`<div class="order">
 <div class="top"><span class="id">AX-${r.order_id}</span><span style="color:#f59e0b;font-size:1.05rem">${starsStr(r.overall)}</span><b>${r.overall}/5</b></div>
 <div class="meta"> ${esc(r.customer_name||'')} · ${new Date(r.created_at).toLocaleString('ar-EG')}${r.driver_name?' · '+esc(r.driver_name):''}</div>
 <div class="meta">${['delivery','service','preparation','quality','app'].filter(k=>r[k]!=null).map(k=>RATE_LBL[k]+' '+r[k]+' ★').join(' · ')}</div>
 ${r.comment?`<div style="margin-top:4px;font-size:.92rem">“${esc(r.comment)}”</div>`:''}
 </div>`).join(''):'<div class="empty">لسه مفيش تعليقات.</div>'}`
 :'<div class="empty">لسه مفيش تقييمات. أول ما عميل يقيّم طلب اتسلّم، هيظهر هنا.</div>'}
 </div>`;
}
