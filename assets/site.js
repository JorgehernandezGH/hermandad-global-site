/* Hermandad Global Servicios Migratorios: old-link forwarding, language switch, menu, "Consulta gratis" panel and ZIP search.
   The site opens in Spanish. The chosen language is kept only for this browser tab
   (sessionStorage), so it stays the same while the visitor moves between pages. */
(function () {
  var site = document.getElementById('site');
  var root = document.documentElement;

  // Sections that used to live on the home page now have pages of their own. Old links such as
  // hermandadglobal.org/#privacy (for example one given to USCIS) are sent on to the new page.
  var SITE_ROOT = (function () {
    var s = document.currentScript && document.currentScript.src;
    return s ? s.replace(/assets\/site\.js(?:[?#].*)?$/, '') : '/';
  })();
  var MOVED = { privacy: 'privacidad/', terms: 'terminos/', legal: 'privacidad/', services: 'servicios/', how: 'servicios/#how',
    classes: 'clases/', stories: 'historias/', history: 'nuestra-historia/', team: 'nuestra-historia/#team',
    visit: 'oficinas/', social: 'oficinas/#social' };
  function movedTo(hash) {
    var id = (hash || '').replace(/^#/, '');
    if (!id || !Object.prototype.hasOwnProperty.call(MOVED, id)) return null;
    var el = document.getElementById(id);
    if (el && !el.hasAttribute('data-moved')) return null;  // that section is on this page
    return SITE_ROOT + MOVED[id];
  }
  var movedNow = movedTo(location.hash);
  if (movedNow) { location.replace(movedNow); return; }
  window.addEventListener('hashchange', function () { var t = movedTo(location.hash); if (t) location.replace(t); });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    var t = a && movedTo(a.getAttribute('href'));
    if (t) { e.preventDefault(); location.href = t; }
  });

  function setLang(lang) {
    if (lang !== 'en') lang = 'es';
    site.setAttribute('data-lang', lang);
    root.setAttribute('lang', lang);
    var t = root.getAttribute('data-title-' + lang);
    if (t) document.title = t;
    var btns = document.querySelectorAll('[data-set-lang]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', String(btns[i].getAttribute('data-set-lang') === lang));
    }
    var alts = document.querySelectorAll('[data-alt-en]');
    for (var j = 0; j < alts.length; j++) {
      var el = alts[j];
      if (!el.hasAttribute('data-alt-es')) el.setAttribute('data-alt-es', el.getAttribute('alt') || '');
      el.setAttribute('alt', el.getAttribute('data-alt-' + lang));
    }
    try { sessionStorage.setItem('hg-lang', lang); } catch (e) {}
  }

  var start = 'es';
  var m = /[?&]lang=(en|es)\b/.exec(location.search);
  if (m) start = m[1];
  else { try { start = sessionStorage.getItem('hg-lang') || 'es'; } catch (e) {} }
  setLang(start);

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-set-lang]');
    if (b) setLang(b.getAttribute('data-set-lang'));
  });

  // Mobile menu
  var menuBtn = document.getElementById('menu-btn');
  var mnav = document.getElementById('mnav');
  if (menuBtn && mnav) {
    menuBtn.addEventListener('click', function () {
      var open = mnav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    mnav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { mnav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
    });
  }

  // "Llámenos" panel with every office phone number
  var callDialog = document.getElementById('call-dialog');
  var canDialog = callDialog && typeof callDialog.showModal === 'function';
  document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('[data-call]');
    if (!c || !canDialog) return;
    e.preventDefault();
    root.classList.add('modal-open');
    callDialog.showModal();
  });
  if (callDialog) {
    callDialog.addEventListener('click', function (e) {
      if (e.target === callDialog || e.target.closest('[data-close]')) callDialog.close();
    });
    callDialog.addEventListener('close', function () { root.classList.remove('modal-open'); });
  }

  // "Consulta gratis": closest office from a ZIP code, in the panel, on the home page and on the offices page.
  // It all happens here in the page: the ZIP code is never sent, saved or added to the address bar.
  function officeFor(zip) {
    var n = parseInt(zip, 10), t = window.HG_ZIPS;
    for (var i = 0; i < t.length; i++) {
      if (n >= t[i][0] && n < t[i][0] + t[i][1].length) return t[i][1].charAt(n - t[i][0]);
    }
    // Outside Texas and New Mexico: the western states go to El Paso, everyone else to Dallas.
    return /^[89]/.test(zip) ? 'a' : 'd';
  }
  function setUpFinder(box) {
    var form = box.querySelector('form'), input = box.querySelector('.zip-input'), result = box.querySelector('.zip-result');
    if (!form || !input || !result) return;
    if (!window.HG_ZIPS) { box.hidden = true; return; }
    function clear() {
      var parts = result.querySelectorAll('[data-msg], [data-office]');
      for (var i = 0; i < parts.length; i++) parts[i].hidden = true;
    }
    function show(zip) {
      clear();
      if (!/^\d{5}$/.test(zip)) { result.querySelector('[data-msg="bad"]').hidden = false; return; }
      var code = officeFor(zip);
      var far = code !== code.toUpperCase();  // lowercase letter: far from every office
      result.querySelector('[data-msg="' + (far ? 'far' : 'near') + '"]').hidden = false;
      var card = result.querySelector('[data-office="' + code.toUpperCase() + '"]');
      if (card) {
        card.hidden = false;
        if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) input.blur();
        if (card.scrollIntoView) card.scrollIntoView({ block: 'nearest' });
      }
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); show(input.value.replace(/\D/g, '')); });
    input.addEventListener('input', function () {
      var v = input.value.replace(/\D/g, '').slice(0, 5);
      if (v !== input.value) input.value = v;
      if (v.length === 5) show(v); else clear();
    });
    if (callDialog && callDialog.contains(box)) callDialog.addEventListener('close', function () { input.value = ''; clear(); });
  }
  var finders = document.querySelectorAll('[data-zip-finder]');
  for (var f = 0; f < finders.length; f++) setUpFinder(finders[f]);

  // "Ver más historias"
  var moreBtn = document.getElementById('stories-more-btn');
  if (moreBtn) {
    moreBtn.addEventListener('click', function () {
      var hidden = document.querySelectorAll('.story[hidden]');
      for (var i = 0; i < hidden.length; i++) hidden[i].hidden = false;
      moreBtn.parentNode.removeChild(moreBtn);
    });
  }
})();
