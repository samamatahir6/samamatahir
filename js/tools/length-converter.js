/* Length converter: number + "from" unit + "to" unit = one clear answer.
   Plus a feet-and-inches to cm box for heights. Runs entirely in the browser.
   Accepts "1.5" and "1,5". UI strings come from the page
   (<script id="tool-i18n" type="application/json">). */
(function () {
  'use strict';
  var form = document.getElementById('length-tool');
  if (!form) return;
  var t = JSON.parse(document.getElementById('tool-i18n').textContent);
  var lang = document.documentElement.lang || 'en';
  var $ = function (id) { return document.getElementById(id); };
  var MM = { mm: 1, cm: 10, m: 1000, in: 25.4, ft: 304.8 };

  function parse(v) {
    v = String(v).trim().replace(/\s/g, '').replace(',', '.');
    if (v === '' || !/^\d*\.?\d+$/.test(v)) return NaN;
    return parseFloat(v);
  }
  // Two decimals is enough for everyday use; small numbers get a few more.
  function fmt(n) {
    var max = n !== 0 && Math.abs(n) < 1 ? 4 : 2;
    return new Intl.NumberFormat(lang, { maximumFractionDigits: max }).format(n);
  }
  function name(unit, n) { return t.units[unit][n === 1 ? 0 : 1]; }
  function feetInches(mm) {
    var totalIn = mm / 25.4, ft = Math.floor(totalIn / 12), inch = Math.round((totalIn - ft * 12) * 100) / 100;
    if (inch >= 12) { ft += 1; inch = 0; }
    return t.ftIn.replace('{ft}', fmt(ft)).replace('{in}', fmt(inch));
  }
  function announce(el, text) {
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.textContent = text; }, 600);
  }

  function convert() {
    var input = $('lc-value'), raw = input.value, n = parse(raw);
    var from = $('lc-from').value, to = $('lc-to').value;
    var result = $('lc-result'), sentence = $('lc-sentence');
    if (raw.trim() === '' || isNaN(n)) {
      result.textContent = '–';
      sentence.textContent = raw.trim() === '' ? t.enterValue : t.invalid;
      if (raw.trim() === '') input.removeAttribute('aria-invalid'); else input.setAttribute('aria-invalid', 'true');
      announce($('lc-live'), sentence.textContent);
      return;
    }
    input.removeAttribute('aria-invalid');
    var mm = n * MM[from], out = mm / MM[to];
    result.textContent = fmt(out) + ' ' + t.abbr[to];
    var text = fmt(n) + ' ' + name(from, n) + ' = ' + fmt(out) + ' ' + name(to, out);
    // For inches and feet, also show the everyday "5 ft 10 in" form.
    if ((to === 'in' || to === 'ft') && mm >= 304.8) text += '. ' + t.thatIs.replace('{x}', feetInches(mm));
    else text += '.';
    sentence.textContent = text;
    announce($('lc-live'), text);
  }

  function height() {
    var fr = $('lc-ft').value, ir = $('lc-in').value;
    var result = $('lc-height-result'), sentence = $('lc-height-sentence');
    var ft = fr.trim() === '' ? 0 : parse(fr), inch = ir.trim() === '' ? 0 : parse(ir);
    if (fr.trim() === '' && ir.trim() === '') { result.textContent = '–'; sentence.textContent = t.enterHeight; return; }
    if (isNaN(ft) || isNaN(inch)) { result.textContent = '–'; sentence.textContent = t.invalid; announce($('lc-height-live'), t.invalid); return; }
    var cm = (ft * 12 + inch) * 2.54;
    result.textContent = fmt(cm) + ' cm';
    var text = t.heightSentence.replace('{ft}', fmt(ft)).replace('{in}', fmt(inch)).replace('{cm}', fmt(cm)).replace('{m}', fmt(cm / 100));
    sentence.textContent = text;
    announce($('lc-height-live'), text);
  }

  $('lc-swap').addEventListener('click', function () {
    var f = $('lc-from'), to = $('lc-to'), v = f.value;
    f.value = to.value;
    to.value = v;
    convert();
  });

  form.addEventListener('input', convert);
  form.addEventListener('change', convert);
  form.addEventListener('submit', function (e) { e.preventDefault(); convert(); });
  var hf = $('height-tool');
  hf.addEventListener('input', height);
  hf.addEventListener('submit', function (e) { e.preventDefault(); height(); });
  convert();
  height();
})();
