// أليكس شوب — موزّع أحداث بدل onclick/onchange داخل الصفحة، عشان نقدر نشيل unsafe-inline من CSP.
// كل عنصر معاه data-c="اسم الدالة" (+ data-on="نوع الحدث" لو مش click) (+ data-a1..data-a4 للمعاملات).
// المعاملات الخاصة: @el العنصر نفسه، @event الحدث، @val قيمته، @true/@false، @n:123 رقم.
function safeNavUrl(u){
  var s = String(u || '').trim();
  if (!s) return null;
  if (s.charAt(0) === '#') return s;
  try {
    var parsed = new URL(s, location.href);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return s;
  } catch (e) {}
  return null;
}
function goHref(u){ var ok = safeNavUrl(u); if (ok) location.href = ok; }
function removeSelf(n){ var el = this; n = Number(n || 0); while (n-- > 0 && el) el = el.parentNode; if (el && el.remove) el.remove(); }
function imgFallback(cls){ var d = document.createElement('div'); d.className = cls; d.textContent = '🛍'; if (this.replaceWith) this.replaceWith(d); }
function imgEmoji(txt){ if (this.replaceWith) this.replaceWith(document.createTextNode(txt || '🏪')); }
function aiCloseBackdrop(e){ if (e && e.target === this) aiClose(); }
function aiEnter(e){ if (e && e.key === 'Enter') aiSend(); }
function reorderStop(e, n){ if (e) e.stopPropagation(); reorder(n); }
function stopHref(e, u){ if (e) e.stopPropagation(); var ok = safeNavUrl(u); if (ok) location.href = ok; }
function aiOpenProduct(id){ aiClose(); go('product', id); }
function aiAdd(id){ addToCart(id); toast('اتضاف للسلة ✓'); }

(function(){
  var TYPES = ['click', 'change', 'input', 'keydown', 'keyup', 'submit', 'error', 'load', 'toggle'];
  var ARGS = ['a1', 'a2', 'a3', 'a4'];

  function val(v, el, e){
    if (v === '@el') return el;
    if (v === '@event') return e;
    if (v === '@val') return el.value;
    if (v === '@true') return true;
    if (v === '@false') return false;
    if (v.slice(0, 3) === '@n:'){ var n = Number(v.slice(3)); return isNaN(n) ? v.slice(3) : n; }
    return v;
  }

  function fire(el, e){
    var name = el.getAttribute('data-c');
    if (!name) return;
    var fn = window[name];
    if (typeof fn !== 'function') return;
    var args = [];
    for (var i = 0; i < ARGS.length; i++){
      var raw = el.getAttribute('data-' + ARGS[i]);
      if (raw === null) break;
      args.push(val(raw, el, e));
    }
    var r;
    try { r = fn.apply(el, args); }
    catch (err){ if (window.console && console.error) console.error('[handler ' + name + ']', err); return; }
    if (r === false || el.hasAttribute('data-prevent')) e.preventDefault();
  }

  function dispatch(e){
    var node = e.target;
    if (node && node.nodeType === 3) node = node.parentNode;
    var chain = [];
    while (node && node.getAttribute){
      if (node.getAttribute('data-c') && (node.getAttribute('data-on') || 'click') === e.type) chain.push(node);
      node = node.parentElement;
    }
    for (var i = 0; i < chain.length; i++){ fire(chain[i], e); if (e.cancelBubble) break; }
  }

  for (var i = 0; i < TYPES.length; i++){
    var t = TYPES[i];
    document.addEventListener(t, dispatch, t === 'error' || t === 'load');
  }
})();
