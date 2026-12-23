/* ============================================================
   هامبورج للسياحة — interactions
   ============================================================ */
(function () {
  'use strict';

  var doc = document;
  var html = doc.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGSAP = typeof window.gsap !== 'undefined';
  var isMobile = window.matchMedia('(max-width: 900px)').matches;

  /* ---------- demo bar height (measures wrapped text) ---------- */
  function setDemoH() {
    var b = doc.getElementById('demoBar');
    var h = (b && !html.classList.contains('demo-closed')) ? b.offsetHeight : 0;
    html.style.setProperty('--demo-h', h + 'px');
  }
  var demoBar = doc.getElementById('demoBar');
  if (demoBar) {
    var closeBtn = demoBar.querySelector('[data-demo-close]');
    if (closeBtn) closeBtn.addEventListener('click', function () {
      html.classList.add('demo-closed');
      setDemoH();
      if (hasGSAP && window.ScrollTrigger) ScrollTrigger.refresh();
    });
  }
  setDemoH();
  window.addEventListener('resize', setDemoH);
  window.addEventListener('load', setDemoH);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(setDemoH);

  /* ---------- footer year ---------- */
  var y = doc.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  /* ---------- mobile menu ---------- */
  var nav = doc.getElementById('nav');
  var menuBtn = doc.getElementById('menuBtn');
  function closeMenu() {
    if (!nav || !menuBtn) return;
    nav.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'فتح القائمة');
    doc.body.classList.remove('nav-open');
  }
  if (nav && menuBtn) {
    menuBtn.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة');
      doc.body.classList.toggle('nav-open', open);
    });
    nav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeMenu); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  }

  /* ---------- header state + progress ---------- */
  var header = doc.getElementById('header');
  var progress = doc.getElementById('scrollProgress');
  var lastY = window.scrollY;
  function onScroll() {
    var sy = window.scrollY;
    if (header) {
      header.classList.toggle('is-stuck', sy > 30);
      if (sy > 520 && sy > lastY + 4) header.classList.add('is-hidden');
      else if (sy < lastY - 4 || sy < 520) header.classList.remove('is-hidden');
    }
    if (progress) {
      var h = doc.body.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? (sy / h) * 100 : 0) + '%';
    }
    lastY = sy;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- booking form (works with or without GSAP) ---------- */
  var DRAFT_KEY = 'hamburg_demo_booking_v1';

  /* ---------- demo-only actions: nothing leaves the page ---------- */
  var toastEl = doc.getElementById('demoToast');
  var toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    requestAnimationFrame(function () { toastEl.classList.add('is-on'); });
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-on');
      setTimeout(function () { toastEl.hidden = true; }, 320);
    }, 5200);
  }

  function initDemoActions() {
    doc.querySelectorAll('[data-demo-note]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        var target = el.getAttribute('data-demo-scroll');
        if (target) {
          var t = doc.querySelector(target);
          if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        }
        showToast(el.getAttribute('data-demo-note'));
      });
    });
  }

  function initForm() {
    var form = doc.getElementById('bookForm');
    var success = doc.getElementById('bookSuccess');
    var summaryEl = doc.getElementById('successSummary');
    var echoEl = doc.getElementById('successEcho');
    var copyBtn = doc.getElementById('copyReq');
    var editBtn = doc.getElementById('editReq');
    var submitBtn = doc.getElementById('submitBtn');
    if (!form || !success) return;

    var fields = {
      name: doc.getElementById('fName'),
      phone: doc.getElementById('fPhone'),
      pkg: doc.getElementById('fPackage'),
      month: doc.getElementById('fMonth'),
      count: doc.getElementById('fCount'),
      city: doc.getElementById('fCity'),
      notes: doc.getElementById('fNotes'),
      agree: doc.getElementById('fAgree')
    };

    try {
      var draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      if (draft) {
        Object.keys(fields).forEach(function (k) {
          var el = fields[k];
          if (!el || k === 'agree') return;
          if (draft[k] != null) el.value = draft[k];
        });
      }
    } catch (e) { /* ignore */ }

    function saveDraft() {
      try {
        var d = {};
        Object.keys(fields).forEach(function (k) {
          if (fields[k] && k !== 'agree') d[k] = fields[k].value;
        });
        localStorage.setItem(DRAFT_KEY, JSON.stringify(d));
      } catch (e) { /* ignore */ }
    }
    Object.keys(fields).forEach(function (k) {
      if (fields[k] && k !== 'agree') fields[k].addEventListener('input', saveDraft);
    });

    function setErr(id, msg) {
      var el = doc.querySelector('[data-err-for="' + id + '"]');
      var input = doc.getElementById(id);
      if (el) el.textContent = msg || '';
      if (input && input.parentElement) input.parentElement.classList.toggle('has-err', !!msg);
    }

    function validate() {
      var ok = true;
      var name = (fields.name.value || '').trim();
      if (name.length < 3) { setErr('fName', 'اكتب الاسم بالكامل (3 حروف على الأقل)'); ok = false; }
      else setErr('fName', '');

      var raw = (fields.phone.value || '').replace(/[\s\-()]/g, '');
      var phone = raw.replace(/^\+?20/, '0');
      if (!/^01[0125]\d{8}$/.test(phone)) { setErr('fPhone', 'اكتب رقم موبايل مصري صحيح (11 رقم يبدأ بـ 01)'); ok = false; }
      else setErr('fPhone', '');

      if (!fields.pkg.value) { setErr('fPackage', 'اختار البرنامج أو «مش متأكد»'); ok = false; }
      else setErr('fPackage', '');

      if (!fields.agree.checked) { setErr('fAgree', 'لازم توافق على التواصل قبل الإرسال'); ok = false; }
      else setErr('fAgree', '');

      return ok;
    }

    function buildSummary() {
      var lines = [];
      lines.push('طلب حجز — هامبورج للسياحة');
      lines.push('الاسم: ' + fields.name.value.trim());
      lines.push('الموبايل: ' + fields.phone.value.trim());
      lines.push('البرنامج: ' + fields.pkg.value);
      if (fields.month.value) lines.push('الشهر المفضل: ' + fields.month.value);
      if (fields.count.value) lines.push('عدد المسافرين: ' + fields.count.value);
      if (fields.city.value.trim()) lines.push('المحافظة: ' + fields.city.value.trim());
      if (fields.notes.value.trim()) lines.push('ملاحظات: ' + fields.notes.value.trim());
      lines.push('');
      lines.push('(رسالة من الموقع — نسخة تجريبية)');
      return lines.join('\n');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validate()) {
        var firstErr = form.querySelector('.has-err input, .has-err select');
        if (firstErr) firstErr.focus();
        return;
      }
      var text = buildSummary();
      if (summaryEl) summaryEl.textContent = text;
      if (echoEl) {
        var nm = fields.name.value.trim().split(' ')[0];
        var parts = ['يا ' + nm + '، طلبك اتسجل على الصفحة دي'];
        if (fields.pkg.value) parts.push('للبرنامج: ' + fields.pkg.value);
        if (fields.month.value) parts.push('لشهر ' + fields.month.value);
        if (fields.count.value) {
          var n = fields.count.value.trim();
          parts.push(n === '1' ? 'لمسافر واحد' : 'لـ' + n + ' مسافرين');
        }
        echoEl.textContent = parts.join(' — ') + '.';
      }

      if (submitBtn) submitBtn.classList.add('is-loading');
      setTimeout(function () {
        if (submitBtn) submitBtn.classList.remove('is-loading');
        form.hidden = true;
        success.hidden = false;
        if (hasGSAP) gsap.from(success, { opacity: 0, y: 18, duration: .5, ease: 'power3.out' });
        success.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }, 550);
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var text = summaryEl ? summaryEl.textContent : '';
        var done = function () {
          var old = copyBtn.textContent;
          copyBtn.textContent = 'تم النسخ ✓';
          setTimeout(function () { copyBtn.textContent = old; }, 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(function () {});
        } else {
          var ta = doc.createElement('textarea');
          ta.value = text; doc.body.appendChild(ta); ta.select();
          try { doc.execCommand('copy'); done(); } catch (err) {}
          doc.body.removeChild(ta);
        }
      });
    }

    if (editBtn) {
      editBtn.addEventListener('click', function () {
        success.hidden = true;
        form.hidden = false;
        if (hasGSAP) gsap.from(form, { opacity: 0, duration: .35 });
        form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      });
    }

    doc.querySelectorAll('[data-package]').forEach(function (a) {
      a.addEventListener('click', function () {
        var val = a.getAttribute('data-package');
        var match = Array.prototype.slice.call(fields.pkg.options).filter(function (o) { return o.text.trim() === val; })[0];
        if (match) fields.pkg.value = match.value || match.text;
        saveDraft();
      });
    });
  }

  /* ---------- accordions ---------- */
  function initAccordions() {
    doc.querySelectorAll('.acc').forEach(function (acc) {
      var items = Array.prototype.slice.call(acc.querySelectorAll('.acc-item'));
      items.forEach(function (item) {
        var btn = item.querySelector('.acc-btn');
        var panel = item.querySelector('.acc-panel');
        var inner = item.querySelector('.acc-panel-in');
        if (!btn || !panel) return;
        var open = btn.getAttribute('aria-expanded') === 'true';
        panel.style.height = open ? 'auto' : '0px';
        btn.addEventListener('click', function () {
          var isOpen = btn.getAttribute('aria-expanded') === 'true';
          if (!isOpen) {
            items.forEach(function (other) {
              if (other === item) return;
              var ob = other.querySelector('.acc-btn');
              var op = other.querySelector('.acc-panel');
              if (ob && op && ob.getAttribute('aria-expanded') === 'true') {
                ob.setAttribute('aria-expanded', 'false');
                if (hasGSAP) gsap.to(op, { height: 0, duration: .42, ease: 'power2.inOut' });
                else op.style.height = '0px';
              }
            });
          }
          btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
          var h = inner ? inner.offsetHeight : 0;
          if (hasGSAP) {
            gsap.to(panel, {
              height: isOpen ? 0 : h,
              duration: .45,
              ease: 'power2.inOut',
              onComplete: function () { if (!isOpen) panel.style.height = 'auto'; }
            });
          } else {
            panel.style.height = isOpen ? '0px' : 'auto';
          }
        });
      });
    });
    window.addEventListener('resize', function () {
      doc.querySelectorAll('.acc-btn[aria-expanded="true"]').forEach(function (b) {
        var p = b.parentElement.querySelector('.acc-panel');
        if (p) p.style.height = 'auto';
      });
    });
  }

  /* ---------- package filter ---------- */
  function initFilters() {
    var grid = doc.getElementById('pkgGrid');
    var buttons = doc.querySelectorAll('.filter-btn');
    if (!grid || !buttons.length) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.pkg-card'));
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-filter');
        if (btn.classList.contains('is-active')) return;
        buttons.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        cards.forEach(function (c) { c.classList.add('is-out'); });
        setTimeout(function () {
          cards.forEach(function (c) {
            var show = f === 'all' || c.getAttribute('data-type') === f;
            c.style.display = show ? '' : 'none';
            if (show) c.classList.remove('is-out');
          });
          var visible = cards.filter(function (c) { return c.style.display !== 'none'; });
          if (hasGSAP) {
            gsap.fromTo(visible, { opacity: 0, y: 16 }, {
              opacity: 1, y: 0, duration: .5, stagger: .05, ease: 'power2.out', overwrite: true
            });
          }
          if (window.ScrollTrigger) ScrollTrigger.refresh();
        }, 200);
      });
    });
  }

  initDemoActions();
  initForm();
  initAccordions();
  initFilters();

  /* ---------- no GSAP: show everything and stop ---------- */
  if (!hasGSAP) {
    doc.querySelectorAll('[data-reveal]').forEach(function (el) {
      el.style.opacity = '1'; el.style.transform = 'none';
    });
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);

  html.classList.add('anim-ready');

  /* ---------- smooth scroll ---------- */
  var lenis = null;
  if (window.Lenis && !reduce && !isMobile) {
    lenis = new window.Lenis({
      duration: 1.05,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  doc.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#' || id.length < 2) return;
      var target = doc.querySelector(id);
      if (!target) return;
      e.preventDefault();
      closeMenu();
      var offset = -(header ? header.offsetHeight : 0) - 10;
      if (lenis) lenis.scrollTo(target, { offset: offset, duration: 1.1 });
      else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY + offset, behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ---------- hero intro: the mark lifts into place, with weight ---------- */
  if (!reduce) {
    var heroMark = doc.querySelector('.hero-mark');
    var heroBrand = doc.querySelector('.hero-brand');
    var heroBrandEn = doc.querySelector('.hero-brand-en');
    var intro = gsap.timeline({ delay: .1 });

    if (heroMark) {
      /* travel + a heavy decelerating ease reads as mass; the last two beats are
         the settle after the weight lands, not a springy bounce */
      intro.fromTo(heroMark,
        { yPercent: 76, scale: .72, rotate: -9, opacity: 0, transformOrigin: '50% 85%' },
        { yPercent: 0, scale: 1, rotate: 0, opacity: 1, duration: 1.12, ease: 'power4.out' }, 0)
        .to(heroMark, { y: -8, duration: .22, ease: 'power2.out' }, .98)
        .to(heroMark, { y: 0, duration: .52, ease: 'power3.inOut' }, 1.2)
        .set(heroMark, { clearProps: 'transform' }, 1.74);
    }
    if (heroBrand) {
      intro.fromTo(heroBrand,
        { y: 36, opacity: 0, letterSpacing: '.09em' },
        { y: 0, opacity: 1, letterSpacing: '0em', duration: 1, ease: 'power4.out' }, .26);
    }
    if (heroBrandEn) {
      intro.fromTo(heroBrandEn,
        { y: 10, opacity: 0, letterSpacing: '.95em' },
        { y: 0, opacity: 1, letterSpacing: '.42em', duration: 1.15, ease: 'power4.out' }, .44);
    }

    gsap.from('.hero-eyebrow, .hero-sub, .hero-cta, .hero-trust', {
      opacity: 0, y: 26, duration: .95, ease: 'power3.out', stagger: .09, delay: .62
    });
    gsap.from('.hero-title', { opacity: 0, y: 30, duration: 1.05, ease: 'power3.out', delay: .45 });
  }

  /* ---------- hero scroll: logo zoom ---------- */
  if (!reduce && window.innerWidth > 900) {
    var heroTl = gsap.timeline({
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: '+=50%',
        scrub: true,
        pin: true,
        anticipatePin: 1
      }
    });
    heroTl
      .to('.hero-eyebrow, .hero-title, .hero-sub, .hero-cta, .hero-trust', {
        opacity: 0, y: -38, ease: 'none', stagger: .02, duration: .55
      }, 0)
      .to('.hero-lockup', { scale: 3.2, ease: 'none', duration: 1 }, 0)
      .to('.hero-lockup', { opacity: 0, ease: 'none', duration: .38 }, .62)
      .to('.hero-media img', { scale: 1.12, ease: 'none', duration: 1 }, 0)
      .to('.hero-veil', { opacity: .92, ease: 'none', duration: 1 }, 0);
  }

  /* ---------- process: the flight route, drawn by the scroll ---------- */
  var rebuildProcess = null;
  (function initProcess() {
    var section = doc.querySelector('.process');
    if (!section) return;
    var layout = doc.getElementById('procLayout');
    var steps = doc.getElementById('procSteps');
    var art = doc.getElementById('procArt');
    var pad = doc.getElementById('procPad');
    if (!layout || !steps || !art || !pad) return;

    var rows = Array.prototype.slice.call(steps.children).filter(function (el) {
      return el.nodeType === 1 && el.classList.contains('proc-step');
    });
    var nodes = rows.map(function (li) { return li.querySelector('.proc-node'); });
    var rings = rows.map(function (li) { return li.querySelector('.proc-ring'); });
    if (rows.length < 2 || nodes.indexOf(null) !== -1) return;

    var NS = 'http://www.w3.org/2000/svg';
    var svg = null, plane = null, route = null, flight = null, tl = null;
    var L1 = 0, L2 = 1, total = 1, marks = [], done = [];
    var state = { p: 0 };
    var ready = false;

    function mk(name, attrs) {
      var el = doc.createElementNS(NS, name);
      for (var k in attrs) el.setAttribute(k, attrs[k]);
      return el;
    }

    /* catmull-rom through the points, emitted as cubic beziers */
    function smooth(pts) {
      var d = 'M' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
      for (var i = 0; i < pts.length - 1; i++) {
        var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        d += ' C' + (p1.x + (p2.x - p0.x) / 6).toFixed(1) + ' ' + (p1.y + (p2.y - p0.y) / 6).toFixed(1) +
          ' ' + (p2.x - (p3.x - p1.x) / 6).toFixed(1) + ' ' + (p2.y - (p3.y - p1.y) / 6).toFixed(1) +
          ' ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1);
      }
      return d;
    }

    /* node centre in layout space; the reveal tween parks the row 26px lower,
       so take that offset back out or the route misses the circles */
    function centerOf(node, origin) {
      var r = node.getBoundingClientRect();
      var li = node.parentElement;
      var dy = li ? (parseFloat(gsap.getProperty(li, 'y')) || 0) : 0;
      return { x: r.left - origin.left + r.width / 2, y: r.top - origin.top + r.height / 2 - dy };
    }

    function angleAt(path, len, max) {
      var a = path.getPointAtLength(Math.max(0, len - 2));
      var b = path.getPointAtLength(Math.min(max, len + 2));
      return Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 90;
    }

    function paint(p) {
      if (!ready || !route || !flight || !plane) return;
      var len = p * total;
      var r = Math.min(len, L1);
      var f = Math.max(0, Math.min(1, (len - L1) / L2));
      route.style.strokeDashoffset = (L1 - r).toFixed(1);
      flight.style.strokeDashoffset = (L2 * (1 - f)).toFixed(1);

      var pt, ang;
      if (len <= L1) { pt = route.getPointAtLength(r); ang = angleAt(route, r, L1); }
      else { pt = flight.getPointAtLength(len - L1); ang = angleAt(flight, len - L1, L2); }
      plane.style.transform = 'translate(' + pt.x.toFixed(1) + 'px,' + pt.y.toFixed(1) + 'px) rotate(' + ang.toFixed(2) + 'deg)';
      plane.style.opacity = p > .004 ? '1' : '0';

      for (var i = 0; i < rows.length; i++) {
        var hit = p >= marks[i] - .0005;
        if (hit === done[i]) continue;
        done[i] = hit;
        rows[i].classList.toggle('is-done', hit);
        if (hit && rings[i]) {
          gsap.fromTo(rings[i], { opacity: .75, scale: .82 }, { opacity: 0, scale: 1.75, duration: .95, ease: 'power2.out', overwrite: true });
        } else if (rings[i]) {
          gsap.set(rings[i], { opacity: 0 });
        }
      }
      section.classList.toggle('proc-arrived', p > .985);
    }

    function destroy() {
      if (tl) { if (tl.scrollTrigger) tl.scrollTrigger.kill(); tl.kill(); tl = null; }
      if (svg && svg.parentNode) svg.parentNode.removeChild(svg);
      if (plane && plane.parentNode) plane.parentNode.removeChild(plane);
      svg = plane = route = flight = null;
      rows.forEach(function (li) { li.classList.remove('is-done'); });
      section.classList.remove('proc-ready', 'proc-arrived');
      ready = false;
    }

    function build() {
      destroy();
      var lr = layout.getBoundingClientRect();
      var W = Math.round(lr.width), H = Math.round(lr.height);
      if (W < 80 || H < 80) return;

      svg = mk('svg', { 'class': 'proc-svg', 'aria-hidden': 'true', viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none' });
      var defs = mk('defs', {});
      var grad = mk('linearGradient', { id: 'procGrad', gradientUnits: 'userSpaceOnUse', x1: '0', y1: '0', x2: '0', y2: H });
      grad.appendChild(mk('stop', { offset: '0', 'stop-color': '#E22429' }));
      grad.appendChild(mk('stop', { offset: '1', 'stop-color': '#1E3460' }));
      defs.appendChild(grad);
      svg.appendChild(defs);
      layout.appendChild(svg);

      var cs = nodes.map(function (n) { return centerOf(n, lr); });
      var pr = pad.getBoundingClientRect();
      var P = { x: pr.left - lr.left + pr.width / 2, y: pr.top - lr.top + pr.height / 2 };

      /* the leg between two stops bows toward the pictures, like a flight leg */
      var bow = Math.max(10, Math.min(26, Math.abs(cs[1].y - cs[0].y) * .16));
      var rp = [];
      cs.forEach(function (c, i) {
        rp.push(c);
        if (i < cs.length - 1) rp.push({ x: c.x - bow, y: (c.y + cs[i + 1].y) / 2 });
      });

      var last = cs[cs.length - 1];
      var drop = Math.max(60, H * .13);
      var ctrl = { x: (last.x + P.x) / 2 + (last.x - P.x) * .18, y: Math.max(last.y, P.y) + drop };
      var routeD = smooth(rp);
      var flightD = 'M' + last.x.toFixed(1) + ' ' + last.y.toFixed(1) +
        ' Q' + ctrl.x.toFixed(1) + ' ' + ctrl.y.toFixed(1) + ' ' + P.x.toFixed(1) + ' ' + P.y.toFixed(1);

      /* the whole route stays visible as a faint dotted plan ahead of the plane */
      svg.appendChild(mk('path', {
        d: routeD + ' ' + flightD, fill: 'none', stroke: 'rgba(226,36,41,.22)',
        'stroke-width': 2, 'stroke-dasharray': '2 9', 'stroke-linecap': 'round'
      }));

      route = mk('path', { d: routeD, fill: 'none', stroke: 'url(#procGrad)', 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      flight = mk('path', { d: flightD, fill: 'none', stroke: 'url(#procGrad)', 'stroke-width': 2.6, 'stroke-linecap': 'round' });
      svg.appendChild(route);
      svg.appendChild(flight);

      L1 = route.getTotalLength();
      L2 = flight.getTotalLength() || 1;
      total = L1 + L2;
      if (!isFinite(total) || total < 20) { destroy(); return; }

      route.style.strokeDasharray = L1 + ' ' + L1;
      route.style.strokeDashoffset = L1;
      flight.style.strokeDasharray = L2 + ' ' + L2;
      flight.style.strokeDashoffset = L2;

      /* where each stop sits along the route, found on the curve itself */
      marks = cs.map(function (c) {
        var best = 0, bestD = Infinity;
        for (var i = 0; i <= 240; i++) {
          var len = L1 * i / 240;
          var pt = route.getPointAtLength(len);
          var d = (pt.x - c.x) * (pt.x - c.x) + (pt.y - c.y) * (pt.y - c.y);
          if (d < bestD) { bestD = d; best = len; }
        }
        return best / total;
      });
      done = rows.map(function () { return false; });

      plane = doc.createElement('div');
      plane.className = 'proc-plane';
      plane.setAttribute('aria-hidden', 'true');
      plane.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>';
      layout.appendChild(plane);

      ready = true;
      section.classList.add('proc-ready');

      if (reduce) {
        state.p = 1;
        paint(1);
        return;
      }

      state.p = 0;
      paint(0);
      tl = gsap.timeline({
        scrollTrigger: { trigger: section, start: 'top 74%', end: 'bottom 92%', scrub: .6 }
      });
      tl.to(state, { p: 1, duration: 1, ease: 'none', onUpdate: function () { paint(state.p); } });
    }

    rebuildProcess = build;
    build();

    var rt = null;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        build();
        if (window.ScrollTrigger) ScrollTrigger.refresh();
      }, 220);
    });
  })();

  /* ---------- marquee ---------- */
  var track = doc.getElementById('marqueeTrack');
  if (track) {
    track.innerHTML += track.innerHTML;
    var marqueeTween = gsap.to(track, { xPercent: -50, duration: 34, ease: 'none', repeat: -1 });
    if (reduce) marqueeTween.pause();
  }

  /* ---------- reveals (IntersectionObserver: robust to anchor jumps) ---------- */
  (function initReveals() {
    var els = Array.prototype.slice.call(doc.querySelectorAll('[data-reveal]'));
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { gsap.set(el, { opacity: 1, y: 0 }); });
      return;
    }
    var reveal = function (el) {
      var sibs = el.parentElement ? Array.prototype.slice.call(el.parentElement.children).filter(function (c) {
        return c.hasAttribute && c.hasAttribute('data-reveal');
      }) : [];
      var idx = sibs.indexOf(el);
      gsap.to(el, {
        opacity: 1, y: 0, duration: .85, ease: 'power3.out',
        delay: Math.min(idx < 0 ? 0 : idx, 5) * .06, overwrite: true
      });
    };
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        rio.unobserve(en.target);
        reveal(en.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });
    els.forEach(function (el) { rio.observe(el); });
  })();

  /* hero title word reveal (Arabic: words only) */
  if (window.SplitText && !reduce) {
    try {
      var split = new SplitText('.hero-title', { type: 'words' });
      gsap.from(split.words, { yPercent: 60, opacity: 0, duration: .9, ease: 'power3.out', stagger: .08, delay: .45 });
    } catch (e) { /* keep plain text */ }
  }

  /* ---------- active nav ---------- */
  var navLinks = Array.prototype.slice.call(doc.querySelectorAll('.nav a'));
  var sections = navLinks.map(function (a) { return doc.querySelector(a.getAttribute('href')); }).filter(Boolean);
  if (sections.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { io.observe(s); });
  }

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () {
    if (rebuildProcess) rebuildProcess();
    ScrollTrigger.refresh();
  });
})();
