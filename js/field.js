/* The field: 500 plumb lines, one per query, drawn on one canvas.
   Order and outcome are the real ones from the benchmark run. */
(function () {
  'use strict';
  var root = document.getElementById('field');
  if (!root) return;
  var stage = root.querySelector('.field-stage');
  var caption = root.querySelector('.field-caption');
  var controls = root.querySelector('.field-controls');
  var canvas = document.createElement('canvas');
  var ctx = canvas.getContext && canvas.getContext('2d');
  if (!stage || !caption || !controls || !ctx) { root.classList.add('is-ready'); return; }

  var FAILED = 0, RIGHT = 1, WRONG = 2, CAUGHT = 3;

  /* The measured outcome of every query, in benchmark question order, for the run
     qwen7b-r1: 0 failed visibly, 1 right, 2 silently wrong, 3 silently wrong and
     flagged by Plumbline. Reproduce with `python -m bench.reproduce` in the Plumbline repo. */
  var OUTCOMES =
    '2320202023022302030223030000022132202320000002220023231121223202030212220003202222020222222213302010' +
    '2100103302321232120210001123220222232222222203022001222223233023121012132300233232222002302213011230' +
    '0012320000033032002220020022130200003220003202320200211202320022220222202122002002020222202000203133' +
    '1100302320221322211102022222322321222122122222222021202222222322302222222222220322222022203222022222' +
    '2033002222022230200000202202200200202222000202222220001223222200022031110231231230231022222030031303';

  function build() {
    var list = OUTCOMES.split('').map(Number);
    var n = [0, 0, 0, 0];
    list.forEach(function (k) { n[k]++; });
    if (list.length !== 500 || n[FAILED] !== 146 || n[RIGHT] !== 46 ||
        n[WRONG] + n[CAUGHT] !== 308 || n[CAUGHT] !== 68) {
      throw new Error('Field totals do not match the measured results: ' + n.join(', '));
    }
    return list;
  }

  var lines;
  try { lines = build(); } catch (e) { root.classList.add('is-ready'); throw e; }

  var STATES = [
    {
      html: 'An AI model wrote these 500 database queries. 146 visibly failed. The other 354 ran fine. How many of those were right?',
      button: 'Check the answers',
      label: '500 plumb lines, one per query. 146 have a snapped string: those queries visibly failed. The other 354 hang straight and look identical.'
    },
    {
      html: '<span class="checked">46 were right.</span> The other 308 returned a wrong answer with no warning.',
      button: 'Now run my checker',
      label: '500 plumb lines, one per query. 146 are snapped. Of the 354 that looked identical, 46 still hang straight and 308 now lean and are red: they returned a wrong answer with no warning.'
    },
    {
      html: '<span class="checked">So I built a checker.</span> Plumbline flagged 68 of the 308 before they ran, with 1 false alarm on the 46 right ones.',
      button: 'Start over',
      label: '500 plumb lines, one per query. 146 are snapped, 46 hang straight and 308 lean. 68 of the leaning lines now carry a large blue weight: Plumbline flagged them. The other 240 are unchanged.'
    }
  ];

  var LEAN = 14 * Math.PI / 180;
  var WAVE = 300, SWING = 640, GROW = 300;
  var css = getComputedStyle(document.documentElement);
  function token(name, fallback) { return css.getPropertyValue(name).trim() || fallback; }
  var INK = token('--ink', '#12201D'), RED = token('--wrong', '#B3200D'), BLUE = token('--caught', '#1B39B4'), FADED = '#6E7638';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  var state = 0, frame = 0, began = 0, geo = null;
  var angle = new Float32Array(500), angleFrom = new Float32Array(500);
  var weight = new Float32Array(500), weightFrom = new Float32Array(500);

  function angleTo(i) { return state > 0 && lines[i] >= WRONG ? LEAN : 0; }
  function weightTo(i) { return state === 2 && lines[i] === CAUGHT ? 1 : 0; }

  function measure() {
    var w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return false;
    var dpr = window.devicePixelRatio || 1;
    if (geo && geo.w === w && geo.h === h && geo.dpr === dpr) return false;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var cols = w < 760 ? 50 : 100, rows = 500 / cols;
    var edge = parseFloat(getComputedStyle(stage).getPropertyValue('--edge')) || 16;
    var pitch = h / rows, step = (w - 2 * edge) / cols;
    var length = Math.min(pitch * 0.8, step * 2.8); // string plus weight; short enough that a leaning line clears its neighbour
    var bob = length * 0.29;
    geo = { w: w, h: h, dpr: dpr, cols: cols, edge: edge, pitch: pitch, step: step,
            bob: bob, string: length - bob, half: bob * 0.19, drop: pitch * 0.08,
            thin: Math.max(1, Math.round(dpr * (w < 760 ? 0.9 : 1.15)) / dpr) };
    return true;
  }

  /* Each colour is one path, so a frame is a handful of fills and strokes. */
  function draw() {
    var g = geo, i, x, y, a, s, c, big, kind;
    var offS = new Path2D(), offW = new Path2D(), okS = new Path2D(), okW = new Path2D();
    var inkS = new Path2D(), inkW = new Path2D(), redS = new Path2D(), redW = new Path2D(), blueW = new Path2D();
    function put(path, px, py) { path.lineTo(x + px * c + py * s, y + py * c - px * s); }
    function hang(path, from, to) {
      path.moveTo(x + from * s, y + from * c);
      path.lineTo(x + to * s, y + to * c);
    }
    function plumb(path, top, half, len) {
      // narrow neck, sloping shoulders, long point
      path.moveTo(x - half * 0.35 * c + top * s, y + top * c + half * 0.35 * s);
      put(path, half * 0.35, top); put(path, half, top + len * 0.3); put(path, half, top + len * 0.45);
      put(path, 0, top + len);
      put(path, -half, top + len * 0.45); put(path, -half, top + len * 0.3);
      path.closePath();
    }
    for (i = 0; i < 500; i++) {
      kind = lines[i];
      x = g.edge + (i % g.cols + 0.36) * g.step;
      x = (Math.round(x * g.dpr) + (Math.round(g.thin * g.dpr) % 2) / 2) / g.dpr;
      y = Math.floor(i / g.cols) * g.pitch;
      a = angle[i]; s = Math.sin(a); c = Math.cos(a);
      if (kind === FAILED) {
        var fs = state ? offS : inkS;
        hang(fs, 0, g.string * 0.34);
        hang(fs, g.string * 0.8 + g.drop, g.string + g.drop);
        plumb(state ? offW : inkW, g.string + g.drop, g.half, g.bob);
        continue;
      }
      if (state && kind === RIGHT) { // once checked, the right answers stand out
        hang(okS, 0, g.string);
        plumb(okW, g.string - g.bob * 0.3, g.half * 1.7, g.bob * 1.3);
        continue;
      }
      var red = a > LEAN * 0.4;
      hang(red ? redS : inkS, 0, g.string);
      big = weight[i];
      if (big > 0.01) plumb(blueW, g.string - g.bob * 0.6 * big, g.half * (1 + 1.1 * big), g.bob * (1 + 0.7 * big));
      else plumb(red ? redW : inkW, g.string, g.half, g.bob);
    }
    ctx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    ctx.clearRect(0, 0, g.w, g.h);
    ctx.lineWidth = g.thin;
    ctx.fillStyle = INK;
    for (i = 0; i < 500 / g.cols; i++) ctx.fillRect(0, Math.round(i * g.pitch * g.dpr) / g.dpr, g.w, g.thin);
    ctx.strokeStyle = ctx.fillStyle = FADED; ctx.stroke(offS); ctx.fill(offW);
    ctx.strokeStyle = ctx.fillStyle = INK;
    ctx.lineWidth = g.thin * 2.5; ctx.stroke(okS); ctx.fill(okW); ctx.lineWidth = g.thin;
    ctx.strokeStyle = INK; ctx.stroke(inkS);
    ctx.fillStyle = INK; ctx.fill(inkW);
    ctx.strokeStyle = RED; ctx.stroke(redS);
    ctx.fillStyle = RED; ctx.fill(redW);
    ctx.fillStyle = BLUE; ctx.fill(blueW);
  }

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function swing(u) { // damped pendulum: one overshoot, then rest
    return u >= 1 ? 1 : 1 - Math.exp(-4.2 * u) * Math.cos(u * Math.PI * 2.5) * (1 - u * u);
  }

  function settle() {
    for (var i = 0; i < 500; i++) { angle[i] = angleTo(i); weight[i] = weightTo(i); }
  }

  function tick(now) {
    if (!began) began = now;
    var t = now - began, i, wait, u;
    if (t >= WAVE + SWING) {
      frame = 0; settle(); draw();
      return;
    }
    for (i = 0; i < 500; i++) {
      wait = (i % geo.cols) / (geo.cols - 1) * WAVE;
      angle[i] = angleFrom[i] + (angleTo(i) - angleFrom[i]) * swing(clamp((t - wait) / SWING));
      u = 1 - clamp((t - wait) / GROW);
      weight[i] = weightFrom[i] + (weightTo(i) - weightFrom[i]) * (1 - u * u * u);
    }
    draw();
    frame = requestAnimationFrame(tick);
  }

  function describe() {
    caption.innerHTML = STATES[state].html;
    button.textContent = STATES[state].button;
    canvas.setAttribute('aria-label', STATES[state].label);
    root.setAttribute('data-state', state + 1);
  }

  /* On small screens the lines can sit below the fold: bring them up before they move. */
  function reveal() {
    var header = document.querySelector('.top');
    var under = stage.getBoundingClientRect().bottom + 12 - window.innerHeight;
    var room = root.getBoundingClientRect().top - (header ? header.offsetHeight : 0) - 12;
    var by = Math.min(under, room);
    if (by < 24) return 0;
    window.scrollBy({ top: by, behavior: reduced.matches ? 'auto' : 'smooth' });
    return 380;
  }

  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn btn-solid field-button';
  var timer = 0;
  button.addEventListener('click', function (e) {
    if (e.detail > 1) return; // a double-click must not skip the reveal
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    state = (state + 1) % 3;
    describe();
    var delay = reveal();
    if (!geo) return;
    if (reduced.matches) { settle(); draw(); return; }
    angleFrom.set(angle); weightFrom.set(weight); began = 0;
    timer = setTimeout(function () { frame = requestAnimationFrame(tick); }, delay);
  });

  canvas.setAttribute('role', 'img');
  describe();
  controls.appendChild(button);
  controls.hidden = false;
  stage.appendChild(canvas);
  root.classList.add('is-ready');

  function resize() { if (measure()) draw(); }
  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
  window.addEventListener('resize', resize);
}());
