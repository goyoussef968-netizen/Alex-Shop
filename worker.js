// Alex Shop Worker: /api/assist (AI helper), /api/track and /api/track-token (rate-limited order tracking); everything else is static assets.
const SB = 'https://uwovnuhwayekvcwkulgx.supabase.co';
const KEY = 'sb_publishable_OQlxqtmGtmhQOjRdjFmsNA_sHMpAMUy';
const MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/mistralai/mistral-small-3.1-24b-instruct', '@cf/meta/llama-4-scout-17b-16e-instruct'];
const hits = new Map();
let day = '', dayCount = 0;
const DAILY_AI_CAP = 80; // memory guard only; the durable caps live in public.ai_take()

const norm = s => String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

async function shop() {
  const r = await fetch(SB + '/rest/v1/stores?select=id,name,products,min_order,delivery_fee,open_from,open_to&order=name', {
    headers: { apikey: KEY, Authorization: 'Bearer ' + KEY }, cf: { cacheTtl: 60, cacheEverything: true }
  });
  if (!r.ok) throw new Error('catalog');
  const stores = await r.json();
  const items = [];
  const meta = [];
  for (const s of stores) {
    const dfee = (s.delivery_fee === null || s.delivery_fee === undefined || s.delivery_fee === '') ? 20 : Number(s.delivery_fee);
    meta.push({ name: String(s.name || ''), min: Number(s.min_order) || 0, fee: Number.isFinite(dfee) ? dfee : 20, from: s.open_from || null, to: s.open_to || null });
    for (const p of (s.products || [])) {
      if (!p || p.oos || !p.name || !(Number(p.price) > 0)) continue;
      items.push({ pid: s.id + '/' + p.id, name: String(p.name), unit: String(p.unit || ''), price: Number(p.price), old: p.old ? Number(p.old) : null, store: s.name, cat: String(p.cat || ''), n: norm(p.name + ' ' + (p.cat || '')) });
    }
  }
  return { items, meta };
}

// كلمة في أول اسم المنتج أهم من كلمة موجودة في نصه، والاسم الأقصر (الأقرب للكلمة نفسها) قبل الأطول
export function searchFallback(items, q) {
  const toks = norm(q).split(' ').filter(t => t.length > 1);
  if (!toks.length) return [];
  return items.map(it => {
    const name = norm(it.name);
    const words = name.split(' ').filter(Boolean).length;
    let sc = 0;
    for (const t of toks) {
      if (name.indexOf(t) === 0) sc += 3;
      else if (name.includes(t)) sc += 1;
      else if (it.n.includes(t)) sc += 0.5;
    }
    return { it, sc, words };
  }).filter(x => x.sc > 0)
    .sort((a, b) => b.sc - a.sc || a.words - b.words || a.it.price - b.it.price)
    .slice(0, 6).map(x => x.it);
}

// الاختيارين اللي public.place_order بيقبلهم فعلًا لطريقة الدفع. لو اتغيروا في الداتابيز لازم يتغيروا هنا معاهم.
const PAY_METHODS = ['كاش عند الاستلام', 'فودافون كاش'];

// أسئلة الدعم: ردود ثابتة من نفس المصدر اللي الطلب بيتحقق منه (stores.min_order / delivery_fee / open_from / open_to)
export function supportIntents(q, cat) {
  const t = norm(q);
  const meta = (cat && cat.meta) || [];
  const has = (...ws) => ws.some(w => t.includes(norm(w)));
  if (has('فين طلبي','طلبي فين','فين الطلب','الطلب فين','تتبع','تابع طلبي','فين الاوردر','الاوردر فين','وصل فين','وصلت فين','طلبي','اوردرى')) {
    return { kind: 'tracking', reply: 'تتبع الطلب: من صفحة "تابع طلبك" برقم الطلب ورقم الموبايل، أو من لينك التتبع اللي بيوصل بعد الطلب. التوصيل بيتحدد حسب الميعاد اللي العميل بيختاره وقت الطلب.' };
  }
  if (has('التوصيل','بكام','رسوم','بتوصلوا','امتي توصل','امتى توصل','الشحن','دليفري','توصلوا')) {
    const fees = meta.map(m => m.fee).filter(n => Number.isFinite(n));
    const fee = fees.length ? Math.max.apply(null, fees) : 20;
    return { kind: 'delivery', reply: `التوصيل جوه العجمي، الإسكندرية بس، ورسوم التوصيل ${fee} جنيه، وبتتحسب مرة واحدة للطلب كله، وبتوصل في الميعاد اللي بتختاره وقت الطلب.` };
  }
  if (has('الحد الادني','اقل طلب','حد ادني','اقل اوردر','الحد الادنى')) {
    const mins = meta.filter(m => m.min > 0);
    const vals = [...new Set(mins.map(m => m.min))];
    let line;
    if (!mins.length) line = 'مفيش حد أدنى للطلب.';
    else if (vals.length === 1) line = `الحد الأدنى للطلب ${vals[0]} جنيه من كل محل.`;
    else line = 'الحد الأدنى للطلب: ' + mins.map(m => `${m.name} ${m.min} ج`).join('، ') + '.';
    return { kind: 'minimum', reply: line + ' الحد الأدنى بيتحسب على مجموع المنتجات من نفس المحل.' };
  }
  if (has('دفع','كاش','فيزا','فودافون كاش','كارت','بطاقه','بطاقة','ماستر','انستاباي','انستا باي')) {
    return { kind: 'payment', reply: `الدفع المتاح: ${PAY_METHODS.join(' أو ')}. مفيش دفع بالكارت أونلاين.` };
  }
  if (has('مواعيد','بتفتحوا','بتقفلوا','فاتحين','مقفولين','بتشتغلوا','ساعات العمل','امتي بتفتحوا','امتى بتفتحوا')) {
    const open = meta.filter(m => m.from && m.to && String(m.from) !== String(m.to))
      .map(m => `${m.name} من ${String(m.from).slice(0,5)} لـ ${String(m.to).slice(0,5)}`);
    const line = open.length ? `مواعيد الشغل: ${open.join('، ')} بتوقيت القاهرة.` : 'المحلات شغالة طول اليوم.';
    return { kind: 'hours', reply: line };
  }
  return null;
}

function pub(it) { return { pid: it.pid, name: it.name, unit: it.unit, price: it.price, old: it.old, store: it.store }; }

// last few turns from the page, so the helper can hold a short conversation
function historyTurns(h) {
  if (!Array.isArray(h)) return [];
  return h.filter(x => x && (x.r === 'u' || x.r === 'b') && x.t).slice(-6)
    .map(x => ({ role: x.r === 'u' ? 'user' : 'assistant', content: String(x.t).slice(0, 240) }));
}

// the customer's own last order, only when the page sends a live session token
async function orderContext(token) {
  if (!token || typeof token !== 'string' || token.length > 80) return null;
  try {
    const s = await rpcCall('get_session', { p_token: token });
    const phone = s && s.ok && s.phone ? String(s.phone) : '';
    if (!phone) return null;
    const list = await rpcCall('get_my_orders', { p_phone: phone });
    const o = Array.isArray(list) && list.length ? list[0] : null;
    return { name: String((s && s.name) || ''), last: o ? { id: o.id, status: o.status, total: o.total, at: o.created_at } : null };
  } catch (e) { return null; }
}

