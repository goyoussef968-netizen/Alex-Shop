/* reset.js: شاشة تعيين كلمة سر جديدة. التوكن بيوصل من لينك الإيميل (?t=...).
   الصفحة بتشيل التوكن من شريط العنوان بعد ما تقراه، وبتبعت الباسورد للـ Worker بس. */
(function () {
  function $(id) { return document.getElementById(id); }
  var form = $('formPanel'), done = $('donePanel'), bad = $('badPanel'), err = $('err'), btn = $('go');

  function token() {
    var t = '';
    try { var q = new URLSearchParams(location.search); t = q.get('t') || q.get('token') || ''; } catch (e) {}
    if (!t) { var m = /[#&]t=([^&]+)/.exec(location.hash || ''); if (m) { try { t = decodeURIComponent(m[1]); } catch (e) { t = ''; } } }
    return String(t).replace(/[^A-Za-z0-9._~-]/g, '').slice(0, 200);
  }
  var T = token();

  function show(el) { [form, done, bad].forEach(function (p) { p.classList.add('hidden'); }); el.classList.remove('hidden'); }
  function fail(msg) { err.textContent = msg; err.classList.add('show'); }
  function clearFail() { err.classList.remove('show'); err.textContent = ''; }

  if (!T) { show(bad); return; }
  // keep the token in memory only, so it does not sit in the address bar or a bookmark
  try { history.replaceState(null, '', location.pathname); } catch (e) {}

  var busy = false;
  function submit() {
    if (busy) return;
    clearFail();
    var a = $('pw1').value, b = $('pw2').value;
    if (a.length < 8) return fail('كلمة السر لازم 8 حروف أو أرقام على الأقل');
    if (a !== b) return fail('كلمتين السر مختلفين');
    busy = true; btn.disabled = true; btn.textContent = 'بنحفظ...';
    fetch('/api/password/reset', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ t: T, password: a })
    }).then(function (r) { return r.json().catch(function () { return null; }); }).then(function (d) {
      busy = false; btn.disabled = false; btn.textContent = 'حفظ كلمة السر';
      if (d && d.ok) {
        // the change logs every device out, including this one if it had a session
        try { fetch('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'logout' }) }).catch(function () {}); } catch (e) {}
        show(done); return;
      }
      var e = d && d.error;
      if (e === 'invalid' || e === 'token_invalid' || e === 'token_expired' || e === 'token_used') { show(bad); return; }
      if (e === 'weak_password') return fail('كلمة السر لازم 8 حروف أو أرقام على الأقل');
      if (e === 'slow_down' || e === 'too_many_attempts') return fail('محاولات كتير — استنى شوية وجرّب تاني');
      fail('حصلت مشكلة، جرّب تاني بعد شوية');
    }).catch(function () {
      busy = false; btn.disabled = false; btn.textContent = 'حفظ كلمة السر';
      fail('النت قطع — جرّب تاني');
    });
  }

  btn.addEventListener('click', submit);
  ['pw1', 'pw2'].forEach(function (id) {
    $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  });
  $('pw1').focus();
})();
