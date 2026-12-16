/* admin-mockup.js — بيانات وهمية فقط، لا اتصال بأي داتابيز. نسخة معاينة */

/* ====== أيقونات ====== */
const IC = {
  home:'<path d="M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z"/>',
  orders:'<path d="M4 7h16v13H4z"/><path d="M8 7V4h8v3"/><path d="M4 12h16"/>',
  products:'<path d="M4 8 12 4l8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4"/><path d="M12 12v8"/>',
  customers:'<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.7-3.2 2.8-4.6 5.5-4.6S14 15.8 14.7 19"/><path d="M16 5.5a3 3 0 0 1 0 5.6"/><path d="M17.5 14.6c1.7.5 2.8 1.9 3.2 4.4"/>',
  coupons:'<path d="M3 9.5V6h18v3.5a2.5 2.5 0 0 0 0 5V18H3v-3.5a2.5 2.5 0 0 0 0-5z"/><path d="M9 6v12" stroke-dasharray="2 3"/>',
  rewards:'<path d="M4 9h16v4H4z"/><path d="M5 13v7h14v-7"/><path d="M12 9v11"/><path d="M12 9C10 9 7.5 8.4 7.5 6.2A2.2 2.2 0 0 1 12 5.4a2.2 2.2 0 0 1 4.5.8C16.5 8.4 14 9 12 9z"/>',
  ratings:'<path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4L4.2 9.7l5.4-.8z"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M4.2 7.5l2.2 1.2M17.6 15.3l2.2 1.2M4.2 16.5l2.2-1.2M17.6 8.7l2.2-1.2"/>'
};
function svg(name){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+IC[name]+'</svg>';
}

/* ====== أقسام القائمة الجانبية ====== */
const SECTIONS = [
  {id:'home',     label:'الرئيسية',  icon:'home',     title:'الرئيسية'},
  {id:'orders',   label:'الطلبات',   icon:'orders',   title:'الطلبات'},
  {id:'products', label:'المنتجات',  icon:'products', title:'المنتجات'},
  {id:'customers',label:'العملاء',   icon:'customers',title:'العملاء'},
  {id:'coupons',  label:'الكوبونات', icon:'coupons',  title:'الكوبونات'},
  {id:'rewards',  label:'الجوايز',   icon:'rewards',  title:'الجوايز'},
  {id:'ratings',  label:'التقييمات', icon:'ratings',  title:'التقييمات'},
  {id:'settings', label:'الإعدادات', icon:'settings', title:'الإعدادات'}
];

/* ====== بيانات وهمية ====== */
const STATUSES = ['جديد','مقبول','جاري التجهيز','خرج للتوصيل','اتسلّم','ملغي'];
const CHIP = {'جديد':'new','مقبول':'new','جاري التجهيز':'','خرج للتوصيل':'go','اتسلّم':'go','ملغي':'off'};

const ORDERS = [
  {id:'AX-118', name:'أحمد سامي',      phone:'01012345678', store:'كازيون ماركت', total:184.50, status:'جديد',        date:'2026-12-17', time:'00:41'},
  {id:'AX-117', name:'منة الله فؤاد',  phone:'01198765432', store:'كارفور',       total:312.75, status:'جاري التجهيز', date:'2026-12-16', time:'23:58'},
  {id:'AX-116', name:'محمود عبد الرحمن',phone:'01234567890',store:'كازيون ماركت', total:96.00,  status:'خرج للتوصيل', date:'2026-12-16', time:'23:22'},
  {id:'AX-115', name:'سارة إبراهيم',   phone:'01555667788', store:'كارفور',       total:245.30, status:'اتسلّم',      date:'2026-12-16', time:'22:10'},
  {id:'AX-114', name:'كريم فتحي',      phone:'01099887766', store:'كازيون ماركت', total:58.25,  status:'ملغي',        date:'2026-12-16', time:'21:47'},
  {id:'AX-113', name:'هدى مصطفى',      phone:'01288776655', store:'كارفور',       total:430.00, status:'اتسلّم',      date:'2026-12-16', time:'20:31'},
  {id:'AX-112', name:'يوسف شعبان',     phone:'01144556677', store:'كازيون ماركت', total:127.90, status:'اتسلّم',      date:'2026-12-16', time:'19:12'},
  {id:'AX-111', name:'نورا حسن',       phone:'01066554433', store:'كارفور',       total:203.40, status:'مقبول',       date:'2026-12-16', time:'18:03'},
  {id:'AX-110', name:'عمر خالد',       phone:'01277665544', store:'كازيون ماركت', total:74.80,  status:'اتسلّم',      date:'2026-12-16', time:'16:44'},
  {id:'AX-109', name:'رنا أشرف',       phone:'01566778899', store:'كارفور',       total:158.60, status:'اتسلّم',      date:'2026-12-15', time:'15:20'}
];

