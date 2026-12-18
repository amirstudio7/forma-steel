/* FORMA STEEL — FORMA Control admin demo: sections, live RFQs, quote builder, CSV export */
(function () {
  'use strict';
  var LANG = document.documentElement.lang === 'ar' ? 'ar' : 'en';
  function T(ar, en) { return LANG === 'ar' ? ar : en; }
  function nf(n, d) { return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function store() {
    try { return JSON.parse(localStorage.getItem('forma_rfqs') || '[]'); } catch (e) { return []; }
  }

  function init() {
    var root = document.getElementById('adminApp');
    if (!root) return;

    /* section nav */
    document.querySelectorAll('[data-view]').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-view');
        document.querySelectorAll('[data-view]').forEach(function (o) { o.setAttribute('aria-current', String(o === b)); });
        document.querySelectorAll('.app-view').forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-pview') === v); });
        var t = document.getElementById('adminTitle');
        if (t) t.textContent = b.getAttribute('data-title') || b.textContent.trim();
        location.hash = v;
      });
    });
    if (location.hash) {
      var b0 = document.querySelector('[data-view="' + location.hash.slice(1) + '"]');
      if (b0) b0.click();
    }

    /* live RFQs from this browser */
    var rows = store();
    var tb = document.getElementById('adminRfqBody');
    if (tb) {
      if (!rows.length) {
        tb.innerHTML = '<tr><td colspan="8" style="opacity:.6">' + T('لا طلبات من هذا المتصفح. أرسل طلبًا من صفحة طلب عرض السعر.', 'No requests from this browser. Send one from the RFQ page.') + '</td></tr>';
      } else {
        tb.innerHTML = rows.map(function (r) {
          return '<tr><td class="num">' + r.ref + '</td><td>' + (r.typeLabel || r.type) + '</td><td>' + (r.company || '—') +
            '</td><td>' + (r.qty || '—') + ' ' + (r.unit || '') + '</td><td>' + (r.city || '—') + '</td><td>' +
            (r.delivery || '—') + '</td><td><span class="tag tag--orange">' + T('جديد', 'New') + '</span></td><td>' +
            ((r.files && r.files.length) || 0) + '</td></tr>';
        }).join('');
      }
      var badge = document.getElementById('adminRfqCount');
      if (badge) badge.textContent = rows.length;
    }

    /* quote builder */
    var qb = document.getElementById('qb');
    if (qb) {
      var ids = ['qMat', 'qLabH', 'qLabR', 'qMachH', 'qMachR', 'qFinish', 'qTrans', 'qOH', 'qMargin', 'qDisc', 'qVat'];
      function num(id) { var el = document.getElementById(id); return el ? (parseFloat(el.value) || 0) : 0; }
      function calc() {
        var mat = num('qMat');
        var lab = num('qLabH') * num('qLabR');
        var mach = num('qMachH') * num('qMachR');
        var fin = num('qFinish'), tr = num('qTrans');
        var prod = mat + lab + mach + fin + tr;
        var oh = prod * num('qOH') / 100;
        var cost = prod + oh;
        var margin = Math.min(num('qMargin'), 85) / 100;
        var sell = margin < 0.9 ? cost / (1 - margin) : cost;
        var disc = sell * num('qDisc') / 100;
        var net = sell - disc;
        var vat = net * (num('qVat') / 100);
        var total = net + vat;
        var profit = net - cost;
        var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
        set('qbMat', nf(mat, 0)); set('qbLab', nf(lab, 0)); set('qbMach', nf(mach, 0));
        set('qbProd', nf(prod, 0)); set('qbOH', nf(oh, 0)); set('qbCost', nf(cost, 0));
        set('qbSell', nf(sell, 0)); set('qbDisc', nf(disc, 0)); set('qbNet', nf(net, 0));
        set('qbVat', nf(vat, 0)); set('qbTotal', nf(total, 0)); set('qbProfit', nf(profit, 0));
        set('qbMarginOut', net > 0 ? (profit / net * 100).toFixed(1) + '%' : '—');
        var warn = document.getElementById('qbWarn');
        if (warn) warn.hidden = profit >= 0;
      }
      qb.querySelectorAll('input').forEach(function (i) { i.addEventListener('input', calc); });
      calc();
      var reset = document.getElementById('qbReset');
      if (reset) reset.addEventListener('click', function () {
        qb.querySelectorAll('input').forEach(function (i) { i.value = i.dataset.def || i.value; });
        calc();
      });
    }

    /* CSV export */
    document.querySelectorAll('[data-csv]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var table = document.querySelector(btn.getAttribute('data-csv'));
        if (!table) return;
        var lines = [];
        table.querySelectorAll('tr').forEach(function (tr) {
          var cells = [];
          tr.querySelectorAll('th,td').forEach(function (c) {
            cells.push('"' + c.textContent.trim().replace(/"/g, '""').replace(/\s+/g, ' ') + '"');
          });
          if (cells.length) lines.push(cells.join(','));
        });
        var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = (btn.getAttribute('data-name') || 'forma-export') + '-' + new Date().toISOString().slice(0, 10) + '.csv';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
        var note = document.getElementById('csvNote');
        if (note) { note.hidden = false; note.textContent = T('تم تصدير الملف بصيغة CSV.', 'CSV exported.'); }
      });
    });

    /* period buttons on dashboard (demo filter) */
    document.querySelectorAll('[data-period]').forEach(function (b) {
      b.addEventListener('click', function () {
        document.querySelectorAll('[data-period]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        var p = document.getElementById('dashPeriod');
        if (p) p.textContent = b.textContent.trim();
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