function shopContext(meta, orders) {
  const st = meta.map(s => `${s.name} (حد أدنى ${s.min} ج، توصيل ${s.fee} ج${s.from && s.to ? `، من ${s.from} لـ ${s.to}` : ''})`).join(' | ');
  const parts = [
    'المحلات: ' + st,
    'التوصيل جوه العجمي، الإسكندرية بس. رسوم التوصيل بتتحسب مرة واحدة للطلب كله بأعلى رسوم محل فيه.',
    'الدفع: كاش عند الاستلام أو فودافون كاش. مفيش دفع بالكارت أونلاين.',
    'تتبع الطلب: من صفحة "تابع طلبك" برقم الطلب ورقم الموبايل، أو من لينك التتبع اللي بيوصل بعد الطلب. التوصيل بيتحدد حسب الميعاد اللي العميل بيختاره وقت الطلب.'
  ];
  if (orders && orders.last) parts.push(`آخر طلب للعميل: رقم ${orders.last.id}، حالته ${orders.last.status}، إجماليه ${orders.last.total} ج، بتاريخ ${String(orders.last.at || '').slice(0, 10)}.`);
  return parts.join('\n');
}

// no invented numbers: every digit in the reply must be a catalog price, a known shop fact, or something the customer said
function digitsOk(reply, items, q, orders) {
  const AR = /[0-9\u0660-\u0669]+/g;
  const toLatin = s => String(s).replace(/[\u0660-\u0669]/g, c => String(c.charCodeAt(0) - 0x0660));
  const allowed = new Set(['30', '50', '60', '90', '100']);
  for (let i = 0; i <= 24; i++) allowed.add(String(i));
  for (const it of items) allowed.add(String(it.price));
  if (orders && orders.last) { allowed.add(String(orders.last.id)); allowed.add(String(Number(orders.last.total))); }
  for (const d of (String(q || '').match(AR) || [])) allowed.add(toLatin(d));
  for (const d of (String(reply || '').match(AR) || [])) if (!allowed.has(toLatin(d))) return false;
  return true;
}

async function askAI(env, items, q, ctx, history) {
  const lines = items.map(i => i.pid + '|' + i.name + '|' + i.price).join('\n');
  const sys = [
    'انت مساعد أليكس شوب، محل بقالة وتوصيل في العجمي، الإسكندرية. بتكلم العميل بالمصري، زي واحد شغال في المحل وبيساعده بذوق.',
    'قواعد:',
    '- ردك قصير: سطرين تلاتة بالكتير، من غير نقاط ولا قوايم طويلة، عشان يتقرأ على الموبايل.',
    '- اسأل سؤال توضيح واحد بس لما الطلب يبقى عام من غير أي اتجاه (زي "عايز حاجة" أو "محتاج أطلب"). لو الطلب فيه اتجاه واضح - فطار، غدا، عشاء، حلو، مشروبات، ضيوف، مناسبة - اختار منتجات على طول ومتسألش.',
    '- لو السؤال عن التوصيل أو المواعيد أو الدفع أو تتبع الطلب، جاوب بمعلومة قصيرة من المعلومات اللي تحت، ومتبعتش منتجات خالص.',
    '- لو الطلب واضح اختار من الكتالوج بالـ id بالظبط، 6 منتجات بالكتير، والرد يبقى جملة كاملة قصيرة عن اللي اخترته، مش اسم منتج لوحده، ومن غير أسعار.',
    '- ممنوع تخترع منتج أو ماركة أو سعر. لو الحاجة مش في الكتالوج قول مش عندنا دلوقتي واقترح بديل موجود.',
    '- تقدر تجاوب عن التوصيل والدفع وتتبع الطلب من المعلومات اللي تحت بس، ومتقولش أي رقم مش موجود فيها أو في أسعار المنتجات.',
    '- متوعدش بحاجة المحل مش بيعملها: مفيش توصيل بره العجمي، ومفيش دفع بالكارت أونلاين.',
    '- ممنوع ترجع رد فاضي. لو مش عارف تجاوب، اسأل سؤال توضيح قصير أو قول إنك مش لاقي حاجة مناسبة.',
    'المعلومات:',
    ctx,
    'الكتالوج (id|الاسم|السعر):',
    lines,
    'المخرجات: JSON بس بالشكل ده {"reply":"...","ids":["s5/k1"]}'
  ].join('\n');
  const messages = [{ role: 'system', content: sys }].concat(history || [], [{ role: 'user', content: q }]);
  let lastErr;
  for (const m of MODELS) {
    try {
      const out = await env.AI.run(m, { messages, max_tokens: 320, temperature: 0.3 });
      const txt = typeof out === 'string' ? out : (out && (out.response || (out.choices && out.choices[0] && out.choices[0].message && out.choices[0].message.content))) || '';
      const raw = String(typeof txt === 'object' ? JSON.stringify(txt) : txt);
      const mm = raw.match(/\{[\s\S]*\}/);
      if (!mm) {
        const prose = raw.replace(/^```[a-z]*\n?|```$/g, '').trim().slice(0, 400);
        if (prose.length > 3) return { reply: prose, ids: [] };
        throw new Error('no json');
      }
      const j = JSON.parse(mm[0]);
      const rep = String(j.reply || '').trim();
      const ids = Array.isArray(j.ids) ? j.ids.map(String) : [];
      if (!rep && !ids.length) throw new Error('empty reply');
      return { reply: rep, ids };
    } catch (e) { lastErr = e; if (/4006|4002|limit|quota|exceed/i.test(String(e && e.message))) break; }
  }
  throw lastErr || new Error('ai');
}

export async function handleAssist(req, env) {
  if (req.method !== 'POST') return json({ ok: false, error: 'method' }, 405);
  const ip = req.headers.get('CF-Connecting-IP') || 'x';
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (arr.length >= 8) return json({ ok: false, error: 'slow_down' }, 429);
  arr.push(now); hits.set(ip, arr);
  if (hits.size > 2000) hits.clear();
  let body; try { body = await req.json(); } catch (e) { return json({ ok: false, error: 'bad_request' }, 400); }
  const q = String((body && body.q) || '').trim().slice(0, 300);
  if (q.length < 2) return json({ ok: false, error: 'empty' }, 400);
  const history = historyTurns(body && body.history);
  let cat;
  try { cat = await shop(); } catch (e) { return json({ ok: false, error: 'catalog' }, 502); }
  const items = cat.items;
  const byId = new Map(items.map(i => [i.pid, i]));
  const today = new Date().toISOString().slice(0, 10);
  if (day !== today) { day = today; dayCount = 0; }
  // durable limits: per visitor and the shared daily quota, held in the database so every isolate sees them
  let gate = null;
  try { gate = await rpcCall('ai_take', { p_ip: ip }); } catch (e) { gate = null; }
  const blocked = !!(gate && gate.ok === false);
  let mode = 'ai', reply = '', picked = [];
  try {
    if (!env.AI || dayCount >= DAILY_AI_CAP || blocked) throw new Error('limit');
    dayCount++;
    const orders = await orderContext((body && body.token) || cookieValue(req, COOKIE_NAME));
    const r = await askAI(env, items, q, shopContext(cat.meta, orders), history);
    picked = [...new Set(r.ids)].filter(id => byId.has(id)).slice(0, 6).map(id => byId.get(id));
    reply = r.reply;
    if (reply && !digitsOk(reply, picked.length ? picked : items, q, orders)) reply = '';
    if (!picked.length && !reply) {
      const sup = supportIntents(q, cat);
      if (sup) { reply = sup.reply; picked = []; mode = 'search'; }
      else { const f = searchFallback(items, q); if (f.length) { picked = f; mode = 'search'; } }
    }
  } catch (e) {
    mode = 'search';
    const sup = supportIntents(q, cat);
    if (sup) { reply = sup.reply; picked = []; }
    else picked = searchFallback(items, q);
  }
  if (!reply) reply = picked.length ? (mode === 'ai' ? 'دي اقتراحاتي ليك:' : 'ده اللي لقيته عندنا:') : 'محتاج أعرف أكتر: عايز حاجة للفطار ولا للعشاء ولا حاجة معينة من المحل؟';
  return json({ ok: true, mode, reply, items: picked.map(pub) });
}

