/* SERP preview: shows how a title and meta description may look in Google,
   with character and pixel counts. Runs entirely in the browser.
   UI strings come from the page (<script id="tool-i18n" type="application/json">). */
(function () {
  'use strict';
  var form = document.getElementById('serp-tool');
  if (!form) return;
  var t = JSON.parse(document.getElementById('tool-i18n').textContent);
  var $ = function (id) { return document.getElementById(id); };
  var title = $('sp-title'), desc = $('sp-desc'), url = $('sp-url');
  var pTitle = $('sp-prev-title'), pDesc = $('sp-prev-desc'), pUrl = $('sp-prev-url'), pSite = $('sp-prev-site');
  var preview = $('sp-preview'), summary = $('sp-summary');
  var ctx = document.createElement('canvas').getContext('2d');

  // Approximate limits Google uses before it cuts text off with "...".
  var LIMITS = {
    desktop: { title: 580, desc: 920, titleFont: '20px Arial', descFont: '14px Arial' },
    mobile: { title: 540, desc: 680, titleFont: '20px Arial', descFont: '14px Arial' }
  };
  var MIN = { title: 30, desc: 70 };

  function width(text, font) { ctx.font = font; return Math.round(ctx.measureText(text).width); }

  function truncate(text, font, max) {
    if (width(text, font) <= max) return text;
    var out = text;
    while (out.length && width(out + ' ...', font) > max) out = out.slice(0, -1);
    return out.replace(/\s+\S*$/, '') + ' ...';
  }

  function device() { var r = form.querySelector('input[name="sp-device"]:checked'); return r ? r.value : 'desktop'; }

  function status(kind, len, px, max, min) {
    if (!len) return { cls: 'is-empty', text: t.empty };
    if (px > max) return { cls: 'is-bad', text: t.tooLong };
    if (len < min) return { cls: 'is-warn', text: t.tooShort };
    return { cls: 'is-good', text: t.good };
  }

  function setMeter(prefix, len, px, max, st) {
    $(prefix + '-count').textContent = t.count.replace('{chars}', len).replace('{px}', px).replace('{max}', max);
    var bar = $(prefix + '-bar');
    bar.style.width = Math.min(100, Math.round((px / max) * 100)) + '%';
    var s = $(prefix + '-status');
    s.className = 'tool-status ' + st.cls;
    s.textContent = st.text;
    bar.parentNode.className = 'tool-meter ' + st.cls;
  }

  function formatUrl(raw) {
    var v = raw.trim();
    if (!v) return { site: t.siteName, path: 'example.com' };
    try {
      var u = new URL(/^https?:\/\//i.test(v) ? v : 'https://' + v);
      var parts = u.pathname.split('/').filter(Boolean);
      return { site: u.hostname.replace(/^www\./, ''), path: u.hostname + (parts.length ? ' › ' + parts.join(' › ') : '') };
    } catch (e) {
      return { site: v, path: v };
    }
  }

  var timer;
  function update() {
    var d = device(), L = LIMITS[d];
    var tv = title.value.trim(), dv = desc.value.trim();
    var tpx = width(tv, L.titleFont), dpx = width(dv, L.descFont);
    var ts = status('title', tv.length, tpx, L.title, MIN.title);
    var ds = status('desc', dv.length, dpx, L.desc, MIN.desc);
    setMeter('sp-title', tv.length, tpx, L.title, ts);
    setMeter('sp-desc', dv.length, dpx, L.desc, ds);

    preview.classList.toggle('serp-preview--mobile', d === 'mobile');
    pTitle.textContent = tv ? truncate(tv, L.titleFont, L.title) : t.placeholderTitle;
    pDesc.textContent = dv ? truncate(dv, L.descFont, L.desc) : t.placeholderDesc;
    var f = formatUrl(url.value);
    pUrl.textContent = f.path;
    pSite.textContent = f.site;

    clearTimeout(timer);
    timer = setTimeout(function () {
      summary.textContent = t.summary
        .replace('{title}', ts.text).replace('{tchars}', tv.length)
        .replace('{desc}', ds.text).replace('{dchars}', dv.length);
    }, 700);
  }

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  update();
})();
