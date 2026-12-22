/* admin2.js — الواجهة الجديدة للوحة التحكم. البيانات والأفعال كلها من admin-core.js */

/* ====== أدوات ====== */
function toast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(window.__tt); window.__tt = setTimeout(() => t.classList.remove('show'), 2400);
}
function money(n){ return (Math.round((Number(n)||0)*100)/100).toFixed(2) + ' ج'; }
function dayKey(d){ const x = new Date(d); return x.getFullYear() + '-' + (x.getMonth()+1) + '-' + x.getDate(); }
function fmtDate(v){ if(!v) return '—'; const d = new Date(v); const p = n => String(n).padStart(2,'0'); return p(d.getDate()) + '/' + p(d.getMonth()+1) + '/' + d.getFullYear(); }
function fmtDateTime(v){ if(!v) return '—'; const d = new Date(v); const p = n => String(n).padStart(2,'0'); return p(d.getDate()) + '/' + p(d.getMonth()+1) + '/' + d.getFullYear() + ' · ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
/* يوم/شهر/سنة → YYYY-MM-DD */
function parseDMY(v){
  const s = String(v || '').trim();
  const m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if(!m) return '';
  let y = m[3]; if(y.length === 2) y = '20' + y;
  return y + '-' + m[2].padStart(2,'0') + '-' + m[1].padStart(2,'0');
}
function dateKeyOf(iso){ const d = new Date(iso); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
const CHIP = {'جديد':'new','مقبول':'new','جاري تجهيز طلبك':'','جاهز للاستلام أو التسليم':'','اتجهز':'','خرج للتوصيل':'go','اتسلّم':'go','ملغي':'off'};
const PENDING = ['جديد','مقبول','جاري تجهيز طلبك','جاهز للاستلام أو التسليم','اتجهز','خرج للتوصيل'];

/* ====== القائمة ====== */
const IC = {
  home:'<path d="M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z"/>',
  orders:'<path d="M4 7h16v13H4z"/><path d="M8 7V4h8v3"/><path d="M4 12h16"/>',
  products:'<path d="M4 8 12 4l8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4"/><path d="M12 12v8"/>',
  offers:'<path d="M20 12 12 4H5v7l8 8z"/><circle cx="8.5" cy="7.5" r="1.2"/>',
  customers:'<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.7-3.2 2.8-4.6 5.5-4.6S14 15.8 14.7 19"/><path d="M16 5.5a3 3 0 0 1 0 5.6"/><path d="M17.5 14.6c1.7.5 2.8 1.9 3.2 4.4"/>',
  coupons:'<path d="M3 9.5V6h18v3.5a2.5 2.5 0 0 0 0 5V18H3v-3.5a2.5 2.5 0 0 0 0-5z"/><path d="M9 6v12" stroke-dasharray="2 3"/>',
  rewards:'<path d="M4 9h16v4H4z"/><path d="M5 13v7h14v-7"/><path d="M12 9v11"/><path d="M12 9C10 9 7.5 8.4 7.5 6.2A2.2 2.2 0 0 1 12 5.4a2.2 2.2 0 0 1 4.5.8C16.5 8.4 14 9 12 9z"/>',
  ratings:'<path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4L4.2 9.7l5.4-.8z"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M4.2 7.5l2.2 1.2M17.6 15.3l2.2 1.2M4.2 16.5l2.2-1.2M17.6 8.7l2.2-1.2"/>'
};
function svgIcon(n){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + IC[n] + '</svg>'; }

const NAV = [
  {id:'home',     cur:'home',      label:'الرئيسية',  icon:'home',     title:'الرئيسية'},
  {id:'orders',   cur:'orders',    label:'الطلبات',   icon:'orders',   title:'الطلبات'},
  {id:'products', cur:'stores',    label:'المنتجات',  icon:'products', title:'المنتجات'},
  {id:'offers',   cur:'offers',    label:'العروض',    icon:'offers',   title:'العروض'},
  {id:'customers',cur:'customers', label:'العملاء',   icon:'customers',title:'العملاء'},
  {id:'coupons',  cur:'codes',     label:'الكوبونات', icon:'coupons',  title:'الكوبونات'},
  {id:'rewards',  cur:'rewards',   label:'الجوايز',   icon:'rewards',  title:'الجوايز'},
  {id:'ratings',  cur:'ratings',   label:'التقييمات', icon:'ratings',  title:'التقييمات'},
  {id:'settings', cur:'settings',  label:'الإعدادات', icon:'settings', title:'الإعدادات'}
];
function navItem(id){ return NAV.find(x => x.id === id) || NAV[0]; }

function openNav(){ document.getElementById('side').classList.add('open'); document.getElementById('scrim').classList.add('on'); }
function closeNav(){ document.getElementById('side').classList.remove('open'); document.getElementById('scrim').classList.remove('on'); }

function route(id){
  const item = navItem(id);
  cur = item.cur;
  selSet = null; selStore = null; SEL = null;
  location.hash = '#/' + item.id;
  paintNav(item.id);
  render();
  closeNav();
  window.scrollTo(0, 0);
}
function paintNav(id){
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.id === id));
  const item = navItem(id);
  document.getElementById('pageTitle').textContent = item.title;
  document.title = item.title + ' — أليكس شوب';
}

/* ====== الراوتر الرئيسي ====== */
function render(){
  const item = NAV.find(x => x.cur === cur) || NAV[0];
  paintNav(item.id);
  if(cur === 'home') pageHome();
  else if(cur === 'orders') pageOrders();
  else if(cur === 'stores') pageProducts();
  else if(cur === 'offers') renderOffers();
  else if(cur === 'customers') pageCustomers();
  else if(cur === 'codes') pageCoupons();
  else if(cur === 'rewards') renderRewards();
  else if(cur === 'ratings') renderRatings();
  else if(cur === 'settings') pageSettings();
  else pageHome();
}

