/* ============================================================
   SDM Landing Page — interaksi
   Semua efek punya fallback bila API tidak tersedia.
   ============================================================ */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. SCROLL PROGRESS ---------- */
  var bar = document.getElementById('progress');
  var nav = document.querySelector('nav');
  var wasStuck = null;
  var scrollDirty = true;

  // Dipanggil dari loop rAF bersama (lihat bagian 6): tidak membuat rAF sendiri.
  function paint() {
    if (!scrollDirty) return false;
    scrollDirty = false;
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    var p = max > 0 ? h.scrollTop / max : 0;
    p = p < 0 ? 0 : p > 1 ? 1 : p;
    // scaleX (composited) — dulu `width` memicu layout tiap frame
    if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    if (nav) {
      var stuck = h.scrollTop > 8;
      if (stuck !== wasStuck) {
        nav.classList.toggle('stuck', stuck);
        wasStuck = stuck;
      }
    }
    parallaxHeadings();
    return false;
  }

  function onScroll() {
    scrollDirty = true;
    schedule();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  paint();

  /* ---------- 2. MOBILE MENU (dengan aria-expanded) ---------- */
  var burger = document.getElementById('burger');
  var links = document.getElementById('navlinks');

  function setMenu(open) {
    if (!links || !burger) return;
    links.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
    burger.textContent = open ? '\u2715' : '\u2630';
  }

  if (burger && links) {
    burger.addEventListener('click', function () {
      setMenu(!links.classList.contains('open'));
    });
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && links.classList.contains('open')) {
        setMenu(false);
        burger.focus();
      }
    });
    // tutup menu saat viewport melebar ke desktop
    window.addEventListener('resize', function () {
      if (window.innerWidth > 820) setMenu(false);
    });
  }

  /* ---------- 3. REVEAL ON SCROLL ---------- */
  var items = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    // FIX: stagger dihitung per grup (induk sama), bukan index global.
    // Dulu `i % 3` membuat urutan delay acak antar-section.
    var parents = [], counts = [];
    items.forEach(function (el) {
      var pi = parents.indexOf(el.parentNode);
      if (pi === -1) {
        parents.push(el.parentNode);
        counts.push(0);
        pi = parents.length - 1;
      }
      var k = counts[pi]++;
      el.style.transitionDelay = Math.min(k, 5) * 70 + 'ms';
      io.observe(el);
    });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- 4. ANIMATED COUNTERS ---------- */
  var counters = document.querySelectorAll('[data-count]');

  function animate(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    // FIX: mulai dari nilai yang sudah ada di HTML (bukan 0) agar teks SSR
    // tidak "mundur" ke 0 saat animasi dimulai.
    var from = parseInt(el.textContent, 10);
    if (isNaN(from)) from = 0;
    if (reduceMotion || from === target) { el.textContent = target; return; }
    var start = null, dur = 1100;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(from + (target - from) * eased);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  if ('IntersectionObserver' in window) {
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { animate(en.target); io2.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (c) { io2.observe(c); });
  } else {
    counters.forEach(function (c) { c.textContent = c.getAttribute('data-count'); });
  }

  /* ---------- 5. SCROLLSPY ---------- */
  var navAnchors = Array.prototype.slice.call(
    document.querySelectorAll('.nav-links a[href^="#"]')
  );
  var sections = navAnchors
    .map(function (a) { return document.querySelector(a.getAttribute('href')); })
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var io3 = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navAnchors.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    sections.forEach(function (s) { io3.observe(s); });
  }

  /* ---------- 6. SATU LOOP rAF BERSAMA ----------
     spotlight + tilt 3D mockup + parallax heading berbagi satu rAF.
     Loop berhenti sendiri saat semua nilai sudah konvergen (hemat baterai). */
  var spot = document.querySelector('.spot');
  var hero = document.querySelector('header');
  var mock = document.querySelector('.mock');
  var headings = Array.prototype.slice.call(
    document.querySelectorAll('header h1, section h2')
  );
  var finePointer = !!(window.matchMedia && window.matchMedia('(pointer:fine)').matches);
  // Static premium layout: do not run legacy pointer effects or heading parallax.
  var can3d = false;
  var spotOn = false;

  var EASE = 0.16;      // spotlight: makin kecil makin halus/berat
  var TILT_EASE = 0.10; // tilt: damping halus, tidak ketinggalan pointer
  var EPS = 0.4;
  var rafId = 0;

  // state spotlight (offset dari jangkar .spot::before di left:50%; top:20%)
  var tx = 0, ty = 0, cx = 0, cy = 0, seeded = false, ax = 0, ay = 0;
  // state tilt mockup
  var mrx = 0, mry = 0, trx = 0, trY = 0, mgx = 0, mgy = 0, tgx = 0, tgy = 0;
  var tiltOn = false;

  function measure() {
    if (!hero) return;
    var r = hero.getBoundingClientRect();
    ax = r.width / 2;
    ay = r.height * 0.2;
  }

  function applySpot() {
    spot.style.setProperty('--mx', (cx - ax).toFixed(1) + 'px');
    spot.style.setProperty('--my', (cy - ay).toFixed(1) + 'px');
  }

  function applyTilt() {
    mock.style.setProperty('--rx', mrx.toFixed(2) + 'deg');
    mock.style.setProperty('--ry', mry.toFixed(2) + 'deg');
    mock.style.setProperty('--gx', mgx.toFixed(1) + 'px');
    mock.style.setProperty('--gy', mgy.toFixed(1) + 'px');
    mock.style.setProperty('--spec', (0.3 + Math.min(0.45, Math.abs(mgx) / 240)).toFixed(2));
  }

  // Parallax translateZ tipis pada heading, dihitung dari posisi relatif viewport.
  function parallaxHeadings() {
    if (!can3d || !headings.length) return;
    var vh = window.innerHeight || 1;
    for (var i = 0; i < headings.length; i++) {
      var el = headings[i];
      var r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      var t = (r.top + r.height / 2 - vh / 2) / vh; // -1 .. 1
      el.style.setProperty('--pz', (-t * 16).toFixed(1) + 'px');
    }
  }

  function frame() {
    rafId = 0;
    var busy = false;

    if (spotOn) {
      cx += (tx - cx) * EASE;
      cy += (ty - cy) * EASE;
      if (Math.abs(tx - cx) > EPS || Math.abs(ty - cy) > EPS) busy = true;
      else { cx = tx; cy = ty; }
      applySpot();
    }

    if (tiltOn) {
      mrx += (trx - mrx) * TILT_EASE;
      mry += (trY - mry) * TILT_EASE;
      mgx += (tgx - mgx) * TILT_EASE;
      mgy += (tgy - mgy) * TILT_EASE;
      if (Math.abs(trx - mrx) > 0.02 || Math.abs(trY - mry) > 0.02 ||
          Math.abs(tgx - mgx) > 0.3 || Math.abs(tgy - mgy) > 0.3) busy = true;
      else { mrx = trx; mry = trY; mgx = tgx; mgy = tgy; }
      applyTilt();
    }

    paint(); // progress bar + nav stuck + parallax heading (hanya bila scroll kotor)
    if (busy) schedule();
  }

  function schedule() {
    if (!rafId) rafId = requestAnimationFrame(frame);
  }

  if (spotOn) {
    measure();
    tx = cx = ax;
    ty = cy = ay;
    applySpot();

    // Jangkar bergeser saat hero berubah ukuran -> ukur ulang lalu gambar ulang.
    window.addEventListener('resize', function () {
      measure();
      if (!seeded) { tx = cx = ax; ty = cy = ay; }
      applySpot();
    }, { passive: true });

    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      if (!seeded) { seeded = true; cx = tx; cy = ty; }
      schedule();
    }, { passive: true });

    hero.addEventListener('pointerleave', function () {
      tx = ax;
      ty = ay;
      schedule();
    });
  }

  /* ---------- 6b. TILT 3D MOCKUP (pointer halus saja) ---------- */
  if (mock && can3d) {
    document.documentElement.classList.add('has-3d');
    tiltOn = true;

    mock.addEventListener('pointermove', function (e) {
      var r = mock.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var px = (e.clientX - r.left) / r.width - 0.5;  // -0.5 .. 0.5
      var py = (e.clientY - r.top) / r.height - 0.5;
      trx = -py * 12;   // maks ±6deg
      trY = px * 12;
      tgx = px * 44;    // geser glow/specular
      tgy = py * 44;
      schedule();
    }, { passive: true });

    mock.addEventListener('pointerleave', function () {
      trx = 0; trY = 0; tgx = 0; tgy = 0;
      schedule();
    });

    // Isi awal supaya tidak ada lompatan saat pointer pertama masuk.
    applyTilt();
  }

  /* ---------- 7. TAHUN FOOTER OTOMATIS ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