// ---- customer session cookie (VULN-05) ----
// COOKIE_SESSION=false is the one-commit fallback to the old localStorage token.
const COOKIE_SESSION = true;
const COOKIE_NAME = 'as_sess';
const SESSION_MAX_AGE = 60 * 60 * 24 * 30;
// only these may be called through the cookie proxy; anything else is refused
const SESSION_RPCS = new Set([
  'get_session', 'my_order_actions', 'customer_answer', 'my_referral', 'my_welcome_code',
  'update_my_name', 'change_my_password', 'logout_other_devices', 'place_order',
  'set_order_slot', 'set_my_email', 'apply_referral', 'submit_support_message',
  'submit_product_suggestion', 'request_data_deletion', 'get_my_orders'
]);
const sessHits = new Map();
function cookieValue(req, name) {
  const raw = req.headers.get('Cookie') || '';
  const parts = raw.split(';');
  for (let i = 0; i < parts.length; i++) {
    const j = parts[i].indexOf('=');
    if (j > 0 && parts[i].slice(0, j).trim() === name) return parts[i].slice(j + 1).trim();
  }
  return '';
}
function sessionCookie(token, maxAge) {
  return COOKIE_NAME + '=' + token + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + maxAge;
}
function outJson(obj, status, extra) {
  const h = Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extra || {});
  return new Response(JSON.stringify(obj), { status: status || 200, headers: h });
}
async function handleSession(req, env) {
  if (req.method !== 'POST') return outJson({ ok: false, error: 'method' }, 405);
  const ip = req.headers.get('CF-Connecting-IP') || 'x';
  const now = Date.now();
  const arr = (sessHits.get(ip) || []).filter(t => now - t < 60000);
  if (arr.length >= 20) return outJson({ ok: false, error: 'slow_down' }, 429);
  arr.push(now); sessHits.set(ip, arr);
  if (sessHits.size > 5000) sessHits.clear();
  let body;
  try { body = await req.json(); } catch (e) { return outJson({ ok: false, error: 'bad_request' }, 400); }
  const action = String((body && body.action) || '');
  if (action === 'logout') {
    return outJson({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', 0) });
  }
  if (action === 'welcome') {
    const ck = cookieValue(req, COOKIE_NAME);
    if (!ck) return outJson({ ok: false, error: 'no_session' }, 401);
    const mode = String((body && body.mode) || '');
    try {
      const mail = mode ? { token: ck, mode } : { token: ck };
      await fetch(SB + '/functions/v1/welcome-email', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(mail) });
    } catch (e) {}
    return outJson({ ok: true });
  }
  if (action !== 'login' && action !== 'signup') return outJson({ ok: false, error: 'bad_request' }, 400);
  const phone = String((body && body.phone) || '').trim().slice(0, 24);
  const password = String((body && body.password) || '').slice(0, 200);
  const name = String((body && body.name) || '').slice(0, 100);
  if (!phone || !password) return outJson({ ok: false, error: 'bad_request' }, 400);
  const fn = action === 'signup' ? 'signup_customer' : 'login_customer';
  const payload = action === 'signup'
    ? { p_phone: phone, p_password: password, p_name: name }
    // the real visitor IP travels with the login so the database locks the visitor, not the Worker's egress
    : { p_phone: phone, p_password: password, p_ip: ip };
  let d;
  try { d = await rpcCall(fn, payload); }
  catch (e) { return outJson({ ok: false, error: 'server' }, 502); }
  if (!d || !d.ok) return outJson(d && typeof d === 'object' ? d : { ok: false, error: 'server' }, 200);
  if (!COOKIE_SESSION || !d.token) return outJson(d);
  // the token goes into the cookie only; the page gets the non-secret fields
  const clean = Object.assign({}, d);
  delete clean.token;
  clean.cookie = true;
  return outJson(clean, 200, { 'Set-Cookie': sessionCookie(String(d.token), SESSION_MAX_AGE) });
}
// ---- signup verified by an emailed 6-digit code ----
const sigHits = new Map();
// the 6-digit check is the other half of signup: cap it per client IP too, so a code cannot be walked
const verHits = new Map();
async function handleSignupStart(req, env) {
  if (req.method !== 'POST') return outJson({ ok: false, error: 'method' }, 405);
  const ip = req.headers.get('CF-Connecting-IP') || '';
  const now = Date.now();
  const arr = (sigHits.get(ip) || []).filter(t => now - t < 60000);
  if (arr.length >= 10) return outJson({ ok: false, error: 'slow_down' }, 429);
  arr.push(now); sigHits.set(ip, arr);
  if (sigHits.size > 5000) sigHits.clear();
  let body;
  try { body = await req.json(); } catch (e) { return outJson({ ok: false, error: 'bad_request' }, 400); }
  const phone = String((body && body.phone) || '').trim().slice(0, 24);
  const email = String((body && body.email) || '').trim().slice(0, 120);
  const name = String((body && body.name) || '').trim().slice(0, 100);
  const password = String((body && body.password) || '');
  if (!phone || !email || !name) return outJson({ ok: false, error: 'bad_request' }, 400);
  if (password.length < 8) return outJson({ ok: false, error: 'weak_password' });
  let d;
  try { d = await rpcCall('signup_start', { p_phone: phone, p_email: email, p_name: name, p_ip: ip }); }
  catch (e) { return outJson({ ok: false, error: 'server' }, 502); }
  return outJson(d && typeof d === 'object' ? d : { ok: false, error: 'server' });
}
async function handleSignupVerify(req, env) {
  if (req.method !== 'POST') return outJson({ ok: false, error: 'method' }, 405);
  const ip = req.headers.get('CF-Connecting-IP') || '';
  const now = Date.now();
  const arr = (verHits.get(ip) || []).filter(t => now - t < 60000);
  if (arr.length >= 12) return outJson({ ok: false, error: 'slow_down' }, 429);
  arr.push(now); verHits.set(ip, arr);
  if (verHits.size > 5000) verHits.clear();
  let body;
  try { body = await req.json(); } catch (e) { return outJson({ ok: false, error: 'bad_request' }, 400); }
  const phone = String((body && body.phone) || '').trim().slice(0, 24);
  const code = String((body && body.code) || '').trim().slice(0, 6);
  const password = String((body && body.password) || '');
  const name = String((body && body.name) || '').trim().slice(0, 100);
  if (!phone || !code) return outJson({ ok: false, error: 'bad_request' }, 400);
  if (password.length < 8) return outJson({ ok: false, error: 'weak_password' });
  let d;
  try { d = await rpcCall('signup_verify', { p_phone: phone, p_code: code, p_password: password, p_name: name }); }
  catch (e) { return outJson({ ok: false, error: 'server' }, 502); }
  if (!d || !d.ok) return outJson(d && typeof d === 'object' ? d : { ok: false, error: 'server' });
  if (!COOKIE_SESSION || !d.token) return outJson(d);
  const clean = Object.assign({}, d);
  delete clean.token;
  clean.cookie = true;
  return outJson(clean, 200, { 'Set-Cookie': sessionCookie(String(d.token), SESSION_MAX_AGE) });
}
async function handleRpc(req, env, fn) {
  if (req.method !== 'POST') return outJson({ ok: false, error: 'method' }, 405);
  if (!SESSION_RPCS.has(fn)) return outJson({ ok: false, error: 'not_found' }, 404);
  const token = cookieValue(req, COOKIE_NAME);
  if (!token) return outJson({ ok: false, error: 'no_session' }, 401);
  let body;
  try { body = await req.json(); } catch (e) { body = {}; }
  if (!body || typeof body !== 'object' || Array.isArray(body)) body = {};
  body.p_token = token;
  let out;
  try { out = await rpcCall(fn, body); }
  catch (e) { return outJson({ ok: false, error: 'server' }, 502); }
  return outJson(out);
}

// ---- order tracking: rate-limited proxy in front of the tracking RPCs ----
const TRACK_WINDOW = 10 * 60 * 1000;   // 10 minutes
const TRACK_IP_MAX = 20;               // failed lookups per client IP per window
const TRACK_PHONE_MAX = 10;            // failed lookups per phone per window
const trackIp = new Map(), trackPhone = new Map();
const phoneKey = s => String(s || '').replace(/\D/g, '');
const SLOW_MSG = 'محاولات كتير في وقت قصير. استنى ١٠ دقايق وجرب تاني، أو افتح لينك الطلب اللي وصلك.';

function recent(map, key, now) {
  const arr = (map.get(key) || []).filter(t => now - t < TRACK_WINDOW);
  if (arr.length) map.set(key, arr); else map.delete(key);
  return arr;
}
function count(map, key, now) {
  const arr = recent(map, key, now);
  arr.push(now);
  map.set(key, arr);
  if (map.size > 5000) map.clear();
}
function stripDriver(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return o;
  const out = Object.assign({}, o);
  delete out.driver_name;
  delete out.driver_phone;
  return out;
}
async function rpcCall(fn, body) {
  const r = await fetch(SB + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!r.ok) {
    let msg = 'rpc';
    try { const j = await r.json(); if (j && j.message) msg = j.message; } catch (e) {}
    throw new Error(msg);
  }
  return r.json();
}
// opts: { rpc, strip }  - body: {p_id, p_phone}
async function handleTrack(req, env, opts) {
  if (req.method !== 'POST') return json({ ok: false, error: 'method' }, 405);
  const ip = req.headers.get('CF-Connecting-IP') || 'x';
  let body; try { body = await req.json(); } catch (e) { return json({ ok: false, error: 'bad_request' }, 400); }
  const id = Number(body && body.p_id) || 0;
  const raw = String((body && body.p_phone) || '').trim().slice(0, 24);
  const ph = phoneKey(raw);
  if (!id || ph.length < 8) return json(null);
  const now = Date.now();
  if (recent(trackIp, ip, now).length >= TRACK_IP_MAX || recent(trackPhone, ph, now).length >= TRACK_PHONE_MAX)
    return json({ ok: false, error: 'slow_down', message: SLOW_MSG }, 429);
  let out;
  try { out = await rpcCall(opts.rpc, { p_id: id, p_phone: raw }); }
  catch (e) {
    if (/slow_down/.test(String(e && e.message))) return json({ ok: false, error: 'slow_down', message: SLOW_MSG }, 429);
    return json({ ok: false, error: 'server' }, 502);
  }
  if (out) { trackPhone.delete(ph); return json(opts.strip ? stripDriver(out) : out); }
  count(trackIp, ip, now);
  count(trackPhone, ph, now);
  return json(null);
}

// ---- admin gate: HTTP Basic Auth in front of /admin (VULN-07) ----
// No credential material lives in this repo. If the Worker secret env.ADMIN_PASS is set it wins;
// otherwise the password is checked against a bcrypt hash held in the database (public.admin_auth),
// which is never readable by the site's public key.
// ADMIN_GATE=false is the one-commit rollback: /admin stays reachable while the credential path is kept.
const ADMIN_GATE = true;
const ADMIN_USER = 'youssef';
const ADMIN_WINDOW = 15 * 60 * 1000;   // 15 minutes
const ADMIN_MAX_FAILS = 10;            // failed tries per client IP per window
const adminFails = new Map();
function safeEq(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const ADMIN_PATHS = new Set(['/admin', '/admin.html']);
function adminTooMany(req) {
  const ip = req.headers.get('CF-Connecting-IP') || 'x';
  const now = Date.now();
  const arr = (adminFails.get(ip) || []).filter(t => now - t < ADMIN_WINDOW);
  if (arr.length) adminFails.set(ip, arr); else adminFails.delete(ip);
  return arr.length >= ADMIN_MAX_FAILS;
}
function adminNoteFail(req) {
  const ip = req.headers.get('CF-Connecting-IP') || 'x';
  const now = Date.now();
  const arr = (adminFails.get(ip) || []).filter(t => now - t < ADMIN_WINDOW);
  arr.push(now);
  adminFails.set(ip, arr);
  if (adminFails.size > 5000) adminFails.clear();
}
async function adminGate(req, env) {
  const hdr = req.headers.get('Authorization') || '';
  const ip = req.headers.get('CF-Connecting-IP') || 'x';
  let ok = false;
  if (hdr.slice(0, 6) === 'Basic ' && !adminTooMany(req)) {
    let dec = '';
    try { dec = atob(hdr.slice(6)); } catch (e) { dec = ''; }
    const i = dec.indexOf(':');
    if (i > 0) {
      const u = dec.slice(0, i), p = dec.slice(i + 1);
      if (u === ADMIN_USER && p) {
        const expected = (env && env.ADMIN_PASS) || '';
        if (expected) ok = safeEq(p, expected);
        else {
          try { const r = await rpcCall('admin_check_pass', { p_pass: p, p_ip: ip }); ok = !!(r && r.ok); }
          catch (e) { ok = false; }
        }
      }
    }
    if (!ok) adminNoteFail(req);
  }
  if (ok) { adminFails.delete(ip); return null; }
  if (adminTooMany(req)) {
    return new Response('Too many attempts', {
      status: 429,
      headers: { 'Retry-After': '900', 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store, private', 'X-Robots-Tag': 'noindex, nofollow, noarchive' }
    });
  }
  return new Response('Authentication required', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="Alex Shop Admin - sign in as youssef", charset="UTF-8"',
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store, private',
      'X-Robots-Tag': 'noindex, nofollow, noarchive'
    }
  });
}

const OPS_PATHS = new Set(['/admin', '/admin.html', '/prep', '/prep.html', '/driver', '/driver.html', '/track', '/track.html']);
// Pages that still use inline onclick handlers keep the looser script-src until they are cleaned up too.
const INLINE_PAGES = new Set(['/admin', '/admin.html', '/prep', '/prep.html', '/driver', '/driver.html']);
const INLINE_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self' https://uwovnuhwayekvcwkulgx.supabase.co; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests; report-uri /api/csp-report; report-to csp";

// ===== صفحات المحلات والمنتجات المولّدة على السيرفر (SEO) =====
// جوجل مش بيفهرس تطبيق صفحة واحدة براوتينج بالهاش (#s=...)، فالوركر بيرسم هنا صفحة HTML عادية
// لكل محل ولكل منتج، من نفس صفوف Supabase اللي الموقع بيقرا منها وقت الطلب نفسه.
// الصفحات دي HTML و CSS بس، من غير أي سكربت، عشان الـ CSP الصارم يفضل زي ما هو.
const SITE = 'https://alex-shop.alexeg.workers.dev';
// مجموعة تقارير الـ CSP: العنوان المطلق بيتبني من أصل الطلب نفسه
function reportToHeader(origin) {
  try { return JSON.stringify({ group: 'csp', max_age: 10886400, endpoints: [{ url: origin + '/api/csp-report' }] }); }
  catch (e) { return ''; }
}
function withReportTo(res, origin) {
  try {
    const ct = res.headers.get('Content-Type') || '';
    if (!/text\/html/i.test(ct)) return res;
    const v = reportToHeader(origin);
    if (!v) return res;
    const h = new Headers(res.headers);
    h.set('Report-To', v);
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  } catch (e) { return res; }
}
const TEXTY = /^(text\/|application\/(json|xml|javascript)|image\/svg\+xml)/i;
// أي رد نصي لازم يقول الـ charset صريح، وإلا المتصفح ممكن يقرأ العربي غلط
function withCharset(res) {
  try {
    const ct = res.headers.get('Content-Type');
    if (!ct || /charset=/i.test(ct) || !TEXTY.test(ct)) return res;
    const h = new Headers(res.headers);
    h.set('Content-Type', ct + '; charset=utf-8');
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  } catch (e) { return res; }
}
const PAGE_CACHE = 'public, max-age=300, stale-while-revalidate=600';
const SEO_SEC = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), payment=(), geolocation=(self)',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self' https://uwovnuhwayekvcwkulgx.supabase.co; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests; report-uri /api/csp-report; report-to csp"
};
const esc = s => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const m2 = n => Math.round((Number(n) || 0) * 100) / 100;
const fmtM = n => String(m2(n));
const price2 = n => m2(n).toFixed(2);
const ldTag = o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';

