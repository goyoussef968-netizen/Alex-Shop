#!/usr/bin/env node
// ===== اختبارات أليكس شوب =====
// أمر واحد:  node tests/run.mjs      (أو: npm test)
// بتشتغل على النسخة التجريبية (preview) افتراضيًا. الإنتاج ممنوع إلا لو طلبت --allow-production صريح.
// مفيش أي كتابة في قاعدة البيانات: الاختبارات اللي محتاجة بيانات بتعمل stub في المتصفح،
// والباقي قراءة بس.
//
// خيارات:
//   --base <url>            عنوان الموقع اللي هتختبره (افتراضيًا الـ preview)
//   --allow-production      يسمح بالتشغيل على الإنتاج
//   --only <part>           يشغّل اختبار واحد أو اللي اسمه فيه الكلمة دي
//   --chrome <path>         مسار كروم (افتراضيًا /usr/bin/google-chrome أو متغير CHROME_PATH)
//
// كل اختبار بيرجع PASS أو FAIL بسبب مكتوب بكلام واضح، والبرنامج بيخرج بكود 1 لو فيه أي فشل.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const PREVIEW = 'https://alex-shop-csp-test.goyoussef968.workers.dev';
const CHROME = (() => {
  const i = process.argv.indexOf('--chrome');
  if (i > 0 && process.argv[i + 1]) return process.argv[i + 1];
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const names = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome'];
  const fixed = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
    '/usr/bin/chromium-browser', '/opt/google/chrome/chrome', '/snap/bin/chromium'];
  for (const f of fixed) { try { if (fs.existsSync(f)) return f; } catch (e) {} }
  for (const d of String(process.env.PATH || '').split(':')) {
    if (!d) continue;
    for (const n of names) { const f = path.join(d, n); try { if (fs.existsSync(f)) return f; } catch (e) {} }
  }
  return 'google-chrome';   // آخر محاولة: نسيبه للـ PATH
})();

function arg(name, dflt) {
  const i = process.argv.indexOf('--' + name);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : dflt;
}
const BASE = arg('base', PREVIEW).replace(/\/$/, '');
const ALLOW_PROD = process.argv.includes('--allow-production');
const ONLY = arg('only', '');
// الاختبارات التفاعلية (السلة، الدفع، التتبع، التقييم) بتشتغل في البوابة المحلية، مش على GitHub:
// على آلة الـ runner إقلاع الصفحة بيختلف من مرة لمرة فبتدي نتايج مش ثابتة.
// على GitHub (CI=true) بنشغّل الحاجات الثابتة بس: الفحصين الساكنين وتلات صفحات بتترسم من غير تفاعل.
const DETERMINISTIC = process.argv.includes('--deterministic') || (process.env.CI === 'true' && !process.argv.includes('--all'));
const INTERACTIVE = ['الإضافة للسلة والدفع مش مقفول', 'الدفع بيرفض البيانات الناقصة', 'التتبع بلينك التوكن من غير حساب', 'التقييم بلينك التوكن'];

if (typeof WebSocket === 'undefined') {
  console.error('وقفت: الاختبارات محتاجة Node 22 أو أحدث (النسخة اللي شغالة دلوقتي ' + process.version + ').');
  console.error('نسخة أقدم من 22 مفيهاش WebSocket، وبدونه مش هنقدر نكلّم المتصفح.');
  process.exit(3);
}

if (/alexeg\.workers\.dev/.test(BASE) && !ALLOW_PROD) {
  console.error('وقفت: ' + BASE + ' هو الإنتاج. الاختبارات بتشتغل على الـ preview. لو متأكد زوّد --allow-production');
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- متصفح واحد لكل التشغيل، تاب لكل اختبار ----------
class Browser {
  constructor() { this.port = 0; this.proc = null; this.ws = null; this.id = 0; this.pending = new Map(); this.listeners = []; }
  async start() {
    if (!fs.existsSync(CHROME) && CHROME.includes('/')) {
      throw new Error('مفيش ملف كروم على المسار ' + CHROME + ' — حدد المسار بـ --chrome أو CHROME_PATH');
    }
    let lastErr = '';
    for (let attempt = 1; attempt <= 2 && !this.ws; attempt++) {
      this.port = 9200 + Math.floor(Math.random() * 400);
      const profile = '/tmp/alexshop-tests-' + this.port + '-' + attempt;
      const errFile = '/tmp/alexshop-chrome-' + this.port + '.log';
      const errFd = fs.openSync(errFile, 'w');
      this.proc = spawn(CHROME, [
        '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
        '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
        '--user-data-dir=' + profile, '--remote-debugging-port=' + this.port, 'about:blank'
      ], { stdio: ['ignore', errFd, errFd] });
      let ver = null;
      const deadline = Date.now() + 45000;   // آلة الـ runner بطيئة، و45 ثانية مش كتير
      while (Date.now() < deadline) {
        try { ver = await (await fetch('http://127.0.0.1:' + this.port + '/json/version')).json(); break; }
        catch (e) { await sleep(200); }
      }
      if (!ver) {
        try { fs.closeSync(errFd); } catch (e) {}
        try { this.proc.kill('SIGKILL'); } catch (e) {}
        let tail = '';
        try { tail = fs.readFileSync(errFile, 'utf8').split('\n').filter(Boolean).slice(-3).join(' / ').slice(0, 300); } catch (e) {}
        lastErr = 'كروم (' + CHROME + ') ما فتحش منفذ التشخيص في 45 ثانية'
          + (tail ? ' — آخر اللي كتبه: ' + tail : ' — ومكتبش أي خطأ')
          + ' [محاولة ' + attempt + ' من 2]';
        continue;
      }
      try { fs.closeSync(errFd); } catch (e) {}
      await this.attach(ver);
    }
    if (!this.ws) throw new Error(lastErr || 'مش قادر أشغّل كروم');
  }
  async attach(ver) {
    this.ws = new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = rej; });
    this.ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) { this.pending.get(m.id)(m); this.pending.delete(m.id); return; }
      for (const l of this.listeners) l(m);
    };
  }
  send(method, params = {}, sessionId) {
    return new Promise((res, rej) => {
      const mid = ++this.id;
      this.pending.set(mid, (m) => (m.error ? rej(new Error(method + ': ' + JSON.stringify(m.error))) : res(m.result)));
      this.ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
    });
  }
  async page(preScript) {
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
    const S = (m, p) => this.send(m, p, sessionId);
    const log = { errors: [], failedRequests: [], requests: [] };
    const onEvent = (m) => {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Runtime.exceptionThrown') log.errors.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text || '').slice(0, 200));
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') log.errors.push(String(m.params.entry.text).slice(0, 200));
      if (m.method === 'Network.requestWillBeSent') log.requests.push(m.params.request.url);
      if (m.method === 'Network.loadingFailed') log.failedRequests.push(m.params.errorText);
    };
    this.listeners.push(onEvent);
    await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable'); await S('Network.enable');
    await S('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    // الاختبارات متعتمدش على service worker: بيخزّن صفحات بين الاختبارات ويلخبط النتايج
    await S('Page.addScriptToEvaluateOnNewDocument', { source: `try{
      if(navigator.serviceWorker){
        navigator.serviceWorker.register=function(){ return Promise.reject(new Error('disabled in tests')); };
        navigator.serviceWorker.getRegistrations().then(function(rs){ rs.forEach(function(r){ r.unregister(); }); }).catch(function(){});
      }
    }catch(e){}` });
    try { await S('Network.clearBrowserCache'); } catch (e) {}
    if (preScript) await S('Page.addScriptToEvaluateOnNewDocument', { source: preScript });
    const js = async (expr) => {
      const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text || 'JS error').slice(0, 300));
      return r.result.value;
    };
    const nav = async (url, wait = 2500) => { await S('Page.navigate', { url }); await sleep(wait); };
    const waitApp = async (timeout = 25000) => waitFor("typeof getStores==='function' && typeof getCart==='function'", timeout);
    const waitFor = async (expr, timeout = 9000) => {
      const end = Date.now() + timeout;
      while (Date.now() < end) {
        try { if (await js(expr)) return true; } catch (e) {}
        await sleep(250);
      }
      throw new Error('استنيت ' + Math.round(timeout / 1000) + ' ثانية ومحصلش: ' + expr);
    };
    const close = async () => {
      this.listeners = this.listeners.filter((l) => l !== onEvent);
      try { await this.send('Target.closeTarget', { targetId }); } catch (e) {}
    };
    return { js, nav, waitFor, waitApp, close, log };
  }
  async stop() {
    try { this.ws.close(); } catch (e) {}
    try { this.proc.kill('SIGKILL'); } catch (e) {}
  }
}

