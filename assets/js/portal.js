/* FORMA STEEL — client portal + order tracking (demo accounts, local data) */
(function () {
  'use strict';
  var LANG = document.documentElement.lang === 'ar' ? 'ar' : 'en';
  function T(ar, en) { return LANG === 'ar' ? ar : en; }
  var STAGES = window.FORMA_STAGES || [];
  function store() {
    try { return JSON.parse(localStorage.getItem('forma_rfqs') || '[]'); } catch (e) { return []; }
  }

  function timeline(el, current, dates) {
    if (!el) return;
    var html = '';
    STAGES.forEach(function (s, i) {
      var cls = i < current ? 'done' : (i === current ? 'now' : '');
      html += '<li class="' + cls + '"><span class="dot"></span><div><b>' + (LANG === 'ar' ? s.ar : s.en) + '</b>' +
        '<small>' + (i < current ? T('مكتملة', 'Complete') : i === current ? T('جارية الآن', 'In progress') : T('لم تبدأ', 'Not started')) + '</small></div>' +
        '<span class="when">' + ((dates && dates[i]) || '—') + '</span></li>';
    });
    el.innerHTML = html;
  }

  /* ------------------------------------------------------------------ track */
  function initTrack() {
    var form = document.getElementById('trackForm');
    if (!form) return;
    var out = document.getElementById('trackResult');
    var input = document.getElementById('trackRef');
    var params = new URLSearchParams(location.search);
    var pre = params.get('ref');
    if (pre) input.value = pre;

    function render(rec) {
      out.hidden = false;
      document.getElementById('tRef').textContent = rec.ref;
      document.getElementById('tType').textContent = rec.typeLabel || rec.type || '—';
      document.getElementById('tDate').textContent = (rec.date || '').slice(0, 10);
      document.getElementById('tCity').textContent = rec.city || '—';
      document.getElementById('tStatus').textContent = T('قيد المراجعة الفنية', 'In engineering review');
      var dates = [rec.date ? rec.date.slice(0, 10) : '—', T('خلال 24 ساعة', 'within 24 h'), '—', '—', '—', '—', '—', '—'];
      timeline(document.getElementById('tTimeline'), 1, dates);
      var extra = document.getElementById('tFiles');
      if (extra) extra.textContent = (rec.files && rec.files.length) ? rec.files.length + ' ' + T('ملفًا مرفقًا', 'attached files') : T('لا ملفات مرفقة', 'no files attached');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = (input.value || '').trim().toUpperCase();
      var found = store().filter(function (r) { return r.ref.toUpperCase() === v; })[0];
      var miss = document.getElementById('trackMiss');
      if (found) { if (miss) miss.hidden = true; render(found); return; }
      if (miss) { miss.hidden = false; miss.textContent = T('لا يوجد طلب بهذا الرقم في هذا المتصفح. جرّب الرقم التجريبي WO-2418.', 'No request with that number in this browser. Try the demo number WO-2418.'); }
      /* demo fallback */
      if (v === 'WO-2418' || v === 'FR-2026-1042') {
        render({ ref: v, typeLabel: T('خزان مياه أسطواني 10,000 لتر', 'Vertical water tank, 10,000 L'), date: '2026-12-02', city: T('الرياض', 'Riyadh'), files: [{ name: 'GA-tank-10k.pdf' }] });
        if (miss) miss.hidden = true;
      }
    });
    if (pre) form.dispatchEvent(new Event('submit'));
  }

  /* ----------------------------------------------------------------- portal */
  function initPortal() {
    var login = document.getElementById('portalLogin');
    var app = document.getElementById('portalApp');
    if (!login || !app) return;
    var lf = document.getElementById('loginForm');
    function open() {
      login.hidden = true; app.hidden = false;
      try { sessionStorage.setItem('forma_portal', '1'); } catch (e) {}
      paint();
    }
    if (lf) lf.addEventListener('submit', function (e) { e.preventDefault(); open(); });
    var demo = document.getElementById('demoLogin');
    if (demo) demo.addEventListener('click', open);
    try { if (sessionStorage.getItem('forma_portal') === '1') open(); } catch (e) {}

    /* nav */
    document.querySelectorAll('[data-view]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-view');
        document.querySelectorAll('[data-view]').forEach(function (o) { o.setAttribute('aria-current', String(o === b)); });
        document.querySelectorAll('.app-view').forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-pview') === v); });
      });
    });

    function paint() {
      /* RFQs submitted from this browser */
      var rows = store();
      var body = document.getElementById('portalRfqs');
      if (body) {
        if (!rows.length) {
          body.innerHTML = '<tr><td colspan="6" style="opacity:.6">' + T('لا توجد طلبات من هذا المتصفح بعد. أرسل طلبًا من صفحة طلب عرض السعر ليظهر هنا.', 'No requests from this browser yet. Send one from the RFQ page to see it here.') + '</td></tr>';
        } else {
          body.innerHTML = rows.map(function (r) {
            return '<tr><td class="num">' + r.ref + '</td><td>' + (r.typeLabel || r.type) + '</td><td>' +
              (r.qty || '—') + ' ' + (r.unit || '') + '</td><td>' + (r.city || '—') + '</td><td>' +
              (r.date || '').slice(0, 10) + '</td><td><span class="tag tag--orange">' + T('قيد المراجعة', 'In review') + '</span></td></tr>';
          }).join('');
        }
        var badge = document.getElementById('portalRfqCount');
        if (badge) badge.textContent = rows.length;
      }
      timeline(document.getElementById('portalTimeline'), 4, ['2026-12-02', '2026-12-03', '2026-12-05', '2026-12-06', '2026-12-10', '—', '—', '—']);
    }

    var approve = document.getElementById('approveQuote');
    if (approve) approve.addEventListener('click', function () {
      approve.textContent = T('تم الاعتماد ✓', 'Approved ✓');
      approve.disabled = true;
      approve.style.background = '#1f8a4c';
      var n = document.getElementById('approveNote');
      if (n) { n.hidden = false; n.textContent = T('اعتمدت العرض التجريبي. في النسخة المتصلة يُسجَّل الاعتماد في سجل أمر التصنيع.', 'Demo quote approved. In the connected build this approval is written to the work-order record.'); }
    });
  }

  function init() { initTrack(); initPortal(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