/* ====== الرئيسية: الأرقام + التنبيهات ====== */
let HOMEALERTS = null;
async function loadHomeAlerts(){
  try{
    const r = await api('/rest/v1/rpc/admin_alerts', {method:'POST', headers:hdrs(true), body:'{}', signal:AbortSignal.timeout(15000)});
    const d = await r.json();
    HOMEALERTS = (d && d.ok) ? d : {ok:false};
  }catch(e){ HOMEALERTS = {ok:false}; }
  paintHomeAlerts();
}
function paintHomeAlerts(){
  const box = document.getElementById('homeAlerts');
  if(!box) return;
  const A = HOMEALERTS;
  if(!A){ box.innerHTML = '<h2>التنبيهات</h2><p class="hint">بيتحمّل...</p>'; return; }
  if(!A.ok){ box.innerHTML = '<h2>التنبيهات</h2><p class="hint">مقدرناش نحمّل التنبيهات دلوقتي.</p>'; return; }
  const list = (A.alerts || []).map(a => `<div class="row"><div class="body"><div class="who2">${esc(a.text)}</div></div><span class="chip ${a.severity === 'high' ? 'off' : a.severity === 'medium' ? 'new' : ''}">${a.severity === 'high' ? 'مهم' : a.severity === 'medium' ? 'متوسط' : 'عادي'}</span></div>`).join('');
  box.innerHTML = `<h2>التنبيهات <span class="sub">طلبات جديدة في آخر 24 ساعة: ${A.new_orders || 0}</span></h2>`
    + (list || '<p class="hint">مفيش مشاكل دلوقتي ✓</p>');
}
function pageHome(){
  const today = dateKeyOf(new Date());
  const valid = ORDERS.filter(o => o.status !== 'ملغي');
  const todayOrders = ORDERS.filter(o => dateKeyOf(o.created_at) === today);
  const todayRevenue = todayOrders.filter(o => o.status !== 'ملغي').reduce((t,o) => t + (parseFloat(o.total)||0), 0);
  const pending = ORDERS.filter(o => PENDING.includes(o.status));
  const week = valid.filter(o => new Date(o.created_at) >= new Date(Date.now() - 7*864e5));
  const avg = week.length ? week.reduce((t,o) => t + (parseFloat(o.total)||0), 0) / week.length : 0;

  const latest = ORDERS.slice(0,5).map(o => `<tr>
      <td data-label="الطلب" class="tid">AX-${o.id}</td>
      <td data-label="العميل">${esc(o.customer_name||'—')}</td>
      <td data-label="الإجمالي" class="num">${money(o.total)}</td>
      <td data-label="الحالة"><span class="chip ${CHIP[o.status]||''}"><i></i>${esc(o.status)}</span></td>
    </tr>`).join('');

  const rated = ORDERS.filter(o => ORATINGS[String(o.id)]).slice(0,4).map(o => {
    const r = ORATINGS[String(o.id)];
    const st = Math.round(r.overall);
    return `<div class="row"><div class="avatar">${esc((o.customer_name||'?').trim()[0]||'?')}</div>
      <div class="body"><div class="who2">${esc(o.customer_name||'—')} <span class="when">· AX-${o.id}</span></div>
      <div class="stars">${'★'.repeat(st)}${'☆'.repeat(5-st)}</div>
      ${r.comment ? `<p>${esc(String(r.comment).slice(0,90))}</p>` : ''}</div>
      <div class="when">${fmtDate(o.created_at)}</div></div>`;
  }).join('');

  const store = {};
  valid.forEach(o => (Array.isArray(o.items) ? o.items : []).forEach(i => {
    const k = i.store || '—'; store[k] = store[k] || {q:0,v:0};
    store[k].q += parseInt(i.qty)||0; store[k].v += (parseFloat(i.price)||0) * (parseInt(i.qty)||0);
  }));
  const stores = Object.entries(store).sort((a,b) => b[1].v - a[1].v).slice(0,5);
  const prod = {};
  valid.forEach(o => (Array.isArray(o.items) ? o.items : []).forEach(i => {
    const k = (i.name||'') + '|' + (i.store||'');
    prod[k] = prod[k] || {n:i.name, s:i.store, q:0};
    prod[k].q += parseInt(i.qty)||0;
  }));
  const prods = Object.values(prod).sort((a,b) => b.q - a.q).slice(0,10);

  const statusCounts = {};
  ORDERS.forEach(o => { statusCounts[o.status] = (statusCounts[o.status]||0) + 1; });
  const custMap = {};
  valid.forEach(o => { const k = String(o.phone||'—'); const c = custMap[k] = custMap[k] || {p:k, n:o.customer_name, c:0, t:0}; c.c++; c.t += parseFloat(o.total)||0; if(o.customer_name) c.n = o.customer_name; });
  const topCustomers = Object.values(custMap).sort((a,b) => b.t - a.t).slice(0,5);
  const hourMap = {};
  valid.forEach(o => { const h = String(new Date(o.created_at).getHours()).padStart(2,'0'); hourMap[h] = (hourMap[h]||0)+1; });
  const hours = Object.entries(hourMap).sort((a,b) => b[1]-a[1]).slice(0,5);
  const fastMap = {};
  week.forEach(o => (Array.isArray(o.items) ? o.items : []).forEach(i => {
    const k = (i.name||'') + '|' + (i.store||''); fastMap[k] = fastMap[k] || {n:i.name, s:i.store, q:0};
    fastMap[k].q += parseInt(i.qty)||0;
  }));
  const fast = Object.values(fastMap).filter(p => p.q >= 3).sort((a,b) => b.q - a.q).slice(0,8);
  const sum = a => a.reduce((t,o) => t + (parseFloat(o.total)||0), 0);
  const rows30 = valid.filter(o => new Date(o.created_at) >= new Date(Date.now() - 30*864e5));
  const rows7 = week;
  const repeat = Object.values(custMap).filter(c => c.c > 1).length;

  document.getElementById('app').innerHTML = `
  <div class="stats">
    <div class="stat"><div class="lbl">طلبات اليوم</div><div class="val">${todayOrders.length}</div><div class="foot">${todayOrders.filter(o=>o.status==='ملغي').length} ملغي</div></div>
    <div class="stat"><div class="lbl">إيراد اليوم</div><div class="val">${money(todayRevenue)}</div><div class="foot">بدون الطلبات الملغية</div></div>
    <div class="stat"><div class="lbl">طلبات في الانتظار</div><div class="val">${pending.length}</div><div class="foot">مستنية قبول أو تجهيز أو توصيل</div></div>
    <div class="stat"><div class="lbl">متوسط قيمة الطلب</div><div class="val">${money(avg)}</div><div class="foot">آخر 7 أيام</div></div>
  </div>

  <div class="card" id="homeAlerts"><h2>التنبيهات</h2><p class="hint">بيتحمّل...</p></div>

  <div class="cols">
    <section class="card">
      <h2>أحدث الطلبات <span class="sub">آخر 5</span></h2>
      <table class="cards"><thead><tr><th>الطلب</th><th>العميل</th><th>الإجمالي</th><th>الحالة</th></tr></thead><tbody>${latest || '<tr><td>مفيش طلبات</td></tr>'}</tbody></table>
      <div class="sep"></div>
      <button class="btn ghost" type="button" data-go="orders">كل الطلبات</button>
    </section>
    <section class="card">
      <h2>أحدث التقييمات <span class="sub">آخر 4</span></h2>
      ${rated || '<p class="hint">لسه مفيش تقييمات.</p>'}
      <div class="sep"></div>
      <button class="btn ghost" type="button" data-go="ratings">كل التقييمات</button>
    </section>
  </div>

  <div class="cols">
    <section class="card">
      <h2>المبيعات حسب المتجر</h2>
      <table class="cards"><thead><tr><th>المتجر</th><th>القطع</th><th>المبيعات</th></tr></thead><tbody>
        ${stores.map(([n,x]) => `<tr><td data-label="المتجر">${esc(n)}</td><td data-label="القطع">${x.q}</td><td data-label="المبيعات" class="num">${money(x.v)}</td></tr>`).join('') || '<tr><td>مفيش بيانات</td></tr>'}
      </tbody></table>
    </section>
    <section class="card">
      <h2>أكتر المنتجات طلباً</h2>
      <table class="cards"><thead><tr><th>المنتج</th><th>المتجر</th><th>الكمية</th></tr></thead><tbody>
        ${prods.map(p => `<tr><td data-label="المنتج">${esc(p.n||'—')}</td><td data-label="المتجر">${esc(p.s||'—')}</td><td data-label="الكمية">${p.q}</td></tr>`).join('') || '<tr><td>مفيش بيانات</td></tr>'}
      </tbody></table>
      <div class="sep"></div>
      <button class="btn ghost" type="button" onclick="exportOrdersCsv()">تحميل الطلبات CSV</button>
    </section>
  </div>

  <section class="card">
    <h2>تفاصيل أكتر <span class="sub">نفس أرقام تاب الإحصائيات القديم</span></h2>
    <h3>الإيراد على فترات</h3>
    <div class="kv">
      <div class="box"><b>${money(sum(ORDERS.filter(o=>dateKeyOf(o.created_at)===today&&o.status!=='ملغي')))}</b><span>النهارده · ${todayOrders.filter(o=>o.status!=='ملغي').length} طلب</span></div>
      <div class="box"><b>${money(sum(rows7))}</b><span>آخر 7 أيام · ${rows7.length} طلب</span></div>
      <div class="box"><b>${money(sum(rows30))}</b><span>آخر 30 يوم · ${rows30.length} طلب</span></div>
    </div>
    <p class="hint">عملاء طلبوا أكتر من مرة: ${repeat} من ${Object.keys(custMap).length} · إجمالي الطلبات: ${ORDERS.length}</p>
    <h3>حالات الطلبات</h3>
    <div class="chips">${Object.entries(statusCounts).map(([k,v]) => `<span class="chip">${esc(k)}: ${v}</span>`).join('') || '—'}</div>
    <h3>أكتر العملاء شراءً</h3>
    <table class="cards"><thead><tr><th>العميل</th><th>الطلبات</th><th>الإجمالي</th></tr></thead><tbody>
      ${topCustomers.map(c => `<tr><td data-label="العميل">${esc(c.n||'—')} <small class="mono">${esc(c.p)}</small></td><td data-label="الطلبات">${c.c}</td><td data-label="الإجمالي" class="num">${money(c.t)}</td></tr>`).join('') || '<tr><td>—</td></tr>'}
    </tbody></table>
    <h3>أكتر ساعات الطلب</h3>
    <div class="chips">${hours.map(([h,n]) => `<span class="chip"><bdi dir="ltr">${esc(h)}:00</bdi> · ${n} طلب</span>`).join('') || '—'}</div>
    <h3>منتجات بتتباع بسرعة (آخر 7 أيام)</h3>
    <table class="cards"><thead><tr><th>المنتج</th><th>المتجر</th><th>الكمية</th><th>في اليوم</th></tr></thead><tbody>
      ${fast.map(p => `<tr><td data-label="المنتج">${esc(p.n||'—')}</td><td data-label="المتجر">${esc(p.s||'—')}</td><td data-label="الكمية">${p.q}</td><td data-label="في اليوم">${(p.q/7).toFixed(1)}</td></tr>`).join('') || '<tr><td>مفيش مبيعات كفاية</td></tr>'}
    </tbody></table>
  </section>`;
  loadHomeAlerts();
}