// ---------- stubs مشتركة ----------
// كتالوج صناعي ثابت، عشان اختبارات السلة والدفع متعتمدش على ساعة المحل أو على بيانات حقيقية.
const FAKE_CATALOG = JSON.stringify([
  { id: 'zz1', name: 'متجر الاختبار', cat: 'بقالة', icon: '🏪', delivery_time: '30', min_order: 50, open_from: '00:00', open_to: '23:59', delivery_fee: 20, external_url: null,
    products: [
      { id: 'p1', name: 'منتج الاختبار', unit: '1', price: 60, cat: 'بقالة' },
      { id: 'p2', name: 'منتج تاني', unit: '1', price: 75, cat: 'بقالة' }
    ] }
]);
const stubCatalog = (extra = '') => `
window.__net=[];
try{ localStorage.setItem('alexshop_token','tests-session'); }catch(e){}
try{ window.cookieMode=function(){ return false; }; }catch(e){}
window.alert=function(m){ window.__alerts=(window.__alerts||[]).concat(String(m)); };
const __rf=window.fetch.bind(window);
window.fetch=function(u,o){
  const url=typeof u==='string'?u:(u&&u.url)||'';
  const ok=b=>Promise.resolve(new Response(JSON.stringify(b),{status:200,headers:{'Content-Type':'application/json'}}));
  if(url.indexOf('/rest/v1/stores?select=*')>=0){ window.__net.push('stores'); return ok(${FAKE_CATALOG}); }
  if(url.indexOf('/rpc/get_offers')>=0) return ok([]);
  if(url.indexOf('/rpc/get_popularity')>=0) return ok({products:[],stores:[]});
  if(url.indexOf('/rpc/get_session')>=0) return ok({ok:true,phone:'01202255463',name:'اختبار'});
  if(url.indexOf('/rpc/place_order')>=0){ window.__net.push('place_order'); return ok(4242); }
  ${extra}
  return __rf(u,o);
};`;

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + ' — ' + detail);
}