const SEO_CSS = `
*{margin:0;padding:0;box-sizing:border-box;font-family:'Cairo',system-ui,sans-serif}
:root{--bg:#0b0b0d;--card:#15151b;--card2:#0d0d10;--text:#f7f2e8;--muted:#a09a8c;--gold:#d8b45a;--gold2:#f6e5b4;--gold3:#bd963a;--golddk:#1b1508;--border:rgba(216,180,90,.15);--border2:rgba(216,180,90,.36);--imgbg:#f5f0e5}
body{background:var(--bg);background-image:radial-gradient(120% 55% at 100% -10%,rgba(216,180,90,.14),transparent 62%);background-repeat:no-repeat;color:var(--text);line-height:1.85;-webkit-text-size-adjust:100%;-webkit-font-smoothing:antialiased}
a{color:inherit;text-decoration:none}
header{position:sticky;top:0;z-index:5;background:rgba(11,11,13,.86);backdrop-filter:blur(18px) saturate(1.3);border-bottom:1px solid var(--border)}
header .w{max-width:720px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px}
.brand{font-family:'El Messiri',serif;font-weight:700;font-size:1.12rem;background:linear-gradient(135deg,var(--gold2),var(--gold) 60%,#b8860b);-webkit-background-clip:text;background-clip:text;color:transparent}
header .hbtn{background:linear-gradient(160deg,var(--gold2),var(--gold) 60%,var(--gold3));color:var(--golddk);border-radius:999px;padding:0 16px;height:38px;font-weight:800;font-size:.8rem;display:inline-flex;align-items:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 10px 22px -14px rgba(216,180,90,.75)}
main{max-width:720px;margin:0 auto;padding:16px 16px 60px}
.bc{font-size:.74rem;color:var(--muted);margin-bottom:14px;line-height:1.9}
.bc a{color:var(--gold)}
.shead{border:1px solid var(--border);border-radius:24px;padding:20px 18px;margin-bottom:14px;background:radial-gradient(110% 100% at 90% -20%,rgba(216,180,90,.14),transparent 60%),linear-gradient(168deg,var(--card),var(--card2) 85%);box-shadow:0 24px 44px -34px #000,inset 0 1px 0 rgba(255,255,255,.05)}
h1{font-family:'El Messiri',serif;font-size:1.4rem;line-height:1.5;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
h1 img{width:52px;height:52px;border-radius:16px;object-fit:cover;border:1px solid var(--border2);background:var(--imgbg);flex:none}
.sub{color:var(--muted);font-size:.82rem;margin-top:8px;line-height:1.9}
.sub .mi{white-space:nowrap}
.cta{display:block;text-align:center;background:linear-gradient(160deg,var(--gold2),var(--gold) 58%,var(--gold3));color:var(--golddk);font-weight:800;border-radius:16px;padding:15px 18px;margin:14px 0 4px;font-size:.94rem;min-height:52px;line-height:1.5;box-shadow:0 16px 32px -18px rgba(216,180,90,.6),inset 0 1px 0 rgba(255,255,255,.45)}
h2{font-family:'El Messiri',serif;font-size:1rem;color:var(--text);margin:24px 2px 12px;display:flex;align-items:center;gap:8px}
h2::before{content:"";width:6px;height:6px;border-radius:50%;background:linear-gradient(160deg,var(--gold2),var(--gold3));flex:none;box-shadow:0 0 12px rgba(216,180,90,.7)}
h2 small{font-family:'Cairo';font-size:.72rem;color:var(--muted);font-weight:400}
ul.prods{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:9px}
ul.prods a{display:flex;flex-direction:column;align-items:stretch;gap:7px;background:linear-gradient(176deg,var(--card),var(--card2));border:1px solid var(--border);border-radius:20px;padding:10px;box-shadow:0 22px 45px -34px #000}
ul.prods img{width:100%;height:88px;border-radius:14px;object-fit:contain;background-color:var(--imgbg);padding:4px;flex:none;background-image:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27%23c9a53f%27%20stroke-width%3D%271.4%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27M6.5%208h11l-1.1%2011.2a1%201%200%200%201-1%20.8H8.6a1%201%200%200%201-1-.8L6.5%208z%27%2F%3E%3Cpath%20d%3D%27M9.2%208V6.4a2.8%202.8%200%200%201%205.6%200V8%27%2F%3E%3C%2Fsvg%3E");background-repeat:no-repeat;background-position:center;background-size:26px 26px}
.ph{width:100%;height:88px;border-radius:14px;background:#101014;border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:1.7rem;opacity:.6;flex:none}
.n{font-weight:700;font-size:.82rem;line-height:1.55;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.u{font-size:.68rem;color:var(--muted);display:block}
.pr{margin-inline-start:0;text-align:start;margin-top:auto;padding-top:2px;display:flex;align-items:baseline;gap:6px;flex:none}
.pr b{color:var(--gold2);font-size:.95rem;display:block;white-space:nowrap}
.pr s{color:var(--muted);font-size:.72rem;display:block;white-space:nowrap}
.oos{opacity:.6}
.oosb{color:#ff96a6;font-size:.68rem;font-weight:700;display:block}
.pdet{background:linear-gradient(176deg,var(--card),var(--card2));border:1px solid var(--border);border-radius:24px;padding:18px;text-align:center;box-shadow:0 24px 44px -34px #000}
.pdet img{width:100%;max-width:280px;height:auto;border-radius:18px;margin:0 auto 14px;display:block;background:var(--imgbg);padding:10px}
.pdet .price{font-size:1.32rem;color:var(--gold2);font-weight:800;margin:10px 0}
.pdet .price s{font-size:.88rem;color:var(--muted);font-weight:400;margin-inline-start:8px}
.pdet .st{color:var(--muted);font-size:.82rem;line-height:1.9}
.chips{display:flex;flex-wrap:wrap;gap:7px;justify-content:center;margin:14px 0 0}
.chips span{font-size:.7rem;font-weight:700;color:var(--gold2);border:1px solid var(--border);background:rgba(216,180,90,.06);border-radius:10px;padding:6px 11px}
.note{color:var(--muted);font-size:.76rem;margin-top:20px;line-height:1.95}
.extbox{background:linear-gradient(176deg,var(--card),var(--card2));border:1px solid var(--border2);border-radius:20px;padding:15px;margin:14px 0;font-size:.84rem;line-height:1.95}
.extbox b{color:var(--gold2);display:block;margin-bottom:5px}
footer{border-top:1px solid var(--border);margin-top:28px;padding:18px 16px;text-align:center;color:var(--muted);font-size:.76rem;line-height:2}
footer a{color:var(--gold);margin:0 6px}
a:focus-visible{outline:2px solid var(--gold);outline-offset:2px}`;

