// alexshop-telegram — Telegram webhook receiver for @AlexShop202_bot.
// Deployed as its OWN Worker (separate from the Alex Shop site worker).
// Every POST must carry Telegram's X-Telegram-Bot-Api-Secret-Token header.
//
// The bot answers shop questions (products, prices, delivery, ordering, tracking)
// with catalog-aware answers, and ordinary conversation (greetings, "عامل ايه",
// "فينك", thanks) with a short social line. It stays silent only for instructions
// and tasks ("اعمل", "ظبط", "ابعت" ...), because a person answers those.
//
// Answers are written by Workers AI (Egyptian Arabic persona + the shop's facts
// + the products that match what the customer asked, from the shop's public
// catalog). The whole answer is capped at ANSWER_DEADLINE_MS so the bot always
// answers in about 2-3 seconds; if the model is slow the bot sends the matching
// products, and if it is down a short Arabic line instead of silence.
//
// Secrets (set with `wrangler secret put`): TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET
// Optional: FALLBACK_TEXT (overrides the fallback line below)
// Optional: PROBE_KEY (lets a maintenance check read /probe and /log without the webhook secret)

const API = 'https://api.telegram.org';
const MAX_LOG = 20;

// The shop's public catalog (same anon key the website ships in worker.js).
const SB = 'https://uwovnuhwayekvcwkulgx.supabase.co';
const SB_KEY = 'sb_publishable_OQlxqtmGtmhQOjRdjFmsNA_sHMpAMUy';

const MODELS = ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/meta/llama-3.1-8b-instruct'];
const ANSWER_DEADLINE_MS = 2500; // hard cap on a shop answer, keeps the round trip ~3s
const SOCIAL_DEADLINE_MS = 1500; // small talk needs less: one short line, fast
const CATALOG_TTL_MS = 5 * 60 * 1000;

const PHONE = '01202255463';
const SITE = 'alex-shop.alexeg.workers.dev';

const FALLBACK =
  'أهلاً بيك في أليكس شوب 👋\nابعتلي سؤالك تاني بعد لحظة، أو شوف الكتالوج كله على ' + SITE + ' أو كلمنا على ' + PHONE + '.';

const SOCIAL_FALLBACK = 'أهلاً بيك 👋 أنا هنا، عايز حاجة من أليكس شوب؟';

const SOCIAL_SYS = [
  'انت بترد على رسايل أليكس شوب على تليجرام. أليكس شوب بقالة وتوصيل أكل في العجمي، الإسكندرية.',
  'ردك قصير ودود بالمصري: سطر أو اتنين بالكتير، زي واحد شغال في المحل بيرد على عميل.',
  'لو الكلام مجاملة أو سؤال عن حالك (عامل ايه، كيفك، فينك، ايه الاخبار، شكراً)، رد بترحيب قصير واسأله عايز حاجة من المحل.',
  'متذكرش منتجات ولا أسعار ولا تفاصيل كتالوج في الردود الاجتماعية.',
  'ممنوع تخترع أي سعر أو رقم، ومتقولش انك ذكاء اصطناعي.',
  'لو الرسالة مش واضحة، اسأل سؤال قصير زي: عايز حاجة من المحل؟ ومتكتبش كلام مالوش معنى.',
].join('\n');

const WELCOME = 'أهلاً بيك في أليكس شوب 👋\nاسألني عن المنتجات أو الأسعار أو التوصيل أو تتبع الطلب.';

