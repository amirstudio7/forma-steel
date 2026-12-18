/* FORMA STEEL — six-step RFQ, stored locally, reference number generated */
(function () {
  'use strict';
  var LANG = document.documentElement.lang === 'ar' ? 'ar' : 'en';
  function T(ar, en) { return LANG === 'ar' ? ar : en; }
  var KEY = 'forma_rfqs';

  function store() {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; }
  }
  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
  }
  window.FORMA_store = { get: store, set: save };

  function ref() {
    var n = Math.floor(1000 + Math.random() * 9000);
    var y = new Date().getFullYear();
    return 'FR-' + y + '-' + n;
  }

  function init() {
    var root = document.getElementById('rfqApp');
    if (!root) return;
    var steps = root.querySelectorAll('.rfq-panel');
    var rail = root.querySelectorAll('.rfq-step-list li');
    var cur = 0;
    var files = [];

    /* prefill from configurator */
    var cfg = null;
    try { cfg = JSON.parse(sessionStorage.getItem('forma_config') || 'null'); } catch (e) {}
    if (cfg) {
      var typeEl = root.querySelector('input[name="rfqtype"][value="custom"]');
      if (typeEl) typeEl.checked = true;
      var mat = root.querySelector('[name="material"]');
      if (mat && cfg.inputs && cfg.inputs.MAT) mat.value = cfg.inputs.MAT;
      var notes = root.querySelector('[name="notes"]');
      if (notes) notes.value = T('مُكوَّن من أداة التخصيص: ', 'From the configurator: ') + cfg.product +
        ' · ' + (cfg.vol ? cfg.vol.toFixed(2) + ' m³ · ' : '') + Math.round(cfg.kg) + ' kg · ' +
        (cfg.opts || []).join(', ');
      var dims = root.querySelector('[name="dims"]');
      if (dims) {
        var i = cfg.inputs || {};
        dims.value = ['D', 'L', 'W', 'H', 'SPAN', 'LEN', 'HT', 'T'].filter(function (k) { return i[k]; })
          .map(function (k) { return k + '=' + i[k]; }).join(' × ') + ' mm';
      }
      var banner = document.getElementById('rfqFromCfg');
      if (banner) banner.hidden = false;
    }

    function show(i) {
      cur = Math.max(0, Math.min(steps.length - 1, i));
      steps.forEach(function (s, k) { s.classList.toggle('on', k === cur); });
      rail.forEach(function (li, k) {
        li.classList.toggle('done', k < cur);
        if (k === cur) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
      var back = document.getElementById('rfqBack'), next = document.getElementById('rfqNext');
      if (back) back.style.visibility = cur === 0 ? 'hidden' : 'visible';
      if (next) next.textContent = cur === steps.length - 1 ? T('أرسل الطلب', 'Send the request') : T('التالي', 'Next');
      root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function valid(i) {
      var ok = true;
      var panel = steps[i];
      panel.querySelectorAll('.err-msg').forEach(function (e) { e.remove(); });
      panel.querySelectorAll('.field--err').forEach(function (e) { e.classList.remove('field--err'); });
      function fail(el, msg) {
        ok = false;
        var f = el.closest('.field') || el.parentNode;
        f.classList.add('field--err');
        var m = document.createElement('span');
        m.className = 'err-msg'; m.textContent = msg;
        f.appendChild(m);
      }
      if (i === 0) {
        if (!panel.querySelector('input[name="rfqtype"]:checked')) fail(panel.querySelector('.choice-grid'), T('اختر نوع التصنيع', 'Choose a process'));
      }
      if (i === 1) {
        var dims = panel.querySelector('[name="dims"]');
        if (!dims.value.trim()) fail(dims, T('أدخل الأبعاد أو اكتب "حسب المخطط"', 'Enter dimensions or write "per drawing"'));
        var mat = panel.querySelector('[name="material"]');
        if (!mat.value) fail(mat, T('اختر الخامة', 'Choose a material'));
      }
      if (i === 2) {
        var q = panel.querySelector('[name="qty"]');
        if (!q.value || parseFloat(q.value) <= 0) fail(q, T('أدخل كمية أكبر من صفر', 'Enter a quantity above zero'));
      }
      if (i === 4) {
        var city = panel.querySelector('[name="city"]');
        if (!city.value) fail(city, T('اختر المدينة', 'Choose a city'));
        var del = panel.querySelector('[name="delivery"]');
        if (!del.value) fail(del, T('حدد تاريخ التسليم المطلوب', 'Set the required delivery date'));
      }
      if (i === 5) {
        ['company', 'contact', 'email', 'phone'].forEach(function (n) {
          var el = panel.querySelector('[name="' + n + '"]');
          if (el && !el.value.trim()) fail(el, T('هذا الحقل مطلوب', 'This field is required'));
        });
        var em = panel.querySelector('[name="email"]');
        if (em && em.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em.value)) fail(em, T('بريد إلكتروني غير صحيح', 'Invalid email'));
      }
      return ok;
    }

    function collect() {
      var data = { ref: ref(), date: new Date().toISOString(), status: 'received', source: cfg ? 'configurator' : 'rfq' };
      var type = root.querySelector('input[name="rfqtype"]:checked');
      data.type = type ? type.value : 'custom';
      data.typeLabel = type ? type.getAttribute('data-label') : '';
      ['material', 'dims', 'thickness', 'qty', 'unit', 'city', 'delivery', 'company', 'contact', 'email', 'phone', 'notes'].forEach(function (n) {
        var el = root.querySelector('[name="' + n + '"]');
        if (el) data[n] = el.value;
      });
      data.files = files.map(function (f) { return { name: f.name, size: f.size, type: f.type }; });
      if (cfg) data.config = cfg;
      return data;
    }

    var next = document.getElementById('rfqNext'), back = document.getElementById('rfqBack');
    if (next) next.addEventListener('click', function () {
      if (!valid(cur)) return;
      if (cur < steps.length - 1) { show(cur + 1); return; }
      var data = collect();
      var list = store(); list.unshift(data); save(list);
      var done = document.getElementById('rfqDone');
      root.querySelector('.rfq-body').hidden = true;
      var railWrap = document.getElementById('rfqRail'); if (railWrap) railWrap.hidden = true;
      if (done) {
        done.hidden = false;
        document.getElementById('rfqRef').textContent = data.ref;
        var link = document.getElementById('rfqTrackLink');
        if (link) link.href = (LANG === 'ar' ? 'track.html?ref=' : 'track.html?ref=') + data.ref;
        done.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
    if (back) back.addEventListener('click', function () { show(cur - 1); });

    /* file input */
    var drop = document.getElementById('rfqDrop'), input = document.getElementById('rfqFiles'), listEl = document.getElementById('rfqFileList');
    function renderFiles() {
      if (!listEl) return;
      listEl.innerHTML = files.map(function (f, i) {
        return '<li><span>' + f.name + '</span><span>' + (f.size / 1024).toFixed(0) + ' KB' +
          ' <button type="button" data-rm="' + i + '" aria-label="remove" style="margin-inline-start:8px;color:#c22">✕</button></span></li>';
      }).join('');
      listEl.querySelectorAll('[data-rm]').forEach(function (b) {
        b.addEventListener('click', function () { files.splice(+b.getAttribute('data-rm'), 1); renderFiles(); });
      });
      var cnt = document.getElementById('rfqFileCount');
      if (cnt) cnt.textContent = files.length;
    }
    if (input) input.addEventListener('change', function () {
      Array.prototype.forEach.call(input.files, function (f) { files.push(f); });
      renderFiles(); input.value = '';
    });
    if (drop) {
      drop.addEventListener('click', function () { if (input) input.click(); });
      ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
      ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
      drop.addEventListener('drop', function (e) {
        Array.prototype.forEach.call(e.dataTransfer.files, function (f) { files.push(f); });
        renderFiles();
      });
    }

    /* city list */
    var city = root.querySelector('[name="city"]');
    if (city && city.options.length <= 1 && window.FORMA_CITIES) {
      window.FORMA_CITIES.forEach(function (c) {
        var o = document.createElement('option'); o.value = c; o.textContent = c; city.appendChild(o);
      });
    }
    var d = root.querySelector('[name="delivery"]');
    if (d) { var t = new Date(Date.now() + 21 * 864e5); d.min = new Date().toISOString().slice(0, 10); d.value = t.toISOString().slice(0, 10); }

    show(0);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
