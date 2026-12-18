/* FORMA STEEL — spec-sheet PDF built in the browser (canvas render -> single-page PDF) */
(function () {
  'use strict';
  var LANG = document.documentElement.lang === 'ar' ? 'ar' : 'en';
  function T(ar, en) { return LANG === 'ar' ? ar : en; }
  function nf(n, d) {
    if (!isFinite(n)) return '—';
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  }

  function buildPDF(jpeg, wPt, hPt) {
    var b64 = jpeg.split(',')[1];
    var bin = atob(b64);
    var img = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) img[i] = bin.charCodeAt(i);

    var chunks = [], offsets = [], len = 0;
    function push(s) {
      var b = typeof s === 'string' ? new TextEncoder().encode(s) : s;
      chunks.push(b); len += b.length;
    }
    function obj(n, head, stream) {
      offsets[n] = len;
      push(n + ' 0 obj\n' + head + '\n');
      if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); }
      push('endobj\n');
    }
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + wPt + ' ' + hPt + '] ' +
      '/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    obj(4, '<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB ' +
      '/BitsPerComponent 8 /Filter /DCTDecode /Length ' + img.length + ' >>', img);
    var content = 'q ' + wPt + ' 0 0 ' + hPt + ' 0 0 cm /Im0 Do Q';
    obj(5, '<< /Length ' + content.length + ' >>', new TextEncoder().encode(content));
    obj(6, '<< /Producer (FORMA STEEL configurator) /Title (FORMA STEEL — specification summary) >>');

    var xref = len;
    var n = 7;
    var out = 'xref\n0 ' + n + '\n0000000000 65535 f \n';
    for (var k = 1; k < n; k++) {
      out += String(offsets[k]).padStart(10, '0') + ' 00000 n \n';
    }
    out += 'trailer\n<< /Size ' + n + ' /Root 1 0 R /Info 6 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    push(out);
    return new Blob(chunks, { type: 'application/pdf' });
  }

  function sheet(data) {
    var c = document.createElement('canvas');
    c.width = 1240; c.height = 1754;
    var x = c.getContext('2d');
    var RTL = LANG === 'ar';
    x.direction = RTL ? 'rtl' : 'ltr';
    var AR = '"Alexandria","IBM Plex Sans Arabic",sans-serif';
    var ARB = '"IBM Plex Sans Arabic",sans-serif';
    var NUM = '"Rajdhani",sans-serif';
    var DISP = '"Barlow Condensed",sans-serif';

    x.fillStyle = '#F4F3EF'; x.fillRect(0, 0, 1240, 1754);
    /* header band */
    x.fillStyle = '#101216'; x.fillRect(0, 0, 1240, 250);
    x.fillStyle = '#FF6422'; x.fillRect(0, 250, 1240, 8);
    x.fillStyle = '#FF6422'; x.fillRect(RTL ? 1140 : 70, 60, 30, 8);

    /* logo mark */
    x.save();
    x.translate(RTL ? 1090 : 70, 86);
    x.fillStyle = '#A6ADB8';
    x.beginPath();
    var pts = [[0, 0], [86, 0], [86, 30], [30, 30], [30, 60], [68, 60], [68, 86], [30, 86], [30, 140], [0, 140]];
    x.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]);
    x.closePath(); x.fill();
    x.fillStyle = '#FF6422'; x.fillRect(62, 0, 24, 30);
    x.restore();

    x.textAlign = RTL ? 'right' : 'left';
    x.fillStyle = '#F4F3EF';
    x.font = '700 62px ' + DISP;
    x.fillText('FORMA STEEL', RTL ? 1060 : 190, 140);
    x.font = '600 22px ' + NUM;
    x.fillStyle = '#A6ADB8';
    x.fillText(T('ملخص مواصفات — نسخة تجريبية', 'SPECIFICATION SUMMARY — DEMO BUILD'), RTL ? 1060 : 190, 180);
    x.fillText(T('المدينة الصناعية الثانية، الرياض', 'SECOND INDUSTRIAL CITY, RIYADH'), RTL ? 1060 : 190, 212);

    /* body */
    var y = 330;
    x.textAlign = RTL ? 'right' : 'left';
    x.fillStyle = '#20242D';
    x.font = '800 44px ' + AR;
    x.fillText(data.product, RTL ? 1170 : 70, y);
    y += 40;
    x.font = '600 20px ' + NUM;
    x.fillStyle = '#6b7280';
    var ref = 'FORMA-CFG-' + Date.now().toString(36).toUpperCase().slice(-6);
    x.fillText(ref + '  ·  ' + new Date().toISOString().slice(0, 10), RTL ? 1170 : 70, y);
    y += 50;

    /* inputs table */
    function row(label, value, yy, bold) {
      x.fillStyle = yy % 2 === 0 ? '#FFFFFF' : '#EDEDE9';
      x.fillRect(70, yy - 24, 1100, 42);
      x.fillStyle = '#20242D';
      x.font = (bold ? '700 ' : '400 ') + '22px ' + (RTL ? ARB : ARB);
      x.textAlign = RTL ? 'right' : 'left';
      x.fillText(label, RTL ? 1150 : 90, yy + 4);
      x.font = '700 24px ' + NUM;
      x.fillStyle = '#1746D1';
      x.textAlign = RTL ? 'left' : 'right';
      x.fillText(String(value), RTL ? 90 : 1150, yy + 4);
      return yy + 42;
    }
    var ins = data.inputs;
    var matName = { carbon: T('حديد كربوني', 'Carbon steel'), stainless: T('ستانلس ستيل', 'Stainless steel'), aluminium: T('ألومنيوم', 'Aluminium') }[ins.MAT] || ins.MAT;
    y = row(T('الخامة', 'Material'), matName, y);
    y = row(T('سماكة الصفيحة', 'Plate thickness'), (ins.T || '') + ' mm', y);
    if (ins.D) y = row(T('القطر', 'Diameter'), ins.D + ' mm', y);
    if (ins.L) y = row(T('الطول', 'Length'), ins.L + ' mm', y);
    if (ins.W) y = row(T('العرض', 'Width'), ins.W + ' mm', y);
    if (ins.H) y = row(T('الارتفاع', 'Height'), ins.H + ' mm', y);
    if (ins.SPAN) y = row(T('البحر', 'Span'), ins.SPAN + ' mm', y);
    if (ins.LEN) y = row(T('الطول', 'Run length'), ins.LEN + ' mm', y);
    if (ins.HT) y = row(T('الارتفاع', 'Height'), ins.HT + ' mm', y);
    if (ins.COLS) y = row(T('عدد الأعمدة', 'Columns'), ins.COLS, y);
    if (ins.NOZ) y = row(T('عدد الفتحات', 'Nozzles'), ins.NOZ, y);

    y += 30;
    x.fillStyle = '#FF6422'; x.fillRect(RTL ? 1110 : 70, y - 6, 60, 6);
    y += 46;
    x.fillStyle = '#20242D';
    x.font = '800 30px ' + AR;
    x.textAlign = RTL ? 'right' : 'left';
    x.fillText(T('النتائج الهندسية', 'ENGINEERING RESULTS'), RTL ? 1170 : 70, y);
    y += 40;

    y = row(T('الحجم الهندسي', 'Geometric volume'), data.vol ? nf(data.vol, 2) + ' m³' : '—', y, true);
    y = row(T('السعة', 'Capacity'), data.vol ? nf(data.vol * 1000, 0) + ' L' : '—', y);
    y = row(T('مساحة السطح', 'Surface area'), nf(data.area, 2) + ' m²', y);
    y = row(T('الوزن النظري للمعدن', 'Theoretical metal weight'), nf(data.kg, 0) + ' kg', y, true);
    y = row(T('تقدير سعري أولي', 'Indicative estimate'), nf(Math.round(data.cost / 50) * 50, 0) + ' SAR', y, true);

    y += 24;
    x.fillStyle = '#20242D';
    x.font = '700 22px ' + AR;
    x.textAlign = RTL ? 'right' : 'left';
    x.fillText(T('الخيارات المحددة', 'SELECTED OPTIONS'), RTL ? 1170 : 70, y);
    y += 26;
    x.font = '400 20px ' + ARB;
    x.fillStyle = '#3a4150';
    var opts = (data.opts || []).join('  ·  ');
    x.fillText(opts.slice(0, 150), RTL ? 1170 : 70, y);

    /* disclaimer */
    y += 60;
    x.fillStyle = '#FFF3EC';
    x.fillRect(70, y - 26, 1100, 118);
    x.fillStyle = '#8a3a12';
    x.font = '600 19px ' + (RTL ? ARB : ARB);
    x.textAlign = RTL ? 'right' : 'left';
    var disc = T('هذا الملخص أداة تصور أولي وتقدير مواصفات فقط، وليس بديلًا عن التصميم والمراجعة الهندسية المعتمدة. الأرقام نظرية وتستخدم كثافات تقريبية ولا تشمل الهالك أو تكاليف التصنيع أو النقل. التقدير السعري تجريبي ولا يُعتد به كعرض سعر.',
      'This summary is a visualisation and specification-estimate aid only. It is not a substitute for approved engineering design and review. Figures are theoretical, use approximate densities and exclude waste, fabrication and transport. The price estimate is demo data and is not an offer.');
    var words = disc.split(' ');
    var line = '', ly = y;
    words.forEach(function (w) {
      var test = line + w + ' ';
      if (x.measureText(test).width > 1040) { x.fillText(line, RTL ? 1150 : 90, ly); line = w + ' '; ly += 28; }
      else line = test;
    });
    x.fillText(line, RTL ? 1150 : 90, ly);

    /* footer */
    x.fillStyle = '#101216'; x.fillRect(0, 1650, 1240, 104);
    x.fillStyle = '#A6ADB8';
    x.font = '600 18px ' + NUM;
    x.textAlign = 'center';
    x.fillText('FORMA STEEL  ·  METAL. ENGINEERED.  ·  ' + ref, 620, 1706);

    return c.toDataURL('image/jpeg', 0.92);
  }

  window.FORMA = window.FORMA || {};
  window.FORMA.pdf = function (data) {
    function go() {
      var jpeg = sheet(data);
      var blob = buildPDF(jpeg, 595, 842);
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'FORMA-spec-' + (data.key || 'product') + '-' + Date.now().toString(36).slice(-4) + '.pdf';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      var note = document.getElementById('pdfNote');
      if (note) { note.textContent = T('تم إنشاء الملف', 'File generated'); note.style.opacity = 1; }
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
  };
  window.FORMA.buildPDF = buildPDF;
})();