const PRODUCTS = [
  {name:'لبن جهينة 1 لتر',      store:'كازيون ماركت', price:38.00, on:true},
  {name:'أرز مصري 1 كيلو',      store:'كازيون ماركت', price:34.50, on:true},
  {name:'زيت عافية 1 لتر',      store:'كارفور',       price:92.00, on:true},
  {name:'شاي العروسة 250 جم',   store:'كارفور',       price:57.25, on:false},
  {name:'جبنة بيضاء 500 جم',    store:'كازيون ماركت', price:64.75, on:true},
  {name:'مياه معدنية 1.5 لتر',  store:'كارفور',       price:8.00,  on:true}
];

const CUSTOMERS = [
  {name:'أحمد سامي',       phone:'01012345678', orders:14, spent:2140.50, last:'2026-12-17'},
  {name:'منة الله فؤاد',   phone:'01198765432', orders:9,  spent:1780.25, last:'2026-12-16'},
  {name:'سارة إبراهيم',    phone:'01555667788', orders:21, spent:4310.00, last:'2026-12-16'},
  {name:'كريم فتحي',       phone:'01099887766', orders:3,  spent:295.75,  last:'2026-12-16'},
  {name:'هدى مصطفى',       phone:'01288776655', orders:11, spent:2560.40, last:'2026-12-16'},
  {name:'عمر خالد',        phone:'01277665544', orders:6,  spent:640.80,  last:'2026-12-16'}
];

const COUPONS = [
  {code:'WELCOME100', type:'مبلغ ثابت', value:'100 ج', used:'12 / 50', on:true},
  {code:'ALEX25',     type:'مبلغ ثابت', value:'25 ج',  used:'3 / 100', on:true},
  {code:'FREESHIP',   type:'توصيل مجاني', value:'20 ج', used:'41 / 100', on:true},
  {code:'EID10',      type:'نسبة', value:'10%', used:'0 / 30', on:false}
];

const RATINGS = [
  {name:'سارة إبراهيم', stars:5, order:'AX-115', when:'من 3 ساعات', txt:'الطلب وصل بسرعة وكل حاجة زي ما طلبت، شكراً.'},
  {name:'هدى مصطفى',    stars:4, order:'AX-113', when:'من 5 ساعات', txt:'التوصيل كويس بس اتأخر شوية عن الميعاد.'},
  {name:'يوسف شعبان',   stars:5, order:'AX-112', when:'من 6 ساعات', txt:'المناديب محترمين والأسعار حلوة.'},
  {name:'عمر خالد',     stars:3, order:'AX-110', when:'أمبارح',     txt:'كان ناقص حاجة من الطلب واتعوضت.'}
];

/* ====== أدوات ====== */
const $ = s => document.querySelector(s);
const money = n => n.toFixed(2) + ' ج';
const esc = s => String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
const fmtDate = d => { const [y,m,dd] = d.split('-'); return dd+'/'+m; };

