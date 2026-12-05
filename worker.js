// Alex Shop Worker: /api/assist (AI helper), /api/track and /api/track-token (rate-limited order tracking); everything else is static assets.
const SB = 'https://uwovnuhwayekvcwkulgx.supabase.co';
const KEY = 'sb_publishable_OQlxqtmGtmhQOjRdjFmsNA_sHMpAMUy';
const MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/mistralai/mistral-small-3.1-24b-instruct', '@cf/meta/llama-4-scout-17b-16e-instruct'];
const hits = new Map();
let day = '', dayCount = 0;
const DAILY_AI_CAP = 80; // best effort per isolate, keeps the free quota from running out

const norm = s => String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

async function catalog() {
  const r = await fetch(SB + '/rest/v1/stores?select=id,name,products&order=name', {
    headers: { apikey: KEY, Authorization: 'Bearer ' + KEY }, cf: { cacheTtl: 60, cacheEverything: true }
  });
  if (!r.ok) throw new Error('catalog');
  const stores = await r.json();
  const items = [];
  for (const s of stores) for (const p of (s.products || [])) {
    if (!p || p.oos || !p.name || !(Number(p.price) > 0)) continue;
    items.push({ pid: s.id + '/' + p.id, name: String(p.name), unit: String(p.unit || ''), price: Number(p.price), old: p.old ? Number(p.old) : null, store: s.name, cat: String(p.cat || ''), n: norm(p.name + ' ' + (p.cat || '')) });
  }
  return items;
}

function searchFallback(items, q) {
  const toks = norm(q).split(' ').filter(t => t.length > 1);
  if (!toks.length) return [];
  return items.map(it => ({ it, sc: toks.reduce((a, t) => a + (it.n.includes(t) ? 1 : 0), 0) })).filter(x => x.sc > 0).sort((a, b) => b.sc - a.sc || a.it.price - b.it.price).slice(0, 6).map(x => x.it);
}

function pub(it) { return { pid: it.pid, name: it.name, unit: it.unit, price: it.price, old: it.old, store: it.store }; }

async function askAI(env, items, q) {
  const lines = items.map(i => i.pid + '|' + i.name + '|' + i.price).join('\n');
  const sys = 'You are the shopping helper of Alex Shop, a grocery delivery shop in Agamy, Alexandria. Reply in short Egyptian Arabic. ' +
    'You may ONLY pick products from the CATALOG below, by their exact id (first column). Never invent a product, brand or price, and do not write prices or numbers in your reply. ' +
    'In the reply write one short friendly sentence about what you picked (no product prices). Pick at most 6 products that fit the customer request (for a meal or occasion, pick the ingredients or items that fit). ' +
    'If nothing fits, return an empty ids list and say so politely. Output ONLY JSON like {"reply":"...","ids":["s5/k1"]}.\nCATALOG (id|name|price):\n' + lines;
  let lastErr;
  for (const m of MODELS) {
    try {
      const out = await env.AI.run(m, { messages: [{ role: 'system', content: sys }, { role: 'user', content: q }], max_tokens: 300, temperature: 0.2 });
      const txt = typeof out === 'string' ? out : (out && (out.response || (out.choices && out.choices[0] && out.choices[0].message && out.choices[0].message.content))) || '';
      const mm = String(typeof txt === 'object' ? JSON.stringify(txt) : txt).match(/\{[\s\S]*\}/);
      if (!mm) throw new Error('no json');
      const j = JSON.parse(mm[0]);
      return { reply: String(j.reply || ''), ids: Array.isArray(j.ids) ? j.ids.map(String) : [] };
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
  let items;
  try { items = await catalog(); } catch (e) { return json({ ok: false, error: 'catalog' }, 502); }
  const byId = new Map(items.map(i => [i.pid, i]));
  const today = new Date().toISOString().slice(0, 10);
  if (day !== today) { day = today; dayCount = 0; }
  let mode = 'ai', reply = '', picked = [];
  try {
    if (!env.AI || dayCount >= DAILY_AI_CAP) throw new Error('limit');
    dayCount++;
    const r = await askAI(env, items, q);
    picked = [...new Set(r.ids)].filter(id => byId.has(id)).slice(0, 6).map(id => byId.get(id));
    reply = r.reply;
    if (/[0-9\u0660-\u0669]/.test(reply)) reply = '';
    if (!picked.length) { const f = searchFallback(items, q); if (f.length) { picked = f; mode = 'search'; } }
  } catch (e) {
    mode = 'search'; picked = searchFallback(items, q);
  }
  if (!reply || mode === 'search') reply = picked.length ? (mode === 'ai' ? 'دي اقتراحاتي ليك:' : 'ده اللي لقيته عندنا:') : 'ملقيتش حاجة مناسبة دلوقتي. جرّب تكتب اسم المنتج بشكل تاني.';
  return json({ ok: true, mode, reply, items: picked.map(pub) });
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

export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/api/assist') return handleAssist(req, env);
    if (u.pathname === '/api/track') return handleTrack(req, env, { rpc: 'get_order_status', strip: true });
    if (u.pathname === '/api/track-token') return handleTrack(req, env, { rpc: 'order_tracking_token', strip: false, count: false });
    return env.ASSETS.fetch(req);
  }
};
