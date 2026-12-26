// Alex Shop Worker: /api/assist (AI helper) and /api/track (rate-limited order tracking by order number + phone); everything else is static assets.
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
// إنستاباي بيظهر للعميل بس لما INSTAPAY_HANDLE يتملى في app.js وSQL يتركب.
// خلي القيمة دي مطابقة: false = المساعد مايقولش إنه متاح.
const INSTAPAY_ENABLED = true;
const PAY_METHODS = ['كاش عند الاستلام', 'فودافون كاش'].concat(INSTAPAY_ENABLED ? ['إنستاباي'] : []);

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
    'الدفع: ' + PAY_METHODS.join(' أو ') + '. مفيش دفع بالكارت أونلاين.',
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
const SESSION_MAX_AGE = 60 * 60 * 24 * 14; // 14 يوم، وبيتجدد مع الاستخدام في handleRpc
// صفحات التحضير والمندوب: بوابة على السيرفر، الكوكي بيتعمل بعد التحقق من الجلسة في قاعدة البيانات.
const OPS_COOKIE = 'as_ops';
const OPS_MAX_AGE = 60 * 60 * 12;          // 12 ساعة، وبعدها لازم يفتح اللينك أو يسجل دخول تاني
const OPS_GATED = new Set(['/prep', '/prep.html', '/driver', '/driver.html']);
// only these may be called through the cookie proxy; anything else is refused
const RATING_RPCS = new Set(['get_order_rating', 'submit_order_rating',
  'get_reward_state', 'scratch_reward_card', 'claim_challenge_reward', 'claim_gift_coupon']);