const FACTS = [
  'انت اللي بترد على رسايل أليكس شوب على تليجرام. أليكس شوب بقالة وتوصيل أكل في العجمي، الإسكندرية.',
  'بتكلم العميل بالمصري، بود وذوق، وردك قصير: سطرين تلاتة بالكتير، من غير قوايم طويلة.',
  'لو حد سلم عليك، رد بترحيب قصير واسأله عايز يساعدك في ايه.',
  'معلومات ثابتة:',
  '- التوصيل 20 جنيه، جوه العجمي بس.',
  '- أقل أوردر 50 جنيه.',
  '- الدفع كاش عند الاستلام أو فودافون كاش، مفيش دفع بالكارت أونلاين.',
  '- تتبع الطلب من صفحة "تابع طلبك" في الموقع برقم الطلب ورقم الموبايل.',
  '- الموقع ' + SITE + ' فيه الكتالوج كله والأسعار.',
  '- للاستفسار أو الشكوى: ' + PHONE + '.',
  'قواعد:',
  '- متخترعش منتج ولا سعر ولا موعد. لو هتتكلم عن منتجات، استخدم بس اللي في القايمة تحت وبنفس سعرها بالظبط.',
  '- لو القايمة فيها أكتر من منتج مطابق، اذكر اتنين تلاتة بالاسم والسعر وسيبه يختار.',
  '- لو الحاجة مش عندنا، قول مش عندنا دلوقتي واقترح بديل من القايمة.',
  '- لو مفيش منتجات مطابقة في القايمة، اذكر المحلات اللي عندنا وأشهر حاجة فيها في سطر واحد، واسأله عايز ايه بالظبط.',
  '- لو مش عارف، قول هنسأل المحل ونرد عليك، أو وجّهه للموقع.',
  '- ممنوع تكتب أي رقم مش في المعلومات اللي فوق أو في القايمة.',
  '- متقولش انك ذكاء اصطناعي ولا تشرح ازاي بتشتغل.',
].join('\n');

// ---- who gets an answer ----
// Customer questions get an answer. Instructions, tasks and anything unclear
// stay silent so a human can answer them.
const WANT = ['عايز', 'عاوز', 'محتاج', 'نفسي', 'عايزين', 'محتاجين', 'اتمني'];
const QWORD = ['ايه', 'كام', 'بكام', 'فين', 'امتي', 'ازاي', 'ليه', 'مين', 'هل', 'ممكن', 'ينفع', 'عندكوا', 'عندكم', 'عندكو', 'فيه', 'موجود', 'متاح', 'لو سمحت'];
const TOPIC = ['توصيل', 'بتوصلوا', 'توصلوا', 'رسوم', 'اوردر', 'طلب', 'طلبات', 'سعر', 'اسعار', 'منتج', 'منتجات', 'كتالوج', 'منيو', 'فرع', 'فروع', 'مواعيد', 'مفتوح', 'قافل', 'دفع', 'فودافون', 'كاش', 'كارت', 'فيزا', 'تتبع', 'وصل', 'شحن', 'خصم', 'كوبون', 'عرض', 'عروض', 'اقل اوردر', 'مده'];
const PRODUCT = ['فطار', 'غدا', 'عشا', 'حلو', 'حلويات', 'مشروب', 'مشروبات', 'بيبسي', 'كولا', 'مياه', 'لبن', 'جبن', 'خضار', 'فاكهه', 'لحمه', 'فراخ', 'سمك', 'رز', 'مكرونه', 'زيت', 'سكر', 'شيبسي', 'بسكويت', 'شوكولاته', 'قهوه', 'شاي', 'ساندوتش', 'شاورما', 'كشري', 'فطير', 'بيض', 'عيش', 'تونه'];
// work on the project itself (site, code, marketing, data) is a task for us, not a customer question
const WORK = ['ثغرات', 'ثغره', 'باگ', 'باج', 'الكود', 'كود', 'سيرفر', 'داتابيز', 'قاعده البيانات', 'سوبابيز', 'دومين', 'استضافه', 'هوستنج', 'سيو', 'تسويق', 'اعلانات', 'حمله', 'حملات', 'لوجو', 'تصميم', 'تطبيق', 'ابليكيشن', 'بوت', 'بوتات', 'سكربت', 'مبرمج', 'ديفيلوبر', 'اختبار', 'تست', 'ريفينيو', 'واجهه', 'باك اند', 'فرونت', 'داتا', 'جداول', 'ويب سايت', 'خطه', 'تقرير'];
const INSTRUCTION = ['اعمل', 'اعملي', 'ظبط', 'ظبطلي', 'عدل', 'ابعت', 'ابعتلي', 'ضيف', 'شيل', 'غير', 'اكتب', 'رتب', 'جهز', 'نزل', 'ارفع', 'امسح', 'حدث', 'حول', 'كلم', 'رن', 'واصل', 'ابدا', 'جرب', 'راجع', 'خلي', 'سجل', 'احجز', 'حط', 'سيب', 'اقفل', 'افتح', 'شغل', 'وقف', 'صحح', 'صلح', 'نفذ', 'عايزك', 'عاوزك', 'محتاجك', 'لازم', 'مطلوب', 'خد', 'هات', 'بطل', 'ركز', 'كمل'];

