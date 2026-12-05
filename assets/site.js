/* Hermandad Global Servicios Migratorios: old-link forwarding, language switch, menu, the "Consulta gratis" and
   "Mándenos un mensaje" panels, ZIP search, the home page photos and the row of Google reviews.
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
    // Text message and WhatsApp buttons: the greeting already typed in the message follows the language
    var links = document.querySelectorAll('[data-href-en]');
    for (var k = 0; k < links.length; k++) {
      var a = links[k];
      if (!a.hasAttribute('data-href-es')) a.setAttribute('data-href-es', a.getAttribute('href') || '');
      a.setAttribute('href', a.getAttribute('data-href-' + lang));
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

  // Two panels: "Consulta gratis" (every office phone number) and "Mándenos un mensaje" (text message or WhatsApp).
  // Without dialog support, the buttons stay plain links to the offices page.
  function setUpPanel(dialog, trigger) {
    if (!dialog || typeof dialog.showModal !== 'function') return;
    document.addEventListener('click', function (e) {
      var c = e.target.closest && e.target.closest(trigger);
      if (!c) return;
      e.preventDefault();
      var open = document.querySelector('dialog[open]');
      if (open && open !== dialog) open.close();
      root.classList.add('modal-open');
      if (!dialog.open) dialog.showModal();
    });
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
    });
    dialog.addEventListener('close', function () {
      if (!document.querySelector('dialog[open]')) root.classList.remove('modal-open');
    });
  }
  var callDialog = document.getElementById('call-dialog');
  setUpPanel(callDialog, '[data-call]');
  setUpPanel(document.getElementById('msg-dialog'), '[data-message]');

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

  // Home page photos: a new one every 6 seconds with a soft fade, dots to pick one (arrows on phones), and a pause button.
  // Nothing changes on its own when the device asks for reduced motion, while the pointer rests on the photos,
  // or while the page is in a background tab. Each photo loads only when it is next.
  var show = document.querySelector('[data-show]');
  var showControls = document.querySelector('[data-show-controls]');
  if (show && showControls) {
    var slides = show.querySelectorAll('.slide');
    var dots = showControls.querySelectorAll('[data-go]');
    var steps = showControls.querySelectorAll('[data-step]');  // phones: arrows and "3 / 13" instead of dots
    var count = showControls.querySelector('[data-count]');
    var pauseBtn = showControls.querySelector('[data-pause]');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cur = 0, want = 0, timer = null, paused = !!reduce, resting = false, prevTimer = null;
    var load = function (i) {
      var img = slides[i] && slides[i].querySelector('img[data-src]');
      if (img) { img.src = img.getAttribute('data-src'); img.removeAttribute('data-src'); }
    };
    var go = function (i) {
      i = (i + slides.length) % slides.length;
      want = i;
      load(i);
      // Show a photo only once it is ready to paint, so its words never appear over the photo before it
      var swap = function () {
        if (want !== i || i === cur) return;
        var old = slides[cur];
        for (var s = 0; s < slides.length; s++) slides[s].classList.remove('is-prev');
        old.classList.remove('is-on'); old.classList.add('is-prev'); old.setAttribute('aria-hidden', 'true');
        slides[i].classList.add('is-on'); slides[i].removeAttribute('aria-hidden');
        clearTimeout(prevTimer);
        prevTimer = setTimeout(function () { old.classList.remove('is-prev'); }, 1000);
        cur = i;
        for (var d = 0; d < dots.length; d++) dots[d].setAttribute('aria-current', d === cur ? 'true' : 'false');
        if (count) count.textContent = String(cur + 1);
        load((cur + 1) % slides.length);  // get the next photo ready
      };
      var img = slides[i].querySelector('img');
      if (img && img.decode) img.decode().then(swap, swap); else swap();
    };
    var stop = function () { clearTimeout(timer); timer = null; };
    var run = function () {
      stop();
      if (!paused && !resting && !document.hidden) timer = setTimeout(function () { go(cur + 1); run(); }, 6000);
    };
    if (slides.length > 1) {
      showControls.hidden = false;
      for (var d = 0; d < dots.length; d++) {
        dots[d].addEventListener('click', function () { go(parseInt(this.getAttribute('data-go'), 10)); run(); });
      }
      for (var st = 0; st < steps.length; st++) {
        // step from the photo already asked for, so two quick taps move two photos
        steps[st].addEventListener('click', function () { go(want + parseInt(this.getAttribute('data-step'), 10)); run(); });
      }
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.addEventListener('click', function () {
        paused = !paused;
        pauseBtn.setAttribute('aria-pressed', String(paused));
        run();
      });
      show.addEventListener('mouseenter', function () { resting = true; stop(); });
      show.addEventListener('mouseleave', function () { resting = false; run(); });
      document.addEventListener('visibilitychange', run);
      load(1);
      run();
    }
  }

  // "Ver más historias"
  var moreBtn = document.getElementById('stories-more-btn');
  if (moreBtn) {
    moreBtn.addEventListener('click', function () {
      var hidden = document.querySelectorAll('.story[hidden]');
      for (var i = 0; i < hidden.length; i++) hidden[i].hidden = false;
      moreBtn.parentNode.removeChild(moreBtn);
    });
  }

  // Google reviews: the arrows move the row of reviews by about one screen. Phones swipe instead.
  var rvList = document.getElementById('rv-list');
  if (rvList) {
    var rvPrev = document.querySelector('.rv-nav.prev');
    var rvNext = document.querySelector('.rv-nav.next');
    var rvCalm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var rvStep = function (dir) { rvList.scrollBy({ left: dir * rvList.clientWidth * 0.9, behavior: rvCalm ? 'auto' : 'smooth' }); };
    var rvUpdate = function () {
      var max = rvList.scrollWidth - rvList.clientWidth - 2;
      rvPrev.hidden = rvNext.hidden = max <= 0;
      rvPrev.disabled = rvList.scrollLeft <= 2;
      rvNext.disabled = rvList.scrollLeft >= max;
    };
    rvPrev.addEventListener('click', function () { rvStep(-1); });
    rvNext.addEventListener('click', function () { rvStep(1); });
    rvList.addEventListener('scroll', rvUpdate, { passive: true });
    window.addEventListener('resize', rvUpdate);
    rvUpdate();
  }
})();
