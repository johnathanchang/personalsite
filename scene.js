// Brings the home page banner to life.
// Scene: a small WebGL shader bends wallpaper.jpg, so the one image is all we need.
// Petals: drawn on a second canvas over the tree. They only ever fall from its blossoms.
// If WebGL is missing or the visitor prefers less motion, the plain image shows instead.
(function () {
  var root = document.documentElement;
  var scene = document.querySelector('.scene');
  var img = scene.querySelector('img');
  var button = document.querySelector('.motion-toggle');
  var W = 1080, H = 360; // size of wallpaper.jpg; every position below is in its pixels

  var tree = window.tree, sakura = window.sakura; // from tree.js
  var stage = document.querySelector('.stage');

  function showStillImage() {
    root.classList.remove('motion');
    tree.still();
    window.addEventListener('resize', tree.still);
  }
  if (!root.classList.contains('motion')) return showStillImage();

  var canvas = document.createElement('canvas');
  var gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  if (!gl) return showStillImage();

  // Left edge, right edge and seat height of each character
  var PEOPLE = [[275, 450, 240, 60], [485, 650, 300, 100], [700, 858, 310, 150]];

  var VERT = 'attribute vec2 a; varying vec2 v; void main() { v = vec2(a.x, -a.y) * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }';
  var FRAG = [
    'precision highp float;',
    'varying vec2 v;',
    'uniform sampler2D tex;',
    'uniform float time, wind, reveal, puff;',
    'uniform vec2 look;',
    'uniform vec3 perk;',
    'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float noise(vec2 p) {',
    '  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);',
    '}',
    'float ink(vec2 p) {',
    '  vec2 u = p / vec2(1080.0, 360.0);',
    '  if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) return 0.0;',
    '  return 1.0 - smoothstep(0.02, 0.94, texture2D(tex, u).r);',
    '}',
    // The small smoke cloud, which gets lifted out and floated separately
    'float inPuff(vec2 p) { return step(849.0, p.x) * step(p.x, 914.0) * step(187.0, p.y) * step(p.y, 232.0) * (1.0 - step(p.x, 868.0) * step(219.0, p.y)); }',
    // Stretch a character up from where they sit
    'float grow(vec2 p, float left, float right, float seat, float amount) {',
    '  float m = smoothstep(left - 16.0, left, p.x) * (1.0 - smoothstep(right, right + 16.0, p.x));',
    '  float h = max(seat - p.y, 0.0);',
    '  return m * (h - h / (1.0 + amount));',
    '}',
    'float ridge(float x) {',
    '  float y = mix(130.0, 208.0, smoothstep(0.0, 80.0, x));',
    '  y = mix(y, 285.0, smoothstep(260.0, 560.0, x));',
    '  return mix(y, 330.0, smoothstep(600.0, 960.0, x));',
    '}',
    'void main() {',
    '  vec2 p = v * vec2(1080.0, 360.0);',
    // Depth: the near hill follows the pointer more than the far sky
    '  float near = smoothstep(40.0, 360.0, p.y);',
    '  p.x += look.x * (3.0 + 11.0 * near);',
    '  p.y += look.y * 4.0 * near;',
    '  vec2 s = p;',
    // Breathing, plus a stretch when someone is hovered or tapped
    '  s.y += grow(p, 275.0, 450.0, 240.0, 0.010 * sin(time * 1.5) + perk.x);',
    '  s.y += grow(p, 485.0, 650.0, 300.0, 0.012 * sin(time * 1.9 + 1.0) + perk.y);',
    '  s.y += grow(p, 700.0, 858.0, 310.0, 0.010 * sin(time * 1.3 + 2.0) + perk.z);',
    // Grass: strongest along the ridge, fading out down the hill
    '  float d = p.y - ridge(p.x);',
    '  float grass = smoothstep(-22.0, 4.0, d) * (1.0 - 0.75 * smoothstep(10.0, 70.0, d));',
    '  s.x += grass * wind * (1.5 * sin(p.x * 0.045 - time * 2.2) + 1.1 * sin(p.x * 0.11 + p.y * 0.08 - time * 3.1));',
    // Smoke trail: still at the lips, looser further away
    '  float far = clamp((p.x - 800.0) / 110.0, 0.0, 1.0) * (1.0 - smoothstep(184.0, 196.0, p.y));',
    '  s.y += far * (6.0 * sin(far * 6.0 - time * 1.7) + 2.0 * sin(far * 13.0 - time * 2.6));',
    '  s.x += far * 4.0 * sin(far * 4.0 - time * 1.2) - far * (wind - 1.0) * 5.0;',
    '  float k = ink(s) * (1.0 - inPuff(s));',
    // Floating smoke cloud
    '  vec2 c = vec2(880.0, 209.0);',
    '  vec2 q = c + (p - c - vec2(46.0, -44.0) * puff) / (0.65 + 0.6 * puff);',
    '  q += 1.6 * vec2(sin(q.y * 0.12 + time * 1.4), sin(q.x * 0.12 + time * 1.1));',
    '  k = max(k, ink(q) * inPuff(q) * smoothstep(0.0, 0.18, puff) * (1.0 - smoothstep(0.5, 1.0, puff)));',
    // Opening: ink soaks in from left to right
    '  float edge = v.x * 0.75 + 0.25 * (0.65 * noise(p * 0.022) + 0.35 * noise(p * 0.09));',
    '  k *= smoothstep(edge - 0.01, edge + 0.07, reveal * 1.1);',
    '  gl_FragColor = vec4(vec3(1.0 - k), 1.0);',
    '}'
  ].join('\n');

  function shader(type, source) {
    var s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  }
  var program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return showStillImage();
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var corner = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  var u = {};
  ['time', 'wind', 'reveal', 'puff', 'look', 'perk'].forEach(function (n) { u[n] = gl.getUniformLocation(program, n); });

  // Petals
  var sky = document.createElement('canvas');
  sky.className = 'petals';
  sky.setAttribute('aria-hidden', 'true');
  var ctx = sky.getContext('2d');
  var petals = [];
  var vw = 0, vh = 0, fitted = '';

  function dropPetal() {
    var from = tree.dropPoint(); // null until the tree has bloomed
    if (!from || petals.length > 260) return;
    petals.push({
      x: from.x, y: from.y, vx: from.vx, vy: 0, age: 0,
      flower: Math.random() < 0.12,
      size: 5 + Math.random() * 3.5,
      colors: sakura.PINKS[Math.floor(Math.random() * sakura.PINKS.length)],
      turn: Math.random() * 6.28,
      spin: 0.4 + Math.random() * 0.9,
      phase: Math.random() * 6.28
    });
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Phones send this when the address bar slides away. Resizing a canvas wipes it, so skip those.
    var size = [stage.clientWidth, stage.clientHeight, dpr].join();
    if (size === fitted) return;
    fitted = size;
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    vw = stage.clientWidth;
    vh = stage.clientHeight;
    sky.width = vw * dpr;
    sky.height = vh * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tree.resize();
    draw();
  }

  // State
  var time = 0, last = 0, reveal = 0, puff = 0.2, gust = 0, wind = 1, due = 0;
  var look = [0, 0], lookTo = [0, 0];
  var perk = [0, 0, 0], speed = [0, 0, 0], hovered = -1;
  var pointer = { x: -999, y: -999 };
  var running = false, paused = false, ready = false, raf = 0;

  function step(dt) {
    time += dt;
    reveal = Math.min(1, reveal + dt / 2.2);
    puff = (puff + dt / 6) % 1;
    gust *= Math.exp(-dt * 1.3);
    wind += (1 + gust * 3.6 - wind) * (1 - Math.exp(-dt * 4)); // builds up, so a click sways the tree instead of snapping it
    for (var a = 0; a < 2; a++) look[a] += (lookTo[a] - look[a]) * (1 - Math.exp(-dt * 4));
    for (var i = 0; i < 3; i++) {
      var target = i === hovered ? 0.05 : 0;
      speed[i] += ((target - perk[i]) * 170 - speed[i] * 9) * dt; // a springy bounce
      perk[i] += speed[i] * dt;
    }
    tree.step(dt, wind, look[0], drag && drag.moved);
    // A few petals at rest, many more the faster the tree spins
    due += dt * ((vw < 600 ? 1.2 : 2) + Math.min(120, Math.max(0, tree.spinSpeed() - 0.2) * 50));
    while (due > 1) { dropPetal(); due--; }
    petals.forEach(function (p) {
      p.age += dt;
      var dx = p.x - pointer.x, dy = p.y - pointer.y;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      if (dist < 110) {
        var push = (1 - dist / 110) * 420 * dt;
        p.vx += dx / dist * push;
        p.vy += dy / dist * push;
      }
      p.vx += (9 + gust * 230 - p.vx) * dt * 1.4;
      p.vy += (34 + Math.sin(time * 1.3 + p.phase) * 15 - gust * 30 - p.vy) * dt * 1.4;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.turn += p.spin * dt * (1 + gust * 4);
    });
    petals = petals.filter(function (p) { return p.y < vh + 20 && p.x > -30 && p.x < vw + 30; });
  }

  function draw() {
    if (!ready) return;
    gl.uniform1f(u.time, time);
    gl.uniform1f(u.wind, wind);
    gl.uniform1f(u.reveal, paused ? 1 : 1 - Math.pow(1 - reveal, 1.6));
    gl.uniform1f(u.puff, puff);
    gl.uniform2f(u.look, look[0], look[1]);
    gl.uniform3f(u.perk, perk[0], perk[1], perk[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (paused) tree.grown();
    tree.draw();
    ctx.clearRect(0, 0, vw, vh);
    if (paused) return;
    petals.forEach(function (p) {
      // Fade out as they reach the bottom of the hill, before your words start
      ctx.globalAlpha = Math.min(1, p.age * 3) * Math.min(1, Math.max(0, (vh - 8 - p.y) / 70));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.turn);
      ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(time * p.spin + p.phase)));
      ctx.scale(p.size, p.size);
      if (p.flower) sakura.flower(ctx, p.colors);
      else {
        ctx.translate(-1, 0); // spin around the petal's middle
        sakura.petal(ctx, p.colors);
      }
      ctx.restore();
    });
  }

  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.033);
    last = now;
    step(dt);
    draw();
    raf = requestAnimationFrame(frame);
  }

  function update() {
    var shouldRun = ready && !paused && !document.hidden;
    if (shouldRun && !running) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (!shouldRun && running) {
      cancelAnimationFrame(raf);
    }
    running = shouldRun;
    if (!running) draw();
  }

  // Which character is under the pointer (-1 for none)
  function personAt(e) {
    var r = canvas.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width * W;
    var y = (e.clientY - r.top) / r.height * H;
    for (var i = 0; i < 3; i++) {
      var p = PEOPLE[i];
      if (x > p[0] && x < p[1] && y > p[3] && y < p[2] + 10) return i;
    }
    return -1;
  }

  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var box = stage.getBoundingClientRect();
    pointer.x = e.clientX - box.left;
    pointer.y = e.clientY - box.top;
    lookTo[0] = e.clientX / window.innerWidth * 2 - 1;
    lookTo[1] = e.clientY / window.innerHeight * 2 - 1;
  }, { passive: true });
  root.addEventListener('pointerleave', function () {
    pointer.x = pointer.y = -999;
    lookTo = [0, 0];
  });
  scene.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    hovered = paused ? -1 : personAt(e);
    scene.style.cursor = hovered > -1 ? 'pointer' : '';
  });
  scene.addEventListener('pointerleave', function () { hovered = -1; });
  // Drag sideways to spin the tree
  var drag = null;
  stage.addEventListener('pointerdown', function (e) {
    if (paused || e.button || e.target.closest('a')) return;
    drag = { x: e.clientX, from: e.clientX, time: performance.now(), moved: false };
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    if (!drag.moved && Math.abs(e.clientX - drag.from) < 6) return;
    drag.moved = true;
    stage.classList.add('dragging');
    var now = performance.now();
    tree.turn((e.clientX - drag.x) * 0.006, (now - drag.time) / 1000);
    drag.x = e.clientX;
    drag.time = now;
  });
  function letGo() {
    stage.classList.remove('dragging');
    setTimeout(function () { drag = null; }); // after the click event, so a drag isn't a click
  }
  window.addEventListener('pointerup', letGo);
  window.addEventListener('pointercancel', letGo);

  // Click or tap: a gust shakes petals loose, and whoever was tapped bounces
  stage.addEventListener('click', function (e) {
    if (paused || (drag && drag.moved) || e.target.closest('a')) return;
    gust = 1;
    for (var n = 0; n < (vw < 600 ? 14 : 34); n++) dropPetal();
    var who = personAt(e);
    if (who > -1) speed[who] += 1.3;
    if (who === 2) puff = 0; // the smoker blows a fresh cloud
  });

  function setPaused(value) {
    paused = value;
    button.textContent = paused ? 'Play motion' : 'Pause motion';
    if (paused) scene.style.cursor = '';
    update();
  }
  button.addEventListener('click', function () {
    setPaused(!paused);
    try { localStorage.setItem('motion', paused ? 'off' : 'on'); } catch (err) {}
  });
  document.addEventListener('visibilitychange', update);
  window.addEventListener('resize', resize);
  canvas.addEventListener('webglcontextlost', function () {
    ready = false;
    update();
    canvas.remove();
    sky.remove();
    button.hidden = true;
    showStillImage();
  });

  function start() {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    } catch (err) { return showStillImage(); }
    canvas.setAttribute('aria-hidden', 'true');
    scene.appendChild(canvas);
    stage.insertBefore(sky, scene);
    button.hidden = false;
    ready = true;
    resize();
    var saved = null;
    try { saved = localStorage.getItem('motion'); } catch (err) {}
    setPaused(saved === 'off');
  }
  if (img.complete && img.naturalWidth) start();
  else {
    img.addEventListener('load', start);
    img.addEventListener('error', showStillImage);
  }
})();
