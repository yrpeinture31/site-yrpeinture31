/* Mesure facultative des demandes de devis ChatGPT Ads.
   Le pixel officiel OpenAI n'est chargé qu'après accord du visiteur et envoi du formulaire. */
(function () {
  'use strict';
  var pixelId = 'SiYtmBe7mcHd38EjGi4guU';
  var storageKey = 'yr-ads-devis-en-attente';
  var pendingMaxMs = 15 * 60 * 1000;
  var page = new URL(location.href);

  if (page.pathname === '/merci.html') {
    // Une visite directe ou un rechargement ne constitue pas un devis.
    if (!/^#confirmation-devis-[0-9a-f-]{36}$/.test(page.hash)) return;
    try {
      var pending = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
      if (!pending || '#confirmation-devis-' + pending.marker !== page.hash) return;
      sessionStorage.removeItem(storageKey);
      history.replaceState(null, '', page.pathname + page.search);
      if (!pending || !(Date.now() >= pending.at && Date.now() - pending.at <= pendingMaxMs) ||
          !/^[a-zA-Z0-9._~+\/=\-]{1,2048}$/.test(pending.oppref) ||
          !/^yr-[0-9a-f-]{36}$/.test(pending.id)) return;
      // Pixel officiel OpenAI (developers.openai.com/ads/measurement-pixel), chargé
      // seulement ici : visiteur venu d'une annonce, case cochée, formulaire envoyé.
      // Le pixel lit la référence du clic (oppref) dans l'adresse de la page.
      // Les autres paramètres (ex. mode Test d'Ads Manager) sont gardés.
      var avecRef = new URLSearchParams(page.search);
      avecRef.set('oppref', pending.oppref);
      history.replaceState(null, '', page.pathname + '?' + avecRef.toString());
      (function (w, d, s, u) {
        if (w.oaiq) return;
        var q = function () { q.q.push(arguments); };
        q.q = [];
        w.oaiq = q;
        var js = d.createElement(s);
        js.async = true;
        js.src = u;
        js.onload = js.onerror = function () {
          // Retirer la référence de l'adresse une fois le pixel lancé.
          setTimeout(function () { history.replaceState(null, '', page.pathname + page.search); }, 4000);
        };
        var f = d.getElementsByTagName(s)[0];
        f.parentNode.insertBefore(js, f);
      })(window, document, 'script', 'https://bzrcdn.openai.com/sdk/oaiq.min.js');
      window.oaiq('init', { pixelId: pixelId });
      window.oaiq('measure', 'lead_created', { type: 'customer_action' }, { event_id: pending.id });
    } catch (_) { /* La confirmation reste utilisable même sans stockage. */ }
    return;
  }

  var oppref = page.searchParams.get('oppref');
  if (!oppref || !/^[a-zA-Z0-9._~+\/=\-]{1,2048}$/.test(oppref)) return;
  document.querySelectorAll('form').forEach(function (form) {
    var next = form.querySelector('input[name="_next"]');
    var submit = form.querySelector('button[type="submit"], input[type="submit"]');
    if (!next || next.value !== 'https://www.yrpeinture31.com/merci.html' || !submit) return;
    try { if (new URL(form.action).origin !== 'https://formsubmit.co') return; } catch (_) { return; }
    // Provenance reçue par e-mail avec la demande (sans la référence du clic),
    // pour savoir que le visiteur vient de l'annonce, même sans case cochée.
    var provenance = document.createElement('input');
    provenance.type = 'hidden';
    provenance.name = 'Provenance';
    provenance.value = 'Annonce ChatGPT';
    form.appendChild(provenance);
    var box = document.createElement('label');
    box.style.cssText = 'display:block;margin:0 0 1rem;font-size:.95rem';
    var choice = document.createElement('input');
    choice.type = 'checkbox';
    choice.style.cssText = 'display:inline;width:auto;margin-right:.45rem';
    box.appendChild(choice);
    box.appendChild(document.createTextNode('J’accepte qu’OpenAI mesure si son annonce a mené à ma demande de devis (facultatif, sans transmettre les champs du formulaire). '));
    var details = document.createElement('a');
    details.href = '/mentions-legales.html#mesure-publicitaire';
    details.textContent = 'En savoir plus';
    box.appendChild(details);
    submit.before(box);
    var originalNext = next.value;
    form.addEventListener('submit', function () {
      try {
        next.value = originalNext;
        sessionStorage.removeItem(storageKey);
        if (!choice.checked || !crypto.randomUUID) return;
        var marker = crypto.randomUUID();
        sessionStorage.setItem(storageKey, JSON.stringify({
          oppref: oppref, at: Date.now(), id: 'yr-' + crypto.randomUUID(), marker: marker
        }));
        next.value = originalNext + '#confirmation-devis-' + marker;
      } catch (_) { /* Ne jamais bloquer la demande de devis. */ }
    });
  });
})();