const SESSION_RPCS = new Set([
  'get_session', 'my_order_actions', 'customer_answer', 'my_referral', 'my_welcome_code',
  'update_my_name', 'change_my_password', 'logout_other_devices', 'place_order',
  'set_order_slot', 'set_my_email', 'apply_referral', 'submit_support_message',
  'submit_product_suggestion', 'request_data_deletion', 'get_my_orders',
  'get_order_rating', 'submit_order_rating',
  'get_reward_state', 'scratch_reward_card', 'claim_challenge_reward', 'claim_gift_coupon',
  'record_cart', 'check_discount_v2', 'customer_answer_none', 'claim_scratch_card'
]);
const sessHits = new Map();
// قفل مؤقت بعد محاولات دخول فاشلة: لكل IP+رقم، ولكل IP لوحده.
// الدخول الصح بيمسح عدّاد الرقم، فالعميل الطبيعي مش بيتأثر.
const loginFails = new Map();
const LOGIN_FAIL_MAX = 5;          // محاولات فاشلة لكل IP+رقم
const LOGIN_FAIL_IP_MAX = 20;      // محاولات فاشلة لكل IP على أي أرقام
const LOGIN_FAIL_WINDOW = 10 * 60 * 1000;
const LOGIN_LOCK_MS = 15 * 60 * 1000;
function loginLockLeft(ip, phone, now) {
  const keys = [ip + '|' + phone, ip + '|*'];
  const maxes = [LOGIN_FAIL_MAX, LOGIN_FAIL_IP_MAX];
  for (let i = 0; i < keys.length; i++) {
    const arr = (loginFails.get(keys[i]) || []).filter(t => now - t < LOGIN_FAIL_WINDOW);
    loginFails.set(keys[i], arr);
    if (arr.length >= maxes[i]) {
      const left = LOGIN_LOCK_MS - (now - arr[arr.length - 1]);
      if (left > 0) return Math.ceil(left / 1000);
    }
  }
  return 0;
}
function loginFail(ip, phone, now) {
  for (const k of [ip + '|' + phone, ip + '|*']) {
    const arr = (loginFails.get(k) || []).filter(t => now - t < LOGIN_FAIL_WINDOW);
    arr.push(now); loginFails.set(k, arr);
  }
  if (loginFails.size > 5000) loginFails.clear();
}
function loginOk(ip, phone) { loginFails.delete(ip + '|' + phone); }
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
// ===== بوابة صفحات التحضير والمندوب =====
// الكوكي موقّع بـ HMAC بمفتاح في أسرار الووركر. القيمة نفسها بتحمل الدور والتوكن،
// وكل استخدام بيتحقق من التوكن في قاعدة البيانات كمان، فإلغاء الجلسة بيبطّل الكوكي فوراً.
function b64url(str) {
  let out = '';
  try { out = btoa(unescape(encodeURIComponent(str))); } catch (e) { out = btoa(str); }
  return out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function opsSig(secret, payload) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  let bin = '';
  const bytes = new Uint8Array(sig);
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function opsMint(env, role, token) {
  const exp = Math.floor(Date.now() / 1000) + OPS_MAX_AGE;
  const payload = role + '.' + b64url(token) + '.' + exp;
  const sig = await opsSig(env.OPS_COOKIE_KEY, payload);
  return payload + '.' + sig;
}
async function opsRead(req, env, role) {
  if (!env || !env.OPS_COOKIE_KEY) return null;
  const raw = cookieValue(req, OPS_COOKIE);
  if (!raw) return null;
  const parts = raw.split('.');
  if (parts.length !== 4) return null;
  if (parts[0] !== role) return null;
  if (!(Number(parts[2]) * 1000 > Date.now())) return null;
  const want = await opsSig(env.OPS_COOKIE_KEY, parts[0] + '.' + parts[1] + '.' + parts[2]);
  if (!safeEq(parts[3], want)) return null;
  let token = '';
  try { token = decodeURIComponent(escape(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))); } catch (e) { token = ''; }
  if (!token) return null;
  let who = null;
  try { who = await rpcCall('ops_who', { p_kind: role, p_token: token }); } catch (e) { who = null; }
  if (!who || !who.ok) return null;
  who.token = token;
  return who;
}
function opsCookieHeader(value, maxAge) {
  return OPS_COOKIE + '=' + value + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + maxAge;
}
function opsPage(title, body) {
  return new Response('<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">' +
    '<title>' + title + '</title><style>' +
    'body{margin:0;background:#0f1115;color:#e8e8ee;font-family:Cairo,Tahoma,Arial,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh}' +
    '.b{background:#171a21;border:1px solid #2b3040;border-radius:18px;padding:26px 22px;max-width:360px;width:100%;margin:16px}' +
    'h1{font-size:1.1rem;margin:0 0 6px}p{color:#a9aec0;font-size:.92rem;line-height:1.8;margin:0 0 16px}' +
    'input{width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid #2b3040;background:#0f1115;color:#fff;font-size:1rem;margin-bottom:10px}' +
    'button{width:100%;padding:13px;border:0;border-radius:12px;background:#d4af37;color:#1b1503;font-weight:800;font-size:1rem}' +
    '.e{color:#ff8a8a;font-size:.9rem;min-height:20px;margin:8px 0 0}' +
    '</style></head><body><div class="b">' + body + '</div></body></html>',
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store, private', 'X-Robots-Tag': 'noindex, nofollow, noarchive' } });
}
function opsLoginPage() {
  return opsPage('دخول التحضير', '<h1>دخول فريق التحضير</h1><p>سجّل دخولك بنفس رقم الموبايل وكلمة السر بتاعتك.</p>' +
    '<input id="ph" inputmode="numeric" placeholder="رقم الموبايل" dir="ltr"><input id="pw" type="password" placeholder="كلمة السر">' +
    '<button id="go">دخول</button><div class="e" id="err"></div>' +
    '<script>var b=document.getElementById("go");b.onclick=async function(){var e=document.getElementById("err");e.textContent="";' +
    'b.disabled=true;b.textContent="جاري الدخول...";' +
    'try{var r=await fetch("/api/staff/login",{method:"POST",headers:{"Content-Type":"application/json"},' +
    'body:JSON.stringify({phone:document.getElementById("ph").value.trim(),password:document.getElementById("pw").value})});' +
    'var d=await r.json();if(d&&d.ok){location.replace("/prep");return}' +
    'e.textContent=(d&&d.error==="too_many_attempts")?"محاولات كتير — استنى شوية":"الرقم أو كلمة السر غلط"}catch(x){e.textContent="حصلت مشكلة — جرّب تاني"}' +
    'b.disabled=false;b.textContent="دخول"};document.getElementById("pw").addEventListener("keydown",function(k){if(k.key==="Enter")b.click()});</script>');
}
function opsDeniedPage() {
  return opsPage('رابط المندوب', '<h1>افتح اللينك بتاعك</h1><p>صفحة المندوب بتتفتح من اللينك الشخصي اللي وصلك. لو اللينك ضاع، كلّم المتجر يجيبلك واحد جديد.</p>');
}
const staffHits = new Map();
async function handleStaffLogin(req, env) {
  if (req.method !== 'POST') return outJson({ ok: false, error: 'method' }, 405);
  const sip = req.headers.get('CF-Connecting-IP') || 'x';
  const snow = Date.now();
  const sarr = (staffHits.get(sip) || []).filter(t => snow - t < 60000);
  if (sarr.length >= 10) return outJson({ ok: false, error: 'slow_down' }, 429);
  sarr.push(snow); staffHits.set(sip, sarr);
  if (staffHits.size > 5000) staffHits.clear();
  let body;
  try { body = await req.json(); } catch (e) { return outJson({ ok: false, error: 'bad_request' }, 400); }
  const phone = String((body && body.phone) || '').trim().slice(0, 20);
  const password = String((body && body.password) || '').slice(0, 200);
  if (!/^01[0-9]{9}$/.test(phone) || !password) return outJson({ ok: false, error: 'wrong_credentials' });
  if (loginLockLeft(sip, 'staff:' + phone, Date.now()) > 0) return outJson({ ok: false, error: 'too_many_attempts' }, 429);
  let d = null;
  try { d = await rpcCall('staff_login', { p_phone: phone, p_password: password, p_ip: req.headers.get('CF-Connecting-IP') || '' }); }
  catch (e) { return outJson({ ok: false, error: 'server' }, 502); }
  if (!d || !d.ok || !d.token) {
    if (loginLockLeft(sip, 'staff:' + phone, Date.now()) > 0) return outJson({ ok: false, error: 'too_many_attempts' }, 429);
    loginFail(sip, 'staff:' + phone, Date.now());
    return outJson({ ok: false, error: (d && d.error) || 'wrong_credentials' });
  }
  loginOk(sip, 'staff:' + phone);
  const cookie = opsCookieHeader(await opsMint(env, 'staff', d.token), OPS_MAX_AGE);
  return outJson({ ok: true, name: d.name || '', store_id: d.store_id || '' }, 200, { 'Set-Cookie': cookie });
}
async function handleStaffWho(req, env) {
  const who = await opsRead(req, env, 'staff');
  if (!who) return outJson({ ok: false }, 401);
  return outJson({ ok: true, token: who.token, name: who.name || '', store_id: who.store_id || '', store_name: who.store_name || '' });
}
async function handleDriverWho(req, env) {
  const who = await opsRead(req, env, 'driver');
  if (!who) return outJson({ ok: false }, 401);
  return outJson({ ok: true, token: who.token, name: who.name || '' });
}
function outJson(obj, status, extra) {
  const h = Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extra || {});
  return new Response(JSON.stringify(obj), { status: status || 200, headers: h });
}
// ---- تنبيه محاولات الدخول الفاشلة: تسجيل المحاولة من غير ما نأثر على الدخول ----
// النداء fire-and-forget عبر waitUntil، وأي فشل (الدالة مش موجودة لسه، شبكة)
// بيعدي بصمت ومبيكسرش تسجيل الدخول أبداً.
function logLoginAttempt(ctx, phone, success) {
  try {
    const p = rpcCall('log_login_attempt', { p_phone: phone, p_success: !!success }).catch(() => {});
    if (ctx && ctx.waitUntil) ctx.waitUntil(p);
  } catch (e) {}
}
async function handleSession(req, env, ctx) {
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
    // إلغاء الجلسة من قاعدة البيانات لو الدالة موجودة، ومسح الكوكي دايماً مهما حصل
    const ck = cookieValue(req, COOKIE_NAME);
    if (ck) { try { await rpcCall('revoke_session', { p_token: ck }); } catch (e) {} }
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
  // creating an account has exactly one door now: /api/signup/verify with the emailed code.
  // the old unverified signup that lived here is gone on purpose; signup_customer is being revoked too.
  if (action !== 'login') return outJson({ ok: false, error: 'bad_request' }, 400);
  const phone = String((body && body.phone) || '').trim().slice(0, 24);
  const password = String((body && body.password) || '').slice(0, 200);
  if (!phone || !password) return outJson({ ok: false, error: 'bad_request' }, 400);
  const lockLeft = loginLockLeft(ip, phone, Date.now());
  if (lockLeft > 0) return outJson({ ok: false, error: 'too_many_attempts', retry_after: lockLeft }, 429);
  const fn = 'login_customer';
  // the real visitor IP travels with the login so the database locks the visitor, not the Worker's egress
  const payload = { p_phone: phone, p_password: password, p_ip: ip };
  let d;
  try { d = await rpcCall(fn, payload); }
  catch (e) { return outJson({ ok: false, error: 'server' }, 502); }
  logLoginAttempt(ctx, phone, !!(d && d.ok));
  if (!d || !d.ok) {
    // بس فشل بيانات الدخول بيتحسب؛ أخطاء السيرفر مش ذنب العميل
    if (d && (d.error === 'wrong_credentials' || d.error === 'too_many_attempts')) loginFail(ip, phone, Date.now());
    return outJson(d && typeof d === 'object' ? d : { ok: false, error: 'server' }, 200);
  }
  loginOk(ip, phone);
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
  // التقييم بيتحقق من الجلسة باسم p_session، فبنحط التوكن مكانه بدل p_token
  const token = cookieValue(req, COOKIE_NAME);
  if (!token) return outJson({ ok: false, error: 'no_session' }, 401);
  let body;
  try { body = await req.json(); } catch (e) { body = {}; }
  if (!body || typeof body !== 'object' || Array.isArray(body)) body = {};
  body.p_token = token;
  if (RATING_RPCS.has(fn)) { body.p_session = token; delete body.p_token; }
  let out;
  try { out = await rpcCall(fn, body); }
  catch (e) { return outJson({ ok: false, error: 'server' }, 502); }
  // تجديد مدة الكوكي مع الاستخدام الناجح (sliding expiration)
  return outJson(out, 200, { 'Set-Cookie': sessionCookie(token, SESSION_MAX_AGE) });
}

