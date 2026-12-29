// A 3D cherry blossom tree that grows out of the hill in the banner.
// scene.js drives it (time, wind, pausing). Everything is drawn on a plain 2D canvas.
// Sizes are in wallpaper.jpg pixels, so the tree always lines up with the drawing.
(function () {
  var ROOT = { x: 466, y: 262 }; // the gap between the first two characters
  var GROW = 210;                // how fast the tree grows, in pixels a second
  // Pale edge, deeper base, and ink for the outline and veins
  var PINKS = [
    ['#fde8ee', '#f3a9bf', '#a8566f'],
    ['#fbdbe5', '#ee93ae', '#9c4763'],
    ['#fff1f4', '#f6bccb', '#b0677d']
  ];

  // Softer ink for the flowers on the tree, where hundreds overlap
  var SOFT = [
    ['#fff3f6', '#f7bfcf', '#d48a9f'],
    ['#fde4eb', '#f2a5bb', '#c87890'],
    ['#ffffff', '#fbd3de', '#dc9db0']
  ];

  // One cherry blossom petal: base at 0, notched tip at x = 2
  function drawPetal(ctx, colors) {
    var shade = ctx.createLinearGradient(0, 0, 2, 0);
    shade.addColorStop(0, colors[1]);
    shade.addColorStop(0.75, colors[0]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(0.35, -0.55, 1.2, -1.05, 2, -0.3);
    ctx.lineTo(1.72, 0);
    ctx.lineTo(2, 0.3);
    ctx.bezierCurveTo(1.2, 1.05, 0.35, 0.55, 0, 0);
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.strokeStyle = colors[2];
    ctx.lineWidth = 0.08;
    ctx.stroke();
    // Fine veins fanning out from the base
    ctx.beginPath();
    [-0.42, 0, 0.42].forEach(function (y) {
      ctx.moveTo(0.3, y * 0.25);
      ctx.quadraticCurveTo(0.8, y * 0.9, 1.35, y);
    });
    ctx.lineWidth = 0.035;
    ctx.stroke();
  }

  // A whole flower: five petals with a small starburst of stamens
  function drawFlower(ctx, colors) {
    var i;
    for (i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI * 0.4);
      drawPetal(ctx, colors);
      ctx.restore();
    }
    ctx.strokeStyle = ctx.fillStyle = colors[2];
    ctx.lineWidth = 0.06;
    for (i = 0; i < 10; i++) {
      var a = i * Math.PI * 0.2 + 0.3, r = i % 2 ? 0.55 : 0.8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 0.09, 0, 6.29);
      ctx.fill();
    }
  }

  // Same seed every time, so every visitor sees the same tree
  var seed = 3063;
  function rand() {
    seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  function spread(n) { return (rand() * 2 - 1) * n; }

  // Branches are chains of short segments in 3D: x right, y up, z toward the viewer
  var LENGTH = [215, 150, 105, 72, 46];
  var WIDTH = [25, 13, 6.6, 3.3, 1.7];
  var CLEAR = 205; // branches stay above this height, so they never cover a face
  var segments = [], blossoms = [];

  function branch(p, d, level, dist) {
    var n = level === 0 ? 9 : level < 3 ? 5 : 3;
    var len = LENGTH[level] * (level ? 0.8 + rand() * 0.4 : 1);
    var size = len / n;
    for (var i = 0; i < n; i++) {
      var bend = level === 0 ? 0.13 : 0.3;
      d = level === 0
        ? { x: 0.5 * Math.sin(i * 0.95 - 0.9), y: 1, z: 0.2 * Math.sin(i * 0.8) } // the trunk's S curve
        : { x: d.x + spread(bend), y: d.y + spread(bend) + 0.02, z: d.z + spread(bend) };
      var l = Math.sqrt(d.x * d.x + d.y * d.y + d.z * d.z);
      d = { x: d.x / l, y: d.y / l, z: d.z / l };
      var q = { x: p.x + d.x * size, y: p.y + d.y * size, z: p.z + d.z * size };
      var w = WIDTH[level], next = level < 4 ? WIDTH[level + 1] * 1.15 : 0.8;
      var flare = level === 0 && i === 0 ? 1.3 : 1;
      segments.push({ a: p, b: q, w: (w + (next - w) * (i + 0.5) / n) * flare, level: level, start: dist, length: size });
      p = q;
      dist += size;
      if (level >= 3 || (level === 2 && i > 1)) {
        var count = level === 4 ? 3 : 1;
        for (var k = 0; k < count; k++) {
          blossoms.push({
            x: q.x + spread(14), y: q.y + spread(14), z: q.z + spread(13),
            size: 9.5 + rand() * 8, turn: rand() * 6.28, look: Math.floor(rand() * 6),
            start: (dist / GROW) + 0.15 + rand() * 0.9
          });
        }
      }
      if (level > 0 && level < 4 && i > 0 && i < n - 1 && rand() < 0.5) {
        branch(p, { x: d.x + spread(1), y: d.y * 0.5 + spread(0.7), z: d.z + spread(1) }, level + 1, dist);
      }
    }
    if (level === 4) return;
    var kids = level === 0 ? 6 : 2;
    var twist = rand() * 6.28;
    for (var c = 0; c < kids; c++) {
      var a = twist + c / kids * 6.28 + spread(0.25);
      branch(p, level === 0
        ? { x: Math.cos(a) * 1.25, y: 0.42 + rand() * 0.5, z: Math.sin(a) * 0.9 }
        : { x: d.x + Math.cos(a) * 0.6, y: d.y * 0.75 + spread(0.35), z: d.z + Math.sin(a) * 0.6 }, level + 1, dist);
    }
  }
  branch({ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, 0, 0);

  // Round the top into an umbrella, then stretch the whole tree to its final height
  function shape(p) {
    if (p.shaped) return;
    var trunk = Math.min(p.y, CLEAR);
    var above = p.y > CLEAR ? 250 * (1 - Math.exp(-(p.y - CLEAR) / 250)) : 0;
    p.y = trunk * 1.45 + above * 2.3;
    if (above) { p.x *= 1.2; p.z *= 1.2; }
    p.shaped = true;
  }
  segments = segments.filter(function (s) { return s.level === 0 || s.b.y > CLEAR - 8; });
  blossoms = blossoms.filter(function (b) { return b.y > CLEAR; });
  segments.forEach(function (s) { shape(s.a); shape(s.b); });
  blossoms.forEach(shape);

  // Both of these are decided once, here. Changing them while the tree turns makes it flicker.
  // Small screens leave out every third flower, always the same ones.
  blossoms.forEach(function (b, i) { b.spare = i % 3 === 0; });
  // Stacking order, trunk outwards. In front of the trunk, further out always means closer
  // to you, and behind it the reverse, so this order stays right however far the tree turns.
  blossoms.sort(function (a, b) { return a.x * a.x + a.z * a.z - b.x * b.x - b.z * b.z; });

  // Roots gripping the hill
  [[-24, -5, 6], [20, -7, 8], [-10, -9, 14], [10, -10, 12]].forEach(function (r) {
    segments.push({ a: { x: 0, y: 7, z: 0 }, b: { x: r[0], y: r[1], z: r[2] }, w: 7, level: 5, start: 0, length: 40 });
  });
  var finish = blossoms.reduce(function (m, b) { return Math.max(m, b.start); }, 0) + 1;

  var stage = document.querySelector('.stage');
  var scene = stage.querySelector('.scene');
  var canvas = document.createElement('canvas');
  canvas.className = 'tree';
  canvas.setAttribute('aria-hidden', 'true');
  stage.insertBefore(canvas, scene);
  var ctx = canvas.getContext('2d');

  var scale = 1, rootX = 0, rootY = 0, dpr = 1, small = false, sprites = [];
  var age = 0, clock = 0, wind = 1, yaw = 0.2, spin = 0, lean = 0;

  // Each flower is drawn once, then stamped many times, which keeps this fast
  function makeSprites() {
    sprites = [];
    for (var i = 0; i < 6; i++) {
      var s = document.createElement('canvas');
      s.width = s.height = Math.ceil(37 * scale * dpr);
      var c = s.getContext('2d');
      c.translate(s.width / 2, s.width / 2);
      c.scale(s.width / 4.3, s.width / 4.3);
      c.rotate(i);
      drawFlower(c, SOFT[i % 3]);
      sprites.push(s);
    }
  }

  function resize() {
    var image = scene.querySelector('canvas') || scene.querySelector('img');
    var r = image.getBoundingClientRect(), s = stage.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    scale = r.width / 1080;
    small = s.width < 600;
    rootX = r.left - s.left + ROOT.x * scale;
    rootY = r.top - s.top + ROOT.y * scale;
    canvas.width = Math.round(s.width * dpr);
    canvas.height = Math.round(s.height * dpr);
    makeSprites();
  }

  // 3D point to a spot on the canvas, including sway in the wind
  var sin = 0, cos = 1;
  function place(p, out) {
    var x = p.x * cos + p.z * sin;
    var z = p.z * cos - p.x * sin;
    var high = Math.max(0, p.y) / 750;
    var k = 1300 / (1300 - z);
    var sway = high * high * wind * (8 * Math.sin(clock * 0.9) + 4 * Math.sin(clock * 1.7 + p.x * 0.012 + p.z * 0.01));
    out.x = rootX + (x + sway + (wind - 1) * high * high * 15) * k * scale;
    out.y = rootY - (p.y + Math.sin(clock * 1.3 + p.x * 0.02) * high * wind * 1.3) * k * scale;
    out.z = z;
    out.k = k;
    return out;
  }

  function pop(t) { // grow with a small overshoot
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    t -= 1;
    return 1 + 2.7 * t * t * t + 1.7 * t * t;
  }

  var A = {}, B = {};
  function drawBlossoms(front) {
    for (var i = 0; i < blossoms.length; i++) {
      var b = blossoms[front ? i : blossoms.length - 1 - i];
      if (small && b.spare) continue;
      // 0 is behind the branches, 1 is in front. In between, a flower is drawn on both sides:
      // the front one grows until it covers the pale one, so it blooms forward instead of jumping.
      var near = Math.min(1, Math.max(0, b.at.z / 80 + 0.5));
      if (near === (front ? 0 : 1)) continue;
      var s = pop((age - b.start) / 0.6) * b.size * b.at.k * scale * dpr * 2 * (small ? 1.25 : 1);
      if (front) s *= near * (2 - near); // quick at first, then a soft finish
      if (s <= 0) continue;
      var t = b.turn + Math.sin(clock * 1.2 + b.turn) * 0.12 * wind;
      var c = Math.cos(t), n = Math.sin(t), tilt = 0.72 + 0.28 * Math.sin(b.turn * 5);
      ctx.setTransform(c, n, -n * tilt, c * tilt, b.at.x * dpr, b.at.y * dpr);
      ctx.globalAlpha = front ? 1 : 0.62;
      ctx.drawImage(sprites[b.look], -s / 2, -s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    sin = Math.sin(yaw + lean);
    cos = Math.cos(yaw + lean);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    blossoms.forEach(function (b) { b.at = place(b, b.at || {}); });
    drawBlossoms(false);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1d1d1d';
    var reach = age * GROW;
    segments.forEach(function (s) {
      var part = Math.min(1, (reach - s.start) / s.length);
      if (part <= 0) return;
      place(s.a, A);
      place(s.b, B);
      s.w1 = s.w * A.k * scale * Math.min(1, 0.25 + (reach - s.start) / 260);
      ctx.lineWidth = Math.max(0.5, s.w1);
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(A.x + (B.x - A.x) * part, A.y + (B.y - A.y) * part);
      ctx.stroke();
    });
    // White bark marks on the thick parts, like ink hatching
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = Math.max(0.5, 0.9 * scale);
    segments.forEach(function (s, i) {
      if (s.level > 1 || reach < s.start + s.length) return;
      place(s.a, A);
      place(s.b, B);
      var dx = B.x - A.x, dy = B.y - A.y, l = Math.sqrt(dx * dx + dy * dy) || 1;
      for (var k = 0; k < 3; k++) {
        var side = ((i * 7 + k * 5) % 9 / 9 - 0.5) * s.w1 * 0.75;
        var from = (i * 3 + k * 4) % 7 / 12, to = from + 0.38;
        ctx.beginPath();
        ctx.moveTo(A.x + dx * from - dy / l * side, A.y + dy * from + dx / l * side);
        ctx.lineTo(A.x + dx * to - dy / l * side, A.y + dy * to + dx / l * side);
        ctx.stroke();
      }
    });
    drawBlossoms(true);
  }

  window.sakura = { petal: drawPetal, flower: drawFlower, PINKS: PINKS };
  window.tree = {
    resize: resize,
    draw: draw,
    grown: function () { age = finish; },
    step: function (dt, w, look, dragging) {
      age += dt;
      clock += dt;
      wind = w;
      lean += (look * 0.22 - lean) * (1 - Math.exp(-dt * 3));
      if (dragging) spin *= Math.exp(-dt * 8); // holding still stops the shedding
      else {
        spin += (0.1 - spin) * (1 - Math.exp(-dt * 1.4)); // settles into a slow turn
        yaw += spin * dt;
      }
    },
    turn: function (amount, dt) {
      yaw += amount;
      spin = Math.max(-5, Math.min(5, amount / Math.max(dt, 0.008)));
    },
    spinSpeed: function () { return Math.abs(spin); },
    // Where a petal can fall from, inside the stage. Null until the tree has bloomed.
    // vx flings it the way that blossom was already moving.
    dropPoint: function () {
      if (age < finish * 0.6) return null;
      var b = blossoms[Math.floor(Math.random() * blossoms.length)];
      return b.at && { x: b.at.x, y: b.at.y, vx: b.at.z * spin * scale };
    }
  };

  // Still version, for visitors who prefer no motion
  window.tree.still = function () {
    age = finish;
    resize();
    draw();
  };
})();