/* ====== الطلبات ====== */
let SEL = null;
const FST = {status:'', from:'', to:'', q:''};
function orderFilter(){
  const from = parseDMY(FST.from), to = parseDMY(FST.to), q = FST.q.trim().toLowerCase();
  return ORDERS.filter(o => {
    if(FST.status && o.status !== FST.status) return false;
    if(from && dateKeyOf(o.created_at) < from) return false;
    if(to && dateKeyOf(o.created_at) > to) return false;
    if(q && !(('ax-' + o.id).includes(q) || String(o.id) === q || String(o.phone||'').includes(q) || String(o.customer_name||'').toLowerCase().includes(q))) return false;
    return true;
  });
}
function pageOrders(){
  const list = orderFilter();
  const opts = ['الكل', ...STATUSES].map(s => `<option value="${s === 'الكل' ? '' : s}" ${FST.status === (s === 'الكل' ? '' : s) ? 'selected' : ''}>${s}</option>`).join('');
  const rows = list.map(o => `
    <tr data-order="${o.id}" style="cursor:pointer">
      <td data-label="الطلب" class="tid">AX-${o.id}</td>
      <td data-label="العميل">${esc(o.customer_name||'—')}</td>
      <td data-label="الموبايل" class="mono">${esc(o.phone||'—')}</td>
      <td data-label="الإجمالي" class="num">${money(o.total)}</td>
      <td data-label="الحالة"><span class="chip ${CHIP[o.status]||''}"><i></i>${esc(o.status)}</span></td>
      <td data-label="التاريخ" class="mono">${fmtDateTime(o.created_at)}</td>
    </tr>`).join('');

  document.getElementById('app').innerHTML = `
  ${SEL ? orderDetail(SEL) : ''}
  <section class="card">
    <h2>فلترة وبحث</h2>
    <div class="filters">
      <div><label for="fStatus">الحالة</label><select id="fStatus">${opts}</select></div>
      <div><label for="fFrom">من تاريخ</label><input id="fFrom" type="text" inputmode="numeric" autocomplete="off" placeholder="يوم/شهر/سنة" value="${esc(FST.from)}"></div>
      <div><label for="fTo">إلى تاريخ</label><input id="fTo" type="text" inputmode="numeric" autocomplete="off" placeholder="يوم/شهر/سنة" value="${esc(FST.to)}"></div>
      <div class="grow"><label for="fSearch">بحث</label><input id="fSearch" type="search" placeholder="رقم الطلب أو الموبايل" value="${esc(FST.q)}"></div>
      <div class="act"><button class="btn ghost" type="button" data-act="resetf">مسح</button></div>
    </div>
  </section>

  <section class="card">
    <div class="refreshbar">
      <h2>الطلبات <span class="sub" id="ordCount">${list.length} طلب</span></h2>
      <button class="btn small gray" type="button" onclick="loadOrders()">تحديث</button>
    </div>
    <table class="cards"><thead><tr><th>الطلب</th><th>العميل</th><th>الموبايل</th><th>الإجمالي</th><th>الحالة</th><th>التاريخ</th></tr></thead>
      <tbody>${rows || '<tr><td>مفيش طلبات مطابقة للفلتر</td></tr>'}</tbody></table>
    <p class="hint" style="margin-top:10px">دوس على أي طلب تشوف تفاصيله وتغيّر حالته أو المندوب.</p>
  </section>`;

  ['#fStatus','#fFrom','#fTo','#fSearch'].forEach(s => {
    const el = document.querySelector(s); if(!el) return;
    const ev = s === '#fStatus' ? 'change' : 'input';
    el.addEventListener(ev, () => {
      FST.status = document.getElementById('fStatus').value;
      FST.from = document.getElementById('fFrom').value;
      FST.to = document.getElementById('fTo').value;
      FST.q = document.getElementById('fSearch').value;
      const l = orderFilter();
      const body = document.querySelector('table.cards tbody');
      if(body){
        body.innerHTML = l.map(o => `
          <tr data-order="${o.id}" style="cursor:pointer">
            <td data-label="الطلب" class="tid">AX-${o.id}</td>
            <td data-label="العميل">${esc(o.customer_name||'—')}</td>
            <td data-label="الموبايل" class="mono">${esc(o.phone||'—')}</td>
            <td data-label="الإجمالي" class="num">${money(o.total)}</td>
            <td data-label="الحالة"><span class="chip ${CHIP[o.status]||''}"><i></i>${esc(o.status)}</span></td>
            <td data-label="التاريخ" class="mono">${fmtDateTime(o.created_at)}</td>
          </tr>`).join('') || '<tr><td>مفيش طلبات مطابقة للفلتر</td></tr>';
      }
      const c = document.getElementById('ordCount'); if(c) c.textContent = l.length + ' طلب';
    });
  });
}
function orderDetail(id){
  const o = ORDERS.find(x => x.id === id);
  if(!o) return '';
  return `<section class="card" id="orderDetail">
    <div class="refreshbar">
      <h2>طلب AX-${o.id} <span class="sub">${fmtDateTime(o.created_at)}</span></h2>
      <button class="btn small gray" type="button" data-act="closeOrder">اقفل</button>
    </div>
    <div class="grid2">
      <div class="field"><label>الحالة</label>
        <select class="st" onchange="setStatus(${o.id}, this.value).then(render)">${STATUSES.map(s => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
      </div>
      <div class="field"><label>المندوب</label>
        <div class="drv">
          <select id="ds-${o.id}" class="st">
            <option value="" ${(!o.driver_id && !o.driver_name) ? 'selected' : ''}>— بدون مندوب —</option>
            ${DRIVERS.filter(d => d.active || d.id === o.driver_id).map(d => `<option value="${d.id}" ${d.id === o.driver_id ? 'selected' : ''}>${esc(d.name)}${d.phone ? ' (' + esc(d.phone) + ')' : ''}</option>`).join('')}
            ${(!o.driver_id && o.driver_name) ? `<option value="" selected disabled>(مسجل يدوي: ${esc(o.driver_name)})</option>` : ''}
          </select>
          <button class="btn small" type="button" onclick="setDriver(${o.id}).then(render)">حفظ</button>
        </div>
      </div>
    </div>
    <p class="hint">${esc(o.customer_name||'—')} · <span dir="ltr">${esc(o.phone||'—')}</span> · ${esc(o.payment||'—')}</p>
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:6px 0">
      <span class="hint">${o.paid_at ? 'مدفوع — ' + esc(o.paid_by||'') + ' · ' + fmtDateTime(o.paid_at) : 'مش مدفوع'}</span>
      <button class="btn small ${o.paid_at ? 'gray' : ''}" type="button" onclick="setPaidAdmin(${o.id}, ${o.paid_at ? 'false' : 'true'}, this)">${o.paid_at ? 'إلغاء التحصيل' : 'تم التحصيل'}</button>
    </div>
    <p class="hint">${esc(o.address||'—')}</p>
    ${o.location_lat != null && o.location_lng != null ? `<p class="hint"><a href="https://maps.google.com/?q=${o.location_lat},${o.location_lng}" target="_blank" rel="noopener">افتح موقع العميل على الخريطة</a></p>` : ''}
    <p class="hint">موعد التوصيل: <b style="color:var(--gold2)">${o.delivery_slot ? esc(o.delivery_slot) : 'في أقرب وقت'}</b></p>
    <div class="wamsg">
      <span class="hint">رسالة واتساب للعميل:</span>
      <a class="btn small" target="_blank" rel="noopener" href="${waMsg(o,'ok')}">اتقبل</a>
      <a class="btn small" target="_blank" rel="noopener" href="${waMsg(o,'out')}">خرج للتوصيل</a>
      <a class="btn small" target="_blank" rel="noopener" href="${waMsg(o,'here')}">وصل</a>
      <a class="btn small gray" target="_blank" rel="noopener" href="${waMsg(o,'late')}">تأخير</a>
    </div>
    ${o.status === 'مقبول' ? `<button class="btn" style="margin:8px 0" type="button" onclick="setStatus(${o.id},'اتجهز')">الطلب اتجهز — التعيين أوتوماتيك</button>` : ''}
    <div class="items" style="background:rgba(0,0,0,.25);border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.9">
      ${(o.items||[]).map(x => `${esc(x.name)} × ${x.qty} (${money(x.price * x.qty)}) — ${esc(x.store||'')}`).join('<br>') || '—'}
    </div>
    ${o.discount > 0 ? `<p class="hint" style="color:var(--gold2);font-weight:700">خصم: −${money(o.discount)}${o.discount_code ? ' (' + esc(o.discount_code) + ')' : ''}</p>` : ''}
    <p style="font-weight:800;color:var(--gold2);margin-top:8px">الإجمالي: ${money(o.total)} (شامل توصيل ${money(o.fee)})</p>
    <p class="hint" id="mail-${o.id}">${(() => { const mine = (typeof EMAILLOGS !== 'undefined' ? EMAILLOGS : []).filter(l => l.order_id === o.id); if(!mine.length) return 'الإيميل: مفيش إرسالات مسجلة'; const conf = mine.find(l => l.kind === 'confirmation' && !l.manual) || mine.find(l => l.kind === 'confirmation'); const lastStatus = mine.find(l => l.kind === 'status'); let t = 'الإيميل: التأكيد ' + mailStateTxt(conf); if(lastStatus) t += ' · تحديث (' + esc(lastStatus.status_value) + '): ' + mailStateTxt(lastStatus); return t; })()}</p>
    <button class="btn small gray" style="margin:2px 0 8px" type="button" onclick="resendMail(${o.id})">إعادة إرسال إيميل التأكيد</button>
    <p class="hint" id="rate-${o.id}">${(() => { const r = ORATINGS[String(o.id)]; if(!r) return ''; const st = Math.round(r.overall); return 'التقييم: ' + st + '/5 ' + '★'.repeat(st) + '☆'.repeat(5-st) + (r.comment ? ' · «' + esc(String(r.comment).slice(0,60)) + '»' : ''); })()}</p>
  </section>`;
}
function paintMailLine(id){
  const el = document.getElementById('mail-' + id); if(!el) return;
  const mine = EMAILLOGS.filter(l => l.order_id === id);
  if(!mine.length){ el.textContent = 'الإيميل: مفيش إرسالات مسجلة'; return; }
  const conf = mine.find(l => l.kind === 'confirmation' && !l.manual) || mine.find(l => l.kind === 'confirmation');
  const lastStatus = mine.find(l => l.kind === 'status');
  let t = 'الإيميل: التأكيد ' + mailStateTxt(conf);
  if(lastStatus) t += ' · تحديث (' + esc(lastStatus.status_value) + '): ' + mailStateTxt(lastStatus);
  el.innerHTML = t;
}

