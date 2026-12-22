// alexshop-telegram — Telegram webhook receiver for @AlexShop202_bot.
// Deployed as its OWN Worker (separate from the Alex Shop site worker).
// Every POST must carry Telegram's X-Telegram-Bot-Api-Secret-Token header.
//
// The bot answers shop questions (products, prices, delivery, ordering, tracking)
// with catalog-aware answers, and ordinary conversation (greetings, "عامل ايه",
// "فينك", thanks) with a short social line. It stays silent only for instructions
// and tasks ("اعمل", "ظبط", "ابعت" ...): for those it sends one short acknowledgement
// and leaves the actual work to the human, but still logs the message.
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

// best Workers AI model that still fits the budget: the 70B fp8-fast gives the
// best Egyptian-Arabic phrasing of what Workers AI serves, and it answers a
// catalog question in about 1-2s. The two after it are only fallbacks.
const MODELS = [
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  '@cf/meta/llama-4-scout-17b-16e-instruct',
  '@cf/meta/llama-3.1-8b-instruct',
];
const ANSWER_DEADLINE_MS = 4000; // hard cap on a shop answer (thread + catalog context)
const SOCIAL_DEADLINE_MS = 1600; // small talk stays fast
const HIST_MAX = 10; // last ~10 messages per chat, both sides
const CATALOG_TTL_MS = 5 * 60 * 1000;

const PHONE = '01202255463';
const SITE = 'alex-shop.alexeg.workers.dev';

const FALLBACK =
  'معلش، مش قادر أرد دلوقتي. جرب تاني بعد لحظة، أو شوف الكتالوج على ' + SITE + ' أو كلمنا على ' + PHONE + '.';

const SOCIAL_FALLBACK = 'أنا هنا، عايز حاجة من المحل؟';

const SOCIAL_SYS = [
  'انت اللي بترد على رسايل أليكس شوب على تليجرام: بقالة وتوصيل أكل في العجمي، الإسكندرية.',
  'شخصيتك: مصري ودود وشاطر، صاحب المحل اللي عارف كل حاجة فيه. بتتكلم بالمصري زي ما الناس بتكتب: تمام، عايز، تحب، معلش، دلوقتي. مفيش فصحى ولا كلام رسمي زي "يسعدنا خدمتك".',
  'ردك سطر أو اتنين بالكتير. متكررش نفس الجملة في كل رسالة، ومتفتحش كل مرة بـ "أهلاً بيك في أليكس شوب": سلّم بس لو هو سلّم.',
  'لو الكلام مجاملة أو سؤال عن حالك، رد قصير وطبيعي، ولو مناسب اسأله عايز حاجة من المحل.',
  'متذكرش منتجات ولا أسعار ولا تفاصيل كتالوج هنا. ممنوع تخترع أي رقم أو عرض، ومتقولش انك ذكاء اصطناعي.',
  'لو الرسالة مش واضحة، اسأل سؤال قصير بدل ما تألف، ولو بتكمل كلام قديم في نفس المحادثة رد على أساسه.',
].join('\n');

const WELCOME = 'أهلاً بيك في أليكس شوب 👋\nاسألني عن المنتجات أو الأسعار أو التوصيل أو تتبع الطلب.';