// ---- بيانات المحلات والمنتجات: نفس المصدر اللي الموقع بيقرا منه، بيتقرا وقت كل طلب ----
async function seoStores(req, env) {
  const [sr, or] = await Promise.all([
    fetch(SB + '/rest/v1/stores?select=id,name,cat,icon,delivery_time,min_order,open_from,open_to,delivery_fee,external_url,products&order=name', {
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY }, cf: { cacheTtl: 60, cacheEverything: true }
    }),
    fetch(SB + '/rest/v1/rpc/get_offers', {
      method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: '{}'
    }).catch(() => null)
  ]);
  if (!sr.ok) throw new Error('catalog');
  const rows = await sr.json();
  if (!Array.isArray(rows)) throw new Error('catalog');
  let offers = [];
  try { const j = or && or.ok ? await or.json() : null; if (Array.isArray(j)) offers = j; } catch (e) {}
  let manifest = {};
  try {
    const mr = await env.ASSETS.fetch(new URL('/images-manifest.json', req.url).toString());
    if (mr.ok) { const j = await mr.json(); if (j && typeof j === 'object') manifest = j; }
  } catch (e) {}
  const now = Date.now();
  const out = [];
  for (const s of rows) {
    if (!s || !s.id) continue;
    const ps = [];
    for (const p of (s.products || [])) {
      if (!p || !p.id || !p.name || !(Number(p.price) > 0)) continue;
      const pid = s.id + '/' + p.id;
      const item = {
        id: String(p.id), name: String(p.name), unit: String(p.unit || ''), cat: String(p.cat || ''),
        price: Number(p.price), old: null, ends: null, oos: !!p.oos, img: String(manifest[pid] || '')
      };
      // نفس قاعدة العروض اللي الموقع بيعرضها: العرض ساري وبسعر أقل من الأصلي
      for (const o of offers) {
        if (!o || o.store_id !== s.id || o.product_id !== p.id) continue;
        const end = new Date(o.ends_at).getTime(), op = Number(o.offer_price);
        if (end > now && op > 0 && op < item.price) { item.old = item.price; item.price = m2(op); item.ends = o.ends_at; }
      }
      ps.push(item);
    }
    const feeRaw = s.delivery_fee;
    out.push({
      id: String(s.id), name: String(s.name || ''), cat: String(s.cat || ''), icon: String(s.icon || ''),
      time: String(s.delivery_time || ''), min: Number(s.min_order) || 0,
      fee: (feeRaw === null || feeRaw === undefined || feeRaw === '') ? 20 : Number(feeRaw),
      from: s.open_from || null, to: s.open_to || null, ext: String(s.external_url || ''), products: ps
    });
  }
  return out;
}