/* ====== المنتجات: المتاجر + إعداداتها + المنتجات + الاقتراحات ====== */
function pageProducts(){
  const set = selSet ? STORES.find(s => s.id === selSet) : null;
  const prod = selStore ? STORES.find(s => s.id === selStore) : null;
  const stores = STORES.map(s => `
    <div class="order">
      <div class="top">
        <span class="id">${esc(s.name)}</span>
        <span class="chip ${s.from && s.to ? 'go' : 'new'}"><i></i>${s.from && s.to ? esc(s.from) + ' ← ' + esc(s.to) : 'مفتوح دايماً'}</span>
      </div>
      <div class="meta">${s.products.length} منتج · ${esc(s.cat||'—')} · وقت التوصيل <bdi dir="ltr">${esc(s.time||'—')}</bdi></div>
      <div class="meta">الحد الأدنى: <b>${money(s.min)}</b> · التوصيل: <b>${s.dfee === '' ? '20 ج (افتراضي)' : money(s.dfee)}</b></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
        <button class="btn small" type="button" data-set="${s.id}">إعدادات المتجر</button>
        <button class="btn small gray" type="button" data-prods="${s.id}">المنتجات (${s.products.length})</button>
        <button class="btn small red" type="button" onclick="delStore('${s.id}')">حذف</button>
      </div>
    </div>`).join('');

  document.getElementById('app').innerHTML = `
  <section class="card">
    <div class="refreshbar"><h2>المتاجر <span class="sub">${STORES.length}</span></h2>
      <button class="btn small gray" type="button" onclick="loadStores()">تحديث</button></div>
    ${stores || '<p class="hint">مفيش متاجر.</p>'}
    <details><summary>ضيف متجر جديد</summary>
      <div class="grid2" style="margin-top:10px">
        <div class="field"><label>اسم المتجر</label><input id="nsName"></div>
        <div class="field"><label>القسم</label><input id="nsCat" placeholder="مثال: بقالة"></div>
        <div class="field"><label>وقت التوصيل</label><input id="nsTime" placeholder="30-45 دقيقة"></div>
        <div class="field"><label>الحد الأدنى (جنيه)</label><input id="nsMin" type="number" value="50"></div>
      </div>
      <button class="btn" type="button" onclick="addStore()">ضيف المتجر</button>
    </details>
  </section>

  ${set ? `<section class="card">
    <h2>إعدادات: ${esc(set.name)}</h2>
    <div class="grid2">
      <div class="field"><label>بيفتح الساعة</label><input id="ssFrom" type="time" value="${esc(set.from)}"></div>
      <div class="field"><label>بيقفل الساعة</label><input id="ssTo" type="time" value="${esc(set.to)}"></div>
      <div class="field"><label>الحد الأدنى للطلب (جنيه)</label><input id="ssMin" type="number" min="0" value="${esc(String(set.min ?? 0))}"></div>
      <div class="field"><label>رسوم التوصيل (جنيه)</label><input id="ssFee" type="number" min="0" max="500" step="1" placeholder="فاضي = 20" value="${esc(String(set.dfee))}"></div>
    </div>
    <p class="hint">سيب المواعيد فاضية لو المحل مفتوح طول الوقت. التوقيت بتوقيت القاهرة. الحد الأدنى والتوصيل بيتطبقوا من السيرفر.</p>
    <div style="display:flex;gap:8px;margin-top:10px">
      <button class="btn" type="button" onclick="saveStoreSet('${set.id}')">حفظ</button>
      <button class="btn gray" type="button" data-act="closeSet">اقفل</button>
    </div>
  </section>` : ''}

  ${prod ? `<section class="card">
    <div class="refreshbar"><h2>منتجات: ${esc(prod.name)} <span class="sub">${prod.products.length}</span></h2>
      <button class="btn small gray" type="button" data-act="closeProd">اقفل</button></div>
    <table class="cards"><thead><tr><th>المنتج</th><th>الوحدة</th><th>السعر</th><th>المتاح</th><th></th></tr></thead><tbody>
      ${prod.products.map(p => `<tr>
        <td data-label="المنتج">${esc(p.name)}</td>
        <td data-label="الوحدة">${esc(p.unit||'—')}</td>
        <td data-label="السعر" class="num">${money(p.price)}</td>
        <td data-label="المتاح"><button class="btn small ${p.oos ? 'red' : 'gray'}" type="button" onclick="toggleOos('${prod.id}','${p.id}')">${p.oos ? 'نفد' : 'متوفر'}</button></td>
        <td data-label=""><button class="btn small red" type="button" onclick="delProd('${prod.id}','${p.id}')">حذف</button></td>
      </tr>`).join('') || '<tr><td>مفيش منتجات</td></tr>'}
    </tbody></table>
    <details open><summary>ضيف منتج</summary>
      <div class="grid2" style="margin-top:10px">
        <div class="field"><label>اسم المنتج</label><input id="npName"></div>
        <div class="field"><label>الوحدة</label><input id="npUnit" placeholder="كيلو / قطعة / علبة"></div>
        <div class="field"><label>السعر (جنيه)</label><input id="npPrice" type="number" step="0.5"></div>
      </div>
      <button class="btn" type="button" onclick="addProd('${prod.id}')">ضيف المنتج</button>
    </details>
  </section>` : ''}

  <section class="card">
    <div class="refreshbar"><h2>اقتراحات المنتجات <span class="sub">${SUGG.length}${SUGG.filter(m=>!m.handled).length ? ' · ' + SUGG.filter(m=>!m.handled).length + ' جديدة' : ''}</span></h2>
      <button class="btn small gray" type="button" onclick="loadSugg()">تحديث</button></div>
    ${SUGG.length ? SUGG.map(m => `<div class="order" style="${m.handled ? 'opacity:.65' : 'border-inline-start:4px solid var(--gold)'}">
      <div class="top"><span class="id">${esc(m.suggestion)}</span><span class="hint">${fmtDateTime(m.created_at)}</span></div>
      ${m.store ? `<div class="meta">المتجر: ${esc(m.store)}</div>` : ''}
      <div class="meta">${m.phone ? '<span dir="ltr">' + esc(m.phone) + '</span>' : 'من غير رقم'}</div>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
        ${m.phone ? `<a class="btn small" target="_blank" rel="noopener" href="https://wa.me/${waNum(m.phone)}?text=${encodeURIComponent('أهلاً شكراً على اقتراحك في أليكس شوب: ' + m.suggestion)}">رد واتساب</a>` : ''}
        ${m.handled ? '' : `<button class="btn small gray" type="button" onclick="suggDone(${m.id}).then(render)">تم</button>`}
        <button class="btn small red" type="button" onclick="suggDel(${m.id}).then(render)">مسح</button>
      </div></div>`).join('') : '<p class="hint">مفيش اقتراحات لسه.</p>'}
  </section>`;
}

