/* The header hive: a honeycomb of dots, the name lit into it, and a swarm of bees that light the cells
   they fly over. The page is complete without this file. It only takes over from the plain HTML header
   after the device has shown it can keep up, and hands back if it ever stops keeping up. */
(function () {
  'use strict';
  var hero = document.getElementById('hero');
  if (!hero || !window.requestAnimationFrame) return;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var conn = navigator.connection || {};
  if (mq.matches || conn.saveData) return;

  var P = 12, DY = P * Math.sqrt(3) / 2;            // must match --P / --DY in site.css
  var HONEY = '255,194,26', PALE = '255,232,150', DOT = 'rgba(241,236,221,0.085)';
  var BUDGET = 26;                                  // ms per frame we accept, as a median
  var name = hero.querySelector('.name');
  var canvas, ctx, bg, W = 0, H = 0, dpr = 1, cols = 0, rows = 0;
  var glow, glyph, active = [], glyphCells = [];
  var bees = [], pointer = { x: 0, y: 0, t: -1e9 };
  var running = false, visible = true, raf = 0, last = 0, probe = [], probeStart = 0, passed = false, nameFx = false, slowRun = 0, dead = false;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function cellAt(x, y) {
    var r = Math.round(y / DY); if (r < 0 || r >= rows) return -1;
    var c = Math.round((x - (r & 1 ? P / 2 : 0)) / P); if (c < 0 || c >= cols) return -1;
    return r * cols + c;
  }
  function cx(i) { var r = (i / cols) | 0; return (i % cols) * P + (r & 1 ? P / 2 : 0); }
  function cy(i) { return ((i / cols) | 0) * DY; }

  /* which cells sit inside the letters of the name, drawn where the HTML heading is */
  function maskName() {
    glyph = new Uint8Array(cols * rows); glyphCells = [];
    var m = document.createElement('canvas'); m.width = W; m.height = H;
    var g = m.getContext('2d'), hb = hero.getBoundingClientRect(), cs = getComputedStyle(name);
    g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = P * 0.55; g.lineJoin = 'round';
    g.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; g.textBaseline = 'alphabetic';
    var spans = name.querySelectorAll('span');
    for (var s = 0; s < spans.length; s++) {
      var r = spans[s].getBoundingClientRect(), txt = spans[s].textContent, mt = g.measureText(txt);
      var asc = mt.actualBoundingBoxAscent || r.height * 0.7, desc = mt.actualBoundingBoxDescent || 0;
      var base = r.top - hb.top + (r.height + asc - desc) / 2;
      var left = r.left - hb.left + parseFloat(getComputedStyle(spans[s]).paddingLeft || 0);
      g.fillText(txt, left, base); g.strokeText(txt, left, base);
    }
    var data = g.getImageData(0, 0, W, H).data;
    for (var i = 0; i < cols * rows; i++) {
      var x = Math.round(cx(i)), y = Math.round(cy(i));
      if (x >= 0 && x < W && y >= 0 && y < H && data[(y * W + x) * 4 + 3] > 110) { glyph[i] = 1; glyphCells.push(i); }
    }
  }

  /* the still layer: every dot, and the name's dots in honey, drawn once per resize */
  function paintBase(nameAlpha) {
    var b = bg.getContext('2d');
    b.setTransform(dpr, 0, 0, dpr, 0, 0); b.clearRect(0, 0, W, H);
    if (!passed) return;                            // until then the CSS background draws the comb
    b.fillStyle = DOT;
    for (var i = 0; i < cols * rows; i++) if (!glyph[i] || !nameAlpha) { b.beginPath(); b.arc(cx(i), cy(i), 1.25, 0, 6.2832); b.fill(); }
    if (nameAlpha) {
      b.fillStyle = 'rgba(' + HONEY + ',' + nameAlpha + ')';
      for (var j = 0; j < glyphCells.length; j++) { b.beginPath(); b.arc(cx(glyphCells[j]), cy(glyphCells[j]), P * 0.4, 0, 6.2832); b.fill(); }
    }
  }

  function layout() {
    var r = hero.getBoundingClientRect();
    W = Math.ceil(r.width); H = Math.ceil(r.height); dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = bg.width = W * dpr; canvas.height = bg.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / P) + 2; rows = Math.ceil(H / DY) + 2;
    glow = new Float32Array(cols * rows); active = [];
    maskName();
    nameFx = parseFloat(getComputedStyle(name).fontSize) >= 112;  // smaller letters don't survive the 12px grid
    hero.classList.toggle('fx-name', passed && nameFx);
    paintBase(passed && nameFx ? 1 : 0);
    var want = Math.max(14, Math.min(42, Math.round(W * H / 26000)));
    while (bees.length < want) bees.push(bee(rnd(0, W), rnd(0, H)));
    bees.length = want;
  }

  function bee(x, y) {
    return { x: x, y: y, vx: rnd(-1, 1), vy: rnd(-1, 1), tx: x, ty: y, orbit: rnd(0, 6.28), rad: rnd(22, 70), spin: rnd(0.02, 0.05) * (Math.random() < 0.5 ? -1 : 1), flower: -1 };
  }

  function pickFlower(b) {
    if (glyphCells.length && Math.random() < 0.8) { b.flower = glyphCells[(Math.random() * glyphCells.length) | 0]; b.tx = cx(b.flower); b.ty = cy(b.flower); }
    else { b.flower = -1; b.tx = rnd(W * 0.05, W * 0.95); b.ty = rnd(H * 0.05, H * 0.95); }
  }

  function light(i, v) { if (i < 0) return; if (glow[i] < 0.02) active.push(i); if (glow[i] < v) glow[i] = v; }

  function step(dt, now) {
    var chasing = now - pointer.t < 2200;
    for (var k = 0; k < bees.length; k++) {
      var b = bees[k], tx, ty;
      if (chasing) { b.orbit += b.spin * dt; tx = pointer.x + Math.cos(b.orbit) * b.rad; ty = pointer.y + Math.sin(b.orbit * 1.3) * b.rad * 0.7; }
      else {
        if (b.flower === -1 && Math.random() < 0.004 * dt) pickFlower(b);
        if ((b.tx - b.x) * (b.tx - b.x) + (b.ty - b.y) * (b.ty - b.y) < 36) { if (b.flower >= 0) light(b.flower, 1.6); pickFlower(b); }
        tx = b.tx; ty = b.ty;
      }
      b.vx += ((tx - b.x) * 0.0035 + rnd(-0.18, 0.18)) * dt;
      b.vy += ((ty - b.y) * 0.0035 + rnd(-0.18, 0.18)) * dt;
      var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy), max = chasing ? 5.5 : 3.2;
      if (sp > max) { b.vx *= max / sp; b.vy *= max / sp; }
      b.vx *= Math.pow(0.975, dt); b.vy *= Math.pow(0.975, dt);
      b.x += b.vx * dt; b.y += b.vy * dt;
      light(cellAt(b.x, b.y), 1);
    }
  }

  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    var decay = 0.955, next = [];
    for (var a = 0; a < active.length; a++) {
      var i = active[a], g = glow[i];
      if (g < 0.02) { glow[i] = 0; continue; }
      var on = glyph[i] && passed && nameFx;
      ctx.fillStyle = 'rgba(' + (on || g > 1 ? PALE : HONEY) + ',' + Math.min(1, g) + ')';
      ctx.beginPath(); ctx.arc(cx(i), cy(i), P * (on ? 0.44 : 0.12 + 0.26 * Math.min(1, g)), 0, 6.2832); ctx.fill();
      glow[i] = g * decay; next.push(i);
    }
    active = next;
    for (var k = 0; k < bees.length; k++) {
      var b = bees[k], flap = Math.sin(now * 0.06 + k) * 0.8;
      ctx.fillStyle = 'rgba(' + PALE + ',0.22)';
      ctx.beginPath(); ctx.ellipse(b.x - 2, b.y - 3, 2.6, 1.6 + flap, -0.5, 0, 6.2832); ctx.ellipse(b.x + 2, b.y - 3, 2.6, 1.6 - flap, 0.5, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgb(' + HONEY + ')';
      ctx.beginPath(); ctx.arc(b.x, b.y, 2.7, 0, 6.2832); ctx.fill();
    }
  }

  /* hand the name over from the HTML heading to the dots */
  function takeOver() {
    passed = true; hero.classList.add('fx'); hero.classList.toggle('fx-name', nameFx);
    var t0 = performance.now();
    (function fade() {
      if (dead) return;
      var k = Math.min(1, (performance.now() - t0) / 700);
      paintBase(nameFx ? k : 0);
      if (k < 1) requestAnimationFrame(fade);
    })();
  }

  /* too slow: put the plain header back and stop for good */
  function giveUp() {
    dead = true; running = false; cancelAnimationFrame(raf);
    hero.classList.remove('fx', 'fx-name');
    [bg, canvas].forEach(function (el) { if (el && el.parentNode) el.parentNode.removeChild(el); });
    window.removeEventListener('resize', onResize);
  }

  function frame(now) {
    if (!running) return;

    var dtms = last ? now - last : 16.7; last = now;
    if (!document.hidden) {
      if (!passed) {
        if (!probeStart) probeStart = now;
        probe.push(dtms);
        if (probe.length >= 40 || now - probeStart > 1500) {
          var s = probe.slice(4).sort(function (a, b) { return a - b; });
          if (s.length < 12 || s[(s.length / 2) | 0] > BUDGET) return giveUp();
          takeOver();
        }
      } else {
        slowRun = dtms > 50 ? slowRun + 1 : 0;
        if (slowRun > 40) return giveUp();
      }
    }
    var dt = Math.min(dtms, 50) / 16.7;
    step(dt, now); draw(now);
    raf = requestAnimationFrame(frame);
  }

  function play() { if (!running && !dead && visible && !document.hidden) { running = true; last = 0; raf = requestAnimationFrame(frame); } }
  function pause() { running = false; cancelAnimationFrame(raf); }

  var rt = 0;
  function onResize() { clearTimeout(rt); rt = setTimeout(function () { if (!dead) layout(); }, 150); }

  function start() {
    if (dead) return;
    canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
    ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;
    bg = document.createElement('canvas'); bg.setAttribute('aria-hidden', 'true');
    hero.insertBefore(canvas, hero.firstChild);
    hero.insertBefore(bg, canvas);
    layout();
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.t = performance.now();
    }, { passive: true });
    hero.addEventListener('pointerdown', function (e) {
      if (e.target.closest('a,button')) return;
      var r = hero.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      for (var k = 0; k < bees.length; k++) { var b = bees[k], dx = b.x - x, dy = b.y - y, d = Math.sqrt(dx * dx + dy * dy) || 1; b.vx += dx / d * 9; b.vy += dy / d * 9; }
      pointer.t = -1e9;
    });
    var typed = '';
    document.addEventListener('keydown', function (e) {
      if (e.target.closest && e.target.closest('input,textarea')) return;
      typed = (typed + (e.key || '')).slice(-3).toLowerCase();
      if (typed === 'bzz' || typed === 'bee') { for (var k = 0; k < 24; k++) bees.push(bee(W / 2 + rnd(-40, 40), H / 2 + rnd(-40, 40))); typed = ''; }
    });
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', function () { document.hidden ? pause() : play(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; visible ? play() : pause(); }).observe(hero);
    if (mq.addEventListener) mq.addEventListener('change', function (e) { if (e.matches) giveUp(); });
    play();
  }

  /* after first paint and the display font, when the browser is idle */
  function later() {
    var go = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 120); })(start, { timeout: 1500 }); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go, go); else go();
  }
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
})();
