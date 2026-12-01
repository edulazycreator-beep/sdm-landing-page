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

  /* ---------- 6. SPOTLIGHT MENGIKUTI KURSOR ---------- */
  var spot = document.querySelector('.spot');
  var hero = document.querySelector('header');
  if (spot && hero && !reduceMotion && window.matchMedia('(pointer:fine)').matches) {
    var tx = 0, ty = 0, cx = 0, cy = 0, running = false, seeded = false;
    var EASE = 0.16;   // makin kecil makin halus/berat
    var EPS = 0.4;
    // Blob di CSS dijangkar di left:50%; top:20% (lihat .spot::before),
    // jadi --mx/--my adalah OFFSET dari jangkar, bukan posisi absolut.
    var ax = 0, ay = 0;

    function measure() {
      var r = hero.getBoundingClientRect();
      ax = r.width / 2;
      ay = r.height * 0.2;
    }

    function apply() {
      spot.style.setProperty('--mx', (cx - ax).toFixed(1) + 'px');
      spot.style.setProperty('--my', (cy - ay).toFixed(1) + 'px');
    }

    // FIX: interpolasi per frame -> gerakan tidak patah saat pointer melompat
    function loop() {
      cx += (tx - cx) * EASE;
      cy += (ty - cy) * EASE;
      if (Math.abs(tx - cx) > EPS || Math.abs(ty - cy) > EPS) {
        apply();
        requestAnimationFrame(loop);
      } else {
        cx = tx; cy = ty;
        apply();
        running = false;
      }
    }

    function kick() {
      if (running) return;
      running = true;
      requestAnimationFrame(loop);
    }

    function center() {
      return { x: ax, y: ay };
    }

    measure();
    var c0 = center();
    tx = cx = c0.x;
    ty = cy = c0.y;
    apply();

    // Jangkar bergeser saat hero berubah ukuran -> ukur ulang lalu gambar ulang.
    window.addEventListener('resize', function () {
      measure();
      if (!seeded) { tx = cx = ax; ty = cy = ay; }
      apply();
    }, { passive: true });

    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      if (!seeded) { seeded = true; cx = tx; cy = ty; }
      kick();
    }, { passive: true });

    hero.addEventListener('pointerleave', function () {
      var c = center();
      tx = c.x;
      ty = c.y;
      kick();
    });
  }

  /* ---------- 7. TAHUN FOOTER OTOMATIS ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