/* ====== العملاء: العملاء + الإيميلات + رسائل الدعم ====== */
let CQ = '';
function customerRows(){
  const map = {};
  ORDERS.forEach(o => {
    const k = String(o.phone || '—');
    const c = map[k] = map[k] || {phone:k, name:o.customer_name||'—', n:0, total:0, last:o.created_at};
    c.n++; c.total += parseFloat(o.total)||0;
    if(new Date(o.created_at) > new Date(c.last)){ c.last = o.created_at; if(o.customer_name) c.name = o.customer_name; }
  });
  let list = Object.values(map).sort((a,b) => b.total - a.total);
  const q = CQ.trim().toLowerCase();
  if(q) list = list.filter(c => c.phone.includes(q) || String(c.name).toLowerCase().includes(q));
  return list;
}
function pageCustomers(){
  const list = customerRows();
  const opted = EMAILS.filter(c => c.marketing_opt_in).length;
  const unread = MSGS.filter(m => !m.is_read).length;

  document.getElementById('app').innerHTML = `
  <section class="card">
    <div class="refreshbar"><h2>العملاء <span class="sub">${list.length} عميل</span></h2>
      <button class="btn small gray" type="button" onclick="loadOrders()">تحديث</button></div>
    <div class="field"><label for="cq">بحث بالاسم أو الموبايل</label><input id="cq" type="search" value="${esc(CQ)}" placeholder="اسم أو رقم"></div>
    <table class="cards"><thead><tr><th>العميل</th><th>الموبايل</th><th>عدد الطلبات</th><th>إجمالي الشراء</th><th>آخر طلب</th></tr></thead><tbody>
      ${list.map(c => `<tr>
        <td data-label="العميل">${esc(c.name)}</td>
        <td data-label="الموبايل" class="mono">${esc(c.phone)}</td>
        <td data-label="عدد الطلبات">${c.n}</td>
        <td data-label="إجمالي الشراء" class="num">${money(c.total)}</td>
        <td data-label="آخر طلب" class="mono">${fmtDate(c.last)}</td></tr>`).join('') || '<tr><td>مفيش عملاء</td></tr>'}
    </tbody></table>
  </section>

  <section class="card">
    <div class="refreshbar"><h2>إيميلات العملاء <span class="sub">${EMAILS.length} سايبين إيميل · ${opted} موافقين على العروض</span></h2>
      <button class="btn small gray" type="button" onclick="loadEmails()">تحديث</button></div>
    <p class="hint">الإرسال للموافقين بس. الحد الأقصى 40 إيميل في المرة. جرّب «إرسال تجريبي» الأول.</p>
    <div class="field"><label for="mSub">العنوان</label><input id="mSub" maxlength="150" placeholder="مثلاً: عرض اليوم من أليكس شوب"></div>
    <div class="field"><label for="mBody">الرسالة</label><textarea id="mBody" rows="5" maxlength="5000" placeholder="اكتب رسالتك هنا"></textarea></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn gray" id="mTest" type="button" onclick="sendMail('test').then(render)">إرسال تجريبي لإيميلي</button>
      <button class="btn" id="mSend" type="button" onclick="sendMail('send').then(render)" ${opted ? '' : 'disabled'}>إرسال للموافقين (${Math.min(opted,40)})</button>
    </div>
    <div class="sep"></div>
    <table class="cards"><thead><tr><th>الموبايل</th><th>الاسم</th><th>الإيميل</th><th>الحالة</th></tr></thead><tbody>
      ${EMAILS.map(c => `<tr>
        <td data-label="الموبايل" class="mono">${esc(c.phone)}</td>
        <td data-label="الاسم">${esc(c.name||'—')}</td>
        <td data-label="الإيميل" class="mono">${esc(c.email)}</td>
        <td data-label="الحالة">${c.marketing_opt_in ? 'مؤكد' : (c.requested ? 'مستني التأكيد' : '—')}</td></tr>`).join('') || '<tr><td>مفيش إيميلات</td></tr>'}
    </tbody></table>
  </section>

  <section class="card">
    <div class="refreshbar"><h2>رسائل الدعم <span class="sub">${MSGS.length}${unread ? ' · ' + unread + ' جديدة' : ''}</span></h2>
      <button class="btn small gray" type="button" onclick="loadSupport()">تحديث</button></div>
    ${MSGS.length ? MSGS.map(m => `<div class="order" style="${m.is_read ? 'opacity:.65' : 'border-inline-start:4px solid var(--gold)'}">
      <div class="top"><span class="id">${esc(m.name||'زائر')}</span><span class="hint">${fmtDateTime(m.created_at)}</span></div>
      <div class="meta"><span dir="ltr">${esc(m.phone)}</span></div>
      <div class="items">${esc(m.message)}</div>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">
        <a class="btn small" target="_blank" rel="noopener" href="https://wa.me/${waNum(m.phone)}?text=${encodeURIComponent('أهلاً ' + (m.name||'') + ' معاك دعم أليكس شوب — بخصوص رسالتك:')}">رد واتساب</a>
        <a class="btn small gray" href="tel:${esc(m.phone)}">اتصال</a>
        ${m.is_read ? '' : `<button class="btn small gray" type="button" onclick="markRead(${m.id}).then(render)">اتقرت</button>`}
      </div></div>`).join('') : '<p class="hint">مفيش رسائل دعم لسه.</p>'}
  </section>`;

  const cq = document.getElementById('cq');
  if(cq) cq.addEventListener('input', () => { CQ = cq.value; const l = customerRows(); render(); });
}