let toastTimer = null;
function toast(msg){
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

function openNav(){ $('#side').classList.add('open'); $('#scrim').classList.add('on'); }
function closeNav(){ $('#side').classList.remove('open'); $('#scrim').classList.remove('on'); }

/* ====== صفحات ====== */
function pageHome(){
  const latest = ORDERS.slice(0,5).map(o => `
    <tr>
      <td data-label="الطلب" class="tid">${o.id}</td>
      <td data-label="العميل">${esc(o.name)}</td>
      <td data-label="المتجر">${esc(o.store)}</td>
      <td data-label="الإجمالي" class="num">${money(o.total)}</td>
      <td data-label="الحالة"><span class="chip ${CHIP[o.status]}"><i></i>${o.status}</span></td>
    </tr>`).join('');

  const reviews = RATINGS.slice(0,3).map(r => `
    <div class="row">
      <div class="avatar">${esc(r.name.trim()[0])}</div>
      <div class="body">
        <div class="who2">${esc(r.name)} <span class="when">· ${r.order}</span></div>
        <div class="stars">${stars(r.stars)}</div>
        <p>${esc(r.txt)}</p>
      </div>
      <div class="when">${r.when}</div>
    </div>`).join('');

  return `
  <div class="stats">
    <div class="stat"><div class="lbl">طلبات اليوم</div><div class="val">18</div><div class="foot">+3 عن أمس</div></div>
    <div class="stat"><div class="lbl">إيراد اليوم</div><div class="val">2,430.50 ج</div><div class="foot">بدون مصاريف التوصيل</div></div>
    <div class="stat"><div class="lbl">طلبات في الانتظار</div><div class="val">4</div><div class="foot">مستنية قبول أو تجهيز</div></div>
    <div class="stat"><div class="lbl">متوسط قيمة الطلب</div><div class="val">135.03 ج</div><div class="foot">آخر 7 أيام</div></div>
  </div>

  <div class="cols">
    <section class="card">
      <h2>أحدث الطلبات <span class="sub">آخر 5</span></h2>
      <div class="tablewrap">
        <table>
          <thead><tr><th>الطلب</th><th>العميل</th><th>المتجر</th><th>الإجمالي</th><th>الحالة</th></tr></thead>
          <tbody>${latest}</tbody>
        </table>
      </div>
      <div class="sep"></div>
      <button class="btn ghost" type="button" data-go="orders">كل الطلبات</button>
    </section>

    <section class="card">
      <h2>أحدث التقييمات <span class="sub">آخر 3</span></h2>
      <div class="list">${reviews}</div>
      <div class="sep"></div>
      <button class="btn ghost" type="button" data-go="ratings">كل التقييمات</button>
    </section>
  </div>`;
}

function pageOrders(){
  const opts = ['الكل', ...STATUSES].map(s => `<option value="${s === 'الكل' ? '' : s}">${s}</option>`).join('');
  return `
  <section class="card">
    <h2>فلترة وبحث <span class="sub">كل الفلاتر شغالة في النسخة التجريبية</span></h2>
    <div class="filters">
      <div><label for="fStatus">الحالة</label><select id="fStatus">${opts}</select></div>
      <div><label for="fFrom">من تاريخ</label><input id="fFrom" type="text" inputmode="numeric" autocomplete="off" placeholder="يوم/شهر/سنة"></div>
      <div><label for="fTo">إلى تاريخ</label><input id="fTo" type="text" inputmode="numeric" autocomplete="off" placeholder="يوم/شهر/سنة"></div>
      <div class="grow"><label for="fSearch">بحث</label><input id="fSearch" type="search" placeholder="رقم الطلب أو رقم الموبايل"></div>
      <div class="act"><button class="btn ghost" type="button" data-act="reset">مسح</button></div>
    </div>
  </section>

  <section class="card">
    <div class="grouphead">
      <h2>الطلبات <span class="sub" id="ordCount"></span></h2>
      <button class="btn small" type="button" data-toast="التصدير شغال في النسخة الحقيقية">تصدير Excel</button>
    </div>
    <div class="tablewrap">
      <table>
        <thead><tr><th>الطلب</th><th>العميل</th><th>الموبايل</th><th>المتجر</th><th>الإجمالي</th><th>الحالة</th><th>التاريخ</th><th></th></tr></thead>
        <tbody id="ordBody"></tbody>
      </table>
    </div>
    <div class="empty" id="ordEmpty" style="display:none">مفيش طلبات مطابقة للفلتر</div>
  </section>`;
}

function orderRows(list){
  return list.map(o => `
    <tr>
      <td data-label="الطلب" class="tid">${o.id}</td>
      <td data-label="العميل">${esc(o.name)}</td>
      <td data-label="الموبايل" class="mono">${o.phone}</td>
      <td data-label="المتجر">${esc(o.store)}</td>
      <td data-label="الإجمالي" class="num">${money(o.total)}</td>
      <td data-label="الحالة"><span class="chip ${CHIP[o.status]}"><i></i>${o.status}</span></td>
      <td data-label="التاريخ" class="mono">${fmtDate(o.date)} · ${o.time}</td>
      <td data-label=""><button class="btn small ghost" type="button" data-toast="فتح الطلب ${o.id}">تفاصيل</button></td>
    </tr>`).join('');
}

/* التاريخ بيتكتب يوم/شهر/سنة زي ما بنقرا في مصر، وبيتحول لصيغة المقارنة */
function parseDMY(v){
  const s = String(v || '').trim();
  let m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (!m) return '';
  let d = m[1], mo = m[2], y = m[3];
  if (y.length === 2) y = '20' + y;
  return y + '-' + mo.padStart(2,'0') + '-' + d.padStart(2,'0');
}

function applyFilters(){
  const st = ($('#fStatus') || {}).value || '';
  const from = parseDMY(($('#fFrom') || {}).value);
  const to = parseDMY(($('#fTo') || {}).value);
  const q = (($('#fSearch') || {}).value || '').trim().toLowerCase();

  const list = ORDERS.filter(o => {
    if (st && o.status !== st) return false;
    if (from && o.date < from) return false;
    if (to && o.date > to) return false;
    if (q && !(o.id.toLowerCase().includes(q) || o.phone.includes(q) || o.name.toLowerCase().includes(q))) return false;
    return true;
  });

  const body = $('#ordBody');
  if (!body) return;
  body.innerHTML = orderRows(list);
  $('#ordCount').textContent = list.length + ' طلب';
  $('#ordEmpty').style.display = list.length ? 'none' : 'block';
}

function resetFilters(){
  ['#fStatus','#fFrom','#fTo','#fSearch'].forEach(s => { const el = $(s); if (el) el.value = ''; });
  applyFilters();
}

function pageProducts(){
  const rows = PRODUCTS.map(p => `
    <tr>
      <td data-label="المنتج">${esc(p.name)}</td>
      <td data-label="المتجر">${esc(p.store)}</td>
      <td data-label="السعر" class="num">${money(p.price)}</td>
      <td data-label="الحالة"><span class="chip ${p.on ? 'go' : 'off'}"><i></i>${p.on ? 'متوفر' : 'خلص'}</span></td>
      <td data-label=""><button class="btn small ghost" type="button" data-toast="تعديل ${esc(p.name)}">تعديل</button></td>
    </tr>`).join('');
  return `
  <section class="card">
    <div class="grouphead">
      <h2>المنتجات <span class="sub">${PRODUCTS.length} منتج في المتجرين</span></h2>
      <button class="btn small" type="button" data-toast="إضافة منتج جديد">منتج جديد</button>
    </div>
    <div class="tablewrap">
      <table>
        <thead><tr><th>المنتج</th><th>المتجر</th><th>السعر</th><th>الحالة</th><th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </section>`;
}

function pageCustomers(){
  const rows = CUSTOMERS.map(c => `
    <tr>
      <td data-label="العميل">${esc(c.name)}</td>
      <td data-label="الموبايل" class="mono">${c.phone}</td>
      <td data-label="عدد الطلبات">${c.orders}</td>
      <td data-label="إجمالي الشراء" class="num">${money(c.spent)}</td>
      <td data-label="آخر طلب" class="mono">${fmtDate(c.last)}</td>
    </tr>`).join('');
  return `
  <section class="card">
    <h2>العملاء <span class="sub">${CUSTOMERS.length} عميل</span></h2>
    <div class="tablewrap">
      <table>
        <thead><tr><th>العميل</th><th>الموبايل</th><th>عدد الطلبات</th><th>إجمالي الشراء</th><th>آخر طلب</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </section>`;
}

function pageCoupons(){
  const rows = COUPONS.map(c => `
    <tr>
      <td data-label="الكود" class="tid">${c.code}</td>
      <td data-label="النوع">${c.type}</td>
      <td data-label="القيمة">${c.value}</td>
      <td data-label="الاستخدام">${c.used}</td>
      <td data-label="الحالة"><span class="chip ${c.on ? 'go' : 'off'}"><i></i>${c.on ? 'شغال' : 'موقوف'}</span></td>
    </tr>`).join('');
  return `
  <section class="card">
    <div class="grouphead">
      <h2>الكوبونات <span class="sub">${COUPONS.length} كود</span></h2>
      <button class="btn small" type="button" data-toast="كود جديد">كود جديد</button>
    </div>
    <div class="tablewrap">
      <table>
        <thead><tr><th>الكود</th><th>النوع</th><th>القيمة</th><th>الاستخدام</th><th>الحالة</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </section>`;
}

function pageRewards(){
  return `
  <section class="card">
    <h2>السقف الأسبوعي</h2>
    <div class="kv">
      <div class="box"><b>25</b><span>الحد الأسبوعي للجوايز</span></div>
      <div class="box"><b>6</b><span>اتصرفوا الأسبوع ده</span></div>
      <div class="box"><b>19</b><span>فاضل قبل ما يقفل</span></div>
    </div>
    <div class="progress"><span style="width:24%"></span></div>
    <div class="hint">العدّاد بيبدأ السبت وينتهي الجمعة. لما يوصل للحد، كارت الخدش بيوقف لحد الأسبوع الجديد.</div>
    <div class="sep"></div>
    <button class="btn" type="button" data-go="settings">غيّر الرقم من الإعدادات</button>
  </section>

  <section class="card">
    <h2>كروت الخدش</h2>
    <div class="kv">
      <div class="box"><b>0</b><span>كروت متاحة</span></div>
      <div class="box"><b>12</b><span>اتخدشت</span></div>
      <div class="box"><b>12</b><span>الكوبونات المستخدمة</span></div>
    </div>
    <div class="hint">الكارت بيتولد بعد أول أوردر يتسلّم للعميل، والكوبون بيتصرف مرة واحدة ومربوط برقمه.</div>
  </section>`;
}

function pageRatings(){
  const rows = RATINGS.map(r => `
    <div class="row">
      <div class="avatar">${esc(r.name.trim()[0])}</div>
      <div class="body">
        <div class="who2">${esc(r.name)} <span class="when">· ${r.order}</span></div>
        <div class="stars">${stars(r.stars)}</div>
        <p>${esc(r.txt)}</p>
      </div>
      <div class="when">${r.when}</div>
    </div>`).join('');
  return `
  <section class="card">
    <h2>التقييمات <span class="sub">متوسط 4.3 من 5 · ${RATINGS.length} تقييم</span></h2>
    <div class="list">${rows}</div>
  </section>`;
}

function pageSettings(){
  return `
  <section class="card">
    <div class="grouphead"><h2>الجوايز</h2><span class="pill">أهم إعداد</span></div>
    <div class="grid2">
      <div class="field">
        <label for="sCap">الحد الأسبوعي للجوايز</label>
        <input id="sCap" type="number" min="1" max="500" value="25" inputmode="numeric">
        <div class="note">أقصى عدد كوبونات جوايز في الأسبوع للشوب كله. من 1 لـ 500.</div>
      </div>
      <div class="field">
        <label>تشغيل الجوايز</label>
        <div class="toggle"><span class="switch on" data-act="toggle" role="switch" tabindex="0"></span> الجوايز شغالة</div>
        <div class="note">لو وقفتها، كارت الخدش بيختفي من صفحة العميل.</div>
      </div>
    </div>
  </section>

  <section class="card">
    <h2>التوصيل</h2>
    <div class="grid2">
      <div class="field">
        <label for="sFee">مصاريف التوصيل (ج)</label>
        <input id="sFee" type="number" min="0" step="0.5" value="20" inputmode="decimal">
        <div class="note">بتتطبق على كل أوردر من المتجرين.</div>
      </div>
      <div class="field">
        <label for="sMin">الحد الأدنى للطلب (ج)</label>
        <input id="sMin" type="number" min="0" value="50" inputmode="numeric">
        <div class="note">صفر يعني مفيش حد أدنى.</div>
      </div>
      <div class="field">
        <label for="sEta">وقت التوصيل المتوقع</label>
        <input id="sEta" type="text" value="30 - 45 دقيقة">
      </div>
      <div class="field">
        <label>استقبال الطلبات</label>
        <div class="toggle"><span class="switch on" data-act="toggle" role="switch" tabindex="0"></span> الطلبات مفتوحة</div>
        <div class="note">لو قفلتها، أي أوردر جديد بيترفض برسالة واضحة للعميل.</div>
      </div>
    </div>
  </section>

  <section class="card">
    <h2>بيانات المتجر</h2>
    <div class="grid2">
      <div class="field">
        <label for="sName">اسم المتجر</label>
        <input id="sName" type="text" value="أليكس شوب">
      </div>
      <div class="field">
        <label for="sWa">رقم واتساب الدعم</label>
        <input id="sWa" type="tel" value="201202255463" dir="ltr">
      </div>
    </div>
    <div class="savebar">
      <div class="hint">التغييرات مش هتتحفظ في النسخة التجريبية.</div>
      <button class="btn" type="button" data-toast="اتحفظ (تجريبي)">حفظ الإعدادات</button>
    </div>
  </section>`;
}

/* ====== الراوتر ====== */
const PAGES = {
  home: pageHome, orders: pageOrders, products: pageProducts, customers: pageCustomers,
  coupons: pageCoupons, rewards: pageRewards, ratings: pageRatings, settings: pageSettings
};

function go(id){
  if (location.hash !== '#/'+id) { location.hash = '#/'+id; return; }
  render();
}

function render(){
  const id = (location.hash || '').replace(/^#\/?/, '') || 'home';
  const sec = SECTIONS.find(s => s.id === id) || SECTIONS[0];
  $('#pageTitle').textContent = sec.title;
  $('#view').innerHTML = PAGES[sec.id]();
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.id === sec.id));
  document.title = sec.title + ' — نسخة تجريبية | أليكس شوب';
  closeNav();
  if (sec.id === 'orders') {
    ['#fStatus','#fFrom','#fTo','#fSearch'].forEach(s => { const el = $(s); if (!el) return; el.addEventListener('input', applyFilters); el.addEventListener('change', applyFilters); });
    applyFilters();
  }
  window.scrollTo(0,0);
}

function boot(){
  $('#nav').innerHTML = SECTIONS.map(s =>
    `<a href="#/${s.id}" data-id="${s.id}">${svg(s.icon)}<span>${s.label}</span></a>`).join('');
  window.addEventListener('hashchange', render);
  render();
  if (new URLSearchParams(location.search).get('nav') === '1') openNav();
}

/* كل الأزرار بتشتغل بالتفويض، من غير onclick جوه الـ HTML (سياسة الأمان CSP بتمنعها) */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-go],[data-toast],[data-act]');
  if (!t) return;
  if (t.dataset.go) { go(t.dataset.go); return; }
  if (t.dataset.toast) { toast(t.dataset.toast); return; }
  const act = t.dataset.act;
  if (act === 'open') openNav();
  else if (act === 'close') closeNav();
  else if (act === 'toggle') t.classList.toggle('on');
  else if (act === 'reset') resetFilters();
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-act="toggle"]')) {
    e.preventDefault(); e.target.classList.toggle('on');
  }
});

document.addEventListener('DOMContentLoaded', boot);
