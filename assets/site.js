/* Hermandad Global Servicios Migratorios: old-link forwarding, language switch, menu, the "Consulta gratis" and
   "Mándenos un mensaje" panels, ZIP search, the home page photos and the row of Google reviews.
   The site opens in Spanish. The chosen language is kept only for this browser tab
   (sessionStorage), so it stays the same while the visitor moves between pages. */
(function () {
  var site = document.getElementById('site');
  var root = document.documentElement;
  var rot = null;  // the header name that takes turns with countries (set up further down)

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
    if (rot) rot.refresh();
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

  // The name in the header: "Hermandad Global" takes turns with other Latin American countries (Hermandad México,
  // Hermandad Honduras, ...), each painted in the colors of its flag, and the official name, Global, comes back after
  // every three. It plays one round of about a minute and then rests on "Global", so nothing keeps moving while someone
  // reads. Moving the pointer over the logo plays it again. It never plays when the device asks for reduced motion, on
  // very narrow phones or in a background tab. A country that would not fit on one line beside "Hermandad" is shown a
  // little smaller, or skipped, so the header never grows taller. The page text always says "Global", and screen
  // readers always hear "Hermandad Global" (aria-label on the link).
  (function () {
    var word = document.querySelector('.brand-word[data-rot-es]');
    if (!word || !word.animate || !window.matchMedia) return;
    var inner = word.querySelector('.bw-in');
    var box = word.parentNode;  // the name line, "Hermandad" + the word
    var stripes = function (spec) {  // "006847,FFFFFF,CE1126:2" -> the flag's colors, left to right, with hard edges
      var cols = spec.split(','), ws = [], sum = 0, at = 0, parts = [], i, p;
      for (i = 0; i < cols.length; i++) {
        p = cols[i].split(':');
        cols[i] = '#' + p[0]; ws[i] = p[1] ? parseFloat(p[1]) : 1; sum += ws[i];
      }
      for (i = 0; i < cols.length; i++) {
        parts.push(cols[i] + ' ' + at.toFixed(2) + '%');
        at += ws[i] / sum * 100;
        parts.push(cols[i] + ' ' + at.toFixed(2) + '%');
      }
      return 'linear-gradient(90deg, ' + parts.join(', ') + ')';
    };
    var names = { es: word.getAttribute('data-rot-es').split('|'), en: word.getAttribute('data-rot-en').split('|') };
    var flags = word.getAttribute('data-rot-flag').split('|').map(stripes);
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    var wide = window.matchMedia('(min-width: 360px)');
    var seq = [], pos = 0, shown = -1, timer = null;
    for (var i = 0; i < names.es.length; i++) {
      seq.push(i);
      if ((i + 1) % 3 === 0 || i === names.es.length - 1) seq.push(-1);  // -1 is the official name
    }
    var text = function (idx) { return idx < 0 ? 'Global' : names[site.getAttribute('data-lang') === 'en' ? 'en' : 'es'][idx]; };
    var look = function (el, idx) {  // Global stays navy; a country is painted in the colors of its flag
      if (idx < 0) { el.classList.remove('is-flag'); el.style.removeProperty('--flag'); }
      else { el.classList.add('is-flag'); el.style.setProperty('--flag', flags[idx]); }
    };
    var wrapped = function () {  // did the word fall to a second line?
      return word.offsetTop - box.offsetTop > (parseFloat(getComputedStyle(box).lineHeight) || 20) * 0.6;
    };
    var fits = function () {  // on the same line as "Hermandad": at full size, or a little smaller (down to 80%)
      for (var s = 1; s >= 0.79; s -= 0.05) {
        inner.style.fontSize = s < 0.999 ? s.toFixed(2) + 'em' : '';
        if (!wrapped()) return true;
      }
      inner.style.fontSize = '';
      return false;
    };
    var clean = function () {
      var olds = word.querySelectorAll('.bw-out');
      for (var o = 0; o < olds.length; o++) olds[o].parentNode.removeChild(olds[o]);
    };
    var paint = function (idx) {  // show a word at once, with no movement
      clean();
      inner.textContent = text(idx);
      inner.style.fontSize = '';
      if (idx >= 0 && !fits()) { idx = -1; inner.textContent = text(idx); }
      shown = idx;
      look(inner, idx);
    };
    var swap = function (idx) {  // the old word rises and fades while the new one comes up from below
      if (idx === shown) return false;
      clean();  // never leave an old word behind
      var prev = inner.textContent, prevSize = inner.style.fontSize;
      inner.textContent = text(idx);
      inner.style.fontSize = '';
      if (idx >= 0 && !fits()) { inner.textContent = prev; inner.style.fontSize = prevSize; return false; }
      var out = document.createElement('span');
      out.className = 'bw-out'; out.setAttribute('aria-hidden', 'true');
      out.textContent = prev; out.style.fontSize = prevSize;
      look(out, shown);  // the old word keeps its own colors while it leaves
      word.appendChild(out);
      shown = idx;
      look(inner, idx);
      out.animate([{ opacity: 1, transform: 'translateY(0)', filter: 'blur(0)' }, { opacity: 0, transform: 'translateY(-.5em)', filter: 'blur(2px)' }],
        { duration: 300, easing: 'cubic-bezier(.3, 0, .7, 1)', fill: 'forwards' }).onfinish = function () { if (out.parentNode) out.parentNode.removeChild(out); };
      inner.animate([{ opacity: 0, transform: 'translateY(.5em)', filter: 'blur(2px)' }, { opacity: 1, transform: 'translateY(0)', filter: 'blur(0)' }],
        { duration: 520, delay: 140, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' });
      return true;
    };
    var hold = function (idx) { return idx < 0 ? 3200 : 1700; };  // how long a word stays: the official name a little longer
    var allowed = function () { return !calm.matches && wide.matches && !document.hidden; };
    var stop = function () { if (timer) { clearTimeout(timer); timer = null; } };
    var step = function () {
      timer = null;
      while (pos < seq.length) {  // a country that does not fit is skipped; when the round is over, rest on "Global"
        var idx = seq[pos++];
        if (swap(idx)) { timer = setTimeout(step, hold(idx)); return; }
      }
    };
    var go = function (wait) {
      stop();
      if (allowed() && pos < seq.length) timer = setTimeout(step, wait);
    };
    var recheck = function () {
      if (calm.matches || !wide.matches) { stop(); paint(-1); } else go(1200);
    };
    var watch = function (mq) { if (mq.addEventListener) mq.addEventListener('change', recheck); else if (mq.addListener) mq.addListener(recheck); };
    watch(calm); watch(wide);
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else go(1200); });
    var logo = box.parentNode;  // the link around the emblem and the name
    logo.addEventListener('mouseenter', function () {
      if (timer === null && pos >= seq.length && allowed()) { pos = 0; go(500); }
    });
    rot = { refresh: function () { paint(shown); } };
    go(2800);  // the page opens on "Global" and the first country comes after a moment
  })();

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