/* ====== الكوبونات (أكواد الخصم) ====== */
function pageCoupons(){
  document.getElementById('app').innerHTML = `
  <section class="card">
    <div class="refreshbar"><h2>أكواد الخصم <span class="sub">${CODES.length} كود</span></h2>
      <button class="btn small gray" type="button" onclick="loadCodes()">تحديث</button></div>
    <table class="cards"><thead><tr><th>الكود</th><th>قيمة الخصم</th><th>الحالة</th><th></th></tr></thead><tbody>
      ${CODES.map(c => `<tr>
        <td data-label="الكود" class="tid">${esc(c.code)}</td>
        <td data-label="قيمة الخصم" class="num">${money(c.value)}</td>
        <td data-label="الحالة"><span class="chip ${c.active ? 'go' : 'off'}"><i></i>${c.active ? 'شغال' : 'موقوف'}</span></td>
        <td data-label="">
          <button class="btn small gray" type="button" data-code-act="toggle" data-code="${esc(c.code)}" data-active="${!c.active}">${c.active ? 'أوقف' : 'شغّل'}</button>
          <button class="btn small red" type="button" data-code-act="del" data-code="${esc(c.code)}">حذف</button>
        </td></tr>`).join('') || '<tr><td>مفيش أكواد لسه</td></tr>'}
    </tbody></table>
    <details open><summary>ضيف كود جديد</summary>
      <div class="grid2" style="margin-top:10px">
        <div class="field"><label>الكود (حروف إنجليزي وأرقام)</label><input id="ncCode" dir="ltr" placeholder="ALEX10"></div>
        <div class="field"><label>قيمة الخصم (جنيه)</label><input id="ncVal" type="number" min="1" step="1" placeholder="10"></div>
      </div>
      <button class="btn" type="button" onclick="addCode()">ضيف الكود</button>
    </details>
  </section>`;
  document.getElementById('app').querySelectorAll('[data-code-act]').forEach(btn => {
    btn.addEventListener('click', () => {
      const code = btn.getAttribute('data-code') || '';
      if (btn.getAttribute('data-code-act') === 'toggle') toggleCode(code, btn.getAttribute('data-active') === 'true');
      else delCode(code);
    });
  });
}

