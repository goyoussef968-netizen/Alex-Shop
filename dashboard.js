
const SUPABASE_URL='https://uwovnuhwayekvcwkulgx.supabase.co';
const SUPABASE_KEY='sb_publishable_OQlxqtmGtmhQOjRdjFmsNA_sHMpAMUy';
let TOKEN=null,REFRESH=null;
function esc(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
function hdrs(json){const h={apikey:SUPABASE_KEY};if(TOKEN)h.Authorization='Bearer '+TOKEN;if(json)h['Content-Type']='application/json';return h}
async function login(){
  const em=document.getElementById('email').value.trim(),pw=document.getElementById('pw').value;
  const btn=document.getElementById('loginBtn');btn.disabled=true;btn.textContent='جاري الدخول...';
  document.getElementById('err').style.display='none';
  try{
    const r=await fetch(SUPABASE_URL+'/auth/v1/token?grant_type=password',{method:'POST',
      headers:{apikey:SUPABASE_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({email:em,password:pw})});
    if(!r.ok)throw 0;
    const d=await r.json();TOKEN=d.access_token;REFRESH=d.refresh_token;
    sessionStorage.setItem('alexshop_admin',JSON.stringify({t:TOKEN,r:REFRESH}));
    show();
  }catch(e){document.getElementById('err').style.display='block'}
  btn.disabled=false;btn.textContent='دخول';
}
function logout(){TOKEN=null;REFRESH=null;sessionStorage.removeItem('alexshop_admin');
  document.getElementById('panel').style.display='none';document.getElementById('gate').style.display='block'}
function show(){document.getElementById('gate').style.display='none';
  document.getElementById('panel').style.display='block';load()}
async function setStatus(id,v){
  const r=await fetch(SUPABASE_URL+'/rest/v1/orders?id=eq.'+id,
    {method:'PATCH',headers:hdrs(true),body:JSON.stringify({status:v})});
  if(r.ok)load();else alert('معرفتش أغيّر الحالة، جرّب تاني');
}
async function load(){
  const r=await fetch(SUPABASE_URL+'/rest/v1/orders?order=created_at.desc&limit=500',{headers:hdrs()});
  if(!r.ok){document.getElementById('orders').textContent='معرفتش أجيب الطلبات، سجل دخول تاني';return}
  const orders=await r.json();
  const now=new Date(),today=now.toDateString();
  const ok=orders.filter(o=>o.status!=='ملغي');
  const sum=a=>Math.round(a.reduce((s,o)=>s+(Number(o.total)||0),0));
  document.getElementById('todaySales').textContent=sum(ok.filter(o=>new Date(o.created_at).toDateString()===today));
  document.getElementById('todayOrders').textContent=ok.filter(o=>new Date(o.created_at).toDateString()===today).length;
  document.getElementById('monthSales').textContent=sum(ok.filter(o=>{const d=new Date(o.created_at);return d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear()}));
  document.getElementById('newOrders').textContent=orders.filter(o=>o.status==='جديد').length;
  document.getElementById('orders').innerHTML=orders.slice(0,10).map(o=>{
    const items=(o.items||[]).map(i=>esc(i.name)+' ×'+esc(i.qty)).join('، ');
    const when=new Date(o.created_at).toLocaleString('ar-EG',{day:'numeric',month:'numeric',hour:'numeric',minute:'2-digit'});
    let btns='';
    if(o.status==='جديد')btns='<button class="small" data-act="مقبول" data-id="'+o.id+'">✅ قبول</button>';
    if(o.status==='مقبول'||o.status==='اتجهز')btns='<button class="small" data-act="خرج للتوصيل" data-id="'+o.id+'">🛵 خرج للتوصيل</button>';
    if(o.status==='خرج للتوصيل')btns='<button class="small" data-act="اتسلّم" data-id="'+o.id+'">✔️ اتسلّم</button>';
    return '<div class="order"><b>طلب #'+o.id+'</b> <span class="badge'+(o.status==='جديد'?' new':'')+'">'+esc(o.status)+'</span> <b>'+esc(o.total)+' ج</b>'+
      '<div>'+esc(o.customer_name)+' · <a href="tel:'+esc(o.phone)+'">'+esc(o.phone)+'</a></div>'+
      '<div class="muted">'+items+'</div><div class="muted">'+esc(o.address||'')+' · '+esc(o.payment||'')+' · '+when+'</div>'+
      (btns?'<div style="margin-top:8px">'+btns+'</div>':'')+'</div>';
  }).join('')||'لسه مفيش طلبات';
  const count={};
  ok.forEach(o=>(o.items||[]).forEach(i=>{count[i.name]=(count[i.name]||0)+(Number(i.qty)||0)}));
  const top=Object.entries(count).sort((a,b)=>b[1]-a[1]).slice(0,5);
  document.getElementById('top').innerHTML=top.length?top.map(([n,c],i)=>(i+1)+'. '+esc(n)+' — اتباع '+c).join('<br>'):'لسه مفيش مبيعات';
}
try{const s=JSON.parse(sessionStorage.getItem('alexshop_admin')||'null');
  if(s&&s.t){TOKEN=s.t;REFRESH=s.r;show()}}catch(e){}
document.getElementById('pw').addEventListener('keydown',e=>{if(e.key==='Enter')login()});

document.getElementById('loginBtn').addEventListener('click',login);
document.getElementById('refreshBtn').addEventListener('click',load);
document.getElementById('logoutBtn').addEventListener('click',logout);
document.getElementById('orders').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)setStatus(b.dataset.id,b.dataset.act)});
