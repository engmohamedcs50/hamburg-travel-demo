/* هامبورج للسياحة — interaction layer (no dependencies) */
(function () {
  'use strict';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WA_NUMBER = '201005447782';

  /* ---------------------------------------------------------
     Preloader — CSS runs the show; this is only the safety net
     so a slow or broken asset can never trap the page.
  --------------------------------------------------------- */
  var preloader = $('#preloader');
  var bootTime = Date.now();
  function releasePreloader() {
    if (!preloader || preloader.classList.contains('pl-done')) return;
    preloader.classList.add('pl-done');
    window.setTimeout(function () {
      if (preloader && preloader.parentNode) preloader.parentNode.removeChild(preloader);
    }, 900);
  }
  window.addEventListener('load', function () {
    /* the intro keeps its 2.5s no matter how fast the assets arrive */
    window.setTimeout(releasePreloader, Math.max(0, 2600 - (Date.now() - bootTime)));
  });
  window.setTimeout(releasePreloader, 3000);

  /* ---------------------------------------------------------
     Header: solid after a little scroll, tucks away going down
  --------------------------------------------------------- */
  var header = $('#header');
  var nav = $('#nav');
  var menuBtn = $('#menuBtn');
  var lastY = window.pageYOffset || 0;
  var ticking = false;

  function onScrollFrame() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    if (header) {
      header.classList.toggle('is-solid', y > 8);
      var menuOpen = nav && nav.classList.contains('is-open');
      if (!menuOpen && y > 460 && y > lastY + 4) header.classList.add('is-hidden');
      else if (y < lastY - 4 || y < 140) header.classList.remove('is-hidden');
    }
    lastY = y;
    updatePath();
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScrollFrame); }
  }, { passive: true });

  /* ---------------------------------------------------------
     Mobile menu
  --------------------------------------------------------- */
  function closeMenu() {
    if (!nav || !menuBtn) return;
    nav.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
  }
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open && header) header.classList.remove('is-hidden');
    });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', closeMenu); });
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
    window.addEventListener('resize', function () { if (window.innerWidth > 860) closeMenu(); });
  }

  /* ---------------------------------------------------------
     Scroll reveals — short and quick so fast scrolling
     never leaves a section sitting faded
  --------------------------------------------------------- */
  var revealables = $$('[data-reveal]');
  if ('IntersectionObserver' in window && revealables.length) {
    document.documentElement.classList.add('js-ready');
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -30px 0px' });
    revealables.forEach(function (el) { revealObs.observe(el); });
    /* anything already on screen at load is revealed at once */
    window.setTimeout(function () {
      revealables.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.95 && r.bottom > 0) el.classList.add('is-in');
      });
    }, 60);
  }

  /* ---------------------------------------------------------
     Package filters — multi-category, aria-pressed
  --------------------------------------------------------- */
  var filterBtns = $$('.filter-btn');
  var pkgCards = $$('.pkg-card');
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var filter = btn.getAttribute('data-filter');
      filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      pkgCards.forEach(function (card) {
        var types = (card.getAttribute('data-type') || '').split(/\s+/);
        var show = filter === 'all' || types.indexOf(filter) !== -1;
        card.classList.toggle('is-hidden', !show);
      });
    });
  });

  /* ---------------------------------------------------------
     Booking form wiring
  --------------------------------------------------------- */
  var form = $('#bookForm');
  var done = $('#bookDone');
  var retry = $('#waRetry');
  var editBtn = $('#editReq');
  var fName = $('#fName'), fPhone = $('#fPhone'), fPackage = $('#fPackage');
  var fMonth = $('#fMonth'), fCount = $('#fCount'), fAgree = $('#fAgree');

  function fieldOf(input) { return input ? input.closest('.field') : null; }
  function setError(input, errEl, message) {
    var wrap = fieldOf(input);
    if (errEl) errEl.textContent = message || '';
    if (wrap) wrap.classList.toggle('has-error', !!message);
  }
  function nameOk() { return fName.value.trim().length >= 3; }
  function phoneOk() { return /^01[0125]\d{8}$/.test(fPhone.value.replace(/[\s-]/g, '')); }
  function packageOk() { return fPackage.value !== ''; }

  function validateName(show) {
    if (nameOk()) { setError(fName, $('#errName'), ''); return true; }
    if (show) setError(fName, $('#errName'), 'اكتب الاسم بالكامل.');
    return false;
  }
  function validatePhone(show) {
    if (phoneOk()) { setError(fPhone, $('#errPhone'), ''); return true; }
    if (show) setError(fPhone, $('#errPhone'), 'رقم مصري من 11 رقم يبدأ بـ 010 أو 011 أو 012 أو 015.');
    return false;
  }
  function validatePackage(show) {
    if (packageOk()) { setError(fPackage, $('#errPackage'), ''); return true; }
    if (show) setError(fPackage, $('#errPackage'), 'اختار البرنامج اللي يهمك.');
    return false;
  }
  function validateAgree(show) {
    if (fAgree.checked) { setError(fAgree, $('#errAgree'), ''); return true; }
    if (show) setError(fAgree, $('#errAgree'), 'لازم توافق على التواصل قبل الإرسال.');
    return false;
  }

  if (form) {
    /* revalidate as he types: an error clears the moment the value is valid */
    fName.addEventListener('input', function () { if (fieldOf(fName).classList.contains('has-error')) validateName(true); else validateName(false); });
    fPhone.addEventListener('input', function () { if (fieldOf(fPhone).classList.contains('has-error')) validatePhone(true); else validatePhone(false); });
    fPackage.addEventListener('change', function () { validatePackage(true); });
    fAgree.addEventListener('change', function () { validateAgree(true); });
    [fName, fPhone, fPackage].forEach(function (el) {
      el.addEventListener('blur', function () {
        if (el === fName) validateName(fName.value !== '');
        if (el === fPhone) validatePhone(fPhone.value !== '');
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      if (!validateName(true)) ok = false;
      if (!validatePhone(true)) ok = false;
      if (!validatePackage(true)) ok = false;
      if (!validateAgree(true)) ok = false;
      if (!ok) {
        var firstBad = $('.field.has-error input, .field.has-error select', form);
        if (firstBad) firstBad.focus();
        return;
      }

      var lines = [
        'السلام عليكم، جاي من موقع هامبورج للسياحة.',
        'الاسم: ' + fName.value.trim(),
        'الموبايل: ' + fPhone.value.trim(),
        'البرنامج: ' + fPackage.value
      ];
      if (fMonth.value) lines.push('الشهر: ' + fMonth.value);
      if (fCount.value) lines.push('عدد المسافرين: ' + fCount.value);
      var url = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(lines.join('\n'));

      if (retry) retry.setAttribute('href', url);
      form.hidden = true;
      if (done) {
        done.hidden = false;
        done.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }
      window.open(url, '_blank', 'noopener');
    });
  }

  if (editBtn) {
    editBtn.addEventListener('click', function () {
      if (done) done.hidden = true;
      if (form) {
        form.hidden = false;
        fName.focus();
      }
    });
  }

  function prefill(data) {
    if (!form) return;
    if (data.program && fPackage) fPackage.value = data.program;
    if (data.month && fMonth) fMonth.value = data.month;
    if (data.count && fCount) fCount.value = data.count;
    validatePackage(false);
    form.hidden = false;
    if (done) done.hidden = true;
    var target = document.getElementById('booking');
    if (target) target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    window.setTimeout(function () { if (fName) fName.focus({ preventScroll: true }); }, 420);
  }

  /* package card CTA → the form, program already chosen */
  $$('.pkg-cta').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var pkg = a.getAttribute('data-package');
      if (!pkg) return;
      e.preventDefault();
      prefill({ program: pkg });
    });
  });

  /* hero quick bar → the form */
  var qbGo = $('#qbGo');
  if (qbGo) {
    qbGo.addEventListener('click', function () {
      prefill({
        program: ($('#qbProgram') || {}).value || '',
        month: ($('#qbMonth') || {}).value || '',
        count: ($('#qbCount') || {}).value || ''
      });
    });
  }

  /* ---------------------------------------------------------
     The dial — services ring + manasik orbit, one panel
  --------------------------------------------------------- */
  var dialItems = $$('.dial-node, .dial-step');
  var dialDetails = $$('.dial-detail');
  function activateDial(item) {
    var id = item.getAttribute('data-detail');
    var target = document.getElementById(id);
    if (!target) return;
    dialItems.forEach(function (i) { i.setAttribute('aria-pressed', i === item ? 'true' : 'false'); });
    dialDetails.forEach(function (d) { d.classList.toggle('is-on', d === target); });
  }
  dialItems.forEach(function (item) {
    item.addEventListener('click', function () { activateDial(item); });
    item.addEventListener('focus', function () { activateDial(item); });
  });

  /* ---------------------------------------------------------
     Journey path: the dotted line fills as the section scrolls
  --------------------------------------------------------- */
  var path = $('#path');
  function updatePath() {
    if (!path) return;
    var rect = path.getBoundingClientRect();
    var vh = window.innerHeight || 800;
    var p = (vh * 0.72 - rect.top) / Math.max(rect.height, 1);
    p = Math.max(0, Math.min(1, p));
    path.style.setProperty('--p', (p * 100).toFixed(2) + '%');
  }
  if (path) { updatePath(); }

  /* ---------------------------------------------------------
     Hero video: play only while it is on screen
  --------------------------------------------------------- */
  var video = $('#heroVideo');
  var media = $('.hero-media');
  if (video) {
    video.muted = true;
    var tryPlay = function () {
      var p = video.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () { if (media) media.classList.add('no-video'); });
      }
    };
    video.addEventListener('error', function () { if (media) media.classList.add('no-video'); });
    if (!reduce) {
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) tryPlay();
            else video.pause();
          });
        }, { threshold: 0.15 }).observe(video);
      } else {
        tryPlay();
      }
    }
  }

  /* ---------------------------------------------------------
     Floating WhatsApp: step out of the way over the footer
  --------------------------------------------------------- */
  var fab = $('#fabWa');
  var footer = $('.footer');
  var hero = $('.hero');
  if (fab && footer && 'IntersectionObserver' in window) {
    var overFooter = false, overHero = false;
    var syncFab = function () { fab.classList.toggle('is-out', overFooter || overHero); };
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { overFooter = entry.isIntersecting; syncFab(); });
    }, { threshold: 0.1 }).observe(footer);
    /* the hero, the dial and the booking block each carry their own call to action:
       the floating button steps aside there so it never sits on their copy */
    var busy = [hero, $('#services'), $('#booking')].filter(Boolean);
    var busyHits = new Map();
    var syncBusy = function () {
      var any = false;
      busyHits.forEach(function (v) { if (v) any = true; });
      overHero = any;
      syncFab();
    };
    busy.forEach(function (section) {
      busyHits.set(section, false);
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          busyHits.set(section, entry.intersectionRatio > 0.18);
          syncBusy();
        });
      }, { threshold: [0, 0.18, 0.5] }).observe(section);
    });
  }

  /* ---------------------------------------------------------
     Small stuff
  --------------------------------------------------------- */
  var year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  window.addEventListener('resize', updatePath, { passive: true });
  window.addEventListener('load', updatePath);
})();