// ---- order tracking: rate-limited proxy in front of the tracking RPCs ----
const TRACK_WINDOW = 10 * 60 * 1000;   // 10 minutes
const TRACK_IP_MAX = 20;               // failed lookups per client IP per window
const TRACK_PHONE_MAX = 10;            // failed lookups per phone per window
const trackIp = new Map(), trackPhone = new Map();
const phoneKey = s => String(s || '').replace(/\D/g, '');
const SLOW_MSG = 'محاولات كتير في وقت قصير. استنى ١٠ دقايق وجرب تاني، أو افتح لينك الطلب اللي وصلك.';
const LOGIN_MSG = 'سجل دخولك الأول عشان تشوف حالة طلبك — بنعرض الطلب لصاحبه بس.';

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
  if (!id) return json(null);
  const bodyTok = String((body && body.p_token) || '').trim();
  const token = cookieValue(req, COOKIE_NAME) || (bodyTok && bodyTok !== 'cookie' ? bodyTok.slice(0, 200) : '');
  if (!token) {
    // عميل قديم لسه بيبعت موبايل: نفس الرد الفاضي اللي كان بياخده زمان، مش خطأ
    if (!bodyTok && String((body && body.p_phone) || '').trim()) return json(null);
    return json({ ok: false, error: 'login_required', message: LOGIN_MSG }, 401);
  }
  const now = Date.now();
  if (recent(trackIp, ip, now).length >= TRACK_IP_MAX)
    return json({ ok: false, error: 'slow_down', message: SLOW_MSG }, 429);
  let out;
  try { out = await rpcCall(opts.rpc, { p_id: id, p_token: token }); }
  catch (e) {
    if (/slow_down/.test(String(e && e.message))) return json({ ok: false, error: 'slow_down', message: SLOW_MSG }, 429);
    return json({ ok: false, error: 'server' }, 502);
  }
  // اللي راجع من get_order_status بقى بيتأكد إنه صاحب الطلب (جلسة) وبيرجّع بياناته هو بس،
  // فمفيش سبب نشيل منه اسم المندوب ورقمه: ده اللي العميل محتاجه عشان يتابع.
  if (out) return json(out);
  count(trackIp, ip, now);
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
const ADMIN_PATHS = new Set(['/admin-old', '/admin-old.html']);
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

const OPS_PATHS = new Set(['/admin', '/admin.html', '/dashboard', '/dashboard.html', '/admin-old', '/admin-old.html', '/prep', '/prep.html', '/driver', '/driver.html', '/track', '/track.html', '/reset', '/reset.html']);
// Pages that still use inline onclick handlers keep the looser script-src until they are cleaned up too.
const INLINE_PAGES = new Set(['/admin', '/admin.html', '/admin-old', '/admin-old.html', '/prep', '/prep.html', '/driver', '/driver.html']);
const INLINE_CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' https://fonts.googleapis.com; style-src-attr 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self' https://uwovnuhwayekvcwkulgx.supabase.co; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests; report-uri /api/csp-report; report-to csp";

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
const PAGE_CACHE = 'public, max-age=60, stale-while-revalidate=300';
const SEO_SEC = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), payment=(), geolocation=(self)',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' https://www.googletagmanager.com https://connect.facebook.net https://static.cloudflareinsights.com; style-src 'self' https://fonts.googleapis.com; style-src-attr 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https://www.facebook.com https://www.google-analytics.com; connect-src 'self' https://uwovnuhwayekvcwkulgx.supabase.co https://www.google-analytics.com https://analytics.google.com https://www.facebook.com https://cloudflareinsights.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; upgrade-insecure-requests; report-uri /api/csp-report; report-to csp"
};
const esc = s => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const m2 = n => Math.round((Number(n) || 0) * 100) / 100;
const fmtM = n => String(m2(n));
// نهاية العرض بصيغة عربية بتوقيت القاهرة، عشان أي سعر مخفّض يتقال جنبه إنه عرض من أليكس شوب
function offerEndAr(iso) {
  try {
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' }).format(new Date(iso));
  } catch (e) { return ''; }
}
function offerLine(p) {
  if (!p || !p.old || !p.ends) return '';
  const d = offerEndAr(p.ends);
  return 'عرض أليكس شوب: ' + fmtM(p.price) + ' ج بدل ' + fmtM(p.old) + ' ج' + (d ? ' لحد ' + d : '');
}
function storeOfferEnd(s) {
  let end = '';
  for (const p of s.products) { if (p && p.ends && (!end || p.ends < end)) end = p.ends; }
  return end;
}
const price2 = n => m2(n).toFixed(2);
const ldTag = o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';


