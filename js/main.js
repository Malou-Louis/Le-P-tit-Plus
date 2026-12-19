/* Le P'tit Plus : menu, visionneuse d'images, apparition au défilement */
(function () {
  'use strict';

  /* ---------- Menu mobile + état de la barre ---------- */
  var nav = document.getElementById('nav');
  var toggle = nav.querySelector('.nav__toggle');
  var links = nav.querySelectorAll('.nav__links a');

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  }
  toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
  links.forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  var progress = nav.querySelector('.nav__progress');
  function onScroll() {
    nav.classList.toggle('is-scrolled', window.scrollY > 8);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.setProperty('--p', max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : 0);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Ancres : défilement calé sous la barre de navigation ---------- */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  function navOffset() { return nav.offsetHeight + 8; }
  function extra(el) { return el.classList.contains('saw') ? 22 : 0; } // laisse voir la dent de scie
  function targetY(el) { return Math.max(0, el.getBoundingClientRect().top + window.scrollY - navOffset() - extra(el)); }
  function goTo(el, smooth) {
    window.scrollTo({ top: targetY(el), behavior: smooth && !reduce.matches ? 'smooth' : 'auto' });
    // Les images chargées pendant le trajet peuvent décaler la page : on recale à l'arrivée.
    clearTimeout(goTo.t);
    goTo.t = setTimeout(function () {
      if (Math.abs(el.getBoundingClientRect().top - navOffset() - extra(el)) > 4) window.scrollTo({ top: targetY(el), behavior: 'auto' });
    }, smooth ? 900 : 50);
  }
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href').slice(1);
      var el = id ? document.getElementById(id) : null;
      if (!el) return;
      e.preventDefault();
      goTo(el, true);
      if (history.pushState) history.pushState(null, '', '#' + id);
    });
  });
  if (location.hash) {
    var initial = document.getElementById(location.hash.slice(1));
    if (initial) window.addEventListener('load', function () { goTo(initial, false); });
  }


  /* ---------- Ouverture : défilement des 4 greffes ---------- */
  var hero = document.querySelector('.hero');
  if (hero) {
    var THEMES = ['theme-cabane', 'theme-bus', 'theme-avion', 'theme-modules'];
    var DUREE = 5500;
    var tabs = Array.prototype.slice.call(hero.querySelectorAll('.hero__tab'));
    var photos = hero.querySelectorAll('.hero__porthole img');
    var word = hero.querySelector('.hero__word');
    var num = hero.querySelector('.hero__num');
    var go = hero.querySelector('.hero__go');
    var goName = hero.querySelector('.hero__go-name');
    var pauseBtn = hero.querySelector('.hero__pause');
    var idx = 0, timer = null, userPaused = false, hover = false;
    hero.style.setProperty('--duree', DUREE + 'ms');

    function select(i, animate) {
      idx = (i + tabs.length) % tabs.length;
      var t = tabs[idx];
      if (animate && !reduce.matches) { hero.classList.add('is-switching'); setTimeout(function () { hero.classList.remove('is-switching'); }, 450); }
      THEMES.forEach(function (c) { hero.classList.remove(c); });
      hero.classList.add('theme-' + t.dataset.theme);
      tabs.forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === idx)); });
      photos.forEach(function (p, k) { p.classList.toggle('is-on', k === idx); });
      num.textContent = '0' + (idx + 1);
      go.setAttribute('href', '#' + t.dataset.theme);
      goName.textContent = t.dataset.go;
      if (animate && !reduce.matches) {
        word.classList.remove('is-in'); word.classList.add('is-out');
        setTimeout(function () {
          word.textContent = t.dataset.word;
          word.classList.remove('is-out'); void word.offsetWidth; word.classList.add('is-in');
        }, 260);
      } else {
        word.textContent = t.dataset.word;
      }
      // relance la barre de progression de l'onglet actif
      var bar = t.querySelector('.hero__tab-bar');
      bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
    }
    function running() { return !userPaused && !hover && !reduce.matches; }
    function schedule() {
      clearTimeout(timer);
      hero.classList.toggle('is-paused', !running());
      if (running()) timer = setTimeout(function () { select(idx + 1, true); schedule(); }, DUREE);
    }
    function setPaused(p) {
      userPaused = p;
      pauseBtn.setAttribute('aria-pressed', String(p));
      pauseBtn.setAttribute('aria-label', p ? 'Relancer le défilement' : 'Mettre en pause le défilement');
      schedule();
    }
    tabs.forEach(function (b, k) {
      b.addEventListener('click', function () { select(k, true); setPaused(true); });
    });
    pauseBtn.addEventListener('click', function () { setPaused(!userPaused); });
    hero.addEventListener('focusin', function () { hover = true; schedule(); });
    hero.addEventListener('focusout', function (e) { if (!hero.contains(e.relatedTarget)) { hover = false; schedule(); } });
    if (reduce.addEventListener) reduce.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', function () { if (document.hidden) clearTimeout(timer); else schedule(); });
    select(0, false);
    if (reduce.matches) setPaused(true); else schedule();
  }

  /* ---------- Lien actif selon la section visible ---------- */
  var spyTargets = [];
  links.forEach(function (a) {
    var el = document.getElementById(a.getAttribute('href').slice(1));
    if (el) spyTargets.push({ a: a, el: el });
  });
  function spy() {
    var line = navOffset() + window.innerHeight * 0.3;
    var current = null;
    spyTargets.forEach(function (t) { if (t.el.getBoundingClientRect().top <= line) current = t; });
    links.forEach(function (a) { a.classList.toggle('is-active', !!current && a === current.a); });
  }
  window.addEventListener('scroll', spy, { passive: true });
  window.addEventListener('resize', spy);
  spy();

  /* ---------- Visionneuse ---------- */
  var lb = document.getElementById('lb');
  var lbImg = lb.querySelector('img');
  var lbCap = lb.querySelector('figcaption');
  var lbCount = document.getElementById('lb-count');
  var items = Array.prototype.slice.call(document.querySelectorAll('[data-full]'));
  var current = 0;
  var lastFocus = null;

  items.forEach(function (el, i) {
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    var img = el.querySelector('img');
    el.setAttribute('aria-label', 'Agrandir : ' + (img ? img.alt : 'image'));
    el.addEventListener('click', function () { open(i); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
    });
  });

  function show(i) {
    current = (i + items.length) % items.length;
    var el = items[current];
    var img = el.querySelector('img');
    var cap = el.querySelector('figcaption');
    lbImg.src = el.getAttribute('data-full');
    lbImg.alt = img ? img.alt : '';
    lbCap.textContent = cap ? cap.textContent : (img ? img.alt : '');
    lbCount.textContent = (current + 1) + ' / ' + items.length;
  }
  function open(i) {
    lastFocus = document.activeElement;
    show(i);
    lb.hidden = false;
    lb.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    lb.querySelector('.lb__close').focus();
  }
  function close() {
    lb.classList.remove('is-open');
    lb.hidden = true;
    lbImg.removeAttribute('src');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  lb.querySelector('.lb__close').addEventListener('click', close);
  lb.querySelector('.lb__prev').addEventListener('click', function () { show(current - 1); });
  lb.querySelector('.lb__next').addEventListener('click', function () { show(current + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  lb.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(current - 1);
    else if (e.key === 'ArrowRight') show(current + 1);
    else if (e.key === 'Tab') {
      var f = lb.querySelectorAll('button');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Balayage sur mobile
  var startX = null;
  lb.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    startX = null;
  });

  /* ---------- Apparition au défilement ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }
})();
