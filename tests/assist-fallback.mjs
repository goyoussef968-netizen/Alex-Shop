// اختبارات offline لمساعد التسوق: ردود أسئلة الدعم وترتيب نتائج البحث.
// شغّله بـ: node tests/assist-fallback.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const src = fs.readFileSync(new URL('../worker.js', import.meta.url), 'utf8');
const tmp = path.join(os.tmpdir(), 'alexshop-worker-' + Date.now() + '.mjs');
fs.writeFileSync(tmp, src);
const { supportIntents, searchFallback } = await import(pathToFileURL(tmp).href);
fs.unlinkSync(tmp);

const norm = s => String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
const mk = (store, name, price, cat) => ({ pid: store + '/' + name, name, unit: '', price, old: null, store, cat, n: norm(name + ' ' + cat) });

// نفس شكل الكتالوج الحقيقي حوالين كلمة "أرز"
const items = [
  mk('ب لبن', 'ارز بلبن ساده', 35, 'رز بلبن'),
  mk('ب لبن', 'ارز بلبن مكسرات', 70, 'رز بلبن'),
  mk('ب لبن', 'قشطوطة أرز بلبن كريمة', 80, 'قشطوطة'),
  mk('كازيون ماركت', 'أرز الأطيب', 139.95, 'بقالة'),
  mk('كرم الشام', 'ساندوتش شاورما دجاج كبير', 135, 'ساندويتشات')
];
const meta = [
  { name: 'ب لبن', min: 50, fee: 20, from: null, to: null },
  { name: 'كازيون ماركت', min: 50, fee: 20, from: null, to: null },
  { name: 'كرم الشام', min: 50, fee: 20, from: null, to: null }
];
const cat = { items, meta };

let fails = 0;
const ok = (cond, label, extra) => { if (cond) console.log('  ok   ' + label); else { fails++; console.log('  FAIL ' + label + (extra ? ' :: ' + extra : '')); } };

console.log('ردود أسئلة الدعم:');
const cases = [
  ['فين طلبي', 'tracking', 'تابع طلبك'],
  ['التوصيل بكام', 'delivery', '20 جنيه'],
  ['الحد الأدنى كام', 'minimum', '50 جنيه'],
  ['بتقبلوا فيزا', 'payment', 'كاش عند الاستلام'],
  ['بتفتحوا امتى', 'hours', 'طول اليوم']
];
for (const [q, kind, must] of cases) {
  const r = supportIntents(q, cat);
  ok(!!r, `"${q}" بيرجّع رد`, r ? '' : 'null');
  if (!r) continue;
  ok(r.kind === kind, `"${q}" نوعه ${kind}`, r.kind);
  ok(typeof r.reply === 'string' && r.reply.includes(must), `"${q}" الرد فيه "${must}"`, r.reply);
}
console.log('ترتيب البحث:');
const arz = searchFallback(items, 'عايز أرز');
ok(arz.length > 0, 'البحث عن "عايز أرز" بيرجّع نتايج');
ok(arz[0] && arz[0].name === 'أرز الأطيب', '"عايز أرز" أول نتيجة أرز الأطيب', arz[0] && arz[0].name);
ok(supportIntents('عايز أرز', cat) === null, '"عايز أرز" مش بيتلخبط مع أسئلة الدعم');
ok(supportIntents('عايز شاورما', cat) === null, '"عايز شاورما" مش بيتلخبط مع أسئلة الدعم');
console.log(fails ? `\n${fails} فشل` : '\nكله تمام');
process.exit(fails ? 1 : 0);