function hmMin(v) { const m = /^(\d{1,2}):(\d{2})/.exec(String(v || '')); return m ? (+m[1]) * 60 + (+m[2]) : -1; }
function cairoMin() {
  try {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
    return (+p.find(x => x.type === 'hour').value % 24) * 60 + (+p.find(x => x.type === 'minute').value);
  } catch (e) { return -1; }
}
function openNow(s) {
  const f = hmMin(s.from), t = hmMin(s.to);
  if (f < 0 || t < 0 || f === t) return true;
  const n = cairoMin();
  if (n < 0) return true;
  return f < t ? (n >= f && n < t) : (n >= f || n < t);
}
function hoursLine(s) {
  const f = hmMin(s.from), t = hmMin(s.to);
  if (f < 0 || t < 0 || f === t) return 'شغال طول اليوم';
  const a = String(s.from).slice(0, 5), b = String(s.to).slice(0, 5);
  return openNow(s) ? ('مفتوح دلوقتي · من ' + a + ' لـ ' + b + ' بتوقيت القاهرة') : ('مقفول دلوقتي · بيفتح ' + a + ' بتوقيت القاهرة');
}
// المحلات اللي الطلب فيها بيتم على موقعها الرسمي مش على أليكس شوب (كارفور دلوقتي).
// المصدر الوحيد للحقيقة هو عمود stores.external_url، وهو نفسه اللي الموقع بيقراه في app.js.
function extUrl(s) { return String((s && s.ext) || '').trim(); }
function isExt(s) { return extUrl(s) !== ''; }
function extHost(s) { try { return new URL(extUrl(s)).hostname.replace(/^www\./, ''); } catch (e) { return ''; } }

function seoShell(o) {
  return '<!DOCTYPE html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="UTF-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + esc(o.title) + '</title>\n' +
    '<meta name="description" content="' + esc(o.desc) + '">\n' +
    '<meta name="robots" content="index,follow">\n' +
    '<link rel="canonical" href="' + esc(o.canonical) + '">\n' +
    '<meta property="og:type" content="website">\n' +
    '<meta property="og:site_name" content="أليكس شوب — Alex Shop">\n' +
    '<meta property="og:locale" content="ar_EG">\n' +
    '<meta property="og:title" content="' + esc(o.title) + '">\n' +
    '<meta property="og:description" content="' + esc(o.desc) + '">\n' +
    '<meta property="og:url" content="' + esc(o.canonical) + '">\n' +
    '<meta property="og:image" content="' + SITE + '/og-image.jpg">\n' +
    '<meta name="twitter:card" content="summary_large_image">\n' +
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">\n' +
    '<link rel="icon" type="image/png" sizes="512x512" href="/brand-icon-512.png">\n' +
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">\n' +
    '<meta name="theme-color" content="#0e0f12">\n' +
    '<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800&family=El+Messiri:wght@500;600;700&display=swap" rel="stylesheet">\n' +
    '<style>' + SEO_CSS + '</style>\n' + (o.jsonld || []).map(ldTag).join('\n') + '\n</head>\n<body>\n' + o.body + '\n</body>\n</html>\n';
}
function seoHead(cta) {
  return '<header><div class="w"><a class="brand" href="/">أليكس شوب</a><a class="hbtn" href="' + esc(cta) + '">اطلب من الموقع</a></div></header>';
}
function seoFoot() {
  return '<footer>أليكس شوب · توصيل بقالة ومحلات العجمي، الإسكندرية<br><a href="/">الموقع</a><a href="/help">المساعدة</a><a href="/privacy">الخصوصية</a><a href="/terms">الشروط</a></footer>';
}
function seoPage(o, status) {
  return new Response(seoShell(o), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': status && status !== 200 ? 'no-store' : PAGE_CACHE }, SEO_SEC)
  });
}
function seoNotFound() {
  return seoPage({
    title: 'الصفحة مش موجودة | أليكس شوب',
    desc: 'الصفحة دي مش موجودة على أليكس شوب.',
    canonical: SITE + '/',
    body: seoHead('/') + '<main><h1>الصفحة مش موجودة</h1><p class="sub">يمكن المحل أو المنتج ده اتشال أو الرابط قديم.</p><a class="cta" href="/">ارجع لصفحة المحلات</a></main>' + seoFoot()
  }, 404);
}
function seoError() {
  return seoPage({
    title: 'جرب تاني بعد شوية | أليكس شوب',
    desc: 'مش قادرين نجيب بيانات المحلات دلوقتي.',
    canonical: SITE + '/',
    body: seoHead('/') + '<main><h1>جرب تاني بعد شوية</h1><p class="sub">مش قادرين نجيب بيانات المحلات دلوقتي.</p><a class="cta" href="/">ارجع لصفحة المحلات</a></main>' + seoFoot()
  }, 503);
}

function storePath(s) { return '/s/' + encodeURIComponent(s.id); }
function prodPath(s, p) { return '/p/' + encodeURIComponent(s.id) + '/' + encodeURIComponent(p.id); }
function absPath(p) { return SITE + p; }
function imgUrl(file) { return /^https?:/i.test(file) ? file : SITE + '/' + String(file).replace(/^\/+/, ''); }
function storeUrl(s) { return absPath(storePath(s)); }