/* ====== الإعدادات ====== */
const SET_TRIED = {staff:false, refs:false, rws:false};
function pageSettings(){
  const cap = (RWS && RWS.settings && RWS.settings.weekly_cap) || 25;
  const stats = (RWS && RWS.stats) || {};
  document.getElementById('app').innerHTML = `
  <section class="card">
    <h2>استقبال الطلبات</h2>
    <div class="toggle">
      <span class="switch ${PAUSED ? '' : 'on'}" data-act="pause"></span>
      <span id="pauseTxt">${PAUSED ? 'الطلبات موقوفة — الموقع بيقول للعميل إن الطلبات متقفلة' : 'الطلبات مفتوحة'}</span>
    </div>
    <p class="hint" style="margin-top:8px">لو قفلتها، أي أوردر جديد بيترفض برسالة واضحة للعميل.</p>
  </section>

  <section class="card">
    <div class="refreshbar"><h2>الجوايز</h2><span class="pill">أهم إعداد</span></div>
    <div class="grid2">
      <div class="field">
        <label for="setCap">الحد الأسبوعي للجوائز</label>
        <input id="setCap" type="number" min="1" max="500" value="${cap}" inputmode="numeric">
        <div class="hint">أقصى عدد كوبونات جوايز في الأسبوع للشوب كله. من 1 لـ 500.</div>
      </div>
      <div class="field">
        <label>الأسبوع الحالي</label>
        <div class="kv" style="grid-template-columns:1fr 1fr">
          <div class="box"><b>${stats.issued_this_week || 0}</b><span>اتصرفوا</span></div>
          <div class="box"><b>${stats.cards_scratched_this_week || 0}</b><span>كروت اتكشطت</span></div>
        </div>
      </div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn" type="button" onclick="saveCap()">حفظ الحد الأسبوعي</button>
      <button class="btn gray" type="button" data-go="rewards">تفاصيل الجوايز والجوائز</button>
    </div>
  </section>

  <section class="card">
    <h2>التوصيل والحد الأدنى</h2>
    <p class="hint">رسوم التوصيل والحد الأدنى بيتظبطوا لكل متجر لوحده.</p>
    ${STORES.map(s => `<div class="order">
      <div class="top"><span class="id">${esc(s.name)}</span><span class="hint">${s.products.length} منتج</span></div>
      <div class="grid2" style="margin-top:8px">
        <div class="field"><label>رسوم التوصيل (جنيه)</label><input id="sf-${s.id}" type="number" min="0" max="500" step="1" value="${s.dfee === '' ? '' : esc(String(s.dfee))}" placeholder="فاضي = 20"></div>
        <div class="field"><label>الحد الأدنى للطلب (جنيه)</label><input id="sm-${s.id}" type="number" min="0" value="${esc(String(s.min ?? 0))}"></div>
      </div>
      <button class="btn small" type="button" onclick="saveFee('${s.id}')">حفظ</button>
      <button class="btn small gray" type="button" data-go="products">مواعيد المتجر والمنتجات</button>
    </div>`).join('')}
  </section>

  <section class="card">
    <div class="refreshbar"><h2>حسابات التجهيز <span class="sub">${STAFF ? STAFF.length : '...'}</span></h2>
      <button class="btn small gray" type="button" onclick="loadStaff().then(paintStaffBox)">تحديث</button></div>
    <p class="hint">كل حساب بيدخل لوحة التجهيز من prep.html برقمه وكلمة السر، وبيشوف طلبات كل المتاجر من غير رقم العميل.</p>
    <div id="staffBox">${staffBox()}</div>
    <details><summary>ضيف حساب تجهيز</summary>
      <div class="grid2" style="margin-top:10px">
        <div class="field"><label>الاسم</label><input id="stName" placeholder="اسم المسؤول"></div>
        <div class="field"><label>الموبايل</label><input id="stPhone" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx"></div>
        <div class="field"><label>كلمة السر (6 حروف أو أكتر)</label><input id="stPw" type="password"></div>
        <div class="field"><label>المتجر</label><select id="stStore"><option value="">كل المتاجر (افتراضي)</option>${STORES.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></div>
      </div>
      <button class="btn" type="button" onclick="addStaff().then(()=>{paintStaffBox();})">ضيف الحساب</button>
      <div id="stMsg" class="hint" style="margin-top:8px"></div>
    </details>
  </section>

  <section class="card">
    <div class="refreshbar"><h2>المناديب <span class="sub">${DRIVERS.length}</span></h2>
      <button class="btn small gray" type="button" onclick="loadDrivers().then(paintDriversBox)">تحديث</button></div>
    <p class="hint">كل مندوب ليه لينك خاص بيه — زي كلمة سر، متبعتوش غير للمندوب.</p>
    <div id="driversBox">${driversBox()}</div>
    <details><summary>ضيف مندوب جديد</summary>
      <div class="grid2" style="margin-top:10px">
        <div class="field"><label>اسم المندوب</label><input id="ndName" placeholder="مثال: كابتن أحمد"></div>
        <div class="field"><label>موبايل المندوب</label><input id="ndPhone" dir="ltr" inputmode="tel" placeholder="01xxxxxxxxx"></div>
      </div>
      <button class="btn" type="button" onclick="addDriver().then(paintDriversBox)">ضيف المندوب</button>
    </details>
  </section>

  <section class="card">
    <div class="refreshbar"><h2>الدعوات</h2>
      <button class="btn small gray" type="button" onclick="loadRefs().then(paintRefsBox)">تحديث</button></div>
    <div id="refsBox">${refsBox()}</div>
  </section>`;

  if(STAFF === null && !SET_TRIED.staff){ SET_TRIED.staff = true; loadStaff().then(paintStaffBox); }
  if(REFS === null && !SET_TRIED.refs){ SET_TRIED.refs = true; loadRefs().then(paintRefsBox); }
  if(RWS === null && !SET_TRIED.rws){ SET_TRIED.rws = true; loadRewards().then(() => { if(cur === 'settings') render(); }); }
}
function staffBox(){
  if(STAFF === null) return '<p class="hint">بيتحمّل...</p>';
  if(!STAFF.length) return '<p class="hint">مفيش حسابات تجهيز لسه.</p>';
  return `<table class="cards"><thead><tr><th>الاسم</th><th>المتجر</th><th>الموبايل</th><th>آخر دخول</th><th>الحالة</th><th></th></tr></thead><tbody>
    ${STAFF.map(x => `<tr>
      <td data-label="الاسم">${esc(x.name)}</td>
      <td data-label="المتجر">${x.all_stores ? 'كل المتاجر' : esc(x.store_name||x.store_id||'—')}</td>
      <td data-label="الموبايل" class="mono">${esc(x.phone)}</td>
      <td data-label="آخر دخول" class="mono">${x.last_login ? fmtDateTime(x.last_login) : '—'}</td>
      <td data-label="الحالة"><span class="chip ${x.active ? 'go' : 'off'}"><i></i>${x.active ? 'شغال' : 'موقوف'}</span></td>
      <td data-label=""><button class="btn small ${x.active ? 'red' : 'gray'}" type="button" onclick="setStaffActive(${x.id}, ${x.active ? 'false' : 'true'}).then(paintStaffBox)">${x.active ? 'إيقاف' : 'تشغيل'}</button></td>
    </tr>`).join('')}</tbody></table>`;
}
function paintStaffBox(){ const b = document.getElementById('staffBox'); if(b) b.innerHTML = staffBox(); }
function driversBox(){
  if(!DRIVERS.length) return '<p class="hint">مفيش مناديب لسه.</p>';
  return `<table class="cards"><thead><tr><th>المندوب</th><th>الموبايل</th><th>الحالة</th><th>المتاح</th><th></th></tr></thead><tbody>
    ${DRIVERS.map(d => `<tr>
      <td data-label="المندوب">${esc(d.name)}</td>
      <td data-label="الموبايل" class="mono">${esc(d.phone||'—')}</td>
      <td data-label="الحالة"><span class="chip ${d.active ? 'go' : 'off'}"><i></i>${d.active ? 'شغال' : 'موقوف'}</span></td>
      <td data-label="المتاح">${d.on_duty ? 'متاح' : 'مش متاح'}</td>
      <td data-label="">
        <button class="btn small" type="button" onclick="copyTxt(DRV_URL+'${d.token}','اللينك اتنسخ — ابعته للمندوب')">نسخ اللينك</button>
        <button class="btn small gray" type="button" onclick="rotateDriver('${d.id}','${esc(d.name)}').then(paintDriversBox)">لينك جديد</button>
        ${d.phone ? `<a class="btn small" target="_blank" rel="noopener" href="https://wa.me/${waNum(d.phone)}?text=${encodeURIComponent('لينك صفحة طلباتك في أليكس شوب (ليك انت بس، متبعتوش لحد):\n' + DRV_URL + d.token)}">ابعت واتساب</a>` : ''}
        <button class="btn small gray" type="button" onclick="toggleDriver('${d.id}', ${!d.active}).then(paintDriversBox)">${d.active ? 'أوقف' : 'شغّل'}</button>
      </td></tr>`).join('')}</tbody></table>`;
}
function paintDriversBox(){ const b = document.getElementById('driversBox'); if(b) b.innerHTML = driversBox(); }
function refsBox(){
  if(REFS === null) return '<p class="hint">بيتحمّل...</p>';
  const t = REFS.totals || {};
  return `<div class="kv">
      <div class="box"><b>${t.referrals || 0}</b><span>كل الدعوات</span></div>
      <div class="box"><b>${t.rewarded || 0}</b><span>اتكافأت</span></div>
      <div class="box"><b>${t.pending || 0}</b><span>مستنية</span></div>
    </div>
    ${(REFS.recent && REFS.recent.length) ? `<table class="cards" style="margin-top:10px"><thead><tr><th>المدعو</th><th>الموبايل</th><th>دعاه</th><th>الحالة</th><th>التاريخ</th></tr></thead><tbody>
      ${REFS.recent.map(x => `<tr>
        <td data-label="المدعو">${esc(x.referred_name||'—')}</td>
        <td data-label="الموبايل" class="mono">${esc(x.referred_phone)}</td>
        <td data-label="دعاه">${esc(x.referrer_name||'—')}</td>
        <td data-label="الحالة">${esc(REF_LBL[x.status] || x.status)}${x.reason ? ' · ' + esc(REF_WHY[x.reason] || x.reason) : ''}</td>
        <td data-label="التاريخ" class="mono">${fmtDate(x.created_at)}</td></tr>`).join('')}
    </tbody></table>` : '<p class="hint">لسه مفيش دعوات.</p>'}`;
}
function paintRefsBox(){ const b = document.getElementById('refsBox'); if(b) b.innerHTML = refsBox(); }

