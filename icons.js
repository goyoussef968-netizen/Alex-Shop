/* أليكس شوب: أيقونات SVG مدمجة بدل الإيموجي.
   كل أيقونة بتاخد لون النص (currentColor)، فالوضع الداكن والفاتح شغالين من غير أي تغيير. */
(function () {
  'use strict';
  var P = {
    store: '<path d="M4 9.6V19a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9.6"/><path d="M3.1 9.6 5 4.4a1 1 0 0 1 .9-.7h12.2a1 1 0 0 1 .9.7l1.9 5.2"/><path d="M3.1 9.6h17.8"/><path d="M9.6 20v-5.6h4.8V20"/>',
    bag: '<path d="M6.3 8h11.4l-1 11.1a1 1 0 0 1-1 .9H8.3a1 1 0 0 1-1-.9L6.3 8z"/><path d="M9.5 8V6.5a2.5 2.5 0 0 1 5 0V8"/>',
    basket: '<path d="M3.6 9.6h16.8l-1.7 9.1a1.5 1.5 0 0 1-1.5 1.2H6.8a1.5 1.5 0 0 1-1.5-1.2L3.6 9.6z"/><path d="M8.2 9.6 10.6 4M15.8 9.6 13.4 4"/><path d="M10.1 13v3.8M13.9 13v3.8"/>',
    cart: '<circle cx="9.6" cy="19.4" r="1.3"/><circle cx="17.4" cy="19.4" r="1.3"/><path d="M2.9 4.1h2.2l2.3 10a1.6 1.6 0 0 0 1.6 1.2h7.6a1.6 1.6 0 0 0 1.6-1.2L20.7 7.3H6.1"/>',
    search: '<circle cx="11" cy="11" r="6.2"/><path d="m15.6 15.6 4.9 4.9"/>',
    heart: '<path d="M12 20.1s-7.2-4.4-7.2-9.3A4.1 4.1 0 0 1 12 8.2a4.1 4.1 0 0 1 7.2 2.6c0 4.9-7.2 9.3-7.2 9.3z"/>',
    user: '<circle cx="12" cy="8.4" r="3.5"/><path d="M4.9 20c1.2-3.5 3.9-5.5 7.1-5.5s5.9 2 7.1 5.5"/>',
    chat: '<path d="M4 6.4A2.4 2.4 0 0 1 6.4 4h11.2A2.4 2.4 0 0 1 20 6.4v7.1a2.4 2.4 0 0 1-2.4 2.4H9.5L4 20V6.4z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.3v2.3M12 18.4v2.3M3.3 12h2.3M18.4 12h2.3M5.9 5.9l1.6 1.6M16.5 16.5l1.6 1.6M18.1 5.9l-1.6 1.6M7.5 16.5l-1.6 1.6"/>',
    box: '<path d="M12 3.3 20 7.7v8.6L12 20.7 4 16.3V7.7l8-4.4z"/><path d="m4 7.7 8 4.4 8-4.4M12 12.1v8.6"/>',
    clock: '<circle cx="12" cy="12" r="8.2"/><path d="M12 7.5V12l3.1 1.9"/>',
    wallet: '<path d="M3.5 8.6A2.6 2.6 0 0 1 6.1 6h12.4a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6.1a2.6 2.6 0 0 1-2.6-2.6V8.6z"/><path d="M3.5 9.6h17"/><circle cx="16.6" cy="13.6" r="0.9" fill="currentColor" stroke="none"/>',
    bolt: '<path d="M13.4 2.9 5.7 13.6h5.2l-.9 7.5 8-11h-5.4l.8-7.2z"/>',
    calendar: '<rect x="3.9" y="5.7" width="16.2" height="14.4" rx="2"/><path d="M8 3.4v4.4M16 3.4v4.4M3.9 10.4h16.2"/>',
    pin: '<path d="M12 21.1s6.1-5.4 6.1-10.1A6.1 6.1 0 0 0 5.9 11c0 4.7 6.1 10.1 6.1 10.1z"/><circle cx="12" cy="10.8" r="2.2"/>',
    lock: '<rect x="5.7" y="10.6" width="12.6" height="9.3" rx="2"/><path d="M8.9 10.6V8.3a3.1 3.1 0 0 1 6.2 0v2.3"/>',
    mail: '<rect x="3.1" y="5.9" width="17.8" height="12.2" rx="2"/><path d="m3.7 7.3 8.3 5.7 8.3-5.7"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.9h5V7M6.7 7l.9 12.5a1.4 1.4 0 0 0 1.4 1.3h6a1.4 1.4 0 0 0 1.4-1.3L17.3 7"/>',
    bulb: '<path d="M9.3 18.1h5.4M10.3 20.9h3.4M12 3.1a6.1 6.1 0 0 0-3.5 11.1c.6.5.9 1.1.9 1.9h5.2c0-.8.3-1.4.9-1.9A6.1 6.1 0 0 0 12 3.1z"/>',
    share: '<path d="M12 15.5V3.7M8.3 7.4 12 3.7l3.7 3.7"/><path d="M5.5 13.6v5.1a1.4 1.4 0 0 0 1.4 1.4h10.2a1.4 1.4 0 0 0 1.4-1.4v-5.1"/>',
    phone: '<path d="M6.3 3.3h3l1.8 4.7-2.3 1.4a11.4 11.4 0 0 0 5.8 5.8l1.4-2.3 4.7 1.8v3a2 2 0 0 1-2.1 2A15.4 15.4 0 0 1 4.3 5.4a2 2 0 0 1 2-2.1z"/>',
    install: '<path d="M12 3.5v10.1M8.3 9.8 12 13.5l3.7-3.7"/><path d="M4.9 16.4v2.4a1.8 1.8 0 0 0 1.8 1.8h10.6a1.8 1.8 0 0 0 1.8-1.8v-2.4"/>',
    gift: '<rect x="3.7" y="9.7" width="16.6" height="10.2" rx="1.4"/><path d="M3.7 9.7 5.7 5.1h4.5l1.8 4.6 1.8-4.6h4.5l2 4.6M12 9.7v10.2"/>',
    fire: '<path d="M12 3.3c3.1 3.9 6.1 5.5 6.1 9.1a6.1 6.1 0 0 1-12.2 0c0-2.1 1-3.5 2.5-4.7C9.9 6.6 12 5.2 12 3.3z"/>',
    trophy: '<path d="M8.1 3.9h7.8v4.3a3.9 3.9 0 0 1-7.8 0V3.9z"/><path d="M8.1 5H5.3v1.8A3.1 3.1 0 0 0 8.4 9.9M15.9 5h2.8v1.8A3.1 3.1 0 0 1 15.6 9.9"/><path d="M12 12.1v4.3M8.9 19.9h6.2"/>',
    sparkle: '<path d="m12 3.3 1.8 5.3 5.3 1.8-5.3 1.8L12 17.5l-1.8-5.3L4.9 10.4l5.3-1.8L12 3.3z"/>',
    bot: '<rect x="6.9" y="9" width="10.2" height="7.9" rx="2.4"/><path d="M9.7 9V6.4h4.6V9M12 3.3V6.4M4.2 12.4v2.6M19.8 12.4v2.6"/><circle cx="10.3" cy="13" r="0.9" fill="currentColor" stroke="none"/><circle cx="13.7" cy="13" r="0.9" fill="currentColor" stroke="none"/>',
    bell: '<path d="M18 15.4V10a6 6 0 1 0-12 0v5.4L4.5 18h15L18 15.4z"/><path d="M9.7 21a2.5 2.5 0 0 0 4.6 0"/>',
    check: '<path d="m5.5 12.6 4.4 4.4L18.6 7.2"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    moon: '<path d="M20 14.2A8.3 8.3 0 0 1 9.9 4 8.3 8.3 0 1 0 20 14.2z"/>',
    tag: '<path d="M4.3 12 12 4.3h7.1V11.4L11.4 19.1 4.3 12z"/><circle cx="15.9" cy="8.1" r="1.2"/>',
    refresh: '<path d="M20.4 12a8.4 8.4 0 1 1-2.6-6.1"/><path d="M20.7 4.2v4.5h-4.5"/>',
    star: '<path d="m12 3.9 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.6 10l5.8-.8z"/>',
    edit: '<path d="M4.6 19.4h3.1L19 8.1a2.2 2.2 0 0 0-3.1-3.1L4.6 16.3v3.1z"/>',
    diamond: '<path d="M6.5 3.8h11l4 5.2L12 20.2 2.5 9l4-5.2z"/><path d="m2.5 9 19 0M6.5 3.8 9 9l3 11.2L15 9l2.5-5.2"/>',
    seedling: '<path d="M12 20.5v-8.2M12 15.4c0-4.2-2.4-6.3-7.2-6.3 0 4.8 2.4 7 7.2 7M12 11.8c0-4 2.4-6.1 7.2-6.1 0 4.7-2.4 6.8-7.2 6.8"/>',
    ticket: '<path d="M4 5.2h16v4a2.8 2.8 0 0 0 0 5.6v4H4v-4a2.8 2.8 0 0 0 0-5.6v-4z"/><path d="M12 7.5v1.8M12 11v1.8M12 14.5v1.8"/>',
    bike: '<circle cx="6.1" cy="17.7" r="2.7"/><circle cx="18" cy="17.7" r="2.7"/><path d="m6.1 17.7 4-7h4.2l3.7 7M9 13.7h6.5M10.1 10.7H8.6M15.8 10.7h2.1"/>',
    briefcase: '<rect x="3.5" y="7.2" width="17" height="12.6" rx="2"/><path d="M8.3 7.2V5.5a1.8 1.8 0 0 1 1.8-1.8h3.8a1.8 1.8 0 0 1 1.8 1.8v1.7M3.5 12h17M10 12v2h4v-2"/>',
    home: '<path d="m3.4 10.5 8.6-7 8.6 7"/><path d="M5.4 9.2v11h13.2v-11M9.3 20.2v-6.1h5.4v6.1"/>'
  };
  window.ICONS = P;
  window.svgIcon = function (name, cls) {
    var p = P[name];
    if (!p) return '';
    return '<svg class="svg-ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>';
  };
  function hydrate() {
    var els = document.querySelectorAll('[data-i]');
    for (var i = 0; i < els.length; i++) {
      var e = els[i], n = e.getAttribute('data-i');
      if (P[n]) e.innerHTML = window.svgIcon(n);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hydrate);
  else hydrate();
})();