// ---- بيانات المحلات والمنتجات: نفس المصدر اللي الموقع بيقرا منه، بيتقرا وقت كل طلب ----
// ---- render cache: takes the per-request cost off the server-rendered pages ----
// Prices, stock and the cart that a customer acts on come from the browser's own live reads of
// Supabase, never from here. These rendered pages serve crawlers and no-JS visitors, so the worst
// case for a price or stock change to show up on one is PAGE_TTL + CATALOG_TTL seconds.
const PAGE_TTL = 60;      // seconds a rendered page is reused
const CATALOG_TTL = 15;   // seconds the catalog JSON is reused inside a rendered page
const OFFERS_TTL = 30;    // seconds the offers RPC is reused
async function renderCached(req, build) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return build();
  const u = new URL(req.url);
  const key = new Request(u.origin + u.pathname, { method: 'GET' });
  try { const hit = await caches.default.match(key); if (hit) return hit; } catch (e) {}
  const res = await build();
  try {
    const ct = (res && res.headers.get('Content-Type')) || '';
    if (res && res.status === 200 && /text\/html/i.test(ct)) {
      const h = new Headers(res.headers);
      h.set('Cache-Control', 'public, max-age=' + PAGE_TTL + ', stale-while-revalidate=300');
      h.delete('Set-Cookie');
      const body = await res.clone().text();
      await caches.default.put(key, new Response(body, { status: 200, headers: h }));
      return new Response(body, { status: 200, headers: h });
    }
  } catch (e) {}
  return res;
}
async function seoStores(req, env) {
  const [sr, or] = await Promise.all([
    fetch(SB + '/rest/v1/stores?select=id,name,cat,icon,delivery_time,min_order,open_from,open_to,delivery_fee,external_url,products&order=name', {
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY }, cf: { cacheTtl: CATALOG_TTL, cacheEverything: true }
    }),
    fetch(SB + '/rest/v1/rpc/get_offers', {
      method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: '{}',
      cf: { cacheTtl: OFFERS_TTL, cacheEverything: true }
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
    '<link rel="stylesheet" href="/seo.css">\n' + (o.jsonld || []).map(ldTag).join('\n') + '\n</head>\n<body>\n' + o.body + '\n</body>\n</html>\n';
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
      (storeOfferEnd(s)
        ? ('في عروض من أليكس شوب على منتجات من المحل ده لحد ' + esc(offerEndAr(storeOfferEnd(s))) + '، والسعر المشطوب هو سعر الكتالوج.')
        : ('الأسعار اللي تحت هي أسعار ' + esc(s.name) + ' المعلنة، وبتتحدّث مع كتالوج أليكس شوب.')) + '</div>';
    h += '<a class="cta" href="' + esc(ext) + '" target="_blank" rel="noopener noreferrer">اطلب من موقع ' + esc(s.name) + ' الرسمي ↗</a>';
  } else {
    h += '<a class="cta" href="/#s=' + encodeURIComponent(s.id) + '">اطلب من ' + esc(s.name) + ' على أليكس شوب</a>';
    h += '<p class="note">عدد المنتجات المعروضة دلوقتي: ' + s.products.length + ' منتج. التوصيل داخل العجمي، الإسكندرية، والدفع كاش عند الاستلام أو فودافون كاش أو إنستاباي.</p>';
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
    ? (storeOfferEnd(s)
      ? ('في عروض من أليكس شوب على منتجات من المحل ده لحد ' + esc(offerEndAr(storeOfferEnd(s))) + '، والسعر المشطوب هو سعر الكتالوج، مش سعر معلن من ' + esc(s.name) + '. الطلب بيتم على موقع ' + esc(s.name) + ' الرسمي.')
      : ('الأسعار والتوفر من كتالوج أليكس شوب لمحل ' + esc(s.name) + '، والسعر المعروض هو سعر ' + esc(s.name) + ' المعلن. الطلب بيتم على موقع ' + esc(s.name) + ' الرسمي.'))
    : (storeOfferEnd(s)
      ? ('في عروض من أليكس شوب على منتجات من المحل ده لحد ' + esc(offerEndAr(storeOfferEnd(s))) + '، والسعر المشطوب هو السعر اللي كان قبل العرض. باقي الأسعار والتوفر بيتقرأوا من بيانات المحل نفسها وقت فتح الصفحة.')
      : 'الأسعار والتوفر بيتقرأوا من بيانات المحل نفسها وقت فتح الصفحة، وبيتحدّثوا مع الموقع. لو منتج نفد أو السعر اتغير، الموقع هو المرجع النهائي وقت الطلب.')) + '</p>';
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
  let h = seoHead(ext || ('/#s=' + encodeURIComponent(s.id) + '&p=' + encodeURIComponent(p.id)));
  h += '<main>';
  h += '<nav class="bc" aria-label="مسار التصفح"><a href="/">الرئيسية</a> › <a href="' + esc(storePath(s)) + '">' + esc(s.name) + '</a> › ' + esc(p.name) + '</nav>';
  h += '<div class="pdet">';
  h += p.img ? '<img src="/' + esc(p.img) + '" alt="' + esc(p.name) + '" width="280">' : '<div class="ph" style="width:100%;max-width:280px;height:180px;margin:0 auto 12px;border-radius:16px;font-size:2.6rem">🛍</div>';
  h += '<h1 style="justify-content:center">' + esc(p.name) + '</h1>';
  h += '<p class="st">' + esc(p.unit) + ' · <a href="' + esc(storePath(s)) + '" style="color:var(--gold)">' + esc(s.name) + '</a></p>';
  h += '<div class="price">' + fmtM(p.price) + ' ج' + (p.old ? '<s>' + fmtM(p.old) + ' ج</s>' : '') + '</div>';
  h += '<p class="st">' + (ext
    ? (p.ends ? (esc(offerLine(p)) + ' · الطلب من موقع ' + esc(s.name) + ' الرسمي') : ('سعر ' + esc(s.name) + ' المعلن · الطلب من موقع ' + esc(s.name) + ' الرسمي'))
    : ((p.oos ? 'نفد حالياً' : 'متوفر للطلب') + (p.ends ? ' · ' + esc(offerLine(p)) : '') + (hoursLine(s) ? ' · ' + esc(hoursLine(s)) : ''))) + '</p>';
  if (!ext) h += '<div class="chips"><span>توصيل العجمي</span><span>' + PAY_METHODS.join(' أو ') + '</span>' + (s.time ? '<span>⏱ ' + esc(s.time) + '</span>' : '') + '</div>';
  h += '</div>';
  if (ext) {
    h += '<a class="cta" href="' + esc(ext) + '" target="_blank" rel="noopener noreferrer">اطلب من موقع ' + esc(s.name) + ' الرسمي ↗</a>';
  } else {
    h += '<a class="cta" href="/#s=' + encodeURIComponent(s.id) + '&p=' + encodeURIComponent(p.id) + '">اطلب ' + esc(p.name) + ' من ' + esc(s.name) + '</a>';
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
    ? (p.ends
      ? ('السعر المخفّض عرض من أليكس شوب لحد ' + esc(offerEndAr(p.ends)) + '، مش سعر معلن من ' + esc(s.name) + '. السعر القديم ' + fmtM(p.old) + ' ج هو اللي في كتالوجنا، والطلب بيتم على موقع ' + esc(s.name) + ' الرسمي، وأليكس شوب مش بيوصّل طلبات ' + esc(s.name) + '.')
      : ('السعر من كتالوج أليكس شوب لمحل ' + esc(s.name) + '، وهو سعر ' + esc(s.name) + ' المعلن. الطلب بيتم على موقع ' + esc(s.name) + ' الرسمي، وأليكس شوب مش بيوصّل طلبات ' + esc(s.name) + '.'))
    : (p.ends
      ? ('عرض أليكس شوب لحد ' + esc(offerEndAr(p.ends)) + '، وبعد كده السعر بيرجع لـ ' + fmtM(p.old) + ' ج. التوصيل داخل العجمي، الإسكندرية.')
      : ('السعر والتوفر من بيانات ' + esc(s.name) + ' نفسها وقت فتح الصفحة. التوصيل داخل العجمي، الإسكندرية.'))) + '</p>';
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
    seller: { '@type': 'Organization', name: p.ends ? 'أليكس شوب' : s.name }
  };
  if (p.ends) { const d = new Date(p.ends); if (!isNaN(d.getTime())) offer.priceValidUntil = d.toISOString().slice(0, 10); }
  const prod = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    sku: s.id + '/' + p.id,
    description: p.name + (p.unit ? ' (' + p.unit + ')' : '') + ' من ' + s.name + (extUrl(s)
      ? (p.ends ? ('، عرض أليكس شوب لحد ' + offerEndAr(p.ends) + '. الطلب بيتم على موقع ' + s.name + ' الرسمي.') : ('، سعر ' + s.name + ' المعلن. الطلب بيتم على موقع ' + s.name + ' الرسمي.'))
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
  return renderCached(req, () => buildStorePage(req, env, id));
}
async function buildStorePage(req, env, id) {
  let stores;
  try { stores = await seoStores(req, env); } catch (e) { return seoError(); }
  const s = stores.filter(x => x.id === id)[0];
  if (!s) return seoNotFound();
  const prices = s.products.map(p => p.price).filter(n => n > 0);
  const low = prices.length ? Math.min.apply(null, prices) : 0;
  const title = s.name + (s.cat ? ' — ' + s.cat : '') + ' | أليكس شوب العجمي';
  const desc = extUrl(s)
    ? ((storeOfferEnd(s) ? ('في عروض من أليكس شوب على منتجات من ' + s.name + ' لحد ' + offerEndAr(storeOfferEnd(s)) + '. ') : '') +
      s.cat + ' من ' + s.name + ' — ' + s.products.length + ' منتج معروض' + (storeOfferEnd(s) ? '' : ' بأسعار ' + s.name + ' المعلنة') + (low ? ' من ' + fmtM(low) + ' ج' : '') +
      '. الطلب بيتم على موقع ' + s.name + ' الرسمي، وأليكس شوب مش بيوصّل طلبات ' + s.name + '.')
    : ('اطلب ' + s.cat + ' من ' + s.name + ' في العجمي، الإسكندرية عبر أليكس شوب. ' + s.products.length +
      ' منتج معروض' + (low ? ' بأسعار من ' + fmtM(low) + ' ج' : '') + '، والتوصيل لحد باب البيت. الدفع كاش عند الاستلام أو فودافون كاش أو إنستاباي.');
  return seoPage({ title: title, desc: desc, canonical: storeUrl(s), body: storePageBody(s), jsonld: storeJsonLd(s) });
}

async function handleProductPage(req, env, sid, pid) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: SEO_SEC });
  return renderCached(req, () => buildProductPage(req, env, sid, pid));
}
async function buildProductPage(req, env, sid, pid) {
  let stores;
  try { stores = await seoStores(req, env); } catch (e) { return seoError(); }
  const s = stores.filter(x => x.id === sid)[0];
  if (!s) return seoNotFound();
  const p = s.products.filter(x => x.id === pid)[0];
  if (!p) return seoNotFound();
  const title = p.name + (p.unit ? ' — ' + p.unit : '') + ' من ' + s.name + ' | أليكس شوب';
  const desc = extUrl(s)
    ? (p.name + (p.unit ? ' (' + p.unit + ')' : '') + ' من ' + s.name + (p.ends
      ? (' بعرض أليكس شوب ' + fmtM(p.price) + ' ج بدل ' + fmtM(p.old) + ' ج لحد ' + offerEndAr(p.ends) + '. الطلب بيتم على موقع ' + s.name + ' الرسمي.')
      : (' بسعر ' + fmtM(p.price) + ' ج، وهو سعر ' + s.name + ' المعلن. الطلب بيتم على موقع ' + s.name + ' الرسمي.')) + (p.oos ? ' نفد حالياً.' : ''))
    : (p.name + (p.unit ? ' (' + p.unit + ')' : '') + ' من ' + s.name + ' بسعر ' + fmtM(p.price) + ' ج على أليكس شوب، توصيل داخل العجمي، الإسكندرية.' + (p.oos ? ' نفد حالياً.' : ''));
  return seoPage({ title: title, desc: desc, canonical: absPath(prodPath(s, p)), body: productPageBody(s, p), jsonld: productJsonLd(s, p) });
}