async function saveCap(){
  if(!RWS || !RWS.settings){ toast('إعدادات الجوايز لسه بتحمّل'); return; }
  const v = Number(document.getElementById('setCap').value);
  if(!(v >= 1 && v <= 500)){ alert('الحد الأسبوعي لازم بين 1 و500'); return; }
  const s = JSON.parse(JSON.stringify(RWS.settings));
  s.weekly_cap = v;
  try{
    const r = await api('/rest/v1/rpc/admin_set_reward_settings', {method:'POST', headers:hdrs(true), body:JSON.stringify({p_settings:s}), signal:AbortSignal.timeout(15000)});
    const out = r.ok ? await r.json() : null;
    if(!out || !out.ok){ alert('مش اتحفظ: ' + (out && out.error ? rwErr(out.error) : 'خطأ في السيرفر')); return; }
    RWS = out; RWDRAFT = JSON.parse(JSON.stringify(out.settings || {}));
    toast('اتحفظ — الحد الأسبوعي بقى ' + v);
    render();
  }catch(e){ alert('مش اتحفظ — جرّب تاني'); }
}
async function saveFee(sid){
  const f = document.getElementById('sf-' + sid).value.trim();
  const fee = f === '' ? null : parseFloat(f);
  if(fee !== null && (isNaN(fee) || fee < 0 || fee > 500)){ alert('رسوم التوصيل لازم تكون من 0 لـ 500'); return; }
  const mn = parseFloat(document.getElementById('sm-' + sid).value);
  if(isNaN(mn) || mn < 0){ alert('الحد الأدنى غلط'); return; }
  try{
    const r = await api('/rest/v1/stores?id=eq.' + sid, {method:'PATCH', headers:hdrs(true), body:JSON.stringify({delivery_fee:fee, min_order:mn})});
    if(!r.ok) throw 0;
    await loadStores();
    toast('اتحفظ ✓');
    if(cur === 'settings') render();
  }catch(e){ alert('حصلت مشكلة في الحفظ'); }
}

/* ====== إيقاف/تشغيل الطلبات ====== */
function paintPause(){
  const b = document.getElementById('pauseBtn');
  if(b){
    if(PAUSED === null){ b.style.display = 'none'; }
    else { b.style.display = ''; b.textContent = PAUSED ? 'الطلبات موقوفة — شغّلها' : 'إيقاف الطلبات'; }
  }
  const sw = document.querySelector('[data-act="pause"]');
  const txt = document.getElementById('pauseTxt');
  if(sw) sw.classList.toggle('on', !PAUSED);
  if(txt) txt.textContent = PAUSED ? 'الطلبات موقوفة — الموقع بيقول للعميل إن الطلبات متقفلة' : 'الطلبات مفتوحة';
}

/* ====== الأحداث ====== */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-go],[data-act],[data-order],[data-set],[data-prods]');
  if(!t) return;
  if(t.dataset.go){ route(t.dataset.go); return; }
  if(t.dataset.order){ SEL = Number(t.dataset.order); render(); window.scrollTo(0,0); return; }
  if(t.dataset.set){ selSet = t.dataset.set; selStore = null; render(); return; }
  if(t.dataset.prods){ selStore = t.dataset.prods; selSet = null; render(); return; }
  const act = t.dataset.act;
  if(act === 'open') openNav();
  else if(act === 'close') closeNav();
  else if(act === 'closeOrder'){ SEL = null; render(); }
  else if(act === 'closeSet'){ selSet = null; render(); }
  else if(act === 'closeProd'){ selStore = null; render(); }
  else if(act === 'resetf'){ FST.status=''; FST.from=''; FST.to=''; FST.q=''; render(); }
  else if(act === 'pause'){ togglePause().then(() => { paintPause(); if(cur === 'settings') render(); }); }
});

/* ====== التشغيل ====== */
function refreshAll(){
  Promise.all([loadOrders(), loadStores(), loadCodes(), loadDrivers(), loadSupport(), loadSugg(), loadOffers(), loadEmails(), loadStaff(), loadRewards()])
    .then(() => { render(); toast('اتحدّث'); });
}
function boot(){
  document.getElementById('nav').innerHTML = NAV.map(n => `<a href="#/${n.id}" data-id="${n.id}">${svgIcon(n.icon)}<span>${n.label}</span></a>`).join('');
  document.querySelectorAll('#nav a').forEach(a => a.addEventListener('click', ev => {
    ev.preventDefault();
    route(a.dataset.id);
  }));
  const id = (location.hash || '').replace(/^#\/?/, '') || 'home';
  cur = navItem(id).cur;
  paintNav(navItem(id).id);
  if(document.getElementById('panel').style.display !== 'none') render();
  window.addEventListener('hashchange', () => {
    const h = (location.hash || '').replace(/^#\/?/, '') || 'home';
    if(navItem(h).id !== (NAV.find(x => x.cur === cur) || {}).id) route(h);
  });
}
document.addEventListener('DOMContentLoaded', boot);
