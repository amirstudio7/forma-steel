/* FORMA STEEL — product configurator: real 3D geometry, live metrics, PDF summary */
(function () {
  'use strict';
  var LANG = document.documentElement.lang === 'ar' ? 'ar' : 'en';
  function T(ar, en) { return LANG === 'ar' ? ar : en; }
  var DENS = { carbon: 7850, stainless: 8000, aluminium: 2700 };
  var RATE = { carbon: 4.2, stainless: 18.5, aluminium: 14.0 };   /* SAR/kg — demo rates */
  var COAT = { none: 0, epoxy: 55, pu: 42, galv: 38 };              /* SAR/m² — demo */
  var ACC = {
    ladder: { ar: 'سلم وصول', en: 'Access ladder', price: 1800 },
    platform: { ar: 'منصة خدمة', en: 'Service platform', price: 3200 },
    gauge: { ar: 'مقياس مستوى', en: 'Level gauge', price: 650 },
    manway: { ar: 'مدخل تفتيش', en: 'Inspection manway', price: 1400 },
    bund: { ar: 'حوض احتواء', en: 'Containment bund', price: 4600 },
    insulation: { ar: 'عزل حراري', en: 'Thermal insulation', price: 3900 }
  };
  function nf(n, d) {
    if (!isFinite(n)) return '—';
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  }

  /* ------------------------------------------------------------- 3D engine */
  var canvas, ctx, W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  var cam = { yaw: -0.62, pitch: 0.34, dist: 3.4, zoom: 1, base: 3.4 };
  var model = null;

  function V(x, y, z) { return { x: x, y: y, z: z }; }
  function sub(a, b) { return V(a.x - b.x, a.y - b.y, a.z - b.z); }
  function cross(a, b) { return V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
  function norm(a) { var l = Math.hypot(a.x, a.y, a.z) || 1; return V(a.x / l, a.y / l, a.z / l); }

  function toCam(p) {
    var cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
    var x = p.x * cy - p.z * sy, z = p.x * sy + p.z * cy;
    var cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    var y = p.y * cp - z * sp, z2 = p.y * sp + z * cp;
    return V(x, y, z2);
  }
  function project(p) {
    var c = toCam(p);
    var z = c.z + cam.dist;
    if (z < 0.08) z = 0.08;
    var f = (H * 0.62) / z;
    return { x: W / 2 + c.x * f, y: H / 2 - c.y * f, z: z };
  }

  function shade(base, n, z) {
    var L = norm(V(-0.45, 0.82, 0.4));
    var k = Math.max(0, n.x * L.x + n.y * L.y + n.z * L.z);
    var amb = 0.30;
    var i = amb + 0.82 * k;
    var r = Math.min(255, Math.round(base[0] * i + 26 * k));
    var g = Math.min(255, Math.round(base[1] * i + 26 * k));
    var b = Math.min(255, Math.round(base[2] * i + 30 * k));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  var STEEL = [168, 174, 186], BLUE = [23, 70, 209], ORANGE = [255, 100, 34], DARK = [48, 54, 64];

  function addQuad(list, a, b, c, d, base) {
    var n = norm(cross(sub(b, a), sub(d, a)));
    list.push({ p: [a, b, c, d], n: n, base: base });
  }
  function addBox(list, cx, cy, cz, sx, sy, sz, base) {
    var x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    addQuad(list, V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0), base);
    addQuad(list, V(x1, y0, z1), V(x0, y0, z1), V(x0, y1, z1), V(x1, y1, z1), base);
    addQuad(list, V(x0, y0, z1), V(x1, y0, z1), V(x1, y0, z0), V(x0, y0, z0), base);
    addQuad(list, V(x0, y1, z0), V(x1, y1, z0), V(x1, y1, z1), V(x0, y1, z1), base);
    addQuad(list, V(x0, y0, z0), V(x0, y1, z0), V(x0, y1, z1), V(x0, y0, z1), base);
    addQuad(list, V(x1, y0, z1), V(x1, y1, z1), V(x1, y1, z0), V(x1, y0, z0), base);
  }

  function cylTank(r, h, t, opts) {
    var faces = [], lines = [], seg = 40, base = STEEL.slice();
    if (opts.material === 'stainless') base = [200, 206, 212];
    if (opts.material === 'aluminium') base = [196, 202, 210];
    for (var i = 0; i < seg; i++) {
      var a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      var p0 = V(Math.cos(a0) * r, -h / 2, Math.sin(a0) * r);
      var p1 = V(Math.cos(a1) * r, -h / 2, Math.sin(a1) * r);
      var p2 = V(Math.cos(a1) * r, h / 2, Math.sin(a1) * r);
      var p3 = V(Math.cos(a0) * r, h / 2, Math.sin(a0) * r);
      addQuad(faces, p0, p1, p2, p3, base);
      if (i % 5 === 0) lines.push([V(Math.cos(a0) * r * 1.001, -h / 2, Math.sin(a0) * r * 1.001), V(Math.cos(a0) * r * 1.001, h / 2, Math.sin(a0) * r * 1.001)]);
    }
    /* top + bottom */
    var top = [], bot = [];
    for (var j = 0; j < seg; j++) {
      var b0 = j / seg * Math.PI * 2, b1 = (j + 1) / seg * Math.PI * 2;
      top.push(V(Math.cos(b0) * r, h / 2, Math.sin(b0) * r));
      bot.push(V(Math.cos(b0) * r, -h / 2, Math.sin(b0) * r));
    }
    faces.push({ p: top.slice().reverse(), n: V(0, 1, 0), base: [186, 192, 200] });
    faces.push({ p: bot, n: V(0, -1, 0), base: [120, 126, 136] });
    /* ring bands */
    [0.3, 0.62].forEach(function (f) {
      for (var k = 0; k < seg; k += 1) {
        var q0 = k / seg * Math.PI * 2, q1 = (k + 1) / seg * Math.PI * 2;
        lines.push([V(Math.cos(q0) * r * 1.004, -h / 2 + h * f, Math.sin(q0) * r * 1.004), V(Math.cos(q1) * r * 1.004, -h / 2 + h * f, Math.sin(q1) * r * 1.004)]);
      }
    });
    if (opts.acc && opts.acc.indexOf('ladder') > -1) {
      var lx = r * 0.98;
      addBox(faces, lx, 0, 0, 0.05, h * 1.02, 0.05, [150, 156, 166]);
      addBox(faces, lx + 0.12, 0, 0, 0.05, h * 1.02, 0.05, [150, 156, 166]);
      for (var s = 0; s < 10; s++) addBox(faces, lx + 0.06, -h / 2 + s * h / 9.5, 0, 0.16, 0.03, 0.03, [150, 156, 166]);
    }
    if (opts.acc && opts.acc.indexOf('platform') > -1) addBox(faces, 0, h / 2 + 0.03, 0, r * 2.1, 0.06, r * 2.1, [160, 166, 176]);
    if (opts.type === 'double') {
      for (var m = 0; m < seg; m += 2) {
        var c0 = m / seg * Math.PI * 2, c1 = (m + 1) / seg * Math.PI * 2;
        addQuad(faces, V(Math.cos(c0) * r * 1.09, -h / 2, Math.sin(c0) * r * 1.09), V(Math.cos(c1) * r * 1.09, -h / 2, Math.sin(c1) * r * 1.09), V(Math.cos(c1) * r * 1.09, h / 2, Math.sin(c1) * r * 1.09), V(Math.cos(c0) * r * 1.09, h / 2, Math.sin(c0) * r * 1.09), [140, 146, 158]);
      }
    }
    /* nozzles */
    for (var nz = 0; nz < (opts.noz || 0); nz++) {
      var ang = nz / Math.max(opts.noz, 1) * Math.PI * 1.2 + 0.6;
      addBox(faces, Math.cos(ang) * r * 1.02, h * 0.3 - nz * h * 0.09, Math.sin(ang) * r * 1.02, 0.08, 0.08, 0.08, [255, 100, 34]);
    }
    return { faces: faces, lines: lines };
  }

  function rectTank(l, w, h, t, opts) {
    var faces = [], lines = [], base = STEEL.slice();
    if (opts.material === 'stainless') base = [200, 206, 212];
    addBox(faces, 0, 0, 0, l, h, w, base);
    var y = h / 2;
    lines.push([V(-l / 2, y, -w / 2), V(l / 2, y, -w / 2), V(l / 2, y, w / 2), V(-l / 2, y, w / 2), V(-l / 2, y, -w / 2)]);
    [0.33, 0.66].forEach(function (f) {
      var yy = -h / 2 + h * f;
      lines.push([V(-l / 2, yy, -w / 2), V(l / 2, yy, -w / 2), V(l / 2, yy, w / 2), V(-l / 2, yy, w / 2), V(-l / 2, yy, -w / 2)]);
    });
    if (opts.acc && opts.acc.indexOf('ladder') > -1) {
      addBox(faces, l / 2 + 0.06, 0, 0, 0.05, h * 1.1, 0.05, [150, 156, 166]);
      addBox(faces, l / 2 + 0.18, 0, 0, 0.05, h * 1.1, 0.05, [150, 156, 166]);
    }
    if (opts.acc && opts.acc.indexOf('platform') > -1) addBox(faces, 0, h / 2 + 0.04, 0, l * 1.1, 0.06, w * 0.4, [160, 166, 176]);
    for (var nz = 0; nz < (opts.noz || 0); nz++) {
      addBox(faces, -l / 2 + 0.2 + nz * 0.22, h / 2 - 0.1, w / 2 + 0.05, 0.08, 0.08, 0.1, [255, 100, 34]);
    }
    return { faces: faces, lines: lines };
  }

  function canopy(span, len, ht, t, opts) {
    var faces = [], lines = [];
    var cols = opts.cols || 4;
    for (var i = 0; i < cols; i++) {
      var x = -span / 2 + (span / (cols - 1)) * i;
      addBox(faces, x, 0, -len / 2 + 0.15, 0.16, ht, 0.16, [140, 146, 156]);
      addBox(faces, x, 0, len / 2 - 0.15, 0.16, ht, 0.16, [140, 146, 156]);
      addBox(faces, x, ht / 2, 0, 0.12, ht, 0.12, [130, 136, 146]);
    }
    var pitch = (opts.pitch || 5) * Math.PI / 180;
    var rise = Math.tan(pitch) * (len / 2);
    var roofY = ht + 0.06;
    faces.push({
      p: [V(-span / 2 - 0.1, roofY, -len / 2), V(span / 2 + 0.1, roofY, -len / 2),
      V(span / 2 + 0.1, roofY + rise, len / 2), V(-span / 2 - 0.1, roofY + rise, len / 2)],
      n: norm(V(0, 1, -Math.sin(pitch))), base: opts.material === 'aluminium' ? [206, 212, 220] : [176, 182, 192]
    });
    lines.push([V(-span / 2, roofY, -len / 2), V(span / 2, roofY, -len / 2)]);
    lines.push([V(-span / 2, roofY + rise, len / 2), V(span / 2, roofY + rise, len / 2)]);
    for (var k = 0; k <= 6; k++) {
      var zz = -len / 2 + (len / 6) * k;
      lines.push([V(-span / 2, roofY + Math.tan(pitch) * (zz + len / 2), zz), V(span / 2, roofY + Math.tan(pitch) * (zz + len / 2), zz)]);
    }
    return { faces: faces, lines: lines };
  }

  function draw(geom, dims) {
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    /* ground grid */
    ctx.strokeStyle = 'rgba(255,255,255,.06)';
    ctx.lineWidth = 1;
    for (var g = -4; g <= 4; g++) {
      var a = project(V(g * 0.5, -0.001, -2)), b = project(V(g * 0.5, -0.001, 2));
      var c = project(V(-2, -0.001, g * 0.5)), e = project(V(2, -0.001, g * 0.5));
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(e.x, e.y); ctx.stroke();
    }
    var list = geom.faces.map(function (f) {
      var zsum = 0;
      f.proj = f.p.map(function (pt) { var q = project(pt); zsum += q.z; return q; });
      f.z = zsum / f.p.length;
      return f;
    }).sort(function (a, b) { return b.z - a.z; });

    list.forEach(function (f) {
      ctx.beginPath();
      ctx.moveTo(f.proj[0].x, f.proj[0].y);
      for (var i = 1; i < f.proj.length; i++) ctx.lineTo(f.proj[i].x, f.proj[i].y);
      ctx.closePath();
      ctx.fillStyle = shade(f.base, f.n, f.z);
      ctx.fill();
      ctx.strokeStyle = 'rgba(10,12,16,.28)';
      ctx.lineWidth = 0.6;
      ctx.stroke();
    });

    ctx.strokeStyle = 'rgba(16,18,22,.55)';
    ctx.lineWidth = 1;
    (geom.lines || []).forEach(function (ln) {
      ctx.beginPath();
      ln.forEach(function (pt, i) { var q = project(pt); if (i === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y); });
      ctx.stroke();
    });

    /* dimension lines */
    (dims || []).forEach(function (dm) {
      var a = project(dm.a), b = project(dm.b);
      ctx.strokeStyle = 'rgba(255,212,71,.9)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      /* ticks */
      var dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      var ux = dx / len, uy = dy / len;
      [[a, 1], [b, -1]].forEach(function (pair) {
        var p = pair[0];
        ctx.beginPath();
        ctx.moveTo(p.x - uy * 6, p.y + ux * 6);
        ctx.lineTo(p.x + uy * 6, p.y - ux * 6);
        ctx.stroke();
      });
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      ctx.font = '600 12px Rajdhani, sans-serif';
      var txt = dm.label;
      var tw = ctx.measureText(txt).width;
      ctx.fillStyle = 'rgba(16,18,22,.82)';
      ctx.fillRect(mx - tw / 2 - 5, my - 9, tw + 10, 18);
      ctx.fillStyle = '#FFD447';
      ctx.textAlign = 'center';
      ctx.fillText(txt, mx, my + 4);
    });
  }

  /* ------------------------------------------------------------ metrics */
  var state = { prod: 'cyl' };

  function readPanel(panel) {
    var o = { acc: [] };
    panel.querySelectorAll('[data-k]').forEach(function (el) {
      var k = el.getAttribute('data-k');
      o[k] = el.type === 'checkbox' ? el.checked : el.value;
    });
    panel.querySelectorAll('[data-acc]:checked').forEach(function (el) { o.acc.push(el.getAttribute('data-acc')); });
    return o;
  }

  function metrics(prod, o) {
    var d = DENS[o.MAT] || 7850;
    var t = (parseFloat(o.T) || 3) / 1000;
    var waste = 1.08;
    var res = { vol: 0, area: 0, kg: 0, opts: [] };
    if (prod === 'cyl') {
      var r = (parseFloat(o.D) || 2000) / 2000, h = (parseFloat(o.H) || 3000) / 1000;
      res.vol = Math.PI * r * r * h;
      res.area = 2 * Math.PI * r * h + 2 * Math.PI * r * r;
      res.kg = res.area * t * d * waste;
      if (o.TYPE === 'double') { res.kg *= 1.34; res.area *= 1.1; res.opts.push(T('جدار مزدوج', 'Double wall')); }
      if (o.TYPE === 'insulated') { res.kg *= 1.12; res.opts.push(T('معزول', 'Insulated')); }
    } else if (prod === 'rect') {
      var L = (parseFloat(o.L) || 2000) / 1000, Wd = (parseFloat(o.W) || 1500) / 1000, Hh = (parseFloat(o.H) || 2000) / 1000;
      res.vol = L * Wd * Hh;
      res.area = 2 * (L * Wd + L * Hh + Wd * Hh);
      res.kg = res.area * t * d * waste;
      if (o.TYPE === 'double') { res.kg *= 1.3; res.opts.push(T('جدار مزدوج', 'Double wall')); }
      if (o.TYPE === 'insulated') { res.kg *= 1.1; res.opts.push(T('معزول', 'Insulated')); }
    } else {
      var sp = parseFloat(o.SPAN) || 5500, ln = parseFloat(o.LEN) || 3000, ht = parseFloat(o.HT) || 2600;
      res.vol = 0; res.area = (sp / 1000) * (ln / 1000);
      var cols = parseInt(o.COLS, 10) || 4;
      var colKg = (ht / 1000) * 4 * 11.5 * cols * 2; /* demo: 4 members per column pair */
      res.kg = res.area * t * d * waste * 1.35 + colKg;
      res.opts.push(cols + ' ' + T('أعمدة', 'columns'));
    }
    if (o.NOZ && parseInt(o.NOZ, 10) > 0) res.opts.push(parseInt(o.NOZ, 10) + ' ' + T('فتحات', 'nozzles'));
    if (o.COLS && prod === 'canopy') { }
    if (o.COAT && o.COAT !== 'none') res.opts.push(T({ epoxy: 'طلاء إيبوكسي', pu: 'بولي يوريثان', galv: 'جلفنة' }[o.COAT], { epoxy: 'Epoxy', pu: 'Polyurethane', galv: 'Galvanised' }[o.COAT]));
    o.acc.forEach(function (a) { res.opts.push(T(ACC[a].ar, ACC[a].en)); });
    /* indicative price — demo rates */
    var mat = res.kg * (RATE[o.MAT] || 4.2);
    var fab = res.area * 185;
    var coat = res.area * (COAT[o.COAT] || 0);
    var accs = o.acc.reduce(function (s, a) { return s + ACC[a].price; }, 0);
    res.cost = mat + fab + coat + accs;
    res.mat = mat; res.fab = fab; res.coat = coat; res.accs = accs;
    return res;
  }

  function geomFor(prod, o) {
    if (prod === 'cyl') {
      var r = (parseFloat(o.D) || 2000) / 2000, h = (parseFloat(o.H) || 3000) / 1000;
      var g = cylTank(r, h, parseFloat(o.T) || 3, o);
      g.dims = [
        { a: V(-r, -h / 2 - 0.12, r), b: V(r, -h / 2 - 0.12, r), label: 'Ø ' + nf(parseFloat(o.D) || 2000) },
        { a: V(r + 0.12, -h / 2, r), b: V(r + 0.12, h / 2, r), label: 'H ' + nf(parseFloat(o.H) || 3000) }
      ];
      return g;
    }
    if (prod === 'rect') {
      var L = (parseFloat(o.L) || 2000) / 1000, Wd = (parseFloat(o.W) || 1500) / 1000, Hh = (parseFloat(o.H) || 2000) / 1000;
      var g2 = rectTank(L, Wd, Hh, parseFloat(o.T) || 3, o);
      g2.dims = [
        { a: V(-L / 2, -Hh / 2 - 0.1, Wd / 2), b: V(L / 2, -Hh / 2 - 0.1, Wd / 2), label: 'L ' + nf(parseFloat(o.L) || 2000) },
        { a: V(L / 2 + 0.1, -Hh / 2, Wd / 2), b: V(L / 2 + 0.1, Hh / 2, Wd / 2), label: 'H ' + nf(parseFloat(o.H) || 2000) },
        { a: V(L / 2 + 0.1, -Hh / 2, -Wd / 2), b: V(L / 2 + 0.1, -Hh / 2, Wd / 2), label: 'W ' + nf(parseFloat(o.W) || 1500) }
      ];
      return g2;
    }
    var sp = (parseFloat(o.SPAN) || 5500) / 1000, ln = (parseFloat(o.LEN) || 3000) / 1000, ht = (parseFloat(o.HT) || 2600) / 1000;
    var g3 = canopy(sp, ln, ht, parseFloat(o.T) || 3, { cols: parseInt(o.COLS, 10) || 4, pitch: parseFloat(o.PITCH) || 5, material: o.MAT });
    g3.dims = [
      { a: V(-sp / 2, -0.1, ln / 2 + 0.12), b: V(sp / 2, -0.1, ln / 2 + 0.12), label: 'S ' + nf(parseFloat(o.SPAN) || 5500) },
      { a: V(sp / 2 + 0.12, 0, -ln / 2), b: V(sp / 2 + 0.12, 0, ln / 2), label: 'L ' + nf(parseFloat(o.LEN) || 3000) },
      { a: V(-sp / 2 - 0.12, 0, -ln / 2), b: V(-sp / 2 - 0.12, ht, -ln / 2), label: 'H ' + nf(parseFloat(o.HT) || 2600) }
    ];
    return g3;
  }

  function update() {
    var panel = document.querySelector('[data-prod="' + state.prod + '"]');
    if (!panel) return;
    var o = readPanel(panel);
    var m = metrics(state.prod, o);
    var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
    set('rVol', state.prod === 'canopy' ? '—' : nf(m.vol, 2) + ' m³');
    set('rVolL', state.prod === 'canopy' ? nf(m.area, 1) + ' m²' : nf(m.vol * 1000, 0) + ' L');
    set('rArea', nf(m.area, 2) + ' m²');
    set('rWeight', nf(m.kg, 0) + ' kg');
    set('rPrice', nf(Math.round(m.cost / 50) * 50, 0) + ' SAR');
    set('rPriceLo', nf(Math.round(m.cost * 0.75 / 50) * 50, 0));
    set('rPriceHi', nf(Math.round(m.cost * 1.25 / 50) * 50, 0));
    var opt = document.getElementById('rOpts');
    if (opt) {
      var list = m.opts.slice();
      list.unshift(T('خامة: ', 'Material: ') + T({ carbon: 'كربوني', stainless: 'ستانلس', aluminium: 'ألومنيوم' }[o.MAT], { carbon: 'carbon', stainless: 'stainless', aluminium: 'aluminium' }[o.MAT]));
      list.unshift(T('سماكة: ', 'Thickness: ') + (parseFloat(o.T) || 3) + ' mm');
      opt.innerHTML = list.map(function (x) { return '<span>' + x + '</span>'; }).join('');
    }
    window.FORMA_cfg = { metrics: m, opts: o };
    model = geomFor(state.prod, o);
    /* auto-fit: frame the model whatever its size */
    var r = 0.6;
    (model.faces || []).forEach(function (f) {
      f.p.forEach(function (pt) { r = Math.max(r, Math.hypot(pt.x, pt.y, pt.z)); });
    });
    cam.base = Math.min(9, Math.max(2.1, r * 2.35));
    cam.dist = cam.base * cam.zoom;
    draw(model, model.dims);
  }

  function fitCamera() { cam.zoom = 1; }

  function init() {
    canvas = document.getElementById('cfgCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    function size() {
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.floor(W * dpr); canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (model) draw(model, model.dims); else update();
    }
    window.addEventListener('resize', size);
    size();

    /* tabs */
    document.querySelectorAll('[data-cfg-tab]').forEach(function (tb) {
      tb.addEventListener('click', function () {
        state.prod = tb.getAttribute('data-cfg-tab');
        document.querySelectorAll('[data-cfg-tab]').forEach(function (o) { o.setAttribute('aria-selected', String(o === tb)); });
        document.querySelectorAll('[data-prod]').forEach(function (p) { p.hidden = p.getAttribute('data-prod') !== state.prod; });
        fitCamera(); update();
      });
    });
    document.querySelectorAll('[data-prod] input, [data-prod] select').forEach(function (el) {
      el.addEventListener('input', update); el.addEventListener('change', update);
    });

    /* drag to orbit */
    var down = false, px = 0, py = 0;
    canvas.addEventListener('pointerdown', function (e) { down = true; px = e.clientX; py = e.clientY; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', function (e) {
      if (!down) return;
      cam.yaw += (e.clientX - px) * 0.008;
      cam.pitch = Math.max(-0.2, Math.min(0.9, cam.pitch + (e.clientY - py) * 0.006));
      px = e.clientX; py = e.clientY;
      draw(model, model.dims);
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) { canvas.addEventListener(ev, function () { down = false; }); });
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      cam.zoom = Math.max(0.55, Math.min(2.4, cam.zoom * (1 + e.deltaY * 0.0012)));
      cam.dist = cam.base * cam.zoom;
      draw(model, model.dims);
    }, { passive: false });

    /* capacity solver */
    var solve = document.getElementById('cfgSolve');
    if (solve) solve.addEventListener('click', function () {
      var panel = document.querySelector('[data-prod="' + state.prod + '"]');
      var o = readPanel(panel);
      var target = parseFloat(document.getElementById('cfgCapacity').value) || 0;
      if (target <= 0) return;
      var m3 = target / 1000;
      var hEl = panel.querySelector('[data-k="H"]');
      if (state.prod === 'cyl') {
        var r = (parseFloat(o.D) || 2000) / 2000;
        var h = m3 / (Math.PI * r * r);
        hEl.value = Math.round(h * 1000);
      } else if (state.prod === 'rect') {
        var L = (parseFloat(o.L) || 2000) / 1000, Wd = (parseFloat(o.W) || 1500) / 1000;
        hEl.value = Math.round(m3 / (L * Wd) * 1000);
      }
      update();
    });

    /* reset */
    var reset = document.getElementById('cfgReset');
    if (reset) reset.addEventListener('click', function () {
      var panel = document.querySelector('[data-prod="' + state.prod + '"]');
      panel.querySelectorAll('[data-k]').forEach(function (el) {
        if (el.dataset.def) el.value = el.dataset.def;
      });
      panel.querySelectorAll('[data-acc]').forEach(function (el) { el.checked = false; });
      cam.yaw = -0.62; cam.pitch = 0.34; fitCamera(); update();
    });

    /* pdf + rfq */
    var pdf = document.getElementById('cfgPdf');
    if (pdf) pdf.addEventListener('click', function () { window.FORMA.pdf(configData()); });
    var rfq = document.getElementById('cfgRfq');
    if (rfq) rfq.addEventListener('click', function () {
      try { sessionStorage.setItem('forma_config', JSON.stringify(configData())); } catch (e) {}
      location.href = (document.documentElement.lang === 'ar' ? 'rfq.html?from=config' : 'rfq.html?from=config');
    });

    update();
  }

  function configData() {
    var panel = document.querySelector('[data-prod="' + state.prod + '"]');
    var o = readPanel(panel);
    var m = metrics(state.prod, o);
    var name = { cyl: T('خزان أسطواني', 'Cylindrical tank'), rect: T('خزان مستطيل', 'Rectangular tank'), canopy: T('مظلة معدنية', 'Metal canopy') }[state.prod];
    return {
      product: name,
      key: state.prod,
      inputs: o,
      vol: m.vol, area: m.area, kg: m.kg, cost: m.cost,
      opts: m.opts,
      breakdown: { material: m.mat, fabrication: m.fab, coating: m.coat, accessories: m.accs },
      lang: LANG
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