export function classify(raw) {
  const text = String(raw || '').trim();
  if (!text) return { mode: 'silent', why: 'empty' };
  if (/^\/(start|help)\b/.test(text)) return { mode: 'social', why: 'greeting' };
  const n = norm(text);
  const first = n.split(' ')[0] || '';
  const has = (list) => list.some((w) => n.includes(w));
  // instructions and tasks are the only thing the bot leaves alone
  if (INSTRUCTION.some((w) => first === w || first.startsWith(w))) return { mode: 'silent', why: 'instruction' };
  if (has(INSTRUCTION)) return { mode: 'silent', why: 'instruction' };
  if (has(WORK)) return { mode: 'silent', why: 'work-task' };
  const qmark = /[?\u061F]\s*$/.test(text);
  const qword = has(QWORD);
  const topic = has(TOPIC);
  const want = has(WANT);
  const product = has(PRODUCT);
  if (qmark && (topic || qword || want || product)) return { mode: 'shop', why: 'question' };
  if (qword && (topic || product)) return { mode: 'shop', why: 'question-word' };
  if (want && (topic || product)) return { mode: 'shop', why: 'want' };
  // greetings, small talk, thanks, anything else social
  return { mode: 'social', why: 'conversation' };
}

// Best-effort in-memory log of recent updates (per isolate), readable at GET /log?k=<secret>.
const LOG = [];

