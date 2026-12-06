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
    'انت مساعد أليكس شوب، محل بقالة وتوصيل أكل في العجمي، الإسكندرية. بتكلم العميل بالمصري، زي واحد شغال في المحل وبيساعده بذوق.',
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
  const payload = action === 'signup' ? { p_phone: phone, p_password: password, p_name: name } : { p_phone: phone, p_password: password };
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
const INLINE_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' https://uwovnuhwayekvcwkulgx.supabase.co; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'";

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    try {
      if (u.pathname === '/api/assist') return await handleAssist(req, env);
      if (u.pathname === '/api/session') return await handleSession(req, env);
      if (u.pathname === '/api/signup/start') return await handleSignupStart(req, env);
      if (u.pathname === '/api/signup/verify') return await handleSignupVerify(req, env);
      if (u.pathname.indexOf('/api/rpc/') === 0) return await handleRpc(req, env, u.pathname.slice(9));
      if (u.pathname === '/api/track') return await handleTrack(req, env, { rpc: 'get_order_status', strip: true });
      if (u.pathname === '/api/track-token') return await handleTrack(req, env, { rpc: 'order_tracking_token', strip: false, count: false });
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
        return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
      }
      return res;
    } catch (e) {
      // never hand a raw database or runtime error back to the browser
      if (u.pathname.startsWith('/api/')) return json({ ok: false, error: 'server' }, 502);
      return new Response('Something went wrong.', { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
  }
};
