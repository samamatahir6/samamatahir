/* UTM builder: adds utm_* parameters to a URL and lets the visitor copy it.
   Runs entirely in the browser. UI strings come from the page
   (<script id="tool-i18n" type="application/json">). */
(function () {
  'use strict';
  var form = document.getElementById('utm-tool');
  if (!form) return;
  var t = JSON.parse(document.getElementById('tool-i18n').textContent);
  var $ = function (id) { return document.getElementById(id); };
  var out = $('utm-output'), msg = $('utm-message'), copyBtn = $('utm-copy'), copyStatus = $('utm-copy-status');
  var clean = $('utm-clean');
  var FIELDS = [
    ['utm-source', 'utm_source', true],
    ['utm-medium', 'utm_medium', true],
    ['utm-campaign', 'utm_campaign', true],
    ['utm-id', 'utm_id', false],
    ['utm-term', 'utm_term', false],
    ['utm-content', 'utm_content', false]
  ];

  function tidy(v) {
    v = v.trim();
    return clean.checked ? v.toLowerCase().replace(/\s+/g, '-') : v;
  }

  function build() {
    var raw = $('utm-url').value.trim();
    var missing = [];
    if (!raw) missing.push(t.labelUrl);
    FIELDS.forEach(function (f) { if (f[2] && !$(f[0]).value.trim()) missing.push(f[1]); });

    var u = null;
    if (raw) {
      try { u = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw); } catch (e) { u = null; }
      if (!u || u.hostname.indexOf('.') === -1) {
        $('utm-url').setAttribute('aria-invalid', 'true');
        return show('', t.badUrl, 'is-bad');
      }
    }
    $('utm-url').removeAttribute('aria-invalid');

    if (missing.length) return show('', t.missing.replace('{fields}', missing.join(', ')), 'is-warn');

    FIELDS.forEach(function (f) {
      var v = tidy($(f[0]).value);
      if (v) u.searchParams.set(f[1], v); else u.searchParams.delete(f[1]);
    });
    var hasUpper = !clean.checked && FIELDS.some(function (f) { return /[A-Z\s]/.test($(f[0]).value.trim()); });
    show(u.toString(), hasUpper ? t.caseWarning : t.ready, hasUpper ? 'is-warn' : 'is-good');
  }

  function show(value, text, cls) {
    out.value = value;
    copyBtn.disabled = !value;
    msg.className = 'tool-status ' + cls;
    msg.textContent = text;
    copyStatus.textContent = '';
  }

  copyBtn.addEventListener('click', function () {
    if (!out.value) return;
    var done = function () { copyStatus.textContent = t.copied; };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(out.value).then(done, fallback);
    } else {
      fallback();
    }
    function fallback() {
      out.select();
      try { document.execCommand('copy'); done(); } catch (e) { copyStatus.textContent = t.copyFailed; }
    }
  });

  $('utm-reset').addEventListener('click', function () {
    setTimeout(function () { build(); $('utm-url').focus(); }, 0);
  });

  form.addEventListener('input', build);
  form.addEventListener('change', build);
  form.addEventListener('submit', function (e) { e.preventDefault(); build(); });
  build();
})();