const FACTS = [
  'انت اللي بترد على رسايل أليكس شوب على تليجرام: بقالة وتوصيل أكل في العجمي، الإسكندرية، وفيه تلات متاجر.',
  'شخصيتك: مصري ودود وشاطر، صاحب المحل اللي عارف كل حاجة فيه. بتتكلم بالمصري زي ما الناس بتكتب: تمام، عايز، تحب، معلش، دلوقتي. مفيش فصحى ولا كلام رسمي زي "يسعدنا خدمتك".',
  'ردك من سطر لثلاث سطور. مفيش قوايم نقط إلا لو هو طلب قايمة. إيموجي واحد بالكتير وأغلب الوقت من غيره.',
  'متفتحش كل رسالة بـ "أهلاً بيك في أليكس شوب": سلّم بس لو هو سلّم.',
  'قول الحقيقة بصراحة: لو الحاجة مش موجودة قول مش موجودة، ولو مش عارف قول هتسأل المحل. متقولش انك عملت حاجة ما عملتهاش، ومتوعدش بوقت.',
  'لو الطلب مش واضح، اسأله سؤال واحد مفيد بدل ما تخمّن.',
  'انت شايف الرسايل اللي فاتت في نفس المحادثة: لو الرسالة الجديدة بتكمل كلام قديم (زي "طيب"، "غالية شوية"، "وفيه أرخص؟")، رد على أساس اللي اتكلمتوا فيه فوق، متبدأش من الأول.',
  'معلومات ثابتة:',
  '- التوصيل 20 جنيه، جوه العجمي بس.',
  '- أقل أوردر 50 جنيه.',
  '- الدفع كاش عند الاستلام أو فودافون كاش، مفيش دفع بالكارت أونلاين.',
  '- تتبع الطلب من صفحة "تابع طلبك" في الموقع برقم الطلب ورقم الموبايل.',
  '- الموقع ' + SITE + ' فيه الكتالوج كله والأسعار.',
  '- للاستفسار أو الشكوى: ' + PHONE + '.',
  'قواعد:',
  '- متخترعش منتج ولا سعر ولا عرض ولا كمية. لو هتتكلم عن منتجات، استخدم بس اللي في القايمة تحت وبنفس سعرها بالظبط.',
  '- لو القايمة فيها أكتر من منتج مطابق، اذكر اتنين تلاتة بالاسم والسعر وسيبه يختار.',
  '- لو مفيش منتجات مطابقة، قول باختصار إيه اللي موجود في المتاجر واسأله عايز ايه بالظبط.',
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
const OFFER = ['عروض', 'عرض', 'خصم', 'كوبون', 'تخفيض', 'اوفر'];
const SITE_WORDS = ['الموقع', 'موقع', 'لينك', 'اللينك', 'اونلاين', 'أونلاين', 'المتجر', 'متجر', 'المتاجر', 'متاجر', 'السله', 'سله', 'اطلب', 'اشتري', 'اشترى'];
const INSTRUCTION = ['اعمل', 'اعملي', 'ظبط', 'ظبطلي', 'عدل', 'ابعت', 'ابعتلي', 'ضيف', 'شيل', 'غير', 'اكتب', 'رتب', 'جهز', 'نزل', 'ارفع', 'امسح', 'حدث', 'حول', 'كلم', 'رن', 'واصل', 'ابدا', 'جرب', 'راجع', 'خلي', 'سجل', 'احجز', 'حط', 'سيب', 'اقفل', 'افتح', 'شغل', 'وقف', 'صحح', 'صلح', 'نفذ', 'عايزك', 'عاوزك', 'محتاجك', 'لازم', 'مطلوب', 'خد', 'هات', 'بطل', 'ركز', 'كمل'];

// one short acknowledgement for task/instruction messages: varied, never the same
// two in a row, never a promise, never a time, never an answer to the task itself
const ACKS = [
  'تمام، شغال عليه.',
  'ماشي، هظبطها.',
  'ثواني وأرد عليك.',
  'تحت أمرك، بشوفها دلوقتي.',
  'وصلت، هبص عليها.',
  'تمام يا فندم، مستلم.',
];
let lastAck = -1;

function pickAck(updateId) {
  const n = ACKS.length;
  let i = Math.abs(Number(updateId) || 0) % n;
  if (i === lastAck) i = (i + 1) % n;
  lastAck = i;
  return ACKS[i];
}

export function classify(raw) {
  const text = String(raw || '').trim();
  if (!text) return { mode: 'none', why: 'empty' };
  if (/^\/(start|help)\b/.test(text)) return { mode: 'social', why: 'greeting' };
  const n = norm(text);
  const first = n.split(' ')[0] || '';
  const has = (list) => list.some((w) => n.includes(w));
  // "ابعتلي الموقع / هات اللينك" is a customer asking for the link, not a task
  if (/(ابعت|هات).*(لينك|الموقع)/.test(n) || /(لينك|الموقع).*(ابعت|هات)/.test(n)) return { mode: 'site', why: 'site' };
  // instructions and tasks are the only thing the bot leaves alone
  if (INSTRUCTION.some((w) => first === w || first.startsWith(w))) return { mode: 'task', why: 'instruction' };
  if (has(INSTRUCTION)) return { mode: 'task', why: 'instruction' };
  if (has(WORK)) return { mode: 'task', why: 'work-task' };
  // the site itself: browsing, the link, offers, how to order online
  if (has(OFFER)) return { mode: 'site', why: 'offers' };
  if (has(SITE_WORDS)) return { mode: 'site', why: 'site' };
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

// ---- conversation memory: last HIST_MAX messages per chat, in KV ----
async function getHistory(env, chatKey) {
  if (!env.LOG || !chatKey) return [];
  try {
    const raw = await env.LOG.get('h:' + chatKey);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.slice(-HIST_MAX) : [];
  } catch (e) {
    return [];
  }
}

async function pushHistory(env, chatKey, hist, userText, botText) {
  if (!env.LOG || !chatKey) return;
  try {
    const next = (hist || [])
      .concat([
        { r: 'u', t: String(userText).slice(0, 200) },
        { r: 'b', t: String(botText).slice(0, 200) },
      ])
      .slice(-HIST_MAX);
    await env.LOG.put('h:' + chatKey, JSON.stringify(next), { expirationTtl: 604800 });
  } catch (e) {
    console.log('history write failed', String(e));
  }
}

const turns = (hist) =>
  (hist || [])
    .filter((h) => h && h.t)
    .map((h) => ({ role: h.r === 'u' ? 'user' : 'assistant', content: String(h.t).slice(0, 240) }));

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
        pid: String(s.id) + '/' + String(p.id),
        name: String(p.name),
        price: Number(p.price),
        old: p.old ? Number(p.old) : null,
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

async function aiAnswer(env, text, cat, items, hist) {
  const started = Date.now();
  const lines = items.map((i) => `${i.name} (${i.store}) - ${i.price} ج`).join('\n');
  const stores = cat && cat.stores.length
    ? '\nالمحلات: ' + cat.stores.map((s) => `${s.name} (أقل أوردر ${s.min} ج${s.cats && s.cats.length ? '، أقسامها: ' + s.cats.join('، ') : ''})`).join(' | ')
    : '';
  const sys = FACTS + stores + '\nالقايمة (منتجات مطابقة لسؤاله):\n' + (lines || '(مفيش منتجات مطابقة)');
  const messages = [{ role: 'system', content: sys }].concat(turns(hist), [{ role: 'user', content: text.slice(0, 300) }]);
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

// ---- the site itself: link, how to order, live offers ----
const ORDER_HOWTO = 'تطلب من الموقع كده: اختار المتجر، ضيف اللي عايزه للسلة، وابعت الطلب. الدفع كاش أو فودافون كاش.\nالموقع: ' + SITE;
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

let OFF = { at: 0, list: null };

async function liveOffers() {
  if (OFF.list !== null && Date.now() - OFF.at < 60000) return OFF.list;
  const r = await fetch(SB + '/rest/v1/rpc/get_offers', {
    method: 'POST',
    headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'content-type': 'application/json' },
    body: '{}',
    cf: { cacheTtl: 60, cacheEverything: true },
  });
  if (!r.ok) throw new Error('offers');
  const list = await r.json();
  OFF = { at: Date.now(), list: Array.isArray(list) ? list : [] };
  return OFF.list;
}

function dayLabel(iso) {
  const d = new Date(String(iso || ''));
  if (!isFinite(d.getTime())) return '';
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

// fixed short answers built only from real data: the site link, how to order, and
// the offers that are actually live right now (never an invented offer)
async function siteAnswer(env, text, why) {
  const started = Date.now();
  if (why !== 'offers') return { source: 'site', ms: Date.now() - started, reply: ORDER_HOWTO };
  let rows = null;
  try {
    const [list, cat] = await Promise.all([liveOffers(), catalog()]);
    const byPid = new Map(cat.items.map((i) => [i.pid, i]));
    rows = list
      .map((o) => {
        const it = byPid.get(String(o.store_id) + '/' + String(o.product_id));
        if (!it) return null;
        const price = Number(o.offer_price);
        if (!(price > 0)) return null;
        return { name: it.name, price, was: it.price > price ? it.price : null, store: it.store, ends: dayLabel(o.ends_at) };
      })
      .filter(Boolean);
  } catch (e) {
    rows = null;
  }
  const ms = Date.now() - started;
  if (rows === null) {
    return { source: 'site', ms, reply: 'العروض بتتحدّث على الموقع: ' + SITE + '\n' + 'تطلب: اختار المتجر، ضيف للسلة، وابعت. الدفع كاش أو فودافون كاش.' };
  }
  if (!rows.length) {
    const stores = (CAT.stores || []).map((s) => s.name).join('، ');
    return { source: 'site', ms, reply: 'مفيش عروض شغالة دلوقتي، بس الكتالوج كله متاح' + (stores ? ' في ' + stores : '') + ': ' + SITE };
  }
  const top = rows.slice(0, 2).map((o) => `${o.name}${o.was ? ` بـ ${o.price} ج بدل ${o.was} ج` : ` بـ ${o.price} ج`}${o.ends ? ` لحد ${o.ends}` : ''}`).join('، و');
  return { source: 'site', ms, reply: 'فيه عرض شغال دلوقتي: ' + top + '. باقي التفاصيل على ' + SITE };
}

// small talk: one short line, no catalog, its own tighter deadline
async function socialAnswer(env, text, hist) {
  const started = Date.now();
  const messages = [{ role: 'system', content: SOCIAL_SYS }].concat(turns(hist), [{ role: 'user', content: text.slice(0, 300) }]);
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
async function answerFor(env, text, hist) {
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
  const pending = aiAnswer(env, text, cat, items, hist);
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

function safeEq(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length || !a.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const hdrSecret = req.headers.get('x-telegram-bot-api-secret-token') || req.headers.get('x-probe-key') || '';
    const querySecret = url.searchParams.get('k') || '';
    const expected = env.TELEGRAM_WEBHOOK_SECRET || '';
    const probeKey = env.PROBE_KEY || '';
    const maintSecret = hdrSecret || querySecret;
    const probeOk = safeEq(maintSecret, probeKey) || safeEq(maintSecret, expected);

    if (req.method === 'GET' && url.pathname === '/') {
      return json({ ok: true, service: 'alexshop-telegram' });
    }

    // run a question through the answerer and see the timings (header preferred; ?k= kept for maintenance checks)
    if (req.method === 'GET' && url.pathname === '/probe') {
      if (!probeOk) return json({ ok: false, error: 'forbidden' }, 403);
      const q = String(url.searchParams.get('q') || '').slice(0, 300);
      const chat = String(url.searchParams.get('chat') || '').slice(0, 40);
      const chatKey = chat ? 'probe:' + chat : '';
      const hist = await getHistory(env, chatKey);
      const verdict = classify(q);
      if (verdict.mode === 'none') return json({ ok: true, q, mode: 'none', why: verdict.why });
      if (verdict.mode === 'task') return json({ ok: true, q, mode: 'task', why: verdict.why, reply: pickAck(url.searchParams.get('id') || 0) });
      const a = verdict.mode === 'shop'
        ? await answerFor(env, q, hist)
        : verdict.mode === 'site'
          ? await siteAnswer(env, q, verdict.why)
          : await socialAnswer(env, q, hist);
      if (chatKey && a.reply) await pushHistory(env, chatKey, hist, q, a.reply);
      return json({ ok: true, q, mode: verdict.mode, why: verdict.why, hist: hist.length, ...a });
    }

    if (req.method === 'GET' && url.pathname === '/log') {
      if (!probeOk) return json({ ok: false, error: 'forbidden' }, 403);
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

    if (!safeEq(hdrSecret, expected)) return json({ ok: false, error: 'forbidden' }, 403);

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
    const chatKey = String(msg.chat.id);
    const hist = await getHistory(env, chatKey);

    // nothing to answer (no text at all)
    if (verdict.mode === 'none') return json({ ok: true, ignored: true, why: verdict.why });

    // instructions and tasks: one short acknowledgement now, the work is left to the human
    if (verdict.mode === 'task') {
      const ack = pickAck(update.update_id);
      const sent = await tg(env.TELEGRAM_BOT_TOKEN, 'sendMessage', {
        chat_id: msg.chat.id,
        text: ack,
        reply_parameters: { message_id: msg.message_id, allow_sending_without_reply: true },
      });
      const entry = {
        received_at: new Date(receivedAt).toISOString(),
        telegram_sent_at: msg.date ? new Date(msg.date * 1000).toISOString() : null,
        chat_id: msg.chat.id,
        from: (msg.from && (msg.from.first_name || msg.from.username)) || null,
        text: text.slice(0, 1000),
        source: 'ack',
        why: verdict.why,
        reply: ack,
        replied: sent.ok,
        tg_status: sent.status,
        tg_ms: sent.ms,
        total_ms: Date.now() - receivedAt,
        error: sent.ok ? null : (sent.data && sent.data.description) || sent.error || null,
      };
      LOG.push(entry);
      if (LOG.length > MAX_LOG) LOG.shift();
      console.log('ack', JSON.stringify(entry));
      if (env.LOG) {
        try {
          await env.LOG.put('u:' + String(receivedAt).padStart(15, '0') + ':' + update.update_id, JSON.stringify(entry), { expirationTtl: 604800 });
        } catch (e) {
          console.log('kv write failed', String(e));
        }
      }
      await pushHistory(env, chatKey, hist, text, ack);
      return json({ ok: true, acked: sent.ok, why: verdict.why, total_ms: entry.total_ms });
    }

    let a = { source: 'greeting', ms: 0 };
    let answer = env.WELCOME_TEXT || WELCOME;
    if (verdict.why !== 'greeting') {
      // show "typing" immediately; it runs while the answer is being written
      const typing = tg(env.TELEGRAM_BOT_TOKEN, 'sendChatAction', { chat_id: msg.chat.id, action: 'typing' });
      const work = verdict.mode === 'shop'
        ? answerFor(env, text, hist)
        : verdict.mode === 'site'
          ? siteAnswer(env, text, verdict.why)
          : socialAnswer(env, text, hist);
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

    await pushHistory(env, chatKey, hist, text, answer);
    return json({ ok: true, replied: sent.ok, source: entry.source, answer_ms: entry.answer_ms, total_ms: entry.total_ms, hist: hist.length });
  },
};
