/* Effets et éléments animés, communs à toutes les pages */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('header');

  /* 1. En-tête qui se réduit, bouton retour en haut */
  var totop = document.querySelector('.totop');
  /* Réduction avec une marge (corrigé le 11/12/2026) : avant, l'en-tête
     grandissait et rétrécissait en boucle (logo qui « bouge ») près du seuil
     et sur les pages courtes. Il se réduit après 120 px, reprend sa taille
     seulement tout en haut, et ne se réduit pas si la page est trop courte. */
  var shrunk = false;
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    var room = document.documentElement.scrollHeight - window.innerHeight;
    if (!shrunk && y > 120 && room > 300) shrunk = true;
    else if (shrunk && y < 10) shrunk = false;
    if (header) header.classList.toggle('scrolled', shrunk);
    if (totop) totop.classList.toggle('show', y > 500);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (totop) totop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });

  /* 1 bis. Téléphone : le bouton WhatsApp va dans la barre du bas (17/12/2026),
     pour ne plus masquer le texte. Sans JavaScript, il reste flottant. */
  var wa = document.querySelector('.wa'), mbar = document.querySelector('.mobile-bar');
  if (wa && mbar) {
    var mq = window.matchMedia('(max-width: 860px)');
    var placeWa = function () {
      if (mq.matches) { if (wa.parentNode !== mbar) mbar.insertBefore(wa, mbar.children[1] || null); }
      else if (wa.parentNode === mbar) document.body.insertBefore(wa, mbar);
    };
    placeWa();
    if (mq.addEventListener) mq.addEventListener('change', placeWa); else if (mq.addListener) mq.addListener(placeWa);
  }

  /* 2 et 3 retirés le 06/12/2026 : plus d'apparition en fondu au défilement
     ni de compteurs animés. Tout s'affiche tout de suite, avec les vrais chiffres. */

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
    /* Défilement automatique retiré le 06/12/2026 : le visiteur avance avec les flèches. */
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
