/* Effets et éléments animés, communs à toutes les pages */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('header');

  /* 1. En-tête qui se réduit, bouton retour en haut */
  var totop = document.querySelector('.totop');
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (header) header.classList.toggle('scrolled', y > 40);
    if (totop) totop.classList.toggle('show', y > 500);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (totop) totop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });

  /* 2. Apparition des blocs au défilement */
  if ('IntersectionObserver' in window && !reduce) {
    var sel = '.center, .split > *, .num-item, .pair, .svc-card, .stat, .gal, .ba-grid, .figs, .seealso, .cta .container, .art-card, .review, .car, .rv-item, .ncard, .blog-card, .about3 > div, .savoir li, .zone-list li';
    var all = Array.prototype.slice.call(document.querySelectorAll(sel));
    var set = all.filter(function (el) {
      var p = el.parentElement;
      while (p) { if (all.indexOf(p) !== -1) return false; p = p.parentElement; }
      return true;
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    set.forEach(function (el, i) {
      el.classList.add('rv');
      var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.transitionDelay = (Math.min(sib, 5) * 90) + 'ms';
      io.observe(el);
    });
  }

  /* 3. Compteurs animés */
  var counters = document.querySelectorAll('[data-count]');
  function runCounter(el) {
    var end = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    var sep = el.getAttribute('data-sep') || '';
    if (reduce || !(end > 1)) return;
    var dur = 1600, t0 = null;
    function fmt(v) {
      var s = v.toFixed(dec).replace('.', ',');
      if (sep) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
      return s;
    }
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(end * eased);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (counters.length && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { runCounter(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (c) { cio.observe(c); });
  }

  /* 4. Visionneuse d'images */
  var lb = document.createElement('div');
  lb.className = 'lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Visionneuse de photos');
  lb.innerHTML =
    '<span class="lb-count"></span>' +
    '<button class="lb-x" aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
    '<button class="lb-p" aria-label="Photo précédente"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' +
    '<button class="lb-n" aria-label="Photo suivante"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>' +
    '<img alt=""><span class="lb-cap"></span>';
  document.body.appendChild(lb);
  var lbImg = lb.querySelector('img'), lbCount = lb.querySelector('.lb-count'), lbCap = lb.querySelector('.lb-cap');
  var group = [], idx = 0, lastFocus = null;

  function show(i) {
    idx = (i + group.length) % group.length;
    var src = group[idx];
    lbImg.style.opacity = '0';
    lbImg.onload = function () { lbImg.style.opacity = '1'; };
    lbImg.src = src.currentSrc || src.src;
    lbImg.alt = src.alt || '';
    lbCap.textContent = src.alt || '';
    lbCount.textContent = (idx + 1) + ' / ' + group.length;
    var many = group.length > 1;
    lb.querySelector('.lb-p').style.display = many ? '' : 'none';
    lb.querySelector('.lb-n').style.display = many ? '' : 'none';
    [idx + 1, idx - 1].forEach(function (j) {
      var g = group[(j + group.length) % group.length];
      if (g) { var pre = new Image(); pre.src = g.currentSrc || g.src; }
    });
  }
  function open(imgs, i) {
    group = imgs; lastFocus = document.activeElement;
    lb.classList.add('open'); document.body.style.overflow = 'hidden';
    show(i); lb.querySelector('.lb-x').focus();
  }
  function close() {
    lb.classList.remove('open'); document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  lb.querySelector('.lb-x').addEventListener('click', close);
  lb.querySelector('.lb-p').addEventListener('click', function (e) { e.stopPropagation(); show(idx - 1); });
  lb.querySelector('.lb-n').addEventListener('click', function (e) { e.stopPropagation(); show(idx + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target === lbImg) close(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key === 'ArrowRight') show(idx + 1);
  });
  var tx = null;
  lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
  });
  document.addEventListener('click', function (e) {
    var img = e.target.closest ? e.target.closest('.gal img, .ba-grid img, .figs img, .photos img, .gallery img') : null;
    if (!img) return;
    var box = img.closest('.gal, .ba-grid, .figs, .photos, .gallery');
    var imgs = Array.prototype.slice.call(box.querySelectorAll('img'));
    open(imgs, imgs.indexOf(img));
  });

  /* 5. Carrousels (flèches, points, défilement automatique) */
  document.querySelectorAll('.car').forEach(function (car) {
    var track = car.querySelector('.car-track');
    if (!track) return;
    var prev = car.querySelector('.car-prev'), next = car.querySelector('.car-next');
    var dotsBox = car.querySelector('.car-dots');
    function stepW() {
      var first = track.children[0];
      return first ? first.getBoundingClientRect().width + 20 : 300;
    }
    function go(dir) {
      var max = track.scrollWidth - track.clientWidth - 4;
      if (dir > 0 && track.scrollLeft >= max) track.scrollTo({ left: 0 });
      else if (dir < 0 && track.scrollLeft <= 4) track.scrollTo({ left: max + 4 });
      else track.scrollBy({ left: dir * stepW() });
    }
    if (prev) prev.addEventListener('click', function () { go(-1); });
    if (next) next.addEventListener('click', function () { go(1); });
    if (dotsBox) {
      var n = track.children.length;
      for (var i = 0; i < n; i++) {
        (function (k) {
          var b = document.createElement('button');
          b.setAttribute('aria-label', 'Aller à l’élément ' + (k + 1));
          b.addEventListener('click', function () { track.scrollTo({ left: k * stepW() }); });
          dotsBox.appendChild(b);
        })(i);
      }
      var upd = function () {
        var k = Math.round(track.scrollLeft / stepW());
        Array.prototype.forEach.call(dotsBox.children, function (b, j) { b.classList.toggle('on', j === k); });
      };
      track.addEventListener('scroll', upd, { passive: true }); upd();
    }
    if (car.getAttribute('data-auto')) {
      var delay = parseInt(car.getAttribute('data-auto'), 10) || 4500, timer = null;
      var stop = function () { if (timer) { clearInterval(timer); timer = null; } };
      var start = function () { stop(); timer = setInterval(function () { if (!document.hidden) go(1); }, delay); };
      car.addEventListener('mouseenter', stop);
      car.addEventListener('mouseleave', start);
      car.addEventListener('focusin', stop);
      car.addEventListener('focusout', start);
      car.addEventListener('touchstart', stop, { passive: true });
      car.addEventListener('touchend', function () { setTimeout(start, 3000); }, { passive: true });
      start();
    }
  });

  /* 6. Filtres de la page des réalisations */
  var filters = document.querySelectorAll('[data-filter]');
  if (filters.length) {
    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-filter');
        filters.forEach(function (b) { b.classList.toggle('on', b === btn); });
        document.querySelectorAll('[data-cat]').forEach(function (card) {
          var show = f === 'all' || card.getAttribute('data-cat').split(' ').indexOf(f) !== -1;
          card.style.display = show ? '' : 'none';
        });
      });
    });
  }
})();
