const SUPABASE_URL='https://uwovnuhwayekvcwkulgx.supabase.co';
const SUPABASE_KEY='sb_publishable_OQlxqtmGtmhQOjRdjFmsNA_sHMpAMUy';
let TOKEN=null,REFRESH=null,ORDERS=[],STORES=[],filter='all';
const $=id=>document.getElementById(id);
function esc(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
function hdrs(json){const h={apikey:SUPABASE_KEY};if(TOKEN)h.Authorization='Bearer '+TOKEN;if(json)h['Content-Type']='application/json';return h}
function money(n){return Math.round(Number(n)||0).toLocaleString('ar-EG')+' ج'}
async function login(){
  const btn=$('loginBtn');btn.disabled=true;btn.textContent='جاري الدخول...';
  $('err').style.display='none';
  try{
    const r=await fetch(SUPABASE_URL+'/auth/v1/token?grant_type=password',{method:'POST',
      headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({email:$('email').value.trim(),password:$('pw').value})});
    if(!r.ok)throw 0;
    const d=await r.json();TOKEN=d.access_token;REFRESH=d.refresh_token;
    sessionStorage.setItem('alexshop_admin',JSON.stringify({t:TOKEN,r:REFRESH}));
    show();
  }catch(e){$('err').style.display='block'}
  btn.disabled=false;btn.textContent='دخول';
}
function logout(){TOKEN=null;REFRESH=null;sessionStorage.removeItem('alexshop_admin');
  $('panel').style.display='none';$('gate').style.display='flex'}
function show(){$('gate').style.display='none';$('panel').style.display='flex';load()}
async function load(){
  const [ro,rs]=await Promise.all([
    fetch(SUPABASE_URL+'/rest/v1/orders?order=created_at.desc&limit=1000',{headers:hdrs()}),
    fetch(SUPABASE_URL+'/rest/v1/stores?select=*&order=name',{headers:hdrs()})
  ]);
  if(!ro.ok){alert('انتهت الجلسة، سجل دخول تاني');logout();return}
  ORDERS=await ro.json();
  STORES=rs.ok?await rs.json():[];
  renderAll();
}
function periodOrders(back){
  const days=Number($('period').value);
  if(!days)return back?[]:ORDERS;
  const now=Date.now(),span=days*864e5;
  return ORDERS.filter(o=>{
    const t=new Date(o.created_at).getTime();
    return back?(t>=now-2*span&&t<now-span):(t>=now-span);
  });
}
function renderAll(){
  $('todayLbl').textContent=new Date().toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const cur=periodOrders(false).filter(o=>o.status!=='ملغي');
  const prev=periodOrders(true).filter(o=>o.status!=='ملغي');
  const sales=a=>a.reduce((s,o)=>s+(Number(o.total)||0),0);
  $('kSales').textContent=money(sales(cur));
  $('kOrders').textContent=cur.length;
  $('kAvg').textContent=cur.length?money(sales(cur)/cur.length):'0 ج';
  $('kCust').textContent=new Set(cur.map(o=>o.phone)).size;
  const delta=(el,a,b)=>{
    if(!b){el.textContent='';return}
    const p=Math.round((a-b)/b*100);
    el.textContent=(p>=0?'▲ ':'▼ ')+Math.abs(p)+'% عن الفترة اللي قبلها';
    el.className='delta '+(p>=0?'up':'down');
  };
  delta($('kSalesD'),sales(cur),sales(prev));
  delta($('kOrdersD'),cur.length,prev.length);
  const newCount=ORDERS.filter(o=>o.status==='جديد').length;
  $('newBadge').style.display=newCount?'inline-block':'none';
  $('newBadge').textContent=newCount;
  drawChart(cur);
  bars('statusBars',countBy(periodOrders(false),o=>o.status));
  bars('payBars',countBy(cur,o=>o.payment||'غير محدد'));
  bars('storeBars',storeSales(cur),true);
  topProducts(cur);
  renderOrders();renderProducts();renderStores();renderCustomers(cur);
}
function countBy(a,fn){const m={};a.forEach(o=>{const k=fn(o);m[k]=(m[k]||0)+1});return Object.entries(m).sort((a,b)=>b[1]-a[1])}
function storeSales(orders){
  const m={};
  orders.forEach(o=>(o.items||[]).forEach(i=>{
    const k=i.store||i.store_id||'غير معروف';
    m[k]=(m[k]||0)+(Number(i.price)||0)*(Number(i.qty)||0);
  }));
  return Object.entries(m).sort((a,b)=>b[1]-a[1]);
}
function bars(id,rows,isMoney){
  const max=rows.length?rows[0][1]:1;
  $(id).innerHTML=rows.length?rows.map(([k,v])=>
    '<div class="bar-row"><div class="bar-top"><span>'+esc(k)+'</span><b>'+(isMoney?money(v):v)+'</b></div>'+
    '<div class="bar"><i style="width:'+Math.max(3,Math.round(v/max*100))+'%"></i></div></div>').join('')
    :'<span class="muted">لا توجد بيانات في الفترة دي</span>';
}
function topProducts(orders){
  const m={};
  orders.forEach(o=>(o.items||[]).forEach(i=>{
    if(!m[i.name])m[i.name]={qty:0,sum:0};
    m[i.name].qty+=Number(i.qty)||0;
    m[i.name].sum+=(Number(i.price)||0)*(Number(i.qty)||0);
  }));
  const rows=Object.entries(m).sort((a,b)=>b[1].qty-a[1].qty).slice(0,8);
  $('topProducts').innerHTML=rows.length?
    '<table><tr><th>المنتج</th><th>اتباع</th><th>بقيمة</th></tr>'+
    rows.map(([n,v])=>'<tr><td>'+esc(n)+'</td><td>'+v.qty+'</td><td>'+money(v.sum)+'</td></tr>').join('')+'</table>'
    :'<span class="muted">لا توجد مبيعات في الفترة دي</span>';
}
function drawChart(orders){
  const days=Number($('period').value)||30;
  const n=Math.min(days,30),labels=[],vals=[];
  for(let i=n-1;i>=0;i--){
    const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-i);
    labels.push(d.toLocaleDateString('ar-EG',{day:'numeric',month:'numeric'}));
    vals.push(orders.filter(o=>new Date(o.created_at).toDateString()===d.toDateString())
      .reduce((s,o)=>s+(Number(o.total)||0),0));
  }
  $('chartSum').textContent='إجمالي آخر '+n+' يوم: '+money(vals.reduce((a,b)=>a+b,0));
  const c=$('chart'),ctx=c.getContext('2d');
  const W=c.width=c.offsetWidth*2,H=c.height=440;
  ctx.clearRect(0,0,W,H);
  const max=Math.max(...vals,1),pad=50,bw=(W-pad*2)/n;
  ctx.strokeStyle='#e2e8f0';ctx.lineWidth=1;
  for(let g=0;g<=4;g++){const y=30+(H-90)*g/4;ctx.beginPath();ctx.moveTo(pad,y);ctx.lineTo(W-pad,y);ctx.stroke();
    ctx.fillStyle='#94a3b8';ctx.font='22px system-ui';ctx.textAlign='right';
    ctx.fillText(Math.round(max*(4-g)/4),pad-8,y+7)}
  vals.forEach((v,i)=>{
    const h=(H-90)*v/max,x=pad+i*bw+bw*0.2,y=H-60-h;
    ctx.fillStyle=v?'#ea580c':'#e2e8f0';
    ctx.beginPath();ctx.roundRect(x,y,bw*0.6,Math.max(h,4),6);ctx.fill();
    if(n<=14||i%3===0){ctx.fillStyle='#64748b';ctx.font='20px system-ui';ctx.textAlign='center';
      ctx.fillText(labels[i],x+bw*0.3,H-25)}
    if(v){ctx.fillStyle='#0f172a';ctx.font='bold 20px system-ui';ctx.textAlign='center';
      ctx.fillText(Math.round(v),x+bw*0.3,y-8)}
  });
}
function renderOrders(){
  const q=$('orderSearch').value.trim();
  let rows=ORDERS.filter(o=>filter==='all'||o.status===filter);
  if(q)rows=rows.filter(o=>String(o.id).includes(q)||(o.customer_name||'').includes(q)||(o.phone||'').includes(q));
  $('ordersList').innerHTML=rows.length?rows.slice(0,50).map(o=>{
    const items=(o.items||[]).map(i=>esc(i.name)+' ×'+esc(i.qty)).join('، ');
    const when=new Date(o.created_at).toLocaleString('ar-EG',{day:'numeric',month:'numeric',hour:'numeric',minute:'2-digit'});
    const wa='https://wa.me/2'+String(o.phone||'').replace(/\D/g,'').replace(/^2/,'');
    let acts='<a class="act wa" style="text-decoration:none" target="_blank" href="'+wa+'">💬 واتساب</a>';
    if(o.status==='جديد')acts+='<button class="act" data-act="مقبول" data-id="'+o.id+'">✅ قبول الطلب</button><button class="act red" data-act="ملغي" data-id="'+o.id+'">إلغاء</button>';
    if(o.status==='مقبول'||o.status==='اتجهز')acts+='<button class="act" data-act="خرج للتوصيل" data-id="'+o.id+'">🛵 خرج للتوصيل</button>';
    if(o.status==='خرج للتوصيل')acts+='<button class="act green" data-act="اتسلّم" data-id="'+o.id+'">✔️ تم التسليم</button>';
    return '<div class="order"><div class="order-head"><b>طلب #'+o.id+'</b>'+
      '<span class="badge '+esc(o.status)+'">'+esc(o.status)+'</span><b>'+money(o.total)+'</b>'+
      '<span class="muted">'+when+'</span></div>'+
      '<div>'+esc(o.customer_name)+' · <a href="tel:'+esc(o.phone)+'">'+esc(o.phone)+'</a></div>'+
      '<div class="muted">'+items+'</div>'+
      '<div class="muted">📍 '+esc(o.address||'')+' · 💳 '+esc(o.payment||'')+'</div>'+
      '<div class="acts">'+acts+'</div></div>';
  }).join(''):'لا توجد طلبات مطابقة';
}
async function setStatus(id,v){
  if(v==='ملغي'&&!confirm('تأكيد إلغاء الطلب #'+id+'؟'))return;
  const r=await fetch(SUPABASE_URL+'/rest/v1/orders?id=eq.'+id,
    {method:'PATCH',headers:hdrs(true),body:JSON.stringify({status:v})});
  if(r.ok)load();else alert('معرفتش أغيّر الحالة، جرّب تاني');
}
function renderProducts(){
  const q=$('prodSearch').value.trim();
  let rows=[];
  STORES.forEach(s=>(s.products||[]).forEach(p=>rows.push({store:s.name,...p})));
  if(q)rows=rows.filter(p=>(p.name||'').includes(q));
  $('productsList').innerHTML='<table><tr><th>المنتج</th><th>المحل</th><th>السعر</th><th>الحالة</th></tr>'+
    rows.slice(0,100).map(p=>'<tr><td>'+esc(p.name)+'</td><td>'+esc(p.store)+'</td><td>'+money(p.price)+'</td><td>'+(p.oos?'❌ خلصان':'✅ متوفر')+'</td></tr>').join('')+'</table>'+
    '<p class="muted">عرض '+Math.min(rows.length,100)+' من '+rows.length+' منتج — تعديل الأسعار من <a href="/admin">لوحة التحكم الكاملة</a></p>';
}
function renderStores(){
  $('storesList').innerHTML=STORES.map(s=>
    '<div class="store-card"><h3>🏪 '+esc(s.name)+'</h3>'+
    '<div class="muted">عدد المنتجات: '+((s.products||[]).length)+'</div>'+
    '<div class="muted">الحد الأدنى: '+(s.min_order?money(s.min_order):'لا يوجد')+'</div>'+
    '<div class="muted">رسوم التوصيل: '+(s.delivery_fee!=null?money(s.delivery_fee):'20 ج')+'</div></div>').join('');
}
function renderCustomers(orders){
  const m={};
  orders.forEach(o=>{
    if(!m[o.phone])m[o.phone]={name:o.customer_name,n:0,sum:0};
    m[o.phone].n++;m[o.phone].sum+=Number(o.total)||0;
  });
  const rows=Object.entries(m).sort((a,b)=>b[1].sum-a[1].sum).slice(0,30);
  $('customersList').innerHTML=rows.length?
    '<table><tr><th>العميل</th><th>الموبايل</th><th>طلبات</th><th>إجمالي مشترياته</th></tr>'+
    rows.map(([ph,v])=>'<tr><td>'+esc(v.name)+'</td><td><a href="tel:'+esc(ph)+'">'+esc(ph)+'</a></td><td>'+v.n+'</td><td>'+money(v.sum)+'</td></tr>').join('')+'</table>'
    :'<span class="muted">لا يوجد عملاء في الفترة دي</span>';
}
const TITLES={home:'نظرة عامة',orders:'الطلبات',products:'المنتجات',stores:'المحلات',customers:'العملاء'};
document.querySelectorAll('#side nav button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('#side nav button').forEach(x=>x.classList.remove('on'));
  b.classList.add('on');
  Object.keys(TITLES).forEach(t=>$('tab-'+t).style.display=t===b.dataset.tab?'block':'none');
  $('pageTitle').textContent=TITLES[b.dataset.tab];
  if(b.dataset.tab==='home')renderAll();
}));
document.querySelectorAll('.filters [data-f]').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.filters [data-f]').forEach(x=>x.classList.remove('on'));
  b.classList.add('on');filter=b.dataset.f;renderOrders();
}));
$('orderSearch').addEventListener('input',renderOrders);
$('prodSearch').addEventListener('input',renderProducts);
$('period').addEventListener('change',renderAll);
$('refreshBtn').addEventListener('click',load);
$('loginBtn').addEventListener('click',login);
$('logoutBtn').addEventListener('click',logout);
$('ordersList').addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(b)setStatus(b.dataset.id,b.dataset.act);
});
$('pw').addEventListener('keydown',e=>{if(e.key==='Enter')login()});
try{const s=JSON.parse(sessionStorage.getItem('alexshop_admin')||'null');
  if(s&&s.t){TOKEN=s.t;REFRESH=s.r;show()}}catch(e){}