// شريحة منتجات بتترندر على السيرفر جوه الصفحة الرئيسية، عشان الزوار اللي مش بيشغّلوا
// جافاسكريبت (بوتات البحث والذكاء الاصطناعي وأدوات معاينة اللينك) يلاقوا منتجات حقيقية
// بروابط بدل صفحة فاضية. الشريحة كلها جوه <noscript> وبتستخدم نفس كلاسات كروت المنتجات،
// فالمستخدم اللي الجافاسكريبت شغال عنده مايشوفهاش خالص وشكل الصفحة على الموبايل مايتغيرش.
function homeSliceHtml(stores) {
  const picks = [];
  const seen = {};
  for (const s of stores) {
    for (const p of s.products) {
      if (p.oos) continue;
      const k = s.id + '/' + p.id;
      if (seen[k]) continue;
      seen[k] = 1;
      picks.push({ s: s, p: p, d: p.old ? Math.round((p.old - p.price) / p.old * 100) : 0 });
    }
  }
  picks.sort((a, b) => (b.d - a.d) || (a.p.price - b.p.price));
  const list = picks.slice(0, 8);
  if (!list.length) return '';
  let h = '<noscript><div class="ssrwrap">';
  h += '<div class="sec"><h2>منتجات من محلات العجمي</h2></div>';
  h += '<div class="pgrid">';
  for (const it of list) {
    const s = it.s, p = it.p;
    h += '<a class="prod" href="' + esc(prodPath(s, p)) + '">' +
      (p.img ? '<img class="pimg" src="/' + esc(p.img) + '" alt="' + esc(p.name + ' — ' + s.name) + '" loading="lazy" width="120" height="120">'
        : '<div class="pimg ph" aria-hidden="true"></div>') +
      '<div class="info"><div class="name">' + esc(p.name) + '</div>' +
      '<div class="unit">' + esc(p.unit) + '</div>' +
      '<div class="price">' + (p.old ? '<s class="oldp">' + fmtM(p.old) + ' ج</s> ' : '') + fmtM(p.price) + ' ج</div></div></a>';
  }
  h += '</div>';
  h += '<p class="ssr-note">المحلات: ' + stores.map(s => '<a href="' + esc(storePath(s)) + '">' + esc(s.name) + '</a>').join(' · ') + '</p>';
  h += '<p class="ssr-note">أليكس شوب بيوصّل بقالة ومحلات العجمي، الإسكندرية. الدفع كاش عند الاستلام أو فودافون كاش أو إنستاباي. <a href="/help">المساعدة</a> · <a href="/privacy">الخصوصية</a> · <a href="/terms">الشروط</a></p>';
  h += '</div></noscript>';
  return h;
}

