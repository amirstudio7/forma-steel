/* FORMA STEEL — metal weight calculator (real maths, densities per brief) */
(function () {
  'use strict';
  var LANG = document.documentElement.lang === 'ar' ? 'ar' : 'en';
  var DENS = { carbon: 7850, stainless: 8000, aluminium: 2700, copper: 8960 };
  var MAT = {
    carbon: { ar: 'الحديد الكربوني', en: 'Carbon steel' },
    stainless: { ar: 'الستانلس ستيل', en: 'Stainless steel' },
    aluminium: { ar: 'الألومنيوم', en: 'Aluminium' },
    copper: { ar: 'النحاس', en: 'Copper' }
  };
  function T(ar, en) { return LANG === 'ar' ? ar : en; }
  function nf(n, d) {
    if (!isFinite(n)) return '—';
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  }

  /* every dimension in mm; result in kg. volume(mm³)/1e9 = m³ */
  var SHAPES = {
    plate: {
      ar: 'صفيحة / لوح', en: 'Plate / sheet',
      f: function (v, d) { return v.L * v.W * v.T * d / 1e9; },
      formula: function (v, d) { return T('الطول × العرض × السماكة × الكثافة ÷ 10⁹', 'L × W × T × density ÷ 10⁹'); },
      sub: function (v, d) { return nf(v.L) + ' × ' + nf(v.W) + ' × ' + nf(v.T) + ' mm × ' + nf(d) + ' kg/m³ ÷ 10⁹'; },
      fields: [
        { k: 'L', ar: 'الطول (مم)', en: 'Length (mm)', def: 2000 },
        { k: 'W', ar: 'العرض (مم)', en: 'Width (mm)', def: 1000 },
        { k: 'T', ar: 'السماكة (مم)', en: 'Thickness (mm)', def: 6, step: 0.1 }
      ]
    },
    pipe: {
      ar: 'ماسورة دائرية', en: 'Round pipe',
      f: function (v, d) { return Math.PI / 4 * (v.D * v.D - Math.pow(v.D - 2 * v.t, 2)) * v.L * d / 1e9; },
      formula: function () { return T('π/4 × (D² − (D−2t)²) × الطول × الكثافة ÷ 10⁹', 'π/4 × (D² − (D−2t)²) × L × density ÷ 10⁹'); },
      sub: function (v, d) { return 'π/4 × (' + nf(v.D) + '² − (' + nf(v.D) + '−2×' + nf(v.t, 1) + ')²) × ' + nf(v.L) + ' × ' + nf(d) + ' ÷ 10⁹'; },
      fields: [
        { k: 'D', ar: 'القطر الخارجي (مم)', en: 'Outside diameter (mm)', def: 114 },
        { k: 't', ar: 'سماكة الجدار (مم)', en: 'Wall thickness (mm)', def: 4, step: 0.1 },
        { k: 'L', ar: 'الطول (مم)', en: 'Length (mm)', def: 6000 }
      ]
    },
    sq: {
      ar: 'ماسورة مربعة', en: 'Square tube',
      f: function (v, d) { return (v.S * v.S - Math.pow(v.S - 2 * v.t, 2)) * v.L * d / 1e9; },
      formula: function () { return T('(S² − (S−2t)²) × الطول × الكثافة ÷ 10⁹', '(S² − (S−2t)²) × L × density ÷ 10⁹'); },
      sub: function (v, d) { return '(' + nf(v.S) + '² − (' + nf(v.S) + '−2×' + nf(v.t, 1) + ')²) × ' + nf(v.L) + ' × ' + nf(d) + ' ÷ 10⁹'; },
      fields: [
        { k: 'S', ar: 'الضلع (مم)', en: 'Side (mm)', def: 50 },
        { k: 't', ar: 'سماكة الجدار (مم)', en: 'Wall thickness (mm)', def: 3, step: 0.1 },
        { k: 'L', ar: 'الطول (مم)', en: 'Length (mm)', def: 6000 }
      ]
    },
    rect: {
      ar: 'ماسورة مستطيلة', en: 'Rectangular tube',
      f: function (v, d) { return (v.A * v.B - (v.A - 2 * v.t) * (v.B - 2 * v.t)) * v.L * d / 1e9; },
      formula: function () { return T('(A×B − (A−2t)(B−2t)) × الطول × الكثافة ÷ 10⁹', '(A×B − (A−2t)(B−2t)) × L × density ÷ 10⁹'); },
      sub: function (v, d) { return '(' + nf(v.A) + '×' + nf(v.B) + ' − (' + nf(v.A) + '−2×' + nf(v.t, 1) + ')(' + nf(v.B) + '−2×' + nf(v.t, 1) + ')) × ' + nf(v.L) + ' × ' + nf(d) + ' ÷ 10⁹'; },
      fields: [
        { k: 'A', ar: 'العرض (مم)', en: 'Width (mm)', def: 100 },
        { k: 'B', ar: 'الارتفاع (مم)', en: 'Height (mm)', def: 50 },
        { k: 't', ar: 'سماكة الجدار (مم)', en: 'Wall thickness (mm)', def: 3, step: 0.1 },
        { k: 'L', ar: 'الطول (مم)', en: 'Length (mm)', def: 6000 }
      ]
    },
    bar: {
      ar: 'قضيب دائري', en: 'Round bar',
      f: function (v, d) { return Math.PI / 4 * v.D * v.D * v.L * d / 1e9; },
      formula: function () { return T('π/4 × D² × الطول × الكثافة ÷ 10⁹', 'π/4 × D² × L × density ÷ 10⁹'); },
      sub: function (v, d) { return 'π/4 × ' + nf(v.D) + '² × ' + nf(v.L) + ' × ' + nf(d) + ' ÷ 10⁹'; },
      fields: [
        { k: 'D', ar: 'القطر (مم)', en: 'Diameter (mm)', def: 40 },
        { k: 'L', ar: 'الطول (مم)', en: 'Length (mm)', def: 6000 }
      ]
    },
    flat: {
      ar: 'قضيب مسطح', en: 'Flat bar',
      f: function (v, d) { return v.W * v.T * v.L * d / 1e9; },
      formula: function () { return T('العرض × السماكة × الطول × الكثافة ÷ 10⁹', 'W × T × L × density ÷ 10⁹'); },
      sub: function (v, d) { return nf(v.W) + ' × ' + nf(v.T) + ' × ' + nf(v.L) + ' × ' + nf(d) + ' ÷ 10⁹'; },
      fields: [
        { k: 'W', ar: 'العرض (مم)', en: 'Width (mm)', def: 100 },
        { k: 'T', ar: 'السماكة (مم)', en: 'Thickness (mm)', def: 10, step: 0.1 },
        { k: 'L', ar: 'الطول (مم)', en: 'Length (mm)', def: 6000 }
      ]
    },
    angle: {
      ar: 'زاوية متساوية', en: 'Equal angle',
      f: function (v, d) { return (v.A + v.B - v.t) * v.t * v.L * d / 1e9; },
      formula: function () { return T('(A + B − t) × t × الطول × الكثافة ÷ 10⁹', '(A + B − t) × t × L × density ÷ 10⁹'); },
      sub: function (v, d) { return '(' + nf(v.A) + ' + ' + nf(v.B) + ' − ' + nf(v.t, 1) + ') × ' + nf(v.t, 1) + ' × ' + nf(v.L) + ' × ' + nf(d) + ' ÷ 10⁹'; },
      fields: [
        { k: 'A', ar: 'الضلع الأول (مم)', en: 'Leg A (mm)', def: 75 },
        { k: 'B', ar: 'الضلع الثاني (مم)', en: 'Leg B (mm)', def: 75 },
        { k: 't', ar: 'السماكة (مم)', en: 'Thickness (mm)', def: 8, step: 0.1 },
        { k: 'L', ar: 'الطول (مم)', en: 'Length (mm)', def: 6000 }
      ]
    },
    hex: {
      ar: 'قضيب سداسي', en: 'Hex bar',
      f: function (v, d) { return 0.866 * v.S * v.S * v.L * d / 1e9; },
      formula: function () { return T('0.866 × S² × الطول × الكثافة ÷ 10⁹', '0.866 × S² × L × density ÷ 10⁹'); },
      sub: function (v, d) { return '0.866 × ' + nf(v.S) + '² × ' + nf(v.L) + ' × ' + nf(d) + ' ÷ 10⁹'; },
      fields: [
        { k: 'S', ar: 'المسافة بين الأضلاع (مم)', en: 'Across flats (mm)', def: 36 },
        { k: 'L', ar: 'الطول (مم)', en: 'Length (mm)', def: 6000 }
      ]
    }
  };

  window.FORMA = window.FORMA || {};
  window.FORMA.calc = { SHAPES: SHAPES, DENS: DENS, MAT: MAT, nf: nf, T: T };

  /* ---------------------------------------------------------- calculator page */
  function initPage() {
    var root = document.getElementById('calcApp');
    if (!root) return;
    var tabs = root.querySelectorAll('[data-shape]');
    var fields = document.getElementById('calcFields');
    var shape = 'plate';
    var values = {};
    var qtyEl = document.getElementById('calcQty');
    var priceEl = document.getElementById('calcPrice');
    var matEl = document.getElementById('calcMat');

    function renderFields() {
      var s = SHAPES[shape];
      fields.innerHTML = '';
      s.fields.forEach(function (f) {
        var id = 'cf_' + f.k;
        var wrap = document.createElement('div');
        wrap.className = 'field';
        wrap.innerHTML = '<label for="' + id + '">' + T(f.ar, f.en) + '</label>' +
          '<input id="' + id + '" type="number" inputmode="decimal" min="0" step="' + (f.step || 1) + '" value="' + (values[f.k] != null ? values[f.k] : f.def) + '">';
        fields.appendChild(wrap);
        wrap.querySelector('input').addEventListener('input', function (e) {
          values[f.k] = parseFloat(e.target.value) || 0;
          compute();
        });
      });
      compute();
    }

    function readValues() {
      var s = SHAPES[shape], out = {};
      s.fields.forEach(function (f) {
        var el = document.getElementById('cf_' + f.k);
        out[f.k] = el ? (parseFloat(el.value) || 0) : 0;
      });
      return out;
    }

    function compute() {
      var v = readValues();
      var d = DENS[matEl.value] || 7850;
      var qty = Math.max(parseInt(qtyEl.value, 10) || 1, 1);
      var unit = SHAPES[shape].f(v, d);
      var total = unit * qty;
      var price = parseFloat(priceEl.value) || 0;
      var set = function (id, txt) { var e = document.getElementById(id); if (e) e.textContent = txt; };
      set('outKg', nf(total, total < 100 ? 2 : 1));
      set('outT', nf(total / 1000, 4));
      set('outUnit', nf(unit, unit < 100 ? 2 : 1));
      set('outCost', price > 0 ? nf(total * price, 2) : '—');
      set('outDensity', nf(d));
      set('outFormula', SHAPES[shape].sub(v, d));
      set('outFormulaLabel', SHAPES[shape].formula(v, d));
      var m = document.getElementById('outMat'); if (m) m.textContent = T(MAT[matEl.value].ar, MAT[matEl.value].en);
      var vol = document.getElementById('outVol');
      if (vol) {
        var area = shape === 'plate' ? v.L * v.W / 1e6 : null;
        vol.textContent = area ? nf(area, 3) + ' m²' : '—';
      }
    }

    tabs.forEach(function (tb) {
      tb.addEventListener('click', function () {
        shape = tb.getAttribute('data-shape');
        tabs.forEach(function (o) { o.setAttribute('aria-selected', String(o === tb)); });
        values = {};
        renderFields();
      });
    });
    [qtyEl, priceEl, matEl].forEach(function (el) { if (el) el.addEventListener('input', compute); });
    renderFields();
    window.FORMA.calcPage = { compute: compute };
  }

  /* -------------------------------------------------------------- mini calc */
  function initMini() {
    var L = document.getElementById('mcL');
    if (!L) return;
    var W = document.getElementById('mcW'), Tk = document.getElementById('mcT'),
      M = document.getElementById('mcM'), out = document.getElementById('mcOut');
    function go() {
      var d = parseFloat(M.value) || 7850;
      var kg = (parseFloat(L.value) || 0) * (parseFloat(W.value) || 0) * (parseFloat(Tk.value) || 0) * d / 1e9;
      out.textContent = nf(kg, kg < 100 ? 1 : 0);
    }
    [L, W, Tk, M].forEach(function (el) { el.addEventListener('input', go); el.addEventListener('change', go); });
    go();
  }

  function init() { initPage(); initMini(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