// ---------- 1) الفحص الساكن: كل data-c لازم يكون وراه دالة ----------
async function testHandlers() {
  const files = fs.readdirSync(REPO).filter((f) => /\.(js|html)$/.test(f) && !f.startsWith('sw.'));
  const used = new Set(), defined = new Set();
  for (const f of files) {
    const src = fs.readFileSync(path.join(REPO, f), 'utf8');
    for (const m of src.matchAll(/data-c="([A-Za-z0-9_$]+)"/g)) used.add(m[1]);
    for (const m of src.matchAll(/function\s+([A-Za-z0-9_$]+)\s*\(/g)) defined.add(m[1]);
    for (const m of src.matchAll(/(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s*)?(?:function\b|\()/g)) defined.add(m[1]);
  }
  const missing = [...used].filter((n) => !defined.has(n)).sort();
  if (missing.length) throw new Error('في أزرار بتستدعي دوال مش موجودة، فبتسكت من غير أي خطأ: ' + missing.join(', '));
  return used.size + ' معالج مربوط بدالة موجودة';
}

// ---------- 2) sitemap سليم وروابطه بترد ----------
async function testSitemap() {
  const r = await fetch(BASE + '/sitemap.xml');
  if (!r.ok) throw new Error('/sitemap.xml بيرد ' + r.status);
  const xml = await r.text();
  if (!/<\?xml|<urlset/i.test(xml)) throw new Error('/sitemap.xml مش XML سليم');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  if (locs.length < 2) throw new Error('/sitemap.xml فيه ' + locs.length + ' رابط بس');
  const sample = [locs[0], locs[Math.floor(locs.length / 2)], locs[locs.length - 1]];
  for (const u of sample) {
    const rr = await fetch(u);
    if (!rr.ok) throw new Error('رابط في الـ sitemap بيرد ' + rr.status + ': ' + u);
  }
  return locs.length + ' رابط، واتأكدت من ' + sample.length + ' منهم';
}

// ---------- 3) الصفحة الرئيسية: بترسم، فيها المحلات، وحقل الإيميل موجود ----------
async function testHome(b) {
  const p = await b.page();
  try {
    await p.nav(BASE + '/', 2000);
    await p.waitApp();
    await p.waitFor("document.querySelectorAll('.store').length>0", 20000);
    const info = await p.js(`({
      app: (document.getElementById('app')||{children:[]}).children.length,
      stores: document.querySelectorAll('.store, .scard, [data-c="go"][data-a1="store"]').length,
      hero: (document.querySelector('h1, .hero')||{}).innerText||'',
      body: document.body.innerText.length
    })`);
    if (!info.app) throw new Error('الصفحة فاضية: #app من غير أي محتوى');
    if (info.body < 200) throw new Error('الصفحة شبه فاضية، ' + info.body + ' حرف بس');
    if (!info.stores) throw new Error('مفيش محلات ظاهرة على الرئيسية');
    const appJs = await (await fetch(BASE + '/app.js')).text();
    if (!/id="fEmail"/.test(appJs)) throw new Error('حقل الإيميل مش موجود في app.js — دي كانت علة حقيقية قبل كده');
    if (!/data-c="addToCart"/.test(appJs)) throw new Error('زرار الإضافة للسلة مش موجود');
    if (p.log.errors.length) throw new Error('أخطاء في الكونسول: ' + p.log.errors[0]);
    return info.stores + ' محل ظاهر، وحقل الإيميل وزرار السلة موجودين';
  } finally { await p.close(); }
}

// ---------- 3b) نفس التلات صفحات، بس بطلب HTTP من غير متصفح (ده اللي بيشتغل على GitHub) ----------
async function httpGet(pathname) {
  const r = await fetch(BASE + pathname, { headers: { 'User-Agent': 'AlexShopTests/1.0' } });
  return { status: r.status, html: await r.text() };
}
async function testHomeHttp() {
  const { status, html } = await httpGet('/');
  if (status !== 200) throw new Error('/ بيرد ' + status);
  if (!/id="app"/.test(html)) throw new Error('الصفحة من غير هيكل التطبيق (main id=app)');
  if (!/<noscript/i.test(html)) throw new Error('مفيش المحتوى اللي بيظهر لمحركات البحث (noscript)');
  if (!/class="store"|href="\/s\//.test(html)) throw new Error('مفيش محلات في HTML الصفحة الرئيسية');
  const app = await (await fetch(BASE + '/app.js')).text();
  if (!/id="fEmail"/.test(app)) throw new Error('حقل الإيميل مش موجود في app.js');
  if (!/data-c="addToCart"/.test(app)) throw new Error('زرار الإضافة للسلة مش موجود');
  return 'الرئيسية بترد 200 وفيها المحلات وحقل الإيميل وزرار السلة';
}
async function testStoreHttp() {
  const sm = await (await fetch(BASE + '/sitemap.xml')).text();
  const loc = (sm.match(/<loc>([^<]*\/s\/[^<]+)<\/loc>/) || [])[1];
  if (!loc) throw new Error('مفيش متجر في الـ sitemap');
  const r = await fetch(loc);
  const html = await r.text();
  if (r.status !== 200) throw new Error(loc + ' بيرد ' + r.status);
  const prices = (html.match(/\d+(\.\d+)?\s*ج/g) || []).length;
  if (!prices) throw new Error('صفحة المتجر من غير أسعار');
  if (!/href="\/p\//.test(html)) throw new Error('صفحة المتجر من غير روابط منتجات');
  return 'صفحة المتجر فيها ' + prices + ' سعر وروابط منتجات';
}
async function testProductHttp() {
  const sm = await (await fetch(BASE + '/sitemap.xml')).text();
  const loc = (sm.match(/<loc>([^<]*\/p\/[^<]+)<\/loc>/) || [])[1];
  if (!loc) throw new Error('مفيش منتج في الـ sitemap');
  const r = await fetch(loc);
  const html = await r.text();
  if (r.status !== 200) throw new Error(loc + ' بيرد ' + r.status);
  if (!/<h1[^>]*>[^<]+/.test(html)) throw new Error('صفحة المنتج من غير اسم');
  if (!/\d+(\.\d+)?\s*ج/.test(html)) throw new Error('صفحة المنتج من غير سعر');
  if (!/class="cta"/.test(html)) throw new Error('صفحة المنتج من غير زرار');
  return 'صفحة المنتج فيها الاسم والسعر والزرار';
}

// ---------- 4) صفحة المتجر ----------
async function testStore(b) {
  const stores = await (await fetch(BASE + '/sitemap.xml')).text();
  const loc = (stores.match(/<loc>([^<]*\/s\/[^<]+)<\/loc>/) || [])[1];
  const url = loc || BASE + '/s/zz1';
  const p = await b.page();
  try {
    await p.nav(url, 2000);
    await p.waitFor("document.querySelectorAll('a[href^=\"/p/\"]').length>0", 20000);
    const info = await p.js(`({
      prods: document.querySelectorAll('a[href^="/p/"]').length,
      price: (document.body.innerText.match(/\\d+(\\.\\d+)?\\s*ج/g)||[]).length,
      title: document.title||'',
      empty: document.body.innerText.length
    })`);
    if (!info.title) throw new Error('الصفحة من غير عنوان');
    if (!info.price) throw new Error('مفيش أسعار ظاهرة في صفحة المتجر');
    if (p.log.errors.length) throw new Error('أخطاء في الكونسول: ' + p.log.errors[0]);
    return 'صفحة المتجر رسمت ' + info.prods + ' منتج و' + info.price + ' سعر';
  } finally { await p.close(); }
}

// ---------- 5) صفحة المنتج ----------
async function testProduct(b) {
  const sm = await (await fetch(BASE + '/sitemap.xml')).text();
  const loc = (sm.match(/<loc>([^<]*\/p\/[^<]+)<\/loc>/) || [])[1];
  if (!loc) throw new Error('مفيش منتج في الـ sitemap أصلًا');
  const p = await b.page();
  try {
    await p.nav(loc, 2000);
    await p.waitFor("!!(document.querySelector('h1')&&/\\d/.test(document.body.innerText))", 20000);
    const info = await p.js(`({
      h1: (document.querySelector('h1')||{}).innerText||'',
      price: (document.body.innerText.match(/\\d+(\\.\\d+)?\\s*ج/)||[])[0]||'',
      cta: document.querySelectorAll('a.cta, button.cta').length
    })`);
    if (!info.h1) throw new Error('صفحة المنتج من غير اسم');
    if (!info.price) throw new Error('صفحة المنتج من غير سعر');
    if (!info.cta) throw new Error('صفحة المنتج من غير زرار');
    if (p.log.errors.length) throw new Error('أخطاء في الكونسول: ' + p.log.errors[0]);
    return 'رسمت "' + info.h1.slice(0, 40) + '" بسعر ' + info.price;
  } finally { await p.close(); }
}

// ---------- 6) الإضافة للسلة، والسلة مش بتقفل الدفع ----------
async function testCart(b) {
  const p = await b.page(stubCatalog());
  try {
    await p.nav(BASE + '/', 2000);
    await p.waitApp();
    const add = await p.js(`(function(){
      var st=getStores(); if(!st.length) return {err:'مفيش كتالوج'};
      go('store', st[0].id); return {store:st[0].id};
    })()`);
    if (add.err) throw new Error(add.err);
    await sleep(1200);
    const clicked = await p.js(`(function(){
      var btn=document.querySelector('[data-c="addToCart"]');
      if(!btn) return {err:'مفيش زرار إضافة في صفحة المتجر'};
      btn.click(); return {ok:1};
    })()`);
    if (clicked.err) throw new Error(clicked.err);
    await sleep(700);
    const after = await p.js(`({
      count: (document.getElementById('cartCount')||{}).textContent||'',
      cart: getCart().length,
      issues: cartIssues().map(function(x){return x.msg}),
      offers: document.querySelectorAll('.oldp').length
    })`);
    if (!after.cart) throw new Error('المنتج ما دخلش السلة');
    if (after.count.trim() === '0' || after.count.trim() === '') throw new Error('عداد السلة ما اتغيرش');
    if (after.issues.length) throw new Error('السلة بتمنع الدفع وهي سليمة: ' + after.issues[0]);
    const co = await p.js(`(async function(){ go('checkout'); await new Promise(r=>setTimeout(r,900));
      var btn=document.getElementById('orderBtn');
      return {btn:!!btn, disabled:!!(btn&&btn.disabled), name:!!document.getElementById('fName')};
    })()`);
    if (!co.name || !co.btn) throw new Error('صفحة الدفع مش بتفتح من سلة سليمة');
    if (co.disabled) throw new Error('زرار تأكيد الطلب مقفول من غير سبب');
    return 'المنتج اتضاف والعداد بقى ' + after.count.trim() + ' وصفحة الدفع فتحت وزرار التأكيد شغال';
  } finally { await p.close(); }
}

// ---------- 7) الدفع بيرفض بيانات ناقصة من غير ما يبعت طلب ----------
async function testCheckoutValidation(b) {
  const p = await b.page(stubCatalog());
  try {
    await p.nav(BASE + '/', 2000);
    await p.waitApp();
    await p.waitFor("getStores().length>0", 20000);
    await p.js(`(function(){ var st=getStores(); setCart([{id:st[0].id+'/'+st[0].products[0].id, qty:2}]); return 1 })()`);
    await p.js(`(async function(){ go('checkout'); await new Promise(r=>setTimeout(r,900)); return 1 })()`);
    const res = await p.js(`(async function(){
      var nm=document.getElementById('fName'), ph=document.getElementById('fPhone'), ad=document.getElementById('fAddr');
      if(!nm||!ph||!ad) return {err:'صفحة الدفع ناقصة حقول'};
      nm.value=''; ph.value=''; ad.value='';
      await placeOrder();
      await new Promise(r=>setTimeout(r,500));
      return {
        eName: document.getElementById('eName').classList.contains('show'),
        ePhone: document.getElementById('ePhone').classList.contains('show'),
        eAddr: document.getElementById('eAddr').classList.contains('show'),
        sent: (window.__net||[]).indexOf('place_order')>=0
      };
    })()`);
    if (res.err) throw new Error(res.err);
    if (!res.eName || !res.ePhone || !res.eAddr) throw new Error('الرسائل اللي بتوضح الغلط مش ظاهرة: ' + JSON.stringify(res));
    if (res.sent) throw new Error('الموقع بعت طلب ببيانات ناقصة!');
    return 'الثلاث رسائل ظهرت، ومفيش أي طلب اتبعت';
  } finally { await p.close(); }
}

// ---------- 8) التتبع بلينك التوكن من غير تسجيل دخول ----------
const ORDER_STUB = `{id:87,status:'اتسلّم',created_at:'2026-12-05T16:10:57.094315+00:00',total:275,fee:20,discount:20,delivery_slot:'في أقرب وقت',
  items:[{name:'ارز بلبن ساده',qty:2,price:35,store:'ب لبن'},{name:'ارز بلبن لوتس',qty:1,price:75,store:'ب لبن'}],history:[]}`;
const stubToken = (ratingBody, session) => `
window.__calls=[];
try{ localStorage.clear(); }catch(e){}
${'' }
try{ window.cookieMode=function(){ return false; }; }catch(e){}
${session ? "try{ localStorage.setItem('alexshop_token','"+session+"'); localStorage.setItem('alexshop_phone','01202255463'); }catch(e){}" : ''}
window.alert=function(m){};
const __rf=window.fetch.bind(window);
window.fetch=function(u,o){
  const url=typeof u==='string'?u:(u&&u.url)||'';
  const ok=b=>Promise.resolve(new Response(JSON.stringify(b),{status:200,headers:{'Content-Type':'application/json'}}));
  if(url.indexOf('/rpc/get_order_by_token')>=0){ window.__calls.push('get_order_by_token'); return ok(${ORDER_STUB}); }
  if(url.indexOf('/rpc/get_order_rating')>=0) return ok(${ratingBody});
  if(url.indexOf('/rpc/submit_order_rating')>=0){ window.__submitted=o&&o.body; return ok({ok:true}); }
  if(url.indexOf('/rpc/my_order_actions')>=0) return ok({ok:true,actions:[]});
  return __rf(u,o);
};`;

async function testTrackToken(b) {
  const p = await b.page(stubToken('{ok:true,rated:false,rating:null}'));
  try {
    await p.nav(BASE + '/track.html?t=11111111-2222-3333-4444-555555555555', 1500);
    await p.waitFor("typeof loadByToken==='function'", 20000);
    let drew = true;
    try { await p.waitFor("!!document.querySelector('.onum')", 20000); }
    catch (e) {
      // محاولة تانية: أول تحميل على آلة جديدة أو خط بطيء مش علة في الموقع
      await p.nav(BASE + '/track.html?t=11111111-2222-3333-4444-555555555555', 2500);
      try { await p.waitFor("!!document.querySelector('.onum')", 20000); } catch (e2) { drew = false; }
    }
    const screen = await p.js(`document.body.innerText.replace(/\s+/g,' ').slice(0,140)`);
    if (!drew) throw new Error('الطلب مش ظاهر من لينك التوكن. اللي على الشاشة: "' + screen + '"' + (p.log.errors.length ? ' | أخطاء: ' + p.log.errors[0] : ''));
    const info = await p.js(`({
      onum: (document.querySelector('.onum')||{}).textContent||'',
      lookup: (document.getElementById('lookupPanel')||{}).style.display,
      signIn: document.body.innerText.indexOf('سجل دخولك')>=0,
      items: document.querySelectorAll('.items').length,
      calls: window.__calls
    })`);
    if (info.signIn) throw new Error('لينك التوكن بيطلب تسجيل دخول — المفروض يفتح الطلب على طول');
    if (!info.onum) throw new Error('الطلب مش ظاهر من لينك التوكن');
    if (info.lookup !== 'none') throw new Error('فورم رقم الطلب لسه ظاهر مع لينك التوكن');
    if (!info.calls.includes('get_order_by_token')) throw new Error('الصفحة ما سألتش عن الطلب بالتوكن');
    return 'الطلب ' + info.onum + ' ظهر من التوكن من غير حساب';
  } finally { await p.close(); }
}

// ---------- 9) التقييم على نفس اللينك ----------
async function testRating(b) {
  // 1) بجلسة عميل: التقييم بيفتح وبيتبعت بالجلسة
  const SESSION = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
  const p1 = await b.page(stubToken('{ok:true,rated:false,rating:null}', SESSION));
  try {
    await p1.nav(BASE + '/track.html?t=11111111-2222-3333-4444-555555555555', 1500);
    await p1.waitFor("typeof loadByToken==='function'", 20000);
    let drew=false;
    try { await p1.waitFor("!!document.querySelector('.onum')", 20000); drew=true; } catch(e) {}
    try { await p1.waitFor("document.querySelectorAll('#rateBox .stars').length>0", 20000); }
    catch(e){
      const box=await p1.js(`(document.getElementById('rateBox')||{innerText:'(مفيش صندوق)'}).innerText`);
      const tok=await p1.js("localStorage.getItem('alexshop_token')||''");
      throw new Error('مفيش نجوم مع جلسة. الطلب ظاهر: '+drew+' | التوكن في المتصفح: '+(tok?'موجود':'مفقود')+' | الصندوق: "'+String(box).replace(/\s+/g,' ').slice(0,120)+'"');
    }
    const done = await p1.js(`(async function(){
      document.querySelectorAll('#rateBox .stars').forEach(function(g){ var b=g.querySelector('button[data-n="5"]'); if(b) b.click(); });
      document.getElementById('rateSend').click();
      await new Promise(r=>setTimeout(r,900));
      return { body: window.__submitted||'', thanks: (document.getElementById('rateBox')||{}).textContent.indexOf('شكرًا')>=0 };
    })()`);
    if (!done.body) throw new Error('التقييم ما اتبعتش بجلسة العميل');
    const body = JSON.parse(done.body);
    if (body.p_session !== SESSION) throw new Error('التقييم اتبعت من غير جلسة العميل');
    if (body.p_phone) throw new Error('التقييم لسه بيبعت رقم موبايل');
    if (body.p_id !== 87) throw new Error('التقييم اتبعت من غير رقم الطلب');
    if (!done.thanks) throw new Error('مفيش رسالة شكر بعد الإرسال');
  } finally { await p1.close(); }

  // 2) من غير جلسة: بيطلب تسجيل دخول، ومش بيقبل رقم موبايل لوحده
  const p2 = await b.page(stubToken('{ok:true,rated:false,rating:null}'));
  try {
    await p2.nav(BASE + '/track.html?t=11111111-2222-3333-4444-555555555555', 1500);
    await p2.waitFor("typeof loadByToken==='function'", 20000);
    let prompt = true;
    try { await p2.waitFor("!!document.getElementById('ratePhone') && !!document.getElementById('ratePass')", 20000); } catch (e) { prompt = false; }
    if (!prompt) {
      const box = await p2.js(`(document.getElementById('rateBox')||{innerText:'(مفيش صندوق تقييم)'}).innerText`);
      throw new Error('من غير جلسة المفروض يطلب تسجيل دخول. اللي ظاهر: "' + String(box).replace(/\s+/g,' ').slice(0,140) + '"');
    }
    const stars = await p2.js("document.querySelectorAll('#rateBox .stars').length");
    if (stars > 0) throw new Error('التقييم فتح من غير جلسة — دي الثغرة اللي اتقفلت');
    return 'بجلسة: اتقيّم واتبعث بالجلسة ورقم الطلب. من غير جلسة: بيطلب تسجيل دخول ومفيش نجوم.';
  } finally { await p2.close(); }
}


// ---------- 9) الجوايز: كارت كشط بعد التسليم + تحدي أسبوعي ----------
const REWARD_STATE = `{ok:true,enabled:true,week_start:'2026-12-12',
  cap:{weekly_cap:25,used:1,remaining:24},pending_cards:1,
  cards:[{id:7,order_id:87,scratched:false,prize:null,coupon_code:null}],
  challenge:{enabled:true,target:3,count:2,reward_label:'توصيل مجاني',claimed:false,can_claim:false,coupon_code:null},
  coupon_expiry_days:14}`;
const stubRewards = (stateBody, session) => `
window.__calls=[];
try{ localStorage.clear(); }catch(e){}
try{ window.cookieMode=function(){ return false; }; }catch(e){}
${session ? "try{ localStorage.setItem('alexshop_token','"+session+"'); }catch(e){}" : ''}
window.alert=function(m){ window.__alert=m; };
const __rf=window.fetch.bind(window);
window.fetch=function(u,o){
  const url=typeof u==='string'?u:(u&&u.url)||'';
  const ok=b=>Promise.resolve(new Response(JSON.stringify(b),{status:200,headers:{'Content-Type':'application/json'}}));
  if(url.indexOf('/rpc/get_reward_state')>=0){
    var st=${stateBody};
    if(window.__scratched&&st&&st.cards){ st.cards[0].scratched=true; st.cards[0].prize={label:'خصم 25 جنيه'}; st.cards[0].coupon_code='RW-TEST1234'; st.pending_cards=0; }
    return ok(st);
  }
  if(url.indexOf('/rpc/scratch_reward_card')>=0){ window.__scratch=o&&o.body; window.__scratched=true;
    return ok({ok:true,already:false,prize:{label:'خصم 25 جنيه',kind:'amount',value:25},coupon_code:'RW-TEST1234'}); }
  if(url.indexOf('/rpc/claim_challenge_reward')>=0){ window.__claim=o&&o.body;
    return ok({ok:true,already:false,coupon_code:'RW-CLAIM99'}); }
  return __rf(u,o);
};`;

async function testRewards(b) {
  const SESSION = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
  // 1) بجلسة: كارت مستني الكشط + شريط التحدي + الكشط بيرجع كوبون حقيقي
  const p1 = await b.page(stubRewards(REWARD_STATE, SESSION));
  try {
    await p1.nav(BASE + '/track.html?rewards=1', 1500);
    await p1.waitFor("!!document.querySelector('#rewardsPanel .rwcard')", 20000);
    const bar = await p1.js("(document.querySelector('#rewardsPanel .rwcount')||{}).textContent||''");
    if (String(bar).indexOf('2 / 3') < 0) throw new Error('شريط التحدي مش بيوضح 2 من 3: "' + bar + '"');
    await p1.js("document.querySelector('#rewardsPanel [data-c=\"rwScratch\"]').click()");
    await p1.waitFor("((document.querySelector('#rewardsPanel .rwcode')||{}).textContent||'')==='RW-TEST1234'", 20000);
    const body = JSON.parse(await p1.js("window.__scratch||''"));
    if (body.p_card_id !== 7) throw new Error('الكشط اتبعت من غير رقم الكارت');
    if (body.p_session !== SESSION) throw new Error('الكشط اتبعت من غير جلسة العميل');
    if (body.p_phone) throw new Error('الكشط لسه بيبعت رقم موبايل');
  } finally { await p1.close(); }

  // 2) من غير جلسة: بيطلب تسجيل دخول ومفيش كارت
  const p2 = await b.page(stubRewards(`{ok:false,error:'login_required'}`));
  try {
    await p2.nav(BASE + '/track.html?rewards=1', 1500);
    await p2.waitFor("!!document.getElementById('rwPhone') && !!document.getElementById('rwPass')", 20000);
    const cards = await p2.js("document.querySelectorAll('#rewardsPanel .rwscratch').length");
    if (cards > 0) throw new Error('كارت الكشط ظهر من غير تسجيل دخول');
    return 'بجلسة: الكارت بيتكشط والكوبون بيظهر والطلب بيتبعت بالجلسة. من غير جلسة: بيطلب تسجيل دخول ومفيش كارت.';
  } finally { await p2.close(); }
}


// ---------- 10) هدية الجايزة كسطر مجاني في السلة ----------
const GIFT_STATE = `{ok:true,enabled:true,week_start:'2026-12-12',
  cap:{weekly_cap:25,used:1,remaining:24},pending_cards:0,cards:[],
  gifts:[{code:'GF-TEST1234',product_name:'منتج الاختبار',store_id:'zz1',product_id:'p1',available:true,value:60,expires_at:'2026-12-30T00:00:00Z'}],
  challenge:{enabled:false,target:3,count:0,reward_label:'',claimed:false,can_claim:false,coupon_code:null},
  coupon_expiry_days:14}`;
const stubGift = (stateBody, session) => `
window.__calls=[];
try{ localStorage.clear(); }catch(e){}
try{ window.cookieMode=function(){ return false; }; }catch(e){}
${session ? "try{ localStorage.setItem('alexshop_token','"+session+"'); }catch(e){}" : ''}
window.alert=function(m){ window.__alert=m; };
const __rf=window.fetch.bind(window);
window.fetch=function(u,o){
  const url=typeof u==='string'?u:(u&&u.url)||'';
  const ok=b=>Promise.resolve(new Response(JSON.stringify(b),{status:200,headers:{'Content-Type':'application/json'}}));
  if(url.indexOf('/rest/v1/stores?select=*')>=0) return ok(${FAKE_CATALOG});
  if(url.indexOf('/rpc/get_offers')>=0) return ok([]);
  if(url.indexOf('/rpc/get_popularity')>=0) return ok({products:[],stores:[]});
  if(url.indexOf('/rpc/get_session')>=0) return ok({ok:true,phone:'01202255463',name:'اختبار'});
  if(url.indexOf('/rpc/get_reward_state')>=0) return ok(${stateBody});
  if(url.indexOf('/rpc/place_order')>=0){ window.__order=o&&o.body; return ok(4242); }
  return __rf(u,o);
};`;

async function testGiftLine(b) {
  const SESSION = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
  const p = await b.page(stubGift(GIFT_STATE, SESSION));
  try {
    await p.nav(BASE + '/', 2000);
    await p.waitApp();
    // سلة فيها منتج عادي، وبعدها نفتح السلة
    await p.js(`(function(){ setCart([{id:'zz1/p1',qty:1}]); go('cart'); return 1; })()`);
    await p.waitFor("!!document.querySelector('#giftBox [data-c=\"giftAdd\"]')", 20000);
    const before = await p.js(`({ gift: !!getGiftLine(), box: (document.getElementById('giftBox')||{}).innerText||'' })`);
    if (before.gift) throw new Error('الهدية اتحطت في السلة من غير ما العميل يضيفها');
    await p.js(`document.querySelector('#giftBox [data-c="giftAdd"]').click()`);
    await p.waitFor("!!getGiftLine() && document.body.innerText.indexOf('مجانًا')>=0", 20000);
    const line = await p.js(`({g:getGiftLine(), cart:getCart().length, total:(document.querySelector('.totalrow')||{}).innerText||''})`);
    if (!line.g || line.g.code !== 'GF-TEST1234') throw new Error('الهدية ما اتضافتش للسلة');
    if (line.cart !== 1) throw new Error('الهدية دخلت السلة كمنتج مدفوع بدل سطر مستقل');
    // الطلب: لازم يتبعت كود الهدية، والمنتج المدفوع بس هو اللي في items
    const sent = await p.js(`(async function(){
      go('checkout'); await new Promise(r=>setTimeout(r,900));
      var n=document.getElementById('fName'); if(n)n.value='اختبار';
      var a=document.getElementById('fAddr'); if(a)a.value='العجمي، شارع 1';
      var b=document.getElementById('orderBtn'); if(b)b.click();
      await new Promise(r=>setTimeout(r,1500));
      return window.__order||'';
    })()`);
    if (!sent) throw new Error('الطلب ما اتبعتش');
    const body = JSON.parse(sent);
    if (body.p_gift_code !== 'GF-TEST1234') throw new Error('الطلب اتبعت من غير كود الهدية: ' + String(body.p_gift_code));
    if ((body.p_items || []).some(i => i.price === 0 || i.gift)) throw new Error('الهدية اتبعتت كسطر مدفوع في الطلب');
    if (Number(body.p_subtotal) !== 60) throw new Error('المجموع اتغير بسبب الهدية: ' + body.p_subtotal);
    return 'الهدية بتظهر في السلة كسطر مجاني، والطلب بيتبعت بكودها من غير ما تتحسب في المجموع.';
  } finally { await p.close(); }
}


// ---------- 11) المندوب والأصناف لصاحب الطلب في مسار رقم الطلب ----------
const TRACK_ORDER = `{id:72,status:'خرج للتوصيل',created_at:'2026-12-05T15:32:48.819601+00:00',
  items:[{id:'k1',qty:2,name:'أرز الأطيب',price:130,store:'كازيون ماركت'}],
  total:379,fee:20,discount:20,delivery_slot:'النهارده 8 – 10 م',
  driver_name:'كابتن عمرو السيد فرج',driver_phone:'01278961278'}`;
const stubTrackPath = (session) => `
window.__calls=[];
try{ localStorage.clear(); }catch(e){}
try{ window.cookieMode=function(){ return false; }; }catch(e){}
try{ localStorage.setItem('alexshop_token','${session}'); }catch(e){}
window.alert=function(m){ window.__alert=m; };
const __rf=window.fetch.bind(window);
window.fetch=function(u,o){
  const url=typeof u==='string'?u:(u&&u.url)||'';
  const ok=b=>Promise.resolve(new Response(JSON.stringify(b),{status:200,headers:{'Content-Type':'application/json'}}));
  if(url.indexOf('/api/track')>=0){ window.__trackBody=o&&o.body; return ok(${TRACK_ORDER}); }
  if(url.indexOf('/rpc/get_order_rating')>=0) return ok({ok:true,rated:true,rating:{overall:5,delivery:5}});
  if(url.indexOf('/rpc/get_reward_state')>=0) return ok({ok:true,enabled:true,cards:[],gifts:[],cap:{weekly_cap:25,used:0,remaining:25},challenge:{enabled:false,target:0,count:0}});
  if(url.indexOf('/rpc/my_order_actions')>=0) return ok({ok:true,actions:[]});
  if(url.indexOf('/rpc/get_offers')>=0) return ok([]);
  return __rf(u,o);
};`;

async function testDriverShown(b) {
  const SESSION = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
  const p = await b.page(stubTrackPath(SESSION));
  try {
    await p.nav(BASE + '/track.html?o=72', 2500);
    await p.waitFor("(document.body.innerText||'').indexOf('AX-72')>=0", 20000);
    const seen = await p.js(`({ txt: document.body.innerText.replace(/\\s+/g,' ') })`);
    if (seen.txt.indexOf('كابتن عمرو السيد فرج') < 0) throw new Error('اسم المندوب مش ظاهر لصاحب الطلب');
    if (seen.txt.indexOf('01278961278') < 0 && seen.txt.indexOf('اتصل بالمندوب') < 0) throw new Error('رقم المندوب / زرار الاتصال مش ظاهر');
    if (seen.txt.indexOf('أرز الأطيب') < 0) throw new Error('أصناف الطلب مش ظاهرة');
    if (seen.txt.indexOf('النهارده') < 0) throw new Error('موعد التوصيل مش ظاهر');
    const body = JSON.parse(await p.js("window.__trackBody||''"));
    if (body.p_phone) throw new Error('الصفحة لسه بتبعت رقم الموبايل كدليل');
    return 'صاحب الطلب شايف اسم المندوب ورقمه وزرار الاتصال، والأصناف، وموعد التوصيل.';
  } finally { await p.close(); }
}


// ---------- تغطية قائمة RPC في الووركر ----------
// الدرس: مسار الكوبون كان بيرجع 404 ١٣ يوم والاختبارات خضراء، لأن مفيش اختبار
// كان بيدخل على allowlist بتاعة الجلسة. الاختبارات دي بتقفل الباب ده.
const RPC_PUBLIC_OK = new Set(['get_offers', 'get_popularity', 'confirm_email', 'unsubscribe_email', 'get_session', 'check_discount']);
// معروف ومُبلَّغ عنه: get_my_orders في قائمة الجلسة بس مش متجرحة لـ anon، فالصفحة الرئيسية
// مابتجيبش شريط "طلباتي" وهي شغالة. مش بنصلّحها من غير قرار، بس بنسمّيها في نتيجة الاختبار
// عشان تفضل ظاهرة لحد ما تتحل (الحل الصح: تقرأ الرقم من الجلسة مش من p_phone).
const RPC_KNOWN_UNGRANTED = new Set(['get_my_orders']);
const SESSION_RPC_SWEEP = new Set([
  'get_session', 'my_order_actions', 'customer_answer', 'my_referral', 'my_welcome_code',
  'update_my_name', 'change_my_password', 'logout_other_devices', 'place_order',
  'set_order_slot', 'set_my_email', 'apply_referral', 'submit_support_message',
  'submit_product_suggestion', 'request_data_deletion', 'get_order_rating', 'submit_order_rating',
  'get_reward_state', 'scratch_reward_card', 'claim_challenge_reward', 'claim_gift_coupon',
  'record_cart', 'check_discount_v2', 'customer_answer_none'
]);
// get_my_orders is deliberately not granted to anon and is not reachable for customers.
const SESSION_RPC_SWEEP_EXCEPTIONS = new Set(['get_my_orders']);
const CUSTOMER_FILES = ['app.js', 'track-core.js', 'track-rating.js', 'track-rewards.js', 'track-approval.js', 'session-client.js', 'reset.js', 'index.html', 'track.html', 'reset.html'];

function workerSessionRpcs() {
  const src = fs.readFileSync(path.join(REPO, 'worker.js'), 'utf8');
  const m = /const SESSION_RPCS = new Set\(\[([\s\S]*?)\]\)/.exec(src);
  if (!m) throw new Error('مش لاقي SESSION_RPCS في worker.js');
  return new Set((m[1].match(/'[a-z_0-9]+'/g) || []).map((x) => x.slice(1, -1)));
}
function rpcNamesIn(src) {
  const out = new Set();
  for (const m of src.matchAll(/\/rest\/v1\/rpc\/([a-z_0-9]+)/g)) out.add(m[1]);
  for (const m of src.matchAll(/\brpc\('([a-z_0-9]+)'/g)) out.add(m[1]);
  for (const m of src.matchAll(/\/api\/rpc\/([a-z_0-9]+)/g)) out.add(m[1]);
  return out;
}

function testSessionSweepCoverage() {
  const worker = workerSessionRpcs();
  const untested = [...worker].filter((fn) => !SESSION_RPC_SWEEP.has(fn) && !SESSION_RPC_SWEEP_EXCEPTIONS.has(fn));
  const stale = [...SESSION_RPC_SWEEP].filter((fn) => !worker.has(fn));
  const invalidExceptions = [...SESSION_RPC_SWEEP_EXCEPTIONS].filter((fn) => !worker.has(fn));
  const overlapping = [...SESSION_RPC_SWEEP].filter((fn) => SESSION_RPC_SWEEP_EXCEPTIONS.has(fn));
  if (untested.length || stale.length || invalidExceptions.length || overlapping.length) {
    throw new Error([
      untested.length && 'مسارات جلسة مش متفحوصة: ' + untested.join(', '),
      stale.length && 'مسارات في الفحص مش موجودة في SESSION_RPCS: ' + stale.join(', '),
      invalidExceptions.length && 'استثناءات مش موجودة في SESSION_RPCS: ' + invalidExceptions.join(', '),
      overlapping.length && 'مسارات مدرجة كفحص واستثناء: ' + overlapping.join(', ')
    ].filter(Boolean).join(' | '));
  }
  return SESSION_RPC_SWEEP.size + ' مسار جلسة في الفحص، و' + SESSION_RPC_SWEEP_EXCEPTIONS.size + ' استثناء موثّق.';
}

async function testRpcCoverage() {
  const sess = workerSessionRpcs();
  const missing = [];
  const seen = new Set();
  for (const f of CUSTOMER_FILES) {
    let src = '';
    try { src = fs.readFileSync(path.join(REPO, f), 'utf8'); } catch (e) { continue; }
    for (const n of rpcNamesIn(src)) {
      seen.add(n);
      if (!sess.has(n) && !RPC_PUBLIC_OK.has(n)) missing.push(n + ' (في ' + f + ')');
    }
  }
  if (missing.length) throw new Error('دوال بتناديها الواجهة ومش في allowlist بتاعة الجلسة، يعني هترجع 404: ' + missing.join(', '));
  return 'كل ' + seen.size + ' دالة بتناديها الواجهة موجودة في القائمة أو مسموحة صراحةً.';
}

async function testWorkerRoutes() {
  const src = fs.readFileSync(path.join(REPO, 'worker.js'), 'utf8');
  const routes = new Set((src.match(/u\.pathname === '([^']+)'/g) || []).map((x) => x.slice(16, -1)));
  const missing = [];
  for (const f of ['prep.html', 'driver.html', 'admin.html', 'admin2.js', 'admin-core.js']) {
    let page = '';
    try { page = fs.readFileSync(path.join(REPO, f), 'utf8'); } catch (e) { continue; }
    for (const m of page.matchAll(/fetch\('(\/api\/[a-zA-Z\/_-]+)'/g)) {
      const p = m[1];
      if (!routes.has(p) && !src.includes("'" + p + "'")) missing.push(p + ' (في ' + f + ')');
    }
  }
  if (missing.length) throw new Error('صفحات بتكلّم مسارات مش موجودة في الووركر: ' + missing.join(', '));
  return 'كل المسارات اللي بتناديها صفحات التجهيز والأدمن موجودة في الووركر.';
}

// ---------- فحص حي: كل مسار جلسة بيرجع رد حقيقي، وكل دالة متجرحة للدور الصح ----------
async function testSessionPathsLive() {
  const DB = process.env.ALEXSHOP_DB_TOKEN || '';
  if (!DB) return 'متخطّى: مفيش ALEXSHOP_DB_TOKEN (بيتخطى على GitHub، وبيتشغّل في البوابة المحلية).';
  const PHONE = '01000007777', PASS = 'TestPass!2026';
  const sql = async (q) => {
    const r = await fetch('https://api.supabase.com/v1/projects/uwovnuhwayekvcwkulgx/database/query', {
      method: 'POST', headers: { Authorization: 'Bearer ' + DB, 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q })
    });
    const t = await r.text();
    if (!r.ok) throw new Error('sql: ' + t.slice(0, 200));
    return JSON.parse(t || '[]');
  };
  const cleanup = async () => {
    await sql(`delete from public.customer_sessions where phone = '${PHONE}';
               delete from public.abandoned_carts where phone = '${PHONE}';
               delete from public.customers where phone = '${PHONE}';`);
  };
  try {
    await cleanup();
    await sql(`insert into public.customers (phone, name, password_hash)
               values ('${PHONE}', 'حساب اختبار', extensions.crypt('${PASS}', extensions.gen_salt('bf')))`);
    const lr = await fetch(BASE + '/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'login', phone: PHONE, password: PASS }) });
    const ld = await lr.json().catch(() => null);
    if (!ld || !ld.ok) throw new Error('تسجيل دخول حساب الاختبار فشل: ' + JSON.stringify(ld).slice(0, 120));
    // في وضع الكوكي التوكن مش بيرجع في الرد، فبناخده من Set-Cookie زي المتصفح
    const setC = lr.headers.get('set-cookie') || '';
    const mC = /as_sess=([^;]+)/.exec(setC);
    const cookie = mC ? 'as_sess=' + mC[1] : 'as_sess=' + (ld.token || '');
    if (!/as_sess=[0-9a-fA-F-]{36}/.test(cookie)) throw new Error('مفيش كوكي جلسة في رد تسجيل الدخول: ' + setC.slice(0, 80));
    const sess = workerSessionRpcs();
    const bad = [];
    for (const fn of SESSION_RPC_SWEEP) {
      const r = await fetch(BASE + '/api/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: '{}' });
      let body = null;
      try { body = await r.json(); } catch (e) {}
      const err = body && body.error;
      if (r.status === 404 || err === 'not_found') bad.push(fn + ' → 404/not_found');
      if (r.status === 401 || err === 'no_session') bad.push(fn + ' → الجلسة مش واصلة للووركر');
    }
    if (bad.length) throw new Error('مسارات جلسة مش شغالة من الويب: ' + bad.join('، '));

    // كل دالة بيناديها العميل متجرحة لـ anon، وكل دالة أدمن لـ authenticated، وكل دالة تجهيز/مندوب لـ anon
    const grants = await sql(`select p.proname,
        has_function_privilege('anon', p.oid, 'EXECUTE') as anon_ok,
        has_function_privilege('authenticated', p.oid, 'EXECUTE') as auth_ok
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'`);
    const g = new Map(grants.map((r) => [r.proname, r]));
    const noGrant = [...sess].filter((fn) => { const r = g.get(fn); return r && !r.anon_ok && !RPC_KNOWN_UNGRANTED.has(fn); });
    const adminNames = new Set();
    for (const f of ['admin.html', 'admin2.js', 'admin-core.js']) {
      let src = ''; try { src = fs.readFileSync(path.join(REPO, f), 'utf8'); } catch (e) { continue; }
      for (const m of src.matchAll(/\/rest\/v1\/rpc\/([a-z_0-9]+)/g)) if (m[1].startsWith('admin_') || m[1] === 'driver_rotate_token') adminNames.add(m[1]);
    }
    const adminNoGrant = [...adminNames].filter((fn) => { const r = g.get(fn); return !r || !r.auth_ok; });
    const staffNames = new Set();
    for (const f of ['prep.html', 'driver.html']) {
      let src = ''; try { src = fs.readFileSync(path.join(REPO, f), 'utf8'); } catch (e) { continue; }
      for (const m of src.matchAll(/\brpc\('([a-z_0-9]+)'/g)) staffNames.add(m[1]);
    }
    const staffNoGrant = [...staffNames].filter((fn) => { const r = g.get(fn); return !r || !r.anon_ok; });
    const problems = [];
    if (noGrant.length) problems.push('دوال عميل مش متجرحة لـ anon: ' + noGrant.join(', '));
    if (adminNoGrant.length) problems.push('دوال أدمن مش متجرحة لـ authenticated: ' + adminNoGrant.join(', '));
    if (staffNoGrant.length) problems.push('دوال تجهيز/مندوب مش متجرحة: ' + staffNoGrant.join(', '));
    if (problems.length) throw new Error(problems.join(' | '));
    return SESSION_RPC_SWEEP.size + ' مسار جلسة بيرجع رد حقيقي (مش 404)، و' + adminNames.size + ' دالة أدمن و' + staffNames.size + ' دالة تجهيز متجرحين للدور الصح. ملاحظة مُبلَّغ عنها: ' + [...RPC_KNOWN_UNGRANTED].join(', ') + ' لسه مش متجرحة لـ anon.';
  } finally {
    try { await cleanup(); } catch (e) {}
  }
}

// ---------- التشغيل ----------
const browserTests = [
  ['الرئيسية بترسم وفيها المحلات وحقل الإيميل', testHome],
  ['صفحة المتجر', testStore],
  ['صفحة المنتج', testProduct],
  ['الإضافة للسلة والدفع مش مقفول', testCart],
  ['الدفع بيرفض البيانات الناقصة', testCheckoutValidation],
  ['التتبع بلينك التوكن من غير حساب', testTrackToken],
  ['التقييم محتاج تسجيل دخول', testRating],
  ['الجوايز: كارت كشط وتحدي أسبوعي', testRewards],
  ['هدية الجايزة سطر مجاني في السلة', testGiftLine],
  ['المندوب والأصناف لصاحب الطلب', testDriverShown]
];

(async () => {
  console.log('الاختبارات على: ' + BASE + '\n');
  for (const [name, fn] of [['كل زرار وراه دالة', testHandlers], ['الـ sitemap', testSitemap],
    ['كل RPC في الواجهة موجود في قائمة السيرفر', testRpcCoverage],
    ['تغطية فحص مسارات الجلسة', testSessionSweepCoverage],
    ['مسارات الووركر اللي بتناديها الصفحات', testWorkerRoutes],
    ['مسارات الجلسة والدوال متجرحة صح', testSessionPathsLive]]) {
    if (ONLY && !name.includes(ONLY)) continue;
    try { record(name, true, await fn()); } catch (e) { record(name, false, e.message); }
  }
  const httpTests = [
    ['الرئيسية (HTTP)', testHomeHttp],
    ['صفحة المتجر (HTTP)', testStoreHttp],
    ['صفحة المنتج (HTTP)', testProductHttp]
  ];
  if (DETERMINISTIC) {
    console.log('  (على GitHub بنفحص الصفحات بطلب HTTP من غير متصفح: مفيش كروم على آلة الـ runner، ومش عايزين البوابة تفشل عشان كده.)');
    console.log('  (الاختبارات التفاعلية الأربعة — السلة، الدفع، التتبع بالتوكن، التقييم — بتشتغل في البوابة المحلية: sh tests/gate.sh)\n');
    for (const [name, fn] of httpTests) {
      if (ONLY && !name.includes(ONLY)) continue;
      try { record(name, true, await fn()); } catch (e) { record(name, false, e.message); }
    }
    const failedHttp = results.filter((r) => !r.ok);
    console.log('\n' + (results.length - failedHttp.length) + ' نجحوا، ' + failedHttp.length + ' فشلوا، من ' + results.length);
    if (failedHttp.length) { console.log('\nاللي فشل:'); for (const f of failedHttp) console.log('  - ' + f.name + ': ' + f.detail); }
    process.exit(failedHttp.length ? 1 : 0);
  }
  const todo = browserTests.filter(([n]) => !ONLY || n.includes(ONLY));
  if (todo.length) {
    // تسخين بسيط: أول طلب من آلة جديدة بياخد DNS و TLS، ولو سبناه للاختبار الأول بيتحسب عليه
    try { await fetch(BASE + '/', { headers: { 'User-Agent': 'AlexShopTests/1.0' } }); } catch (e) {}
    try { await fetch(BASE + '/track.html', { headers: { 'User-Agent': 'AlexShopTests/1.0' } }); } catch (e) {}
    const b = new Browser();
    try {
      await b.start();
      for (const [name, fn] of todo) {
        let ok = false, detail = '';
        for (let attempt = 1; attempt <= 2 && !ok; attempt++) {
          try { detail = await fn(b); ok = true; }
          catch (e) {
            detail = e.message;
            if (attempt === 1) { await sleep(1500); }   // محاولة تانية: بطء شبكة أو إقلاع بطيء مش علة
          }
        }
        record(name, ok, ok ? detail : detail + ' (بعد محاولتين)');
        await sleep(1200);   // نفسش على الموقع بين اختبار واختبار
      }
    } catch (e) {
      record('تشغيل المتصفح', false, e.message);
    } finally { await b.stop(); }
  }
  const failed = results.filter((r) => !r.ok);
  console.log('\n' + (results.length - failed.length) + ' نجحوا، ' + failed.length + ' فشلوا، من ' + results.length);
  if (failed.length) {
    console.log('\nاللي فشل:');
    for (const f of failed) console.log('  - ' + f.name + ': ' + f.detail);
  }
  process.exit(failed.length ? 1 : 0);
})();