async function handleHome(req, env) {
  return renderCached(req, () => buildHome(req, env));
}
async function buildHome(req, env) {
  const res = await env.ASSETS.fetch(req);
  if (req.method !== 'GET') return res;
  if (res.status !== 200) return res;
  if (!/text\/html/i.test(res.headers.get('Content-Type') || '')) return res;
  let slice = '';
  try { slice = homeSliceHtml(await seoStores(req, env)); } catch (e) { slice = ''; }
  if (!slice) return res;
  const src = await res.text();
  const at = src.indexOf('<main id="app">');
  if (at < 0) return new Response(src, { status: 200, headers: res.headers });
  const html = src.slice(0, at + 15) + slice + src.slice(at + 15);
  const h = new Headers(res.headers);
  h.delete('Content-Length');
  h.set('Content-Type', 'text/html; charset=utf-8');
  h.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  return new Response(html, { status: 200, headers: h });
}

// ================= نسيت كلمة السر (للعملاء) =================
// الجزء اللي بيلمس قاعدة البيانات مملوك لمراجعة الأمان: اسم الدالة وشكل المعاملات
// جايين من عقدها. المكان الوحيد اللي بيعرفهم هو الثابتين دول، مفيش تخمين في أي حتة تانية.
const PW_RESET_RPC = { request: 'password_reset_request', confirm: 'password_reset_consume' };
const PW_RESET = {
  ttlMinutes: 20,        // اللينك صالح 20 دقيقة، ومرة واحدة (الدالة نفسها بتفرض ده)
  minResponseMs: 3000,   // الرد بياخد نفس الوقت سواء الإيميل مسجل أو لأ: الأرضية دي واسعة
                         // كفاية إنها تستوعب إرسال الإيميل نفسه (حوالي ١.٧ ثانية)، فالفرق مايبانش
  requestPerMinute: 5,   // لكل IP
  resetPerMinute: 10
};
const pwReqHits = new Map();
const pwResHits = new Map();
function ipCapped(map, ip, max) {
  const now = Date.now();
  const arr = (map.get(ip) || []).filter(t => now - t < 60000);
  if (arr.length >= max) { map.set(ip, arr); return true; }
  arr.push(now);
  map.set(ip, arr);
  if (map.size > 5000) map.clear();
  return false;
}