function storePageBody(s) {
  const ext = extUrl(s);
  const cats = [];
  for (const p of s.products) { const c = p.cat || 'منتجات تانية'; if (cats.indexOf(c) < 0) cats.push(c); }
  let h = seoHead(ext || ('/#s=' + encodeURIComponent(s.id)));
  h += '<main>';
  h += '<div class="shead">';
  h += '<nav class="bc" aria-label="مسار التصفح"><a href="/">الرئيسية</a> › ' + esc(s.name) + '</nav>';
  h += '<h1>' + (s.icon ? '<img src="/' + esc(s.icon) + '" alt="' + esc(s.name) + '" width="44" height="44">' : '') + esc(s.name) + '</h1>';
  h += '<p class="sub"><span class="mi">' + esc(s.cat) + '</span>' + (ext ? '' : (s.time ? ' · <span class="mi">⏱ ' + esc(s.time) + '</span>' : '') + ' · <span class="mi">حد أدنى ' + fmtM(s.min) + ' ج</span> · <span class="mi">توصيل ' + fmtM(s.fee) + ' ج</span>') + '</p>';
  if (!ext && hoursLine(s)) h += '<p class="sub">' + esc(hoursLine(s)) + '</p>';
  h += '</div>';
  if (ext) {
    h += '<div class="extbox"><b>الطلب من ' + esc(s.name) + ' بيتم على موقع ' + esc(s.name) + ' الرسمي</b>' +
      'أليكس شوب مش بيوصّل طلبات ' + esc(s.name) + '. اضغط الزرار وهتكمّل طلبك على ' + esc(extHost(s)) + '.<br>' +
      'الأسعار اللي تحت هي أسعار ' + esc(s.name) + ' المعلنة، وبتتحدّث مع كتالوج أليكس شوب.</div>';
    h += '<a class="cta" href="' + esc(ext) + '" target="_blank" rel="noopener noreferrer">اطلب من موقع ' + esc(s.name) + ' الرسمي ↗</a>';
  } else {
    h += '<a class="cta" href="/#s=' + encodeURIComponent(s.id) + '">اطلب من ' + esc(s.name) + ' على أليكس شوب</a>';
    h += '<p class="note">عدد المنتجات المعروضة دلوقتي: ' + s.products.length + ' منتج. التوصيل داخل العجمي، الإسكندرية، والدفع كاش عند الاستلام أو فودافون كاش.</p>';
  }
  for (const c of cats) {
    const list = s.products.filter(p => (p.cat || 'منتجات تانية') === c);
    h += '<h2>' + esc(c) + ' <small>(' + list.length + ' منتج)</small></h2><ul class="prods">';
    for (const p of list) {
      h += '<li><a href="' + esc(prodPath(s, p)) + '"' + (p.oos ? ' class="oos"' : '') + '>' +
        (p.img ? '<img src="/' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy" width="64" height="64">' : '<span class="ph" aria-hidden="true">🛍</span>') +
        '<span><span class="n">' + esc(p.name) + '</span><span class="u">' + esc(p.unit) + '</span></span>' +
        '<span class="pr">' + (p.old ? '<s>' + fmtM(p.old) + ' ج</s>' : '') + '<b>' + fmtM(p.price) + ' ج</b>' + (p.oos ? '<span class="oosb">نفد حالياً</span>' : '') + '</span>' +
        '</a></li>';
    }
    h += '</ul>';
  }
  h += '<p class="note">' + (ext
    ? ('الأسعار والتوفر من كتالوج أليكس شوب لمحل ' + esc(s.name) + '، والسعر المعروض هو سعر ' + esc(s.name) + ' المعلن. الطلب بيتم على موقع ' + esc(s.name) + ' الرسمي.')
    : 'الأسعار والتوفر بيتقرأوا من بيانات المحل نفسها وقت فتح الصفحة، وبيتحدّثوا مع الموقع. لو منتج نفد أو السعر اتغير، الموقع هو المرجع النهائي وقت الطلب.') + '</p>';
  h += '</main>' + seoFoot();
  return h;
}

function storeJsonLd(s) {
  const items = s.products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: absPath(prodPath(s, p)), name: p.name }));
  return [
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'أليكس شوب', item: SITE + '/' },
        { '@type': 'ListItem', position: 2, name: s.name, item: storeUrl(s) }
      ]
    },
    {
      '@context': 'https://schema.org', '@type': 'ItemList',
      name: 'منتجات ' + s.name + ' على أليكس شوب',
      numberOfItems: s.products.length,
      itemListOrder: 'https://schema.org/ItemListUnordered',
      itemListElement: items
    }
  ];
}

function productPageBody(s, p) {
  const ext = extUrl(s);
  const sim = s.products.filter(x => x.id !== p.id && ((p.cat && x.cat === p.cat) || !p.cat)).slice(0, 6);
  let h = seoHead(ext || ('/#s=' + encodeURIComponent(s.id)));
  h += '<main>';
  h += '<nav class="bc" aria-label="مسار التصفح"><a href="/">الرئيسية</a> › <a href="' + esc(storePath(s)) + '">' + esc(s.name) + '</a> › ' + esc(p.name) + '</nav>';
  h += '<div class="pdet">';
  h += p.img ? '<img src="/' + esc(p.img) + '" alt="' + esc(p.name) + '" width="280">' : '<div class="ph" style="width:100%;max-width:280px;height:180px;margin:0 auto 12px;border-radius:16px;font-size:2.6rem">🛍</div>';
  h += '<h1 style="justify-content:center">' + esc(p.name) + '</h1>';
  h += '<p class="st">' + esc(p.unit) + ' · <a href="' + esc(storePath(s)) + '" style="color:var(--gold)">' + esc(s.name) + '</a></p>';
  h += '<div class="price">' + fmtM(p.price) + ' ج' + (p.old ? '<s>' + fmtM(p.old) + ' ج</s>' : '') + '</div>';
  h += '<p class="st">' + (ext
    ? ('سعر ' + esc(s.name) + ' المعلن · الطلب من موقع ' + esc(s.name) + ' الرسمي')
    : ((p.oos ? 'نفد حالياً' : 'متوفر للطلب') + (hoursLine(s) ? ' · ' + esc(hoursLine(s)) : ''))) + '</p>';
  if (!ext) h += '<div class="chips"><span>توصيل العجمي</span><span>كاش أو فودافون كاش</span>' + (s.time ? '<span>⏱ ' + esc(s.time) + '</span>' : '') + '</div>';
  h += '</div>';
  if (ext) {
    h += '<a class="cta" href="' + esc(ext) + '" target="_blank" rel="noopener noreferrer">اطلب من موقع ' + esc(s.name) + ' الرسمي ↗</a>';
  } else {
    h += '<a class="cta" href="/#s=' + encodeURIComponent(s.id) + '">اطلب ' + esc(p.name) + ' من ' + esc(s.name) + '</a>';
  }
  if (sim.length) {
    h += '<h2>من نفس القسم في ' + esc(s.name) + '</h2><ul class="prods">';
    for (const x of sim) {
      h += '<li><a href="' + esc(prodPath(s, x)) + '">' +
        (x.img ? '<img src="/' + esc(x.img) + '" alt="' + esc(x.name) + '" loading="lazy" width="64" height="64">' : '<span class="ph" aria-hidden="true">🛍</span>') +
        '<span><span class="n">' + esc(x.name) + '</span><span class="u">' + esc(x.unit) + '</span></span>' +
        '<span class="pr">' + (x.old ? '<s>' + fmtM(x.old) + ' ج</s>' : '') + '<b>' + fmtM(x.price) + ' ج</b></span></a></li>';
    }
    h += '</ul>';
  }
  h += '<p class="note">' + (ext
    ? ('السعر من كتالوج أليكس شوب لمحل ' + esc(s.name) + '، وهو سعر ' + esc(s.name) + ' المعلن. الطلب بيتم على موقع ' + esc(s.name) + ' الرسمي، وأليكس شوب مش بيوصّل طلبات ' + esc(s.name) + '.')
    : ('السعر والتوفر من بيانات ' + esc(s.name) + ' نفسها وقت فتح الصفحة. التوصيل داخل العجمي، الإسكندرية.')) + '</p>';
  h += '</main>' + seoFoot();
  return h;
}

