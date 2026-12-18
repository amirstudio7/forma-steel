/* FORMA STEEL — site behaviour. No dependencies, no external requests. */
(function () {
  'use strict';
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var MOBILE = window.matchMedia('(max-width: 760px)').matches;
  var d = document;

  /* ---------------------------------------------------------------- intro */
  function intro() {
    if (!d.body.hasAttribute('data-intro')) return;
    var seen = false;
    try { seen = sessionStorage.getItem('forma_intro') === '1'; } catch (e) { seen = false; }
    if (seen || RM) { d.documentElement.classList.add('intro-done'); return; }

    var ov = d.createElement('div');
    ov.id = 'intro';
    ov.innerHTML = '<canvas></canvas><button class="skip" type="button">تخطي · SKIP</button>' +
      '<span class="tagline">FORMA STEEL — RIYADH</span><div class="bar"></div>';
    d.body.appendChild(ov);
    d.documentElement.classList.add('intro-lock');

    var cv = ov.querySelector('canvas'), ctx = cv.getContext('2d');
    var bar = ov.querySelector('.bar');
    var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var parts = [], done = false, t0 = performance.now();
    var TOTAL = 2000;

    function size() {
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.floor(W * dpr); cv.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    window.addEventListener('resize', size);

    /* F glyph in a 40 x 56 box, drawn as a path */
    function fPath(x, y, s) {
      var p = new Path2D();
      var pts = [[6, 4], [34, 4], [34, 14], [16, 14], [16, 24], [28, 24], [28, 32], [16, 32], [16, 52], [6, 52]];
      p.moveTo(x + pts[0][0] * s, y + pts[0][1] * s);
      for (var i = 1; i < pts.length; i++) p.lineTo(x + pts[i][0] * s, y + pts[i][1] * s);
      p.closePath();
      return p;
    }

    function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
    function easeInOut(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

    function frame(now) {
      if (done) return;
      var el = now - t0;
      var p = Math.min(el / TOTAL, 1);
      bar.style.width = (p * 100).toFixed(1) + '%';
      ctx.clearRect(0, 0, W, H);

      var pw = Math.min(W * 0.72, 620), ph = pw * 0.62;
      var px = (W - pw) / 2, py = (H - ph) / 2 - 10;
      var tilt = 0.06 * pw;
      var sweep = Math.min(el / 1050, 1);

      /* plate body */
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(px, py + tilt * 0.5);
      ctx.lineTo(px + pw, py - tilt * 0.4);
      ctx.lineTo(px + pw, py + ph - tilt * 0.4);
      ctx.lineTo(px, py + ph + tilt * 0.5);
      ctx.closePath();
      var g = ctx.createLinearGradient(px, py, px + pw, py + ph);
      g.addColorStop(0, '#242a33'); g.addColorStop(.4, '#161a20');
      g.addColorStop(.7, '#20252d'); g.addColorStop(1, '#0f1216');
      ctx.fillStyle = g; ctx.fill();
      ctx.clip();

      /* technical grid on the plate */
      ctx.strokeStyle = 'rgba(255,255,255,.055)'; ctx.lineWidth = 1;
      for (var gx = 0; gx < pw; gx += 34) { ctx.beginPath(); ctx.moveTo(px + gx, py - tilt); ctx.lineTo(px + gx, py + ph + tilt); ctx.stroke(); }
      for (var gy = 0; gy < ph; gy += 34) { ctx.beginPath(); ctx.moveTo(px, py + gy); ctx.lineTo(px + pw, py + gy); ctx.stroke(); }

      /* the F cut piece, revealed behind the beam */
      var s = Math.min(ph / 56 * 0.62, pw / 40 * 0.62);
      var fx = px + pw / 2 - (40 * s) / 2, fy = py + ph / 2 - (56 * s) / 2;
      var beamX = px + pw * sweep;

      ctx.save();
      ctx.beginPath(); ctx.rect(px - 4, py - 40, beamX - px + 4, ph + 80); ctx.clip();
      var fg = ctx.createLinearGradient(fx, fy, fx + 40 * s, fy + 56 * s);
      fg.addColorStop(0, '#F2F4F6'); fg.addColorStop(.35, '#A6ADB8');
      fg.addColorStop(.6, '#7c848e'); fg.addColorStop(1, '#D5D9DE');
      ctx.fillStyle = fg; ctx.fill(fPath(fx, fy, s));
      ctx.strokeStyle = 'rgba(255,100,34,.85)'; ctx.lineWidth = 2; ctx.stroke(fPath(fx, fy, s));
      ctx.restore();

      /* kerf line trailing the beam */
      if (sweep > 0.02 && sweep < 1) {
        var kg = ctx.createLinearGradient(0, py, 0, py + ph);
        kg.addColorStop(0, 'rgba(255,100,34,0)'); kg.addColorStop(.5, 'rgba(255,100,34,.75)'); kg.addColorStop(1, 'rgba(255,100,34,0)');
        ctx.strokeStyle = kg; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(beamX, py - tilt); ctx.lineTo(beamX, py + ph + tilt); ctx.stroke();
      }
      ctx.restore();

      /* beam head + sparks */
      if (sweep > 0 && sweep < 1.001) {
        var by = py + ph * (0.5 + 0.12 * Math.sin(el / 90));
        var rg = ctx.createRadialGradient(beamX, by, 0, beamX, by, 70);
        rg.addColorStop(0, 'rgba(255,255,255,.95)'); rg.addColorStop(.25, 'rgba(255,212,71,.7)');
        rg.addColorStop(.6, 'rgba(255,100,34,.28)'); rg.addColorStop(1, 'rgba(255,100,34,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(beamX, by, 70, 0, 6.284); ctx.fill();
        if (!MOBILE) {
          for (var k = 0; k < 4; k++) {
            var a = Math.random() * 6.284, L = 20 + Math.random() * 60;
            ctx.strokeStyle = 'rgba(255,212,71,' + (0.35 + Math.random() * 0.5) + ')';
            ctx.lineWidth = Math.random() > .6 ? 2 : 1;
            ctx.beginPath(); ctx.moveTo(beamX, by);
            ctx.lineTo(beamX + Math.cos(a) * L, by + Math.sin(a) * L * .8); ctx.stroke();
          }
        }
      }

      /* separation + settle */
      if (el > 1080) {
        var q = Math.min((el - 1080) / 500, 1), e = easeOut(q);
        var off = -46 * e, sc = 1 + 0.06 * e;
        ctx.save();
        ctx.globalAlpha = 0.35 * e;
        ctx.fillStyle = '#000';
        ctx.fill(fPath(fx + 10, fy + 16, s));
        ctx.restore();
        ctx.save();
        ctx.translate(fx + 20 * s, fy + 28 * s);
        ctx.scale(sc, sc);
        ctx.translate(-(fx + 20 * s), -(fy + 28 * s));
        var fg2 = ctx.createLinearGradient(fx, fy, fx + 40 * s, fy + 56 * s);
        fg2.addColorStop(0, '#FFFFFF'); fg2.addColorStop(.4, '#C6CCD2');
        fg2.addColorStop(.7, '#8d949e'); fg2.addColorStop(1, '#FF6422');
        ctx.fillStyle = fg2;
        ctx.shadowColor = 'rgba(255,100,34,.7)'; ctx.shadowBlur = 34 * e;
        ctx.fill(fPath(fx, fy + off, s));
        ctx.restore();
      }

      /* whole overlay fades out at the end */
      if (el > 1560) {
        var f = Math.min((el - 1560) / 420, 1);
        ov.style.opacity = (1 - f).toFixed(2);
      }
      if (p >= 1) { finish(); return; }
      requestAnimationFrame(frame);
    }

    function finish() {
      if (done) return;
      done = true;
      try { sessionStorage.setItem('forma_intro', '1'); } catch (e) {}
      ov.classList.add('done');
      d.documentElement.classList.remove('intro-lock');
      d.documentElement.classList.add('intro-done');
      setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 600);
      window.dispatchEvent(new Event('forma:ready'));
    }

    ov.addEventListener('click', function (ev) {
      if (ev.target.classList.contains('skip')) finish();
    });
    d.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ') finish();
    });
    requestAnimationFrame(frame);
  }

  /* --------------------------------------------------------------- header */
  function header() {
    var h = d.getElementById('hdr');
    if (!h) return;
    var solid = h.classList.contains('hdr--solid');
    function onScroll() {
      if (window.scrollY > 60 && !solid) { h.classList.add('hdr--solid'); h.classList.remove('hdr--over'); }
      else if (window.scrollY <= 60 && !solid) { h.classList.add('hdr--over'); h.classList.remove('hdr--solid'); }
    }
    if (!solid) { window.addEventListener('scroll', onScroll, { passive: true }); onScroll(); }
    var b = d.getElementById('burger'), m = d.getElementById('mnav');
    if (b && m) b.addEventListener('click', function () {
      var open = m.hasAttribute('hidden');
      if (open) m.removeAttribute('hidden'); else m.setAttribute('hidden', '');
      b.setAttribute('aria-expanded', String(open));
    });
  }

  /* --------------------------------------------------------------- reveal */
  function reveal() {
    var els = d.querySelectorAll('.rv,.wipe,.sec,.band,.cut,.jstep');
    if (!('IntersectionObserver' in window) || RM) {
      els.forEach(function (e) { e.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (e) { io.observe(e); });
  }

  /* -------------------------------------------------------------- counters */
  function counters() {
    var nodes = d.querySelectorAll('[data-count]');
    if (!nodes.length) return;
    var run = function (el) {
      var to = parseFloat(String(el.getAttribute('data-count')).replace(/,/g, '')) || 0;
      var unit = el.querySelector('.u');
      var start = performance.now(), dur = 1400;
      function step(now) {
        var p = Math.min((now - start) / dur, 1);
        var e = 1 - Math.pow(1 - p, 3);
        var v = Math.round(to * e);
        el.firstChild.nodeValue = v.toLocaleString('en-US');
        if (p < 1) requestAnimationFrame(step);
        else el.firstChild.nodeValue = to.toLocaleString('en-US');
      }
      if (RM) { el.firstChild.nodeValue = to.toLocaleString('en-US'); return; }
      requestAnimationFrame(step);
    };
    if (!('IntersectionObserver' in window)) { nodes.forEach(run); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { run(en.target); io.unobserve(en.target); } });
    }, { threshold: .4 });
    nodes.forEach(function (n) { io.observe(n); });
  }

  /* ------------------------------------------------------------ cap tabs */
  function capTabs() {
    var tabs = d.querySelectorAll('[data-cap]');
    if (!tabs.length) return;
    tabs.forEach(function (tb) {
      tb.addEventListener('click', function () {
        var key = tb.getAttribute('data-cap');
        tabs.forEach(function (o) { o.setAttribute('aria-selected', String(o === tb)); });
        d.querySelectorAll('[data-cap-panel]').forEach(function (p) {
          p.hidden = p.getAttribute('data-cap-panel') !== key;
        });
      });
    });
  }

  /* -------------------------------------------------------------- journey */
  function journey() {
    var steps = d.querySelectorAll('.jstep');
    if (!steps.length) return;
    var layers = d.querySelectorAll('.jl'), prog = d.getElementById('jprog');
    function set(key, idx) {
      steps.forEach(function (s) { s.classList.toggle('in', s.getAttribute('data-jstep') === key); });
      layers.forEach(function (l) { l.classList.toggle('on', l.getAttribute('data-jl') === key); });
      if (prog) prog.style.height = ((idx + 1) / steps.length * 100) + '%';
      var n = document.getElementById('jvNum'), nm = document.getElementById('jvName');
      var stepEl = document.querySelector('.jstep[data-jstep="' + key + '"]');
      if (n) n.textContent = String(idx + 1).padStart(2, '0') + ' / 08';
      if (nm && stepEl) { var h3 = stepEl.querySelector('h3'); if (h3) nm.textContent = h3.textContent; }
    }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) {
          var k = en.target.getAttribute('data-jstep');
          var i = Array.prototype.indexOf.call(steps, en.target);
          set(k, i);
        }
      });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    steps.forEach(function (s) { io.observe(s); });
    steps.forEach(function (s) { s.classList.add('in'); });
    set(steps[0].getAttribute('data-jstep'), 0);
  }

  /* ------------------------------------------------------------ blueprint */
  function blueprint() {
    d.querySelectorAll('[data-bp]').forEach(function (sw) {
      sw.addEventListener('click', function () {
        var target = d.querySelector(sw.getAttribute('data-bp'));
        var on = sw.getAttribute('aria-checked') === 'true';
        sw.setAttribute('aria-checked', String(!on));
        if (target) target.classList.toggle('bp', !on);
      });
    });
  }

  /* --------------------------------------------------------------- filters */
  function filters() {
    var chips = d.querySelectorAll('[data-filter]');
    if (!chips.length) return;
    var cards = d.querySelectorAll('[data-pcat]'), out = d.getElementById('pcount');
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var f = c.getAttribute('data-filter');
        chips.forEach(function (o) { o.setAttribute('aria-pressed', String(o === c)); });
        var n = 0;
        cards.forEach(function (card) {
          var show = f === 'all' || card.getAttribute('data-pcat') === f;
          card.style.display = show ? '' : 'none';
          if (show) n++;
        });
        if (out) out.textContent = n;
      });
    });
  }

  /* ---------------------------------------------------------------- strip */
  function strip() {
    d.querySelectorAll('.strip').forEach(function (s) {
      var down = false, x0 = 0, sl = 0;
      s.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        down = true; x0 = e.clientX; sl = s.scrollLeft; s.style.cursor = 'grabbing';
      });
      s.addEventListener('pointermove', function (e) {
        if (!down) return; s.scrollLeft = sl - (e.clientX - x0); if (Math.abs(e.clientX - x0) > 4) e.preventDefault();
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
        s.addEventListener(ev, function () { down = false; s.style.cursor = ''; });
      });
    });
  }

  /* ------------------------------------------------------------- hero 3D */
  function heroObj() {
    var obj = d.getElementById('heroObj3d'), hero = d.querySelector('.hero');
    if (!obj || !hero || RM) return;
    var tx = 0, ty = 0, cx = 0, cy = 0;
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - .5) * 26;
      ty = ((e.clientY - r.top) / r.height - .5) * -18;
    });
    hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; });
    (function loop() {
      cx += (tx - cx) * .08; cy += (ty - cy) * .08;
      obj.style.transform = 'rotateX(' + (-16 + cy).toFixed(2) + 'deg) rotateY(' + (-28 + cx).toFixed(2) + 'deg)';
      requestAnimationFrame(loop);
    })();
  }

  /* ----------------------------------------------------------- hero canvas */
  function heroCanvas() {
    var cv = d.getElementById('heroCanvas');
    if (!cv || RM) return;
    var ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    var W, H, pts = [], t = 0;
    function size() {
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.floor(W * dpr); cv.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = [];
      var n = MOBILE ? 18 : 46;
      for (var i = 0; i < n; i++) pts.push({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - .5) * .18, vy: (Math.random() - .5) * .14,
        r: Math.random() * 1.7 + .4, a: Math.random() * .5 + .12
      });
    }
    size();
    window.addEventListener('resize', size);
    var last = 0;
    function frame(now) {
      if (now - last < 33) { requestAnimationFrame(frame); return; }
      last = now; t += .006;
      ctx.clearRect(0, 0, W, H);
      /* horizon + beams */
      var g = ctx.createLinearGradient(0, H * .55, W, H * .2);
      g.addColorStop(0, 'rgba(255,100,34,0)'); g.addColorStop(.5, 'rgba(255,100,34,.06)'); g.addColorStop(1, 'rgba(255,100,34,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(0, H * .78); ctx.lineTo(W, H * .32); ctx.lineTo(W, H * .42); ctx.lineTo(0, H * .88); ctx.fill();
      var bx = (Math.sin(t) * .5 + .5) * W;
      var rg = ctx.createRadialGradient(bx, H * .52, 0, bx, H * .52, Math.min(W, H) * .38);
      rg.addColorStop(0, 'rgba(255,100,34,.10)'); rg.addColorStop(1, 'rgba(255,100,34,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(bx, H * .52, Math.min(W, H) * .38, 0, 6.284); ctx.fill();
      /* dust */
      pts.forEach(function (p) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -5) p.x = W + 5; if (p.x > W + 5) p.x = -5;
        if (p.y < -5) p.y = H + 5; if (p.y > H + 5) p.y = -5;
        ctx.fillStyle = 'rgba(212,218,226,' + p.a + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.284); ctx.fill();
      });
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ----------------------------------------------------------------- init */
  function init() {
    intro(); header(); reveal(); counters(); capTabs(); journey();
    blueprint(); filters(); strip(); heroObj(); heroCanvas();
    d.documentElement.classList.add('js');
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init);
  else init();
})();