// ---- الإيميل: النقل وهوية المرسل في المكان ده بس، عشان دومين الإرسال (SPF/DKIM/DMARC)
// يتقرر بعدين من غير ما نلمس مسار إعادة التعيين. ----
const MAIL = {
  transport: 'supabase',                 // 'supabase' | 'resend' | 'log'
  supabaseFn: 'password-reset-email',    // الدالة اللي بتبعت الإيميل على Supabase
  resendEndpoint: 'https://api.resend.com/emails',
  fromName: 'أليكس شوب',
  fromAddress: 'no-reply@alexshop.example', // TODO: العنوان الحقيقي لما الدومين يبقى موجود
  subject: 'تعيين كلمة سر جديدة لحسابك في أليكس شوب'
};
function resetMailText(link, minutes) {
  return 'طلب حد تعيين كلمة سر جديدة لحسابك في أليكس شوب.\n\n' +
    'افتح اللينك ده عشان تكتب كلمة سر جديدة:\n' + link + '\n\n' +
    'اللينك صالح ' + minutes + ' دقيقة، وبيتستخدم مرة واحدة بس.\n' +
    'لو مش انت اللي طلبت ده، اتجاهل الرسالة وكلمة السر القديمة هتفضل زي ما هي.';
}
function resetMailHtml(link, minutes) {
  const safe = esc(link);
  return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"></head>' +
    '<body style="margin:0;padding:0;background:#0d0d11">' +
    '<div style="max-width:520px;margin:0 auto;padding:26px 18px;font-family:Cairo,Tahoma,Arial,sans-serif;color:#f3f3f6">' +
    '<div style="font-size:20px;font-weight:800;color:#f0d675;margin-bottom:18px">أليكس شوب</div>' +
    '<div style="background:#16161c;border:1px solid #2b2b35;border-radius:18px;padding:22px 18px">' +
    '<div style="font-size:17px;font-weight:800;margin-bottom:10px">تعيين كلمة سر جديدة</div>' +
    '<p style="font-size:14px;line-height:1.9;color:#c9c9d4;margin:0 0 18px">وصلنا طلب تعيين كلمة سر جديدة لحسابك. دوس على الزرار ده واكتب كلمة السر الجديدة.</p>' +
    '<a href="' + safe + '" style="display:block;text-align:center;background:#d4af37;color:#231c05;text-decoration:none;font-weight:800;font-size:15px;padding:14px 18px;border-radius:12px">تعيين كلمة السر</a>' +
    '<p style="font-size:12px;line-height:1.9;color:#8b8b99;margin:16px 0 0">اللينك صالح ' + minutes + ' دقيقة، وبيتستخدم مرة واحدة بس. لو مش انت اللي طلبت ده، اتجاهل الرسالة وكلمة السر القديمة هتفضل زي ما هي.</p>' +
    '</div>' +
    '<p style="font-size:11px;line-height:1.9;color:#6f6f7d;margin:16px 0 0;word-break:break-all">لو الزرار مش شغال، افتح الرابط ده:<br>' + safe + '</p>' +
    '<p style="font-size:11px;color:#6f6f7d;margin:14px 0 0">أليكس شوب — توصيل بقالة ومحلات العجمي، الإسكندرية.</p>' +
    '</div></body></html>';
}
// بترجع حالة الإرسال كنص بدل ما ترمي استثناء، عشان الفشل يبان في اللوج مش يختفي
async function deliverMail(env, mail) {
  try {
  if (MAIL.transport === 'resend' && env && env.RESEND_API_KEY) {
    const r = await fetch(MAIL.resendEndpoint, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: MAIL.fromName + ' <' + MAIL.fromAddress + '>', to: [mail.to], subject: MAIL.subject, html: mail.html, text: mail.text })
    });
    console.log('reset mail via resend: ' + r.status);
    return 'resend ' + r.status;
  }
  if (MAIL.transport === 'supabase') {
    const r = await fetch(SB + '/functions/v1/' + MAIL.supabaseFn, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: mail.to, subject: MAIL.subject, html: mail.html, text: mail.text, from_name: MAIL.fromName, from_address: MAIL.fromAddress })
    });
    // الحالة بس في اللوج، من غير أي توكن أو بيانات، عشان نقدر نتأكد إن الرسالة اتبعتت
    console.log('reset mail via ' + MAIL.supabaseFn + ': ' + r.status);
    return MAIL.supabaseFn + ' ' + r.status;
  }
  // 'log': مفيش إرسال، للتجربة المحلية بس
  console.log('mail skipped (transport=log): ' + mail.to);
  return 'log';
  } catch (e) {
    console.log('reset mail threw: ' + (e && e.message ? e.message : 'error'));
    return 'error';
  }
}

async function handlePasswordRequest(req, env, ctx) {
  if (req.method !== 'POST') return outJson({ ok: false, error: 'method' }, 405);
  const t0 = Date.now();
  const ip = req.headers.get('CF-Connecting-IP') || 'x';
  if (ipCapped(pwReqHits, ip, PW_RESET.requestPerMinute)) return outJson({ ok: false, error: 'slow_down' }, 429);
  let body;
  try { body = await req.json(); } catch (e) { return outJson({ ok: false, error: 'bad_request' }, 400); }
  const email = String((body && body.email) || '').trim().toLowerCase().slice(0, 160);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return outJson({ ok: false, error: 'invalid_email' });
  // المفتاح السري بيوصل من إعدادات الـ Worker بس، وعمره ما بيتبعت للصفحة
  const serverKey = (env && env.PASSWORD_RESET_SERVER_KEY) || '';
  let d = null;
  if (serverKey) {
    try { d = await rpcCall(PW_RESET_RPC.request, { p_email: email, p_ip: ip, p_server_key: serverKey }); } catch (e) { d = null; }
  }
  // العميل بيشوف ok بس. الباقي (send/token/email) للـ Worker عشان يبعت الرسالة.
  const token = d && d.ok && d.send === true && typeof d.token === 'string' ? d.token : '';
  const to = d && d.send === true && typeof d.email === 'string' && d.email ? d.email : email;
  let mailStatus = 'none';
  if (token) {
    const link = new URL(req.url).origin + '/reset?t=' + encodeURIComponent(token);
    const mail = { to: to, html: resetMailHtml(link, PW_RESET.ttlMinutes), text: resetMailText(link, PW_RESET.ttlMinutes) };
    // بنستنى الإرسال عشان نعرف نتيجته. لو المزوّد اتأخر أكتر من 4 ثواني بنكمّل من غيره.
    mailStatus = await Promise.race([
      deliverMail(env, mail),
      new Promise(function (r) { setTimeout(function () { r('timeout'); }, 4000); })
    ]);
  }
  // نتيجة الإرسال بتتكتب في اللوج بس. رد العميل ثابت {"ok":true} في كل الحالات،
  // عشان مايبقاش فيه أي إشارة تفرّق بين إيميل مسجل وغير مسجل.
  console.log('password reset request: mail=' + mailStatus);
  const left = PW_RESET.minResponseMs - (Date.now() - t0);
  if (left > 0) await new Promise(function (r) { setTimeout(r, left); });
  // نفس الرد بالحرف في كل الحالات: مسجل، مش مسجل، أو الإرسال فشل
  return outJson({ ok: true });
}

