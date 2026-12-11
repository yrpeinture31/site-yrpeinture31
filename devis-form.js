/* Envoi des demandes de devis.
   La demande part en arrière-plan vers FormSubmit (adresse « ajax »),
   puis le visiteur arrive tout de suite sur merci.html.
   Les cases obligatoires oubliées passent en rouge avec un message clair.
   Sans JavaScript, le formulaire garde l'envoi classique. */
(function () {
  'use strict';
  var ENDPOINT = 'https://formsubmit.co/ajax/contact@yrpeinture31.com';
  var DELAI_ATTENTE = 8000;

  var css = document.createElement('style');
  css.textContent =
    'form .has-error input,form .has-error select,form .has-error textarea{border-color:#C62828!important;background:#FFF5F5!important}' +
    'form .err-msg{display:block;color:#C62828;font-size:.84rem;font-weight:600;margin-top:6px}' +
    'form .consent.has-error{color:#C62828}' +
    'form .consent .err-msg{margin-top:4px}' +
    'form .form-alert{border-radius:14px;padding:14px 16px;margin:0 0 16px;font-size:.92rem;line-height:1.45}' +
    'form .form-alert.warn{background:#FFF5F5;border:1.5px solid #C62828;color:#8E1B1B}' +
    'form .form-alert a{font-weight:700;color:inherit}' +
    'form .btn[disabled]{opacity:.75;cursor:wait;transform:none}';
  document.head.appendChild(css);

  function messageFor(f) {
    var v = f.validity;
    if (v.valueMissing) {
      if (f.type === 'checkbox') return 'Cochez cette case pour pouvoir envoyer votre demande.';
      if (f.tagName === 'SELECT') return 'Choisissez une réponse dans la liste.';
      return 'Ce champ est obligatoire.';
    }
    if (f.type === 'email') return 'Adresse e-mail non valide (exemple : nom@gmail.com).';
    if (f.type === 'tel') return 'Numéro non valide. Exemple : 06 12 34 56 78.';
    return f.validationMessage || 'Vérifiez ce champ.';
  }

  function holder(f) {
    return f.closest('.field') || f.closest('.consent') || f.parentNode;
  }

  function clearError(f) {
    var h = holder(f);
    h.classList.remove('has-error');
    var m = h.querySelector('.err-msg');
    if (m) m.remove();
    f.removeAttribute('aria-invalid');
  }

  function showError(f) {
    var h = holder(f);
    h.classList.add('has-error');
    f.setAttribute('aria-invalid', 'true');
    var m = document.createElement('span');
    m.className = 'err-msg';
    m.setAttribute('role', 'alert');
    m.textContent = messageFor(f);
    h.appendChild(m);
  }

  function scrollToEl(el) {
    var header = document.querySelector('header');
    var offset = (header ? header.offsetHeight : 80) + 24;
    var y = el.getBoundingClientRect().top + window.pageYOffset - offset;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }

  document.querySelectorAll('form[action^="https://formsubmit.co/"]').forEach(function (form) {
    var btn = form.querySelector('button[type="submit"]');
    if (!btn || !window.fetch) return;
    var btnText = btn.textContent;
    var sending = false;
    form.noValidate = true;

    var fields = Array.prototype.filter.call(
      form.querySelectorAll('input,select,textarea'),
      function (f) { return f.type !== 'hidden' && f.name !== '_honey'; }
    );
    fields.forEach(function (f) {
      var again = function () {
        if (!f.checkValidity()) return;
        clearError(f);
        if (!form.querySelector('.has-error') && !sending) hideAlert();
      };
      f.addEventListener('input', again);
      f.addEventListener('change', again);
    });

    function alertBox() {
      var a = form.querySelector('.form-alert');
      if (!a) {
        a = document.createElement('div');
        a.className = 'form-alert';
        a.setAttribute('role', 'alert');
        btn.parentNode.insertBefore(a, btn);
      }
      return a;
    }
    function hideAlert() {
      var a = form.querySelector('.form-alert');
      if (a) a.remove();
    }

    function fail() {
      sending = false;
      btn.disabled = false;
      btn.textContent = 'Réessayer l’envoi';
      var a = alertBox();
      a.className = 'form-alert warn';
      a.innerHTML = 'L’envoi n’a pas pu être confirmé. Pour être sûr que votre demande nous arrive, ' +
        'appelez-nous au <a href="tel:+33647978146">06 47 97 81 46</a> ou écrivez-nous sur ' +
        '<a href="https://wa.me/33647978146" target="_blank" rel="noopener">WhatsApp</a>. ' +
        'Vous pouvez aussi réessayer avec le bouton ci-dessous.';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;

      // 1. Vérifier les cases obligatoires
      var bad = [];
      fields.forEach(function (f) {
        clearError(f);
        if (!f.checkValidity()) { showError(f); bad.push(f); }
      });
      if (bad.length) {
        var a = alertBox();
        a.className = 'form-alert warn';
        a.textContent = bad.length === 1
          ? 'Il manque une information : elle est indiquée en rouge plus haut.'
          : 'Il manque ' + bad.length + ' informations : elles sont indiquées en rouge plus haut.';
        scrollToEl(holder(bad[0]));
        if (bad[0].tagName !== 'SELECT' && bad[0].type !== 'checkbox') {
          setTimeout(function () { try { bad[0].focus({ preventScroll: true }); } catch (_) {} }, 400);
        }
        return;
      }
      hideAlert();

      // 2. Envoyer en arrière-plan
      sending = true;
      btn.disabled = true;
      btn.textContent = 'Envoi en cours…';

      var data = {};
      Array.prototype.forEach.call(form.elements, function (f) {
        if (!f.name || f.disabled || f.type === 'file') return;
        if ((f.type === 'checkbox' || f.type === 'radio') && !f.checked) return;
        data[f.name] = f.value;
      });
      delete data._next;

      // keepalive : la demande continue même si la page Merci s'ouvre avant
      // la réponse de FormSubmit (qui met parfois près d'une minute à répondre).
      var body = new URLSearchParams();
      Object.keys(data).forEach(function (k) { body.append(k, data[k]); });
      var done = false;
      function goMerci() {
        if (done) return;
        done = true;
        clearTimeout(timer);
        // Le champ _next peut avoir été complété par mesure-devis.js.
        var next = form.querySelector('input[name="_next"]');
        window.location.href = (next && next.value) || 'merci.html';
      }
      function stop() {
        if (done) return;
        done = true;
        clearTimeout(timer);
        fail();
      }
      // Pas de réponse après quelques secondes : la demande est partie,
      // FormSubmit la traite en arrière-plan. On ouvre la page Merci.
      var timer = setTimeout(goMerci, DELAI_ATTENTE);

      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: body,
        keepalive: true
      })
        .then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (j) {
            if (r.ok && String(j.success) === 'true') goMerci();
            else stop();
          });
        })
        .catch(stop);
    });
  });
})();
