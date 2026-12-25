/* theme-boot.js: بيطبّق الثيم المحفوظ (داكن/فاتح) على الصفحات اللي مش index،
   قبل ما الصفحة ترسم، عشان صفحة التتبع تبقى بنفس ثيم الموقع. */
(function () {
  'use strict';
  var KEY = 'alexshop_theme';
  var light = false;
  try { light = (localStorage.getItem(KEY) || 'dark') === 'light'; } catch (e) { light = false; }
  if (!light) return;
  document.documentElement.classList.add('light');
  function put() { try { document.body.classList.add('light'); } catch (e) {} }
  if (document.body) put();
  else document.addEventListener('DOMContentLoaded', put);
})();