async function handlePasswordReset(req, env) {
  if (req.method !== 'POST') return outJson({ ok: false, error: 'method' }, 405);
  const ip = req.headers.get('CF-Connecting-IP') || 'x';
  if (ipCapped(pwResHits, ip, PW_RESET.resetPerMinute)) return outJson({ ok: false, error: 'slow_down' }, 429);
  let body;
  try { body = await req.json(); } catch (e) { return outJson({ ok: false, error: 'bad_request' }, 400); }
  const token = String((body && body.t) || '').trim().slice(0, 200);
  const password = String((body && body.password) || '').slice(0, 200);
  if (!token) return outJson({ ok: false, error: 'token_invalid' });
  if (password.length < 8) return outJson({ ok: false, error: 'weak_password' });
  if (!PW_RESET_RPC.confirm) return outJson({ ok: false, error: 'unavailable' }, 503);
  let d;
  try { d = await rpcCall(PW_RESET_RPC.confirm, { p_token: token, p_password: password }); }
  catch (e) { return outJson({ ok: false, error: 'server' }, 502); }
  if (!d || !d.ok) return outJson(d && typeof d === 'object' ? d : { ok: false, error: 'server' });
  // تغيير كلمة السر بيخرج كل الأجهزة، فبنمسح الكوكي اللي المتصفح ده ممكن يكون شايله
  return outJson({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', 0) });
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
  async fetch(req, env, ctx) {
    const u = new URL(req.url);
    try {
      // فحص Origin: لو الهيدر موجود ومش دومين الموقع نفسه، ارفض طلبات تغيير البيانات
      if (req.method === 'POST' && (u.pathname === '/api/session' || u.pathname === '/api/track' ||
          u.pathname.indexOf('/api/rpc/') === 0 || u.pathname.indexOf('/api/signup/') === 0 ||
          u.pathname === '/api/staff/login')) {
        const origin = req.headers.get('Origin') || '';
        if (origin && origin !== u.origin) return outJson({ ok: false, error: 'bad_origin' }, 403);
      }
      if (u.pathname === '/api/csp-report') {
        // تسجيل منظم لتقارير CSP المهمة من غير بيانات حساسة (لا كوكيز ولا أجسام كاملة)
        try {
          const raw = (await req.text()).slice(0, 2000);
          const m = raw.match(/"blocked-uri"\s*:\s*"([^"]{0,200})"/);
          const d = raw.match(/"violated-directive"\s*:\s*"([^"]{0,120})"/);
          if (m || d) console.log(JSON.stringify({ type: 'csp_report', blocked: m ? m[1] : '', directive: d ? d[1] : '', path: u.pathname }));
        } catch (e) {}
        return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
      }
      if (u.pathname === '/api/password/request') return await handlePasswordRequest(req, env, ctx);
      if (u.pathname === '/api/password/reset') return await handlePasswordReset(req, env);
      if (u.pathname === '/api/assist') return await handleAssist(req, env);
      if (u.pathname === '/api/session') return await handleSession(req, env, ctx);
      if (u.pathname === '/api/staff/login') return await handleStaffLogin(req, env);
      if (u.pathname === '/api/staff/whoami') return await handleStaffWho(req, env);
      if (u.pathname === '/api/driver/whoami') return await handleDriverWho(req, env);
      if (u.pathname === '/api/signup/start') return await handleSignupStart(req, env);
      if (u.pathname === '/api/signup/verify') return await handleSignupVerify(req, env);
      if (u.pathname.indexOf('/api/rpc/') === 0) return await handleRpc(req, env, u.pathname.slice(9));
      if (u.pathname === '/api/track') return await handleTrack(req, env, { rpc: 'get_order_status', strip: true });
      if (u.pathname === '/' || u.pathname === '/index.html') return withReportTo(await withCharset(await handleHome(req, env)), u.origin);
      if (u.pathname === '/favicon.ico') {
        const ic = await env.ASSETS.fetch(new URL('/favicon-32.png', req.url).toString());
        return new Response(ic.body, { status: ic.ok ? 200 : 404, headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' } });
      }
      if (u.pathname === '/sitemap.xml') return await handleSitemap(req, env);
      const seoStore = /^\/s\/([A-Za-z0-9_-]{1,40})\/?$/.exec(u.pathname);
      if (seoStore) return withReportTo(await handleStorePage(req, env, seoStore[1]), u.origin);
      const seoProd = /^\/p\/([A-Za-z0-9_-]{1,40})\/([A-Za-z0-9_-]{1,60})\/?$/.exec(u.pathname);
      if (seoProd) return withReportTo(await handleProductPage(req, env, seoProd[1], seoProd[2]), u.origin);
      if (ADMIN_GATE && ADMIN_PATHS.has(u.pathname)) {
        const denied = await adminGate(req, env);
        if (denied) return denied;
      }
      let opsSetCookie = null;
      if (OPS_GATED.has(u.pathname) && req.method === 'GET') {
        const role = u.pathname.indexOf('/driver') === 0 ? 'driver' : 'staff';
        let who = await opsRead(req, env, role);
        if (!who && role === 'driver') {
          const t = String(u.searchParams.get('t') || '');
          if (t) {
            let d = null;
            try { d = await rpcCall('ops_who', { p_kind: 'driver', p_token: t }); } catch (e) { d = null; }
            if (d && d.ok) { opsSetCookie = opsCookieHeader(await opsMint(env, 'driver', t), OPS_MAX_AGE); who = d; }
          }
        }
        // لو المفتاح مش متظبط على الووركر، البوابة بتفضل زي ما هي بدل ما تقفل على الفريق
        if (!who && env && env.OPS_COOKIE_KEY) {
          return role === 'driver' ? opsDeniedPage() : opsLoginPage();
        }
      }
      const res = await env.ASSETS.fetch(req);
      if (OPS_PATHS.has(u.pathname)) {
        const h = new Headers(res.headers);
        h.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
        h.set('Cache-Control', 'no-store, private');
        h.set('Pragma', 'no-cache');
        if (INLINE_PAGES.has(u.pathname)) h.set('Content-Security-Policy', INLINE_CSP);
        if (opsSetCookie) h.append('Set-Cookie', opsSetCookie);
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