const json = (o, status = 200) =>
  new Response(JSON.stringify(o), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function tg(token, method, body) {
  const started = Date.now();
  try {
    const r = await fetch(`${API}/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await r.json().catch(() => null);
    return { ok: r.ok && data && data.ok === true, status: r.status, data, ms: Date.now() - started };
  } catch (e) {
    return { ok: false, status: 0, data: null, ms: Date.now() - started, error: String(e) };
  }
}

// ---- catalog (cached in the isolate and at the edge) ----
let CAT = { at: 0, items: [], stores: [] };

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

async function catalog() {
  if (CAT.items.length && Date.now() - CAT.at < CATALOG_TTL_MS) return CAT;
  const r = await fetch(SB + '/rest/v1/stores?select=id,name,products,min_order&order=name', {
    headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY },
    cf: { cacheTtl: 300, cacheEverything: true },
  });
  if (!r.ok) throw new Error('catalog');
  const stores = await r.json();
  const items = [];
  const meta = [];
  for (const s of stores) {
    const prods = s.products || [];
    meta.push({
      name: String(s.name || ''),
      min: Number(s.min_order) || 0,
      cats: [...new Set(prods.map((p) => String((p && p.cat) || '')).filter(Boolean))].slice(0, 8),
    });
    for (const p of prods) {
      if (!p || p.oos || !p.name || !(Number(p.price) > 0)) continue;
      items.push({
        name: String(p.name),
        price: Number(p.price),
        unit: String(p.unit || ''),
        store: String(s.name || ''),
        cat: String(p.cat || ''),
        n: norm(p.name + ' ' + (p.cat || '') + ' ' + (s.name || '')),
      });
    }
  }
  CAT = { at: Date.now(), items, stores: meta };
  return CAT;
}

// products whose name/category matches what the customer said (best first, max 10)
const PREFIXES = ['لل', 'ال', 'و', 'ب', 'ل', 'ك', 'ف', 'م'];
function variants(t) {
  const out = [t];
  for (const p of PREFIXES) {
    if (t.startsWith(p) && t.length > p.length + 2) out.push(t.slice(p.length));
  }
  return out;
}

function matching(items, q) {
  const toks = norm(q).split(' ').filter((t) => t.length > 1);
  if (!toks.length) return [];
  return items
    .map((it) => {
      let sc = 0;
      for (const t of toks) if (variants(t).some((v) => it.n.includes(v))) sc++;
      return { it, sc };
    })
    .filter((x) => x.sc > 0)
    .sort((a, b) => b.sc - a.sc || a.it.price - b.it.price)
    .slice(0, 10)
    .map((x) => x.it);
}

// no invented numbers: every digit in the reply must come from the facts, the
// matched products, or something the customer wrote
function digitsOk(reply, items, q) {
  const NUM = /[0-9\u0660-\u0669]+(?:[.\u066B,][0-9\u0660-\u0669]+)?/g;
  const latin = (v) => String(v).replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660));
  const canon = (v) => latin(v).replace(/[\u066B,]/g, '.').replace(/(\.0+)$/, '');
  const allowed = new Set(['20', '50']);
  for (const it of items) allowed.add(canon(it.price));
  for (const d of canon(String(q || '')).match(NUM) || []) allowed.add(canon(d));
  const clean = canon(String(reply).split(PHONE).join(' ').split('+20' + PHONE.slice(1)).join(' '));
  for (const d of clean.match(NUM) || []) if (!allowed.has(canon(d))) return false;
  return true;
}

async function aiAnswer(env, text, cat, items) {
  const started = Date.now();
  const lines = items.map((i) => `${i.name} (${i.store}) - ${i.price} ج`).join('\n');
  const stores = cat && cat.stores.length
    ? '\nالمحلات: ' + cat.stores.map((s) => `${s.name} (أقل أوردر ${s.min} ج${s.cats && s.cats.length ? '، أقسامها: ' + s.cats.join('، ') : ''})`).join(' | ')
    : '';
  const sys = FACTS + stores + '\nالقايمة (منتجات مطابقة لسؤاله):\n' + (lines || '(مفيش منتجات مطابقة)');
  const messages = [
    { role: 'system', content: sys },
    { role: 'user', content: text.slice(0, 300) },
  ];
  let lastErr = null;
  for (const model of MODELS) {
    try {
      const out = await env.AI.run(model, { messages, max_tokens: 220, temperature: 0.3 });
      const raw = typeof out === 'string' ? out : (out && (out.response || (out.choices && out.choices[0] && out.choices[0].message && out.choices[0].message.content))) || '';
      const reply = String(typeof raw === 'object' ? JSON.stringify(raw) : raw).trim().replace(/^```[a-z]*\n?|```$/g, '');
      if (reply.length < 2) throw new Error('empty');
      return { ok: true, reply, items, model, ms: Date.now() - started, cat_items: cat ? cat.items.length : 0 };
    } catch (e) {
      lastErr = e;
    }
  }
  return { ok: false, ms: Date.now() - started, error: String((lastErr && lastErr.message) || lastErr || 'ai'), cat_items: cat ? cat.items.length : 0 };
}

// small talk: one short line, no catalog, its own tighter deadline
async function socialAnswer(env, text) {
  const started = Date.now();
  const messages = [
    { role: 'system', content: SOCIAL_SYS },
    { role: 'user', content: text.slice(0, 300) },
  ];
  const run = async () => {
    let lastErr = null;
    for (const model of MODELS) {
      try {
        const out = await env.AI.run(model, { messages, max_tokens: 120, temperature: 0.4 });
        const raw = typeof out === 'string' ? out : (out && (out.response || (out.choices && out.choices[0] && out.choices[0].message && out.choices[0].message.content))) || '';
        const reply = String(typeof raw === 'object' ? JSON.stringify(raw) : raw).trim().replace(/^```[a-z]*\n?|```$/g, '');
        if (reply.length < 2) throw new Error('empty');
        return { ok: true, reply, model };
      } catch (e) {
        lastErr = e;
      }
    }
    return { ok: false, error: String((lastErr && lastErr.message) || lastErr || 'ai') };
  };
  const res = await Promise.race([run(), sleep(SOCIAL_DEADLINE_MS).then(() => ({ ok: false, error: 'deadline' }))]);
  const ms = Date.now() - started;
  if (res.ok && res.reply && digitsOk(res.reply, [], text)) return { source: 'social', ms, reply: res.reply, model: res.model };
  return { source: 'social_fallback', ms, reply: SOCIAL_FALLBACK, error: res.error || (res.ok ? 'guard' : null) };
}

// answer within the deadline; a slow model still gets a real answer (the matching
// products) instead of silence, and a dead model gets a short Arabic line
async function answerFor(env, text) {
  const started = Date.now();
  let cat = null;
  let items = [];
  let catErr = null;
  try {
    cat = await catalog();
    items = matching(cat.items, text);
  } catch (e) {
    catErr = String((e && e.message) || e);
  }
  const budget = Math.max(800, ANSWER_DEADLINE_MS - (Date.now() - started));
  const pending = aiAnswer(env, text, cat, items);
  const res = await Promise.race([
    pending,
    sleep(budget).then(() => ({ ok: false, error: 'deadline' })),
  ]);
  const ms = Date.now() - started;
  if (res.ok && res.reply && digitsOk(res.reply, items, text)) {
    return { source: 'ai', ms, reply: res.reply, model: res.model, matched: items.map((i) => i.name + ' ' + i.price), cat_items: cat ? cat.items.length : 0 };
  }
  if (items.length) {
    const list = items.slice(0, 5).map((i) => `• ${i.name} (${i.store}) - ${i.price} ج`).join('\n');
    return {
      source: res.ok ? 'guard' : 'items',
      ms,
      reply: 'دي حاجات موجودة عندنا:\n' + list + '\nعايز تعرف أكتر عن حاجة منهم؟',
      matched: items.map((i) => i.name + ' ' + i.price),
      cat_items: cat ? cat.items.length : 0,
    };
  }
  return { source: 'fallback', ms, error: res.error || null, cat_items: cat ? cat.items.length : 0 };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const secret = req.headers.get('x-telegram-bot-api-secret-token') || url.searchParams.get('k') || '';
    const expected = env.TELEGRAM_WEBHOOK_SECRET || '';
    const probeOk = !!env.PROBE_KEY && secret === env.PROBE_KEY;

    if (req.method === 'GET' && url.pathname === '/') {
      return json({ ok: true, service: 'alexshop-telegram' });
    }

    // run a question through the answerer and see the timings (same secret as the webhook)
    if (req.method === 'GET' && url.pathname === '/probe') {
      if (!probeOk && (!expected || secret !== expected)) return json({ ok: false, error: 'forbidden' }, 403);
      const q = String(url.searchParams.get('q') || '').slice(0, 300);
      const verdict = classify(q);
      if (verdict.mode === 'silent') return json({ ok: true, q, mode: 'silent', why: verdict.why });
      const a = verdict.mode === 'shop' ? await answerFor(env, q) : await socialAnswer(env, q);
      return json({ ok: true, q, mode: verdict.mode, why: verdict.why, ...a });
    }

    if (req.method === 'GET' && url.pathname === '/log') {
      if (!probeOk && (!expected || secret !== expected)) return json({ ok: false, error: 'forbidden' }, 403);
      let stored = [];
      if (env.LOG) {
        try {
          const list = await env.LOG.list({ prefix: 'u:', limit: 1000 });
          const keys = list.keys.map((k) => k.name).sort().slice(-MAX_LOG);
          stored = (await Promise.all(keys.map((k) => env.LOG.get(k)))).filter(Boolean);
        } catch (e) {
          stored = [];
        }
      }
      return json({ ok: true, memory_count: LOG.length, stored_count: stored.length, log: LOG, stored });
    }

    if (req.method !== 'POST') return json({ ok: false, error: 'method not allowed' }, 405);

    if (!expected || secret !== expected) return json({ ok: false, error: 'forbidden' }, 403);

    let update;
    try {
      update = await req.json();
    } catch {
      return json({ ok: false, error: 'bad json' }, 400);
    }

    const msg = update.message || update.edited_message || null;
    if (!msg || !msg.chat || typeof msg.chat.id !== 'number') {
      return json({ ok: true, ignored: true });
    }

    const receivedAt = Date.now();
    const text = typeof msg.text === 'string' ? msg.text.trim().slice(0, 1000) : '';
    const verdict = classify(text);

    // instructions and tasks: no reply at all, a person answers those
    if (verdict.mode === 'silent') {
      const quiet = {
        received_at: new Date(receivedAt).toISOString(),
        chat_id: msg.chat.id,
        from: (msg.from && (msg.from.first_name || msg.from.username)) || null,
        text: text.slice(0, 300),
        source: 'silent',
        why: verdict.why,
      };
      LOG.push(quiet);
      if (LOG.length > MAX_LOG) LOG.shift();
      console.log('silent', JSON.stringify(quiet));
      if (env.LOG) {
        try {
          await env.LOG.put('u:' + String(receivedAt).padStart(15, '0') + ':' + update.update_id, JSON.stringify(quiet), { expirationTtl: 604800 });
        } catch (e) {
          console.log('kv write failed', String(e));
        }
      }
      return json({ ok: true, silent: true, why: verdict.why });
    }

    let a = { source: 'greeting', ms: 0 };
    let answer = env.WELCOME_TEXT || WELCOME;
    if (verdict.why !== 'greeting') {
      // show "typing" immediately; it runs while the answer is being written
      const typing = tg(env.TELEGRAM_BOT_TOKEN, 'sendChatAction', { chat_id: msg.chat.id, action: 'typing' });
      const work = verdict.mode === 'shop' ? answerFor(env, text) : socialAnswer(env, text);
      const [res] = await Promise.all([work, typing]);
      a = res;
      answer = a.reply || env.FALLBACK_TEXT || FALLBACK;
    }

    const sent = await tg(env.TELEGRAM_BOT_TOKEN, 'sendMessage', {
      chat_id: msg.chat.id,
      text: answer,
      reply_parameters: { message_id: msg.message_id, allow_sending_without_reply: true },
    });

    const entry = ({
      received_at: new Date(receivedAt).toISOString(),
      telegram_sent_at: msg.date ? new Date(msg.date * 1000).toISOString() : null,
      chat_id: msg.chat.id,
      from: (msg.from && (msg.from.first_name || msg.from.username)) || null,
      text,
      source: a.source,
      why: verdict.why,
      model: a.model || null,
      matched: a.matched === undefined ? null : a.matched,
      answer_ms: a.ms,
      answer_error: a.error || null,
      reply: answer.slice(0, 400),
      replied: sent.ok,
      tg_status: sent.status,
      tg_ms: sent.ms,
      total_ms: Date.now() - receivedAt,
      error: sent.ok ? null : (sent.data && sent.data.description) || sent.error || null,
    });
    LOG.push(entry);
    if (LOG.length > MAX_LOG) LOG.shift();
    console.log('update', JSON.stringify(entry));
    if (env.LOG) {
      try {
        await env.LOG.put('u:' + String(receivedAt).padStart(15, '0') + ':' + update.update_id, JSON.stringify(entry), { expirationTtl: 604800 });
      } catch (e) {
        console.log('kv write failed', String(e));
      }
    }

    return json({ ok: true, replied: sent.ok, source: entry.source, answer_ms: entry.answer_ms, total_ms: entry.total_ms });
  },
};