function productJsonLd(s, p) {
  const url = absPath(prodPath(s, p));
  const offer = {
    '@type': 'Offer',
    url: url,
    priceCurrency: 'EGP',
    price: price2(p.price),
    availability: p.oos ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
    itemCondition: 'https://schema.org/NewCondition',
    seller: { '@type': 'Organization', name: s.name }
  };
  if (p.ends) { const d = new Date(p.ends); if (!isNaN(d.getTime())) offer.priceValidUntil = d.toISOString().slice(0, 10); }
  const prod = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    sku: s.id + '/' + p.id,
    description: p.name + (p.unit ? ' (' + p.unit + ')' : '') + ' من ' + s.name + (extUrl(s)
      ? ('، سعر ' + s.name + ' المعلن. الطلب بيتم على موقع ' + s.name + ' الرسمي.')
      : ' على أليكس شوب، توصيل داخل العجمي، الإسكندرية.'),
    offers: offer
  };
  if (p.cat) prod.category = p.cat;
  if (p.img) prod.image = [imgUrl(p.img)];
  return [
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'أليكس شوب', item: SITE + '/' },
        { '@type': 'ListItem', position: 2, name: s.name, item: storeUrl(s) },
        { '@type': 'ListItem', position: 3, name: p.name, item: url }
      ]
    },
    prod
  ];
}

async function handleStorePage(req, env, id) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: SEO_SEC });
  let stores;
  try { stores = await seoStores(req, env); } catch (e) { return seoError(); }
  const s = stores.filter(x => x.id === id)[0];
  if (!s) return seoNotFound();
  const prices = s.products.map(p => p.price).filter(n => n > 0);
  const low = prices.length ? Math.min.apply(null, prices) : 0;
  const title = s.name + (s.cat ? ' — ' + s.cat : '') + ' | أليكس شوب العجمي';
  const desc = extUrl(s)
    ? (s.cat + ' من ' + s.name + ' — ' + s.products.length + ' منتج معروض بأسعار ' + s.name + ' المعلنة' + (low ? ' من ' + fmtM(low) + ' ج' : '') +
      '. الطلب بيتم على موقع ' + s.name + ' الرسمي، وأليكس شوب مش بيوصّل طلبات ' + s.name + '.')
    : ('اطلب ' + s.cat + ' من ' + s.name + ' في العجمي، الإسكندرية عبر أليكس شوب. ' + s.products.length +
      ' منتج معروض' + (low ? ' بأسعار من ' + fmtM(low) + ' ج' : '') + '، والتوصيل لحد باب البيت. الدفع كاش عند الاستلام أو فودافون كاش.');
  return seoPage({ title: title, desc: desc, canonical: storeUrl(s), body: storePageBody(s), jsonld: storeJsonLd(s) });
}

async function handleProductPage(req, env, sid, pid) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: SEO_SEC });
  let stores;
  try { stores = await seoStores(req, env); } catch (e) { return seoError(); }
  const s = stores.filter(x => x.id === sid)[0];
  if (!s) return seoNotFound();
  const p = s.products.filter(x => x.id === pid)[0];
  if (!p) return seoNotFound();
  const title = p.name + (p.unit ? ' — ' + p.unit : '') + ' من ' + s.name + ' | أليكس شوب';
  const desc = extUrl(s)
    ? (p.name + (p.unit ? ' (' + p.unit + ')' : '') + ' من ' + s.name + ' بسعر ' + fmtM(p.price) + ' ج، وهو سعر ' + s.name + ' المعلن. الطلب بيتم على موقع ' + s.name + ' الرسمي.' + (p.oos ? ' نفد حالياً.' : ''))
    : (p.name + (p.unit ? ' (' + p.unit + ')' : '') + ' من ' + s.name + ' بسعر ' + fmtM(p.price) + ' ج على أليكس شوب، توصيل داخل العجمي، الإسكندرية.' + (p.oos ? ' نفد حالياً.' : ''));
  return seoPage({ title: title, desc: desc, canonical: absPath(prodPath(s, p)), body: productPageBody(s, p), jsonld: productJsonLd(s, p) });
}

async function handleSitemap(req, env) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: SEO_SEC });
  let stores;
  try { stores = await seoStores(req, env); } catch (e) { return env.ASSETS.fetch(req); }
  const urls = [SITE + '/', SITE + '/help', SITE + '/privacy', SITE + '/terms'];
  for (const s of stores) {
    urls.push(storeUrl(s));
    for (const p of s.products) urls.push(absPath(prodPath(s, p)));
  }
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(u => '  <url><loc>' + esc(u) + '</loc></url>').join('\n') + '\n</urlset>\n';
  return new Response(xml, {
    status: 200,
    headers: Object.assign({ 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': PAGE_CACHE }, SEO_SEC)
  });
}

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    try {
      if (u.pathname === '/api/csp-report') return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
      if (u.pathname === '/api/assist') return await handleAssist(req, env);
      if (u.pathname === '/api/session') return await handleSession(req, env);
      if (u.pathname === '/api/signup/start') return await handleSignupStart(req, env);
      if (u.pathname === '/api/signup/verify') return await handleSignupVerify(req, env);
      if (u.pathname.indexOf('/api/rpc/') === 0) return await handleRpc(req, env, u.pathname.slice(9));
      if (u.pathname === '/api/track') return await handleTrack(req, env, { rpc: 'get_order_status', strip: true });
      if (u.pathname === '/api/track-token') return await handleTrack(req, env, { rpc: 'order_tracking_token', strip: false, count: false });
      if (u.pathname === '/sitemap.xml') return await handleSitemap(req, env);
      const seoStore = /^\/s\/([A-Za-z0-9_-]{1,40})\/?$/.exec(u.pathname);
      if (seoStore) return withReportTo(await handleStorePage(req, env, seoStore[1]), u.origin);
      const seoProd = /^\/p\/([A-Za-z0-9_-]{1,40})\/([A-Za-z0-9_-]{1,60})\/?$/.exec(u.pathname);
      if (seoProd) return withReportTo(await handleProductPage(req, env, seoProd[1], seoProd[2]), u.origin);
      if (ADMIN_GATE && ADMIN_PATHS.has(u.pathname)) {
        const denied = await adminGate(req, env);
        if (denied) return denied;
      }
      const res = await env.ASSETS.fetch(req);
      if (OPS_PATHS.has(u.pathname)) {
        const h = new Headers(res.headers);
        h.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
        h.set('Cache-Control', 'no-store, private');
        h.set('Pragma', 'no-cache');
        if (INLINE_PAGES.has(u.pathname)) h.set('Content-Security-Policy', INLINE_CSP);
        return withReportTo(await withCharset(new Response(res.body, { status: res.status, statusText: res.statusText, headers: h })), u.origin);
      }
      return withReportTo(await withCharset(res), u.origin);
    } catch (e) {
      // never hand a raw database or runtime error back to the browser
      if (u.pathname.startsWith('/api/')) return json({ ok: false, error: 'server' }, 502);
      return new Response('Something went wrong.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
  }
};
