// TWIN HARBOR — six hand-painted scenes. Every scene is drawn twice from
// the same code: once as the original, once as "the twin", where each
// listed difference quietly changes one detail (a colour, a missing bird,
// a lamp gone dark...). Coordinates live in a 640x480 picture space and
// the click radius travels with each difference, so what you see is
// exactly what the game tests.
(function (global) {
  'use strict';
  const W = 640, H = 480;

  // deterministic scatter (stars, windows, books) — identical in both twins
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function grad(c, x0, y0, x1, y1, stops) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    for (const [o, col] of stops) g.addColorStop(o, col);
    return g;
  }
  function circ(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  function ell(c, x, y, rx, ry, col) {
    c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill();
  }
  function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function rrect(c, x, y, w, h, r, col) {
    c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
  }
  function tri(c, x1, y1, x2, y2, x3, y3, col) {
    c.fillStyle = col; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3);
    c.closePath(); c.fill();
  }
  function line(c, x1, y1, x2, y2, col, w) {
    c.strokeStyle = col; c.lineWidth = w || 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  function cloud(c, x, y, s, col) {
    ell(c, x, y, 42 * s, 17 * s, col); ell(c, x - 30 * s, y + 5 * s, 28 * s, 13 * s, col);
    ell(c, x + 32 * s, y + 5 * s, 30 * s, 14 * s, col); ell(c, x + 2 * s, y - 11 * s, 27 * s, 15 * s, col);
  }
  function bird(c, x, y, s, col) {
    c.strokeStyle = col; c.lineWidth = 3 * s; c.lineCap = 'round';
    c.beginPath(); c.arc(x - 9 * s, y, 9 * s, Math.PI * 1.15, Math.PI * 1.95); c.stroke();
    c.beginPath(); c.arc(x + 9 * s, y, 9 * s, Math.PI * 1.05, Math.PI * 1.85); c.stroke();
  }
  function star(c, x, y, r, col) {
    c.fillStyle = col; c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r;
      const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
      i ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.closePath(); c.fill();
  }
  function pine(c, x, y, s, dark, light) {
    rect(c, x - 4 * s, y - 14 * s, 8 * s, 16 * s, '#6b4423');
    tri(c, x - 26 * s, y - 8 * s, x + 26 * s, y - 8 * s, x, y - 52 * s, dark);
    tri(c, x - 20 * s, y - 38 * s, x + 20 * s, y - 38 * s, x, y - 78 * s, light);
    tri(c, x - 13 * s, y - 64 * s, x + 13 * s, y - 64 * s, x, y - 96 * s, dark);
  }
  function leafTree(c, x, y, s, c1, c2) {
    rect(c, x - 5 * s, y - 46 * s, 10 * s, 48 * s, '#7a4a26');
    circ(c, x, y - 78 * s, 34 * s, c1); circ(c, x - 28 * s, y - 58 * s, 24 * s, c2);
    circ(c, x + 28 * s, y - 60 * s, 25 * s, c1); circ(c, x + 4 * s, y - 100 * s, 24 * s, c2);
  }
  function cat(c, x, y, s, body, stripe) {
    ell(c, x, y, 26 * s, 15 * s, body);                       // loaf body
    circ(c, x + 24 * s, y - 10 * s, 13 * s, body);            // head
    tri(c, x + 14 * s, y - 20 * s, x + 20 * s, y - 33 * s, x + 24 * s, y - 19 * s, body);
    tri(c, x + 27 * s, y - 21 * s, x + 35 * s, y - 32 * s, x + 36 * s, y - 17 * s, body);
    c.strokeStyle = body; c.lineWidth = 7 * s; c.lineCap = 'round';
    c.beginPath(); c.arc(x - 30 * s, y - 4 * s, 15 * s, Math.PI * 0.4, Math.PI * 1.5); c.stroke();
    if (stripe) for (let i = -1; i < 3; i++)
      line(c, x + i * 11 * s, y - 13 * s, x + i * 11 * s + 3 * s, y - 2 * s, stripe, 4 * s);
    circ(c, x + 28 * s, y - 12 * s, 2.2 * s, '#223');         // eye
    line(c, x + 34 * s, y - 6 * s, x + 44 * s, y - 8 * s, 'rgba(40,40,60,.55)', 1.6 * s);
    line(c, x + 34 * s, y - 4 * s, x + 44 * s, y - 2 * s, 'rgba(40,40,60,.55)', 1.6 * s);
  }
  function lampPost(c, x, y, s, lit) {
    rect(c, x - 3 * s, y - 74 * s, 6 * s, 74 * s, '#2c3550');
    line(c, x, y - 74 * s, x + 20 * s, y - 82 * s, '#2c3550', 5 * s);
    if (lit) { const g = c.createRadialGradient(x + 24 * s, y - 76 * s, 2, x + 24 * s, y - 76 * s, 34 * s);
      g.addColorStop(0, 'rgba(255,214,120,.85)'); g.addColorStop(1, 'rgba(255,214,120,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x + 24 * s, y - 76 * s, 34 * s, 0, 7); c.fill(); }
    circ(c, x + 24 * s, y - 76 * s, 8 * s, lit ? '#ffe29a' : '#8d97ad');
    tri(c, x + 13 * s, y - 82 * s, x + 35 * s, y - 82 * s, x + 24 * s, y - 94 * s, '#2c3550');
  }
  function house(c, x, y, w, h, wall, roof, litSeed, darkOne) {
    rect(c, x, y - h, w, h, wall);
    tri(c, x - 8, y - h, x + w + 8, y - h, x + w / 2, y - h - w * 0.42, roof);
    const r = rng(litSeed);
    for (let fy = 0; fy < 2; fy++) for (let fx = 0; fx < 3; fx++) {
      const wx = x + 12 + fx * (w - 24) / 3, wy = y - h + 16 + fy * (h - 40) / 2;
      const lit = r() > 0.45;
      const isDark = darkOne && fx === darkOne[0] && fy === darkOne[1];
      rrect(c, wx, wy, 17, 23, 3, isDark ? '#33415e' : lit ? '#ffd97a' : '#a8c6e0');
      line(c, wx + 8.5, wy, wx + 8.5, wy + 23, 'rgba(60,50,30,.5)', 2);
    }
    rrect(c, x + w / 2 - 11, y - 38, 22, 38, 8, '#6b4423');
    circ(c, x + w / 2 + 6, y - 19, 2.6, '#ffd97a');
  }
  function clockFace(c, x, y, r, hourA, minA) {
    circ(c, x, y, r + 4, '#5b4c2e'); circ(c, x, y, r, '#fff6e0');
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      circ(c, x + Math.sin(a) * (r - 6), y - Math.cos(a) * (r - 6), i % 3 ? 1.6 : 2.6, '#5b4c2e');
    }
    line(c, x, y, x + Math.sin(hourA) * r * 0.5, y - Math.cos(hourA) * r * 0.5, '#333', 4);
    line(c, x, y, x + Math.sin(minA) * r * 0.78, y - Math.cos(minA) * r * 0.78, '#333', 3);
    circ(c, x, y, 3.4, '#c0392b');
  }

  // ---------- 1 · HARBOR DAWN (easy, 8) ----------
  function harbor(c, alt) {
    const D = id => alt && id;
    rect(c, 0, 0, W, H, grad(c, 0, 0, 0, 330, [[0, '#7ec8e3'], [0.55, '#f9d976'], [1, '#ffb37a']]));
    // sun (diff: halo ring vanishes in the twin)
    if (!D('sun')) { c.strokeStyle = 'rgba(255,240,190,.9)'; c.lineWidth = 6;
      c.beginPath(); c.arc(522, 82, 47, 0, 7); c.stroke(); }
    circ(c, 522, 82, 34, '#fff3b0'); circ(c, 522, 82, 27, '#ffe066');
    cloud(c, 150, 66, 1, 'rgba(255,255,255,.92)'); cloud(c, 356, 48, 0.75, 'rgba(255,255,255,.85)');
    cloud(c, 596, 150, 0.62, 'rgba(255,244,220,.9)');
    bird(c, 268, 104, 1, '#3d5a80'); bird(c, 310, 84, 0.8, '#3d5a80');
    if (!D('gull')) bird(c, 432, 116, 0.95, '#3d5a80');       // diff: a gull flies off
    bird(c, 472, 92, 0.7, '#3d5a80');
    // far headland + lighthouse (diff: lamp dark, stripe teal)
    ell(c, 66, 338, 190, 96, '#5d8a66'); ell(c, 30, 352, 170, 80, '#4c7a57');
    pine(c, 168, 322, 0.8, '#2f5d3a', '#3d7350'); pine(c, 196, 334, 0.62, '#2f5d3a', '#3d7350');
    const lx = 92;
    tri(c, lx - 26, 318, lx + 26, 318, lx + 15, 196, '#f4f1e6');
    tri(c, lx - 21, 282, lx + 21, 282, lx + 18, 244, D('lighthouse') ? '#0e9594' : '#e4572e');
    tri(c, lx - 17, 228, lx + 17, 228, lx + 15, 196, D('lighthouse') ? '#0e9594' : '#e4572e');
    rect(c, lx - 17, 184, 34, 14, '#33415e');
    rrect(c, lx - 11, 158, 22, 27, 4, D('lighthouse') ? '#5a6a86' : '#ffe29a');
    if (!D('lighthouse')) { const g = c.createRadialGradient(lx, 171, 2, lx, 171, 52);
      g.addColorStop(0, 'rgba(255,226,154,.8)'); g.addColorStop(1, 'rgba(255,226,154,0)');
      c.fillStyle = g; c.beginPath(); c.arc(lx, 171, 52, 0, 7); c.fill(); }
    tri(c, lx - 16, 158, lx + 16, 158, lx, 136, '#e4572e');
    rrect(c, lx - 8, 288, 16, 30, 7, '#5b4c2e');
    // harbour houses (diff: one lit window goes dark)
    house(c, 428, 330, 92, 104, '#f6e3c5', '#c65d3b', 11, D('window') ? [2, 0] : null);
    house(c, 528, 330, 86, 128, '#f9d5c0', '#8a4b6e', 23, null);
    house(c, 352, 330, 70, 82, '#dcebc8', '#4c7a57', 37, null);
    // sea
    rect(c, 0, 330, W, 96, grad(c, 0, 330, 0, 426, [[0, '#f7b267'], [0.25, '#4fa8a0'], [1, '#1d6f77']]));
    const r = rng(7);
    for (let i = 0; i < 46; i++) {
      const y = 340 + r() * 78, x = r() * W, w = 14 + r() * 34;
      line(c, x, y, x + w, y, 'rgba(255,255,255,' + (0.14 + r() * 0.3) + ')', 2.4);
    }
    ell(c, 522, 356, 60, 7, 'rgba(255,224,130,.55)'); ell(c, 522, 380, 42, 5, 'rgba(255,224,130,.4)');
    // boats (diff: middle sail turns purple)
    function boat(x, y, s, hull, sail) {
      line(c, x, y, x, y - 74 * s, '#6b4423', 4 * s);
      tri(c, x + 3 * s, y - 72 * s, x + 3 * s, y - 12 * s, x + 40 * s, y - 12 * s, sail);
      tri(c, x - 3 * s, y - 64 * s, x - 3 * s, y - 12 * s, x - 30 * s, y - 12 * s, '#fff6e0');
      tri(c, x, y - 74 * s, x + 20 * s, y - 68 * s, x, y - 60 * s, '#e4572e');
      c.fillStyle = hull; c.beginPath();
      c.moveTo(x - 44 * s, y); c.lineTo(x + 46 * s, y); c.lineTo(x + 32 * s, y + 17 * s);
      c.lineTo(x - 30 * s, y + 17 * s); c.closePath(); c.fill();
      ell(c, x, y + 23 * s, 42 * s, 5 * s, 'rgba(255,255,255,.35)');
    }
    boat(238, 372, 0.82, '#8a4b2a', '#fff6e0');
    boat(356, 388, 1, '#274156', D('sail') ? '#9b5de5' : '#ff8fa3');
    boat(560, 368, 0.7, '#5d8a66', '#ffe29a');
    // dock
    rect(c, 0, 424, W, 56, '#8a5a2b');
    for (let x = 0; x < W; x += 64) line(c, x, 424, x - 14, 480, 'rgba(60,35,10,.45)', 3);
    line(c, 0, 426, W, 426, '#a9713a', 5);
    for (const px of [40, 210, 420, 600]) rect(c, px, 404, 13, 34, '#6b4423');
    // barrels (diff: one barrel changes colour)
    function barrel(x, col) {
      rrect(c, x, 392, 34, 40, 9, col);
      line(c, x + 2, 404, x + 32, 404, 'rgba(60,35,10,.55)', 4);
      line(c, x + 2, 420, x + 32, 420, 'rgba(60,35,10,.55)', 4);
    }
    barrel(132, '#a9713a'); barrel(170, D('barrel') ? '#0e9594' : '#a9713a'); barrel(208, '#96602e');
    // crates, rope, lantern on the dock
    rrect(c, 286, 398, 40, 34, 3, '#c98d4b'); line(c, 286, 398, 326, 432, '#8a5a2b', 3);
    line(c, 326, 398, 286, 432, '#8a5a2b', 3);
    c.strokeStyle = '#e8d9b8'; c.lineWidth = 5;
    c.beginPath(); c.arc(352, 430, 15, 0, 7); c.stroke();
    c.beginPath(); c.arc(352, 430, 8, 0, 7); c.stroke();
    lampPost(c, 486, 438, 0.9, false);
    // harbour cat (diff: orange cat turns grey)
    cat(c, 446, 448, 1, D('cat') ? '#8d97ad' : '#f39c3c', D('cat') ? '#6a7488' : '#d97c1e');
    // bunting between posts (diff: pennant colours swap)
    c.strokeStyle = 'rgba(60,50,30,.7)'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(46, 408); c.quadraticCurveTo(128, 442, 216, 408); c.stroke();
    const cols = D('bunting') ? ['#0e9594', '#ffb703', '#ff5d5d'] : ['#ff5d5d', '#ffb703', '#0e9594'];
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7, x = 46 + t * 170, y = 408 + Math.sin(t * Math.PI) * 20;
      tri(c, x - 9, y, x + 9, y, x, y + 17, cols[i % 3]);
    }
  }

  // ---------- 2 · MARKET LANE (8) ----------
  function market(c, alt) {
    const D = id => alt && id;
    rect(c, 0, 0, W, H, grad(c, 0, 0, 0, 300, [[0, '#8ed1f2'], [1, '#e8f7ff']]));
    circ(c, 72, 62, 30, '#fff3b0'); circ(c, 72, 62, 23, '#ffe066');
    cloud(c, 250, 54, 0.8, 'rgba(255,255,255,.95)'); cloud(c, 520, 76, 0.65, 'rgba(255,255,255,.9)');
    bird(c, 400, 60, 0.8, '#3d5a80'); bird(c, 442, 82, 0.65, '#3d5a80');
    // clock tower (diff: hands jump two hours)
    rect(c, 282, 108, 76, 238, '#e8b04b'); tri(c, 272, 108, 368, 108, 320, 52, '#8a4b6e');
    circ(c, 320, 50, 7, '#ffb703');
    clockFace(c, 320, 152, 27, D('clock') ? 5.2 : 3.6, D('clock') ? 0.4 : 2.2);
    rrect(c, 304, 206, 32, 46, 14, '#7a4a26'); rrect(c, 302, 282, 36, 64, 16, '#5b3a1e');
    // shopfronts
    function shop(x, w, wall, awnA, awnB, signCol, signKind) {
      rect(c, x, 196, w, 168, wall);
      tri(c, x - 6, 196, x + w + 6, 196, x + w / 2, 152, '#7a4a26');
      for (let i = 0; i < 6; i++) {                       // striped awning
        c.fillStyle = i % 2 ? awnA : awnB; c.beginPath();
        const ax = x + 6 + i * (w - 12) / 6;
        c.moveTo(ax, 262); c.lineTo(ax + (w - 12) / 6, 262);
        c.lineTo(ax + (w - 12) / 6 + 7, 292); c.lineTo(ax - 7, 292); c.closePath(); c.fill();
        ell(c, ax + (w - 12) / 12, 292, (w - 12) / 12, 6, i % 2 ? awnA : awnB);
      }
      rrect(c, x + 14, 300, w - 28, 52, 4, '#bfe3f2');
      line(c, x + w / 2, 300, x + w / 2, 352, '#7a4a26', 4);
      circ(c, x + w / 2, 228, 21, signCol);               // hanging sign
      circ(c, x + w / 2, 228, 16.5, '#fff6e0');
      if (signKind === 'fish') { ell(c, x + w / 2, 228, 11, 6, '#0e9594');
        tri(c, x + w / 2 + 9, 228, x + w / 2 + 16, 221, x + w / 2 + 16, 235, '#0e9594');
        circ(c, x + w / 2 - 6, 226, 1.8, '#fff'); }
      else if (signKind === 'bread') { ell(c, x + w / 2, 230, 12, 7.5, '#d99a4e');
        line(c, x + w / 2 - 6, 225, x + w / 2 - 3, 230, '#a9713a', 2.4);
        line(c, x + w / 2 + 1, 224, x + w / 2 + 4, 229, '#a9713a', 2.4); }
      else star(c, x + w / 2, 228, 11, '#ffb703');
    }
    // diff: left awning turns teal/white; right sign fish -> star
    shop(18, 172, '#f9d5c0', D('awning') ? '#0e9594' : '#e4572e', '#fff6e0', '#e4572e', 'bread');
    shop(452, 172, '#dcebc8', '#5d8a66', '#fff6e0', '#0e9594', D('sign') ? 'star' : 'fish');
    house(c, 196, 364, 82, 150, '#f6e3c5', '#c65d3b', 41, null);
    house(c, 366, 364, 80, 140, '#f2d8e8', '#8a4b6e', 53, D('flowers') ? [1, 0] : null);
    // flower boxes under the pink house windows (diff handled via dark window + box below)
    if (!D('flowers')) { rrect(c, 388, 252, 38, 12, 4, '#7a4a26');
      for (let i = 0; i < 5; i++) circ(c, 394 + i * 8, 250, 5, ['#ff5d5d', '#ffb703', '#ff8fa3'][i % 3]); }
    // string lanterns (diff: one lantern missing)
    c.strokeStyle = 'rgba(60,50,30,.65)'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(8, 128); c.quadraticCurveTo(320, 196, 632, 122); c.stroke();
    const lcols = ['#ff5d5d', '#ffb703', '#0e9594', '#ff8fa3', '#9b5de5'];
    for (let i = 0; i < 11; i++) {
      if (D('lantern') && i === 7) continue;
      const t = (i + 0.5) / 11, x = 8 + t * 624, y = 128 + Math.sin(t * Math.PI) * 40 - t * 6;
      line(c, x, y - 4, x, y + 4, 'rgba(60,50,30,.7)', 2);
      ell(c, x, y + 15, 10, 12, lcols[i % 5]);
      line(c, x - 10, y + 15, x + 10, y + 15, 'rgba(0,0,0,.18)', 2);
    }
    // cobbled lane
    rect(c, 0, 364, W, 116, '#cbb59a');
    const r = rng(19);
    for (let i = 0; i < 70; i++) ell(c, r() * W, 372 + r() * 100, 16 + r() * 20, 6 + r() * 5,
      'rgba(120,95,65,' + (0.12 + r() * 0.2) + ')');
    // fruit stall (diff: oranges become green apples)
    rect(c, 66, 398, 150, 14, '#7a4a26'); rect(c, 76, 412, 10, 40, '#5b3a1e'); rect(c, 196, 412, 10, 40, '#5b3a1e');
    function pile(x, col, col2) {
      for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++)
        circ(c, x + i * 21 + row * 10, 392 - row * 16, 11, (i + row) % 2 ? col : col2);
    }
    pile(84, '#e4572e', '#f07f4a');
    pile(152, D('fruit') ? '#7bc950' : '#f39c3c', D('fruit') ? '#5da83e' : '#ffb703');
    rrect(c, 92, 420, 44, 30, 3, '#a9713a'); rrect(c, 150, 420, 44, 30, 3, '#96602e');
    // bicycle (diff: basket flowers vanish)
    const bx = 478, by = 438;
    c.strokeStyle = '#274156'; c.lineWidth = 4;
    for (const wx of [bx - 42, bx + 42]) { c.beginPath(); c.arc(wx, by, 25, 0, 7); c.stroke();
      circ(c, wx, by, 4, '#274156');
      for (let s = 0; s < 6; s++) { const a = s * Math.PI / 3;
        line(c, wx, by, wx + Math.cos(a) * 24, by + Math.sin(a) * 24, 'rgba(39,65,86,.5)', 1.8); } }
    line(c, bx - 42, by, bx - 6, by - 34, '#c0392b', 5); line(c, bx - 6, by - 34, bx + 34, by - 36, '#c0392b', 5);
    line(c, bx + 34, by - 36, bx + 42, by, '#c0392b', 5); line(c, bx - 6, by - 34, bx + 2, by, '#c0392b', 5);
    line(c, bx + 2, by, bx - 42, by, '#c0392b', 5);
    line(c, bx - 14, by - 40, bx + 2, by - 40, '#5b3a1e', 6);
    line(c, bx + 34, by - 36, bx + 44, by - 48, '#274156', 4);
    rrect(c, bx + 38, by - 44, 34, 24, 4, '#c98d4b');
    if (!D('basket')) for (let i = 0; i < 5; i++)
      circ(c, bx + 44 + i * 7, by - 48 - (i % 2) * 5, 6, ['#ff5d5d', '#ffb703', '#ff8fa3'][i % 3]);
    // pigeons (diff: an extra pigeon joins)
    function pigeon(x, y, flip) {
      ell(c, x, y, 15, 10, '#8d97ad'); circ(c, x + 13 * flip, y - 8, 7, '#5d7a9e');
      tri(c, x + 19 * flip, y - 8, x + 27 * flip, y - 5, x + 19 * flip, y - 3, '#f39c3c');
      tri(c, x - 13 * flip, y - 2, x - 26 * flip, y - 9, x - 24 * flip, y + 3, '#6a7488');
      circ(c, x + 15 * flip, y - 10, 1.8, '#fff');
      line(c, x - 3, y + 9, x - 3, y + 15, '#e4572e', 2.4); line(c, x + 4, y + 9, x + 4, y + 15, '#e4572e', 2.4);
    }
    pigeon(300, 442, 1); pigeon(344, 456, -1);
    if (D('pigeon')) pigeon(386, 438, 1);
    cat(c, 262, 412, 0.85, '#4a4e69', '#33364d');
    lampPost(c, 600, 452, 0.95, false);
  }

  // ---------- 3 · OBSERVATORY GARDEN (9) ----------
  function observatory(c, alt) {
    const D = id => alt && id;
    rect(c, 0, 0, W, H, grad(c, 0, 0, 0, 480, [[0, '#0b1533'], [0.6, '#1d2f5e'], [1, '#274156']]));
    const r = rng(99);
    for (let i = 0; i < 130; i++) {
      const x = r() * W, y = r() * 300, s = r();
      circ(c, x, y, s > 0.92 ? 2.4 : 1.3, 'rgba(255,255,255,' + (0.35 + s * 0.6) + ')');
    }
    star(c, 120, 70, 7, '#ffeeb0'); star(c, 470, 52, 6, '#ffeeb0'); star(c, 588, 120, 7, '#ffeeb0');
    // constellation (diff: one star of the dipper is gone)
    const dip = [[196, 66], [228, 82], [258, 76], [284, 96], [316, 92], [338, 116], [368, 108]];
    c.strokeStyle = 'rgba(160,200,255,.55)'; c.lineWidth = 2;
    c.beginPath(); dip.forEach((p, i) => { if (D('constellation') && i === 4) return;
      i && !(D('constellation') && i === 5) ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke();
    dip.forEach((p, i) => { if (D('constellation') && i === 4) return; star(c, p[0], p[1], 6, '#cfe8ff'); });
    // moon (diff: full moon becomes a crescent)
    const mx = 540, my = 78;
    const g = c.createRadialGradient(mx, my, 8, mx, my, 74);
    g.addColorStop(0, 'rgba(255,244,200,.5)'); g.addColorStop(1, 'rgba(255,244,200,0)');
    c.fillStyle = g; c.beginPath(); c.arc(mx, my, 74, 0, 7); c.fill();
    circ(c, mx, my, 34, '#fdf3cf');
    circ(c, mx - 12, my - 8, 6, '#ead9a8'); circ(c, mx + 10, my + 14, 8, '#ead9a8');
    circ(c, mx + 16, my - 16, 4.5, '#ead9a8');
    if (D('moon')) circ(c, mx + 22, my - 10, 30, '#14264e');
    cloud(c, 140, 132, 0.8, 'rgba(70,95,150,.75)'); cloud(c, 420, 150, 0.62, 'rgba(70,95,150,.65)');
    // hills + observatory dome (diff: telescope swings)
    ell(c, 120, 470, 330, 150, '#173d2c'); ell(c, 560, 486, 330, 160, '#123324');
    rect(c, 238, 300, 150, 96, '#d8cfc0');
    c.fillStyle = '#7a8ba8'; c.beginPath(); c.arc(313, 302, 78, Math.PI, 0); c.fill();
    c.strokeStyle = 'rgba(40,55,85,.5)'; c.lineWidth = 3;
    for (const off of [-52, -26, 0, 26, 52]) {
      c.beginPath(); c.arc(313 + off * 0.4, 302, 78 - Math.abs(off) * 0.55, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
    }
    rect(c, 300, 222, 26, 66, '#101b33');                    // dome slit
    c.save(); c.translate(313, 268); c.rotate(D('telescope') ? -0.18 : -0.62);
    rrect(c, -8, -96, 17, 100, 7, '#c9a227'); rrect(c, -11, -104, 23, 18, 5, '#8a6d1a');
    rrect(c, -6, -60, 13, 12, 3, '#274156'); c.restore();
    circ(c, 313, 272, 11, '#5b4c2e');
    rrect(c, 262, 330, 26, 34, 4, '#ffd97a'); rrect(c, 340, 330, 26, 34, 4, D('window') ? '#33415e' : '#ffd97a');
    rrect(c, 300, 342, 27, 54, 12, '#5b3a1e'); circ(c, 320, 370, 2.6, '#ffd97a');
    // trees + owl (diff: owl leaves)
    leafTree(c, 96, 402, 1.25, '#14532d', '#1c6b3d'); leafTree(c, 540, 396, 1.1, '#14532d', '#1c6b3d');
    pine(c, 176, 410, 1, '#0f3d26', '#175733'); pine(c, 462, 414, 0.9, '#0f3d26', '#175733');
    line(c, 70, 322, 126, 310, '#5b3a1e', 7);
    if (!D('owl')) {
      ell(c, 104, 296, 15, 19, '#8a6d4b'); circ(c, 104, 282, 13, '#a07c52');
      circ(c, 99, 281, 5.5, '#fff6e0'); circ(c, 109, 281, 5.5, '#fff6e0');
      circ(c, 99, 281, 2.6, '#17233b'); circ(c, 109, 281, 2.6, '#17233b');
      tri(c, 101, 287, 107, 287, 104, 292, '#f39c3c');
      tri(c, 93, 272, 97, 262, 100, 272, '#8a6d4b'); tri(c, 108, 272, 112, 262, 115, 272, '#8a6d4b');
      ell(c, 104, 302, 8, 11, '#d8c39a');
    }
    // garden: path, lanterns (diff: one lantern dark), mushrooms (diff: spots)
    c.fillStyle = '#cbb59a'; c.beginPath();
    c.moveTo(298, 480); c.lineTo(330, 480); c.lineTo(320, 398); c.lineTo(308, 398); c.closePath(); c.fill();
    for (let i = 0; i < 5; i++) ell(c, 314 + (i % 2 ? 5 : -5), 462 - i * 15, 11 - i, 4.5, '#a98f6d');
    lampPost(c, 262, 452, 0.85, true);
    lampPost(c, 356, 452, 0.85, !D('lantern'));
    function mushroom(x, y, s, spots) {
      rrect(c, x - 5 * s, y - 16 * s, 10 * s, 17 * s, 4 * s, '#f4ead2');
      c.fillStyle = '#e4572e'; c.beginPath(); c.arc(x, y - 14 * s, 17 * s, Math.PI, 0); c.fill();
      if (spots) { circ(c, x - 8 * s, y - 22 * s, 3.4 * s, '#fff6e0');
        circ(c, x + 5 * s, y - 27 * s, 2.8 * s, '#fff6e0'); circ(c, x + 11 * s, y - 18 * s, 2.4 * s, '#fff6e0'); }
    }
    mushroom(196, 448, 1, !D('mushroom')); mushroom(226, 458, 0.7, true); mushroom(428, 452, 0.85, true);
    // pond with lilies (diff: flower colour) + moon reflection
    ell(c, 520, 446, 104, 27, '#1d4e6e'); ell(c, 520, 442, 96, 22, '#26688c');
    ell(c, 540, 440, 34, 5, 'rgba(253,243,207,.5)'); ell(c, 540, 452, 24, 4, 'rgba(253,243,207,.35)');
    ell(c, 478, 448, 17, 7, '#2e8b57'); ell(c, 566, 456, 14, 6, '#2e8b57'); ell(c, 512, 458, 12, 5, '#37a065');
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      ell(c, 478 + Math.cos(a) * 7, 442 + Math.sin(a) * 3.4, 6, 3.6, D('lily') ? '#9b5de5' : '#ff8fa3');
    }
    circ(c, 478, 442, 3.6, '#ffd97a');
    // fireflies (diff: a whole cluster is missing)
    const fr = rng(31);
    for (let i = 0; i < 26; i++) {
      const x = 30 + fr() * 580, y = 330 + fr() * 120;
      if (D('fireflies') && x > 120 && x < 250 && y > 350) continue;
      circ(c, x, y, 2.6, 'rgba(255,240,150,.95)');
      circ(c, x, y, 6, 'rgba(255,240,150,.22)');
    }
    // fence + flowers
    for (let x = 14; x < 640; x += 42) { if (x > 280 && x < 360) continue;
      rrect(c, x, 428, 8, 34, 3, '#6b4a2f'); }
    line(c, 8, 440, 286, 440, '#6b4a2f', 5); line(c, 352, 440, 632, 440, '#6b4a2f', 5);
    const fl = rng(47);
    for (let i = 0; i < 34; i++) {
      const x = 16 + fl() * 608, y = 452 + fl() * 24;
      if (x > 430 && x < 620 && y > 440) continue;
      circ(c, x, y, 3.4, ['#ff8fa3', '#ffb703', '#c39bd3', '#fff6e0'][i % 4]);
    }
  }

  // ---------- 4 · MOUNTAIN STATION (9) ----------
  function station(c, alt) {
    const D = id => alt && id;
    rect(c, 0, 0, W, H, grad(c, 0, 0, 0, 320, [[0, '#a5d8f5'], [1, '#eaf7ff']]));
    circ(c, 580, 58, 28, '#fff3b0'); circ(c, 580, 58, 21, '#ffe066');
    cloud(c, 140, 58, 0.85, 'rgba(255,255,255,.95)'); cloud(c, 420, 44, 0.6, 'rgba(255,255,255,.9)');
    bird(c, 250, 92, 0.85, '#3d5a80');
    if (!D('bird')) bird(c, 292, 74, 0.7, '#3d5a80');        // diff: second bird gone
    // mountains (diff: snow cap shrinks on the tall peak)
    tri(c, -40, 330, 200, 330, 84, 108, '#6d87a8');
    tri(c, 120, 330, 430, 330, 282, 66, '#59779c');
    tri(c, 380, 330, 680, 330, 540, 128, '#6d87a8');
    tri(c, 282, 66, 238, 138, 262, 126, '#fff'); tri(c, 282, 66, 326, 138, 302, 124, '#eef6ff');
    if (!D('snow')) { tri(c, 282, 66, 252, 118, 282, 106, '#fff');
      tri(c, 282, 66, 312, 118, 282, 106, '#f4faff'); }
    tri(c, 84, 108, 58, 152, 84, 142, '#fff'); tri(c, 84, 108, 110, 152, 84, 142, '#eef6ff');
    tri(c, 540, 128, 512, 168, 540, 158, '#fff'); tri(c, 540, 128, 568, 168, 540, 158, '#eef6ff');
    ell(c, 90, 386, 260, 90, '#4c7a57'); ell(c, 590, 396, 260, 96, '#3d6b4a');
    for (const [x, y, s] of [[36, 356, 0.9], [76, 372, 1.1], [560, 362, 1], [604, 380, 1.2], [516, 378, 0.8]])
      pine(c, x, y, s, '#1e4d33', '#2a6b45');
    // station building (diff: sign star becomes a moon)
    rect(c, 408, 268, 176, 108, '#f2dfc0');
    tri(c, 396, 268, 596, 268, 496, 214, '#8a4b2a');
    rect(c, 484, 196, 24, 34, '#a9713a');                    // chimney
    if (!D('smoke')) { circ(c, 498, 182, 10, 'rgba(255,255,255,.85)');
      circ(c, 510, 164, 13, 'rgba(255,255,255,.7)'); circ(c, 526, 144, 16, 'rgba(255,255,255,.5)'); }
    else { circ(c, 498, 184, 8, 'rgba(255,255,255,.85)'); } // diff: smoke trail cut short
    rrect(c, 428, 240, 136, 30, 8, '#274156');
    if (D('sign')) { circ(c, 496, 255, 10, '#ffeeb0'); circ(c, 501, 251, 9, '#274156'); }
    else star(c, 496, 255, 11, '#ffb703');
    circ(c, 448, 255, 3, '#ffd97a'); circ(c, 544, 255, 3, '#ffd97a');
    for (const wx of [428, 470, 530]) rrect(c, wx, 292, 30, 40, 4, '#ffd97a');
    rrect(c, 500, 306, 26, 70, 10, '#5b3a1e');
    clockFace(c, 446, 316, 15, D('clock') ? 1.2 : 4.4, D('clock') ? 3.4 : 0.2);
    // platform + track
    rect(c, 0, 376, W, 34, '#b8a88e'); rect(c, 0, 410, W, 70, '#7d7466');
    for (let x = 6; x < W; x += 34) rect(c, x, 430, 22, 9, '#5b4c3a');
    line(c, 0, 428, W, 428, '#d9dee6', 5); line(c, 0, 446, W, 446, '#d9dee6', 5);
    // train: loco + carriage (diff: carriage colour, one window dark)
    function wheels(x, y, n, gap) {
      for (let i = 0; i < n; i++) { circ(c, x + i * gap, y, 13, '#26303e');
        circ(c, x + i * gap, y, 5, '#8d97ad'); }
    }
    // carriage
    rrect(c, 28, 318, 168, 78, 10, D('carriage') ? '#0e9594' : '#b03a48');
    rrect(c, 28, 318, 168, 16, 8, '#5b4c2e');
    for (let i = 0; i < 4; i++)
      rrect(c, 44 + i * 40, 344, 28, 30, 5, D('trainwindow') && i === 2 ? '#33415e' : '#cfe8ff');
    rect(c, 28, 388, 168, 8, '#5b4c2e'); wheels(58, 414, 3, 62);
    // locomotive
    rrect(c, 212, 330, 118, 62, 12, '#274156');
    rect(c, 300, 296, 58, 96, '#1d3149'); rrect(c, 310, 308, 38, 34, 5, '#cfe8ff');
    tri(c, 292, 296, 366, 296, 329, 272, '#8a4b2a');
    rect(c, 232, 300, 20, 34, '#26303e'); ell(c, 242, 298, 17, 7, '#26303e');
    circ(c, 242, 282, 13, 'rgba(255,255,255,.9)'); circ(c, 228, 258, 17, 'rgba(255,255,255,.75)');
    circ(c, 208, 232, 21, 'rgba(255,255,255,.55)');
    circ(c, 222, 356, 9, '#ffd97a');                          // headlamp
    const g = c.createRadialGradient(222, 356, 2, 222, 356, 40);
    g.addColorStop(0, 'rgba(255,217,122,.55)'); g.addColorStop(1, 'rgba(255,217,122,0)');
    c.fillStyle = g; c.beginPath(); c.arc(222, 356, 40, 0, 7); c.fill();
    tri(c, 212, 392, 184, 424, 216, 424, '#b03a48');          // cowcatcher
    rect(c, 212, 388, 146, 9, '#b03a48'); wheels(240, 414, 2, 84); circ(c, 338, 418, 10, '#26303e');
    line(c, 196, 372, 212, 372, '#5b4c2e', 6);
    // signal (diff: green becomes red)
    rect(c, 388, 300, 7, 112, '#3a4356');
    rrect(c, 376, 262, 32, 52, 8, '#26303e');
    circ(c, 392, 276, 8, D('signal') ? '#ff5d5d' : '#3a4356');
    circ(c, 392, 298, 8, D('signal') ? '#3a4356' : '#2ee6a8');
    if (!D('signal')) circ(c, 392, 298, 14, 'rgba(46,230,168,.28)');
    else circ(c, 392, 276, 14, 'rgba(255,93,93,.3)');
    // luggage on the platform (diff: suitcase colour)
    rrect(c, 592, 356, 42, 30, 6, D('suitcase') ? '#9b5de5' : '#c98d4b');
    line(c, 592, 371, 634, 371, 'rgba(60,35,10,.5)', 4);
    rrect(c, 604, 344, 20, 14, 6, 'rgba(0,0,0,0)');
    c.strokeStyle = '#5b3a1e'; c.lineWidth = 4;
    c.beginPath(); c.arc(613, 356, 10, Math.PI, 0); c.stroke();
    rrect(c, 556, 366, 34, 22, 5, '#0e9594');
    lampPost(c, 128, 392, 0.8, false);
    cat(c, 452, 398, 0.8, '#f39c3c', '#d97c1e');
  }

  // ---------- 5 · THE BOOKSHOP (10) ----------
  function bookshop(c, alt) {
    const D = id => alt && id;
    rect(c, 0, 0, W, H, grad(c, 0, 0, 0, 480, [[0, '#4a3226'], [1, '#3a2718']]));
    rect(c, 0, 404, W, 76, '#6b4423');
    for (let x = 0; x < W; x += 80) line(c, x, 404, x - 26, 480, 'rgba(40,22,8,.5)', 3);
    // rug (diff: centre diamond vanishes)
    ell(c, 320, 446, 210, 34, '#8a3b4a'); ell(c, 320, 446, 182, 27, '#a34a5a');
    ell(c, 320, 446, 150, 20, '#8a3b4a');
    if (!D('rug')) { c.fillStyle = '#ffb703'; c.beginPath();
      c.moveTo(320, 430); c.lineTo(352, 446); c.lineTo(320, 462); c.lineTo(288, 446);
      c.closePath(); c.fill(); circ(c, 320, 446, 6, '#8a3b4a'); }
    // bookshelves with hundreds of spines (diff: one shelf row recolours)
    const palette = ['#b03a48', '#0e9594', '#e8b04b', '#5d8a66', '#8a4b6e', '#274156', '#d97c1e', '#7a6a45'];
    function shelf(x, y, w, rows, seed, recolorRow) {
      rect(c, x - 8, y - 10, w + 16, rows * 58 + 22, '#5b3a1e');
      const r = rng(seed);
      for (let row = 0; row < rows; row++) {
        let bx = x;
        while (bx < x + w - 12) {
          const bw = 9 + r() * 9, bh = 36 + r() * 12;
          let col = palette[Math.floor(r() * palette.length)];
          if (recolorRow === row) col = '#3a6ea8';
          if (r() > 0.93) { bx += 16; continue; }           // a gap on the shelf
          rrect(c, bx, y + row * 58 + (46 - bh), bw, bh, 2, col);
          line(c, bx + 2, y + row * 58 + (46 - bh) + 7, bx + bw - 2,
            y + row * 58 + (46 - bh) + 7, 'rgba(255,240,200,.65)', 2);
          bx += bw + 2.5;
        }
        rect(c, x - 8, y + row * 58 + 46, w + 16, 9, '#7a4a26');
      }
    }
    shelf(28, 66, 196, 5, 123, D('books') ? 1 : -1);
    shelf(416, 66, 196, 5, 456, -1);
    // arched window between shelves (diff: moon outside)
    rrect(c, 258, 56, 124, 196, 56, '#5b3a1e');
    rrect(c, 268, 66, 104, 176, 48, grad(c, 0, 66, 0, 242, [[0, '#16264a'], [1, '#35507e']]));
    const r = rng(77);
    for (let i = 0; i < 34; i++) circ(c, 276 + r() * 88, 76 + r() * 150, 1.6, 'rgba(255,255,255,.85)');
    if (!D('moon')) { circ(c, 340, 108, 17, '#fdf3cf'); circ(c, 347, 102, 15, '#1d2f5e'); }
    ell(c, 320, 252, 90, 26, '#123324');
    line(c, 320, 66, 320, 242, '#5b3a1e', 6); line(c, 268, 156, 372, 156, '#5b3a1e', 6);
    // picture frame (diff: the painting's sun becomes a boat)
    rrect(c, 262, 272, 116, 76, 6, '#c9a227'); rect(c, 272, 282, 96, 56, '#bfe3f2');
    ell(c, 320, 330, 60, 16, '#4fa8a0');
    if (D('painting')) { tri(c, 308, 326, 308, 300, 330, 326, '#fff6e0');
      tri(c, 296, 330, 340, 330, 330, 338, '#8a4b2a'); }
    else { circ(c, 340, 300, 12, '#ffb703'); cloud(c, 300, 298, 0.42, 'rgba(255,255,255,.95)'); }
    // rolling ladder (diff: a rung is missing)
    line(c, 196, 118, 238, 404, '#8a5a2b', 8); line(c, 232, 118, 274, 404, '#8a5a2b', 8);
    for (let i = 0; i < 7; i++) {
      if (D('ladder') && i === 3) continue;
      const t = i / 6, y = 150 + t * 226;
      line(c, 201 + t * 42, y, 237 + t * 42, y, '#a9713a', 6);
    }
    circ(c, 242, 412, 9, '#3a2a18'); circ(c, 278, 412, 9, '#3a2a18');
    // armchair + sleeping cat (diff: cat wakes — eye open, tail up handled by colour)
    rrect(c, 452, 316, 104, 84, 22, '#7a3b4a');
    rrect(c, 440, 348, 34, 58, 15, '#8a4455'); rrect(c, 534, 348, 34, 58, 15, '#8a4455');
    rrect(c, 468, 356, 72, 34, 13, '#9c5263');
    for (const bx of [486, 504, 522]) circ(c, bx, 336, 3.4, '#5e2b38');
    cat(c, 498, 372, 0.95, D('cat') ? '#f39c3c' : '#4a4e69', D('cat') ? '#d97c1e' : '#33364d');
    if (!D('cat')) { c.strokeStyle = 'rgba(220,232,255,.85)'; c.lineWidth = 3; c.lineCap = 'round';
      for (const [zx, zy, s] of [[540, 336, 9], [556, 318, 12]]) {
        c.beginPath(); c.moveTo(zx - s / 2, zy - s / 2); c.lineTo(zx + s / 2, zy - s / 2);
        c.lineTo(zx - s / 2, zy + s / 2); c.lineTo(zx + s / 2, zy + s / 2); c.stroke(); } }
    // floor lamp (diff: shade colour + light)
    line(c, 404, 404, 404, 300, '#3a2a18', 6); ell(c, 404, 408, 24, 6, '#3a2a18');
    const lg = c.createRadialGradient(404, 282, 4, 404, 282, 86);
    lg.addColorStop(0, 'rgba(255,214,120,.5)'); lg.addColorStop(1, 'rgba(255,214,120,0)');
    c.fillStyle = lg; c.beginPath(); c.arc(404, 282, 86, 0, 7); c.fill();
    tri(c, 376, 302, 432, 302, 418, 258, D('lamp') ? '#0e9594' : '#ffb703');
    tri(c, 376, 302, 404, 302, 404, 258, D('lamp') ? '#0b7a79' : '#f39c3c');
    // globe (diff: continent shape flips colour)
    circ(c, 118, 372, 34, '#7ec8e3');
    ell(c, 102, 358, 16, 11, D('globe') ? '#e8b04b' : '#5d8a66');
    ell(c, 132, 384, 13, 9, D('globe') ? '#e8b04b' : '#4c7a57');
    ell(c, 124, 352, 9, 6, '#5d8a66');
    c.strokeStyle = '#c9a227'; c.lineWidth = 4;
    c.beginPath(); c.arc(118, 372, 40, Math.PI * 0.15, Math.PI * 1.05); c.stroke();
    line(c, 118, 408, 118, 424, '#5b3a1e', 7); ell(c, 118, 428, 30, 7, '#5b3a1e');
    // side table, teapot (diff: steam), plant (diff: flower)
    ell(c, 292, 402, 52, 10, '#7a4a26'); rect(c, 286, 402, 12, 34, '#5b3a1e');
    ell(c, 276, 384, 24, 17, '#0e9594'); circ(c, 276, 368, 6, '#0b7a79');
    tri(c, 254, 380, 238, 368, 252, 392, '#0e9594');
    c.strokeStyle = '#0b7a79'; c.lineWidth = 5;
    c.beginPath(); c.arc(302, 384, 12, -1.2, 1.2); c.stroke();
    if (!D('steam')) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3.4;
      for (const sx of [266, 282]) { c.beginPath(); c.moveTo(sx, 356);
        c.quadraticCurveTo(sx - 6, 342, sx + 2, 330); c.stroke(); } }
    rrect(c, 322, 380, 30, 24, 5, '#b03a48');                  // plant pot
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.42;
      ell(c, 337 + Math.cos(a) * 20, 374 + Math.sin(a) * 20, 13, 6, i % 2 ? '#2e8b57' : '#37a065');
    }
    if (!D('plant')) circ(c, 337, 344, 8, '#ff5d5d');
    else circ(c, 337, 344, 8, '#ffb703');
    // stack of books + spectacles
    rrect(c, 176, 414, 58, 13, 3, '#274156'); rrect(c, 182, 401, 48, 13, 3, '#b03a48');
    rrect(c, 188, 388, 38, 13, 3, '#e8b04b');
    c.strokeStyle = '#d9dee6'; c.lineWidth = 2.6;
    c.beginPath(); c.arc(196, 382, 9, 0, 7); c.stroke();
    c.beginPath(); c.arc(218, 382, 9, 0, 7); c.stroke();
    line(c, 205, 380, 209, 380, '#d9dee6', 2.6);
    // wall clock above the window (diff: time)
    clockFace(c, 320, 36, 24, D('clock') ? 2.6 : 5.5, D('clock') ? 5.8 : 1.1);
  }

  // ---------- 6 · FESTIVAL ROOFTOPS (10, hard) ----------
  function festival(c, alt) {
    const D = id => alt && id;
    rect(c, 0, 0, W, H, grad(c, 0, 0, 0, 480, [[0, '#2b1b4d'], [0.55, '#6e3560'], [1, '#c65d3b']]));
    const r = rng(2024);
    for (let i = 0; i < 90; i++) circ(c, r() * W, r() * 220, 1.4, 'rgba(255,255,255,' + (0.3 + r() * 0.6) + ')');
    circ(c, 66, 58, 24, '#fdf3cf'); circ(c, 76, 50, 21, '#3a2358');
    // fireworks (diff: left burst turns teal, right burst loses its core)
    function firework(x, y, col, core) {
      for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8, len = 34 + (i % 2) * 14;
        line(c, x + Math.cos(a) * 10, y + Math.sin(a) * 10,
          x + Math.cos(a) * len, y + Math.sin(a) * len, col, 3.4);
        circ(c, x + Math.cos(a) * (len + 5), y + Math.sin(a) * (len + 5), 3, col);
      }
      if (core) star(c, x, y, 10, '#fff3b0');
    }
    firework(196, 96, D('firework') ? '#2ee6a8' : '#ff8fa3', true);
    firework(452, 72, '#ffb703', !D('firecore'));
    firework(572, 150, '#9b5de5', true);
    // ferris wheel far away (diff: one cabin colour)
    const fx = 96, fy = 252;
    c.strokeStyle = 'rgba(255,220,180,.75)'; c.lineWidth = 3.4;
    c.beginPath(); c.arc(fx, fy, 66, 0, 7); c.stroke();
    c.beginPath(); c.arc(fx, fy, 50, 0, 7); c.stroke();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.4;
      line(c, fx, fy, fx + Math.cos(a) * 66, fy + Math.sin(a) * 66, 'rgba(255,220,180,.55)', 2.4);
      const cxp = fx + Math.cos(a) * 66, cyp = fy + Math.sin(a) * 66;
      rrect(c, cxp - 9, cyp - 2, 18, 15, 5,
        D('cabin') && i === 7 ? '#2ee6a8' : ['#ff5d5d', '#ffb703', '#0e9594', '#ff8fa3'][i % 4]);
    }
    line(c, fx, fy, fx - 40, fy + 92, 'rgba(255,220,180,.7)', 5);
    line(c, fx, fy, fx + 40, fy + 92, 'rgba(255,220,180,.7)', 5);
    circ(c, fx, fy, 7, '#ffb703');
    // hot-air balloon (diff: stripe colour)
    const bx = 330, by = 108;
    ell(c, bx, by, 40, 46, '#e4572e');
    ell(c, bx, by, 24, 46, D('balloon') ? '#0e9594' : '#ffb703');
    ell(c, bx, by, 10, 46, '#fff6e0');
    tri(c, bx - 22, by + 40, bx + 22, by + 40, bx + 12, by + 62, '#c65d3b');
    tri(c, bx - 22, by + 40, bx - 12, by + 62, bx + 12, by + 62, '#a34a2e');
    rrect(c, bx - 13, by + 62, 26, 19, 4, '#8a5a2b');
    line(c, bx - 13, by + 68, bx + 13, by + 68, '#6b4423', 3);
    // distant skyline
    const sr = rng(55);
    for (let x = 0; x < W; x += 46) {
      const h = 60 + sr() * 90;
      rect(c, x, 356 - h, 42, h, 'rgba(38,26,66,.85)');
      for (let i = 0; i < 8; i++) if (sr() > 0.5)
        rect(c, x + 6 + sr() * 28, 362 - h + sr() * (h - 18), 5, 7, 'rgba(255,217,122,.8)');
    }
    // rooftops foreground
    function roofHouse(x, w, top, wall, roof) {
      rect(c, x, top, w, 480 - top, wall);
      tri(c, x - 10, top, x + w + 10, top, x + w / 2, top - 54, roof);
      const wr = rng(x * 3 + 7);
      for (let fy = 0; fy < 2; fy++) for (let fx2 = 0; fx2 < 3; fx2++) {
        const wx = x + 16 + fx2 * (w - 32) / 3, wy = top + 22 + fy * 56;
        if (wy > 452) continue;
        rrect(c, wx, wy, 20, 28, 3, wr() > 0.4 ? '#ffd97a' : '#3a3f63');
        line(c, wx + 10, wy, wx + 10, wy + 28, 'rgba(60,50,30,.5)', 2);
      }
    }
    roofHouse(6, 196, 372, '#5b3a5e', '#33244d');
    roofHouse(228, 190, 392, '#6e3b4a', '#3d2440');
    roofHouse(444, 190, 366, '#4a3560', '#2c1e44');
    // water tower (diff: painted star becomes a heart-ish diamond)
    rect(c, 512, 236, 74, 62, '#7a4a5e'); ell(c, 549, 236, 37, 12, '#8a5a6e');
    tri(c, 508, 238, 590, 238, 549, 204, '#4a2c3e');
    if (D('tower')) { c.fillStyle = '#ffb703'; c.beginPath();
      c.moveTo(549, 248); c.lineTo(566, 268); c.lineTo(549, 288); c.lineTo(532, 268);
      c.closePath(); c.fill(); }
    else star(c, 549, 268, 17, '#ffb703');
    line(c, 520, 298, 506, 372, '#4a2c3e', 7); line(c, 578, 298, 592, 372, '#4a2c3e', 7);
    line(c, 514, 332, 586, 332, '#4a2c3e', 5);
    // chimneys + smoke (diff: smoke puffs missing on the left)
    rect(c, 140, 292, 26, 44, '#6e4a5e'); rect(c, 134, 284, 38, 12, '#4a2c3e');
    if (!D('smoke')) { circ(c, 154, 268, 11, 'rgba(255,255,255,.75)');
      circ(c, 168, 246, 14, 'rgba(255,255,255,.55)'); circ(c, 186, 222, 17, 'rgba(255,255,255,.4)'); }
    rect(c, 352, 316, 24, 40, '#6e4a5e'); rect(c, 346, 308, 36, 12, '#4a2c3e');
    circ(c, 364, 292, 10, 'rgba(255,255,255,.7)'); circ(c, 376, 272, 13, 'rgba(255,255,255,.5)');
    // string lights across rooftops (diff: one bulb dark)
    function stringLights(x1, y1, x2, y2, sag, n, darkAt) {
      c.strokeStyle = 'rgba(20,14,40,.8)'; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(x1, y1);
      c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag, x2, y2); c.stroke();
      const cols = ['#ffb703', '#ff8fa3', '#2ee6a8', '#7ec8e3'];
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const x = x1 + (x2 - x1) * t;
        const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
        const dark = darkAt === i;
        if (!dark) circ(c, x, y + 8, 11, 'rgba(255,214,120,.28)');
        circ(c, x, y + 8, 5.4, dark ? '#4a4e69' : cols[i % 4]);
      }
    }
    stringLights(20, 348, 320, 368, 44, 12, D('bulb') ? 8 : -1);
    stringLights(320, 368, 626, 342, 44, 12, -1);
    // banner between houses (diff: pattern flips)
    c.strokeStyle = 'rgba(20,14,40,.8)'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(206, 404); c.quadraticCurveTo(323, 440, 440, 404); c.stroke();
    for (let i = 0; i < 8; i++) {
      const t = (i + 0.5) / 8, x = 206 + t * 234, y = 404 + Math.sin(t * Math.PI) * 24;
      const cols = D('banner') ? ['#0e9594', '#ffb703', '#ff5d5d'] : ['#ff5d5d', '#ffb703', '#0e9594'];
      tri(c, x - 11, y, x + 11, y, x, y + 24, cols[i % 3]);
      if (i % 2 === 0) circ(c, x, y + 9, 3.4, '#fff6e0');
    }
    // rooftop party: table, parasol (diff: parasol stripes), cat, pigeons (diff: extra)
    line(c, 96, 372, 96, 316, '#3a2a18', 5);
    for (let i = 0; i < 6; i++) {
      const a0 = Math.PI + i * Math.PI / 6, a1 = Math.PI + (i + 1) * Math.PI / 6;
      c.fillStyle = i % 2 ? (D('parasol') ? '#0e9594' : '#ff5d5d') : '#fff6e0';
      c.beginPath(); c.moveTo(96, 318);
      c.arc(96, 318, 52, a0, a1); c.closePath(); c.fill();
    }
    ell(c, 96, 376, 44, 9, '#7a4a26'); rect(c, 91, 376, 10, 26, '#5b3a1e');
    circ(c, 78, 364, 7, '#ff8fa3'); circ(c, 112, 364, 7, '#2ee6a8');
    cat(c, 540, 352, 0.9, '#2c2c3e', '#1a1a28');
    function pigeon(x, y) {
      ell(c, x, y, 14, 9.5, '#8d97ad'); circ(c, x + 12, y - 7, 6.5, '#5d7a9e');
      tri(c, x + 18, y - 7, x + 25, y - 4, x + 18, y - 2, '#f39c3c');
      tri(c, x - 12, y - 2, x - 24, y - 8, x - 22, y + 3, '#6a7488');
    }
    pigeon(258, 378); pigeon(296, 384);
    if (D('pigeon')) pigeon(392, 380);
  }

  const SCENES = [
    { id: 'harbor', name: 'Harbor Dawn', sub: 'Warm-up · 8 differences', time: 150, draw: harbor,
      diffs: [
        { id: 'sun', x: 522, y: 82, r: 52, label: 'the sun lost its halo' },
        { id: 'gull', x: 432, y: 116, r: 34, label: 'a gull flew away' },
        { id: 'lighthouse', x: 92, y: 205, r: 52, label: 'the lighthouse changed its stripes' },
        { id: 'window', x: 492, y: 252, r: 34, label: 'a harbour window went dark' },
        { id: 'sail', x: 376, y: 352, r: 46, label: 'the pink sail turned purple' },
        { id: 'barrel', x: 187, y: 412, r: 36, label: 'a barrel turned teal' },
        { id: 'cat', x: 446, y: 442, r: 44, label: 'the harbour cat changed colour' },
        { id: 'bunting', x: 82, y: 424, r: 42, label: 'the bunting shuffled its colours' },
      ] },
    { id: 'market', name: 'Market Lane', sub: 'Easy · 8 differences', time: 160, draw: market,
      diffs: [
        { id: 'clock', x: 320, y: 152, r: 40, label: 'the tower clock jumped' },
        { id: 'awning', x: 104, y: 276, r: 52, label: 'the bakery awning turned teal' },
        { id: 'sign', x: 538, y: 228, r: 36, label: 'the fish sign became a star' },
        { id: 'flowers', x: 407, y: 248, r: 40, label: 'the flower box vanished' },
        { id: 'lantern', x: 446, y: 158, r: 38, label: 'a lantern went missing' },
        { id: 'fruit', x: 184, y: 380, r: 44, label: 'oranges became green apples' },
        { id: 'basket', x: 532, y: 388, r: 42, label: 'the bicycle basket lost its flowers' },
        { id: 'pigeon', x: 386, y: 438, r: 38, label: 'an extra pigeon joined in' },
      ] },
    { id: 'observatory', name: 'Observatory Garden', sub: 'Medium · 9 differences', time: 175, draw: observatory,
      diffs: [
        { id: 'moon', x: 540, y: 78, r: 46, label: 'the full moon became a crescent' },
        { id: 'constellation', x: 316, y: 92, r: 36, label: 'a constellation star went out' },
        { id: 'telescope', x: 285, y: 200, r: 56, label: 'the telescope swung round' },
        { id: 'owl', x: 104, y: 292, r: 42, label: 'the owl left its branch' },
        { id: 'window', x: 353, y: 347, r: 36, label: 'an observatory window went dark' },
        { id: 'lantern', x: 380, y: 376, r: 42, label: 'a garden lantern went out' },
        { id: 'mushroom', x: 196, y: 430, r: 38, label: 'the toadstool lost its spots' },
        { id: 'lily', x: 478, y: 442, r: 38, label: 'the water lily changed colour' },
        { id: 'fireflies', x: 185, y: 398, r: 56, label: 'a cluster of fireflies vanished' },
      ] },
    { id: 'station', name: 'Mountain Station', sub: 'Medium · 9 differences', time: 175, draw: station,
      diffs: [
        { id: 'snow', x: 282, y: 92, r: 44, label: 'the snow cap shrank' },
        { id: 'bird', x: 292, y: 74, r: 36, label: 'a bird disappeared' },
        { id: 'sign', x: 496, y: 255, r: 36, label: 'the station star became a moon' },
        { id: 'smoke', x: 514, y: 158, r: 44, label: 'the chimney smoke thinned out' },
        { id: 'clock', x: 446, y: 316, r: 34, label: 'the platform clock changed' },
        { id: 'carriage', x: 112, y: 358, r: 54, label: 'the carriage changed colour' },
        { id: 'trainwindow', x: 138, y: 359, r: 36, label: 'a carriage window went dark' },
        { id: 'signal', x: 392, y: 288, r: 40, label: 'the signal turned red' },
        { id: 'suitcase', x: 613, y: 371, r: 40, label: 'the suitcase turned purple' },
      ] },
    { id: 'bookshop', name: 'The Bookshop', sub: 'Hard · 10 differences', time: 190, draw: bookshop,
      diffs: [
        { id: 'books', x: 126, y: 148, r: 56, label: 'a whole shelf turned blue' },
        { id: 'moon', x: 340, y: 108, r: 38, label: 'the moon left the window' },
        { id: 'painting', x: 320, y: 310, r: 46, label: 'the painting changed its scene' },
        { id: 'ladder', x: 238, y: 264, r: 44, label: 'the ladder lost a rung' },
        { id: 'cat', x: 498, y: 366, r: 48, label: 'the shop cat woke up ginger' },
        { id: 'lamp', x: 404, y: 282, r: 46, label: 'the lampshade turned teal' },
        { id: 'globe', x: 118, y: 372, r: 46, label: 'the globe repainted its continents' },
        { id: 'steam', x: 276, y: 344, r: 40, label: 'the teapot stopped steaming' },
        { id: 'plant', x: 337, y: 352, r: 40, label: 'the plant flower changed colour' },
        { id: 'clock', x: 320, y: 36, r: 36, label: 'the wall clock jumped' },
      ] },
    { id: 'festival', name: 'Festival Rooftops', sub: 'Expert · 10 differences', time: 200, draw: festival,
      diffs: [
        { id: 'firework', x: 196, y: 96, r: 54, label: 'a firework changed colour' },
        { id: 'firecore', x: 452, y: 72, r: 44, label: 'a firework lost its golden core' },
        { id: 'cabin', x: 157, y: 232, r: 40, label: 'a ferris cabin changed colour' },
        { id: 'balloon', x: 330, y: 108, r: 52, label: 'the balloon stripe turned teal' },
        { id: 'tower', x: 549, y: 268, r: 42, label: 'the water-tower star became a diamond' },
        { id: 'smoke', x: 186, y: 222, r: 48, label: 'the chimney smoke vanished' },
        { id: 'bulb', x: 238, y: 402, r: 40, label: 'a string-light bulb went dark' },
        { id: 'banner', x: 268, y: 430, r: 46, label: 'the banner shuffled its colours' },
        { id: 'parasol', x: 96, y: 296, r: 50, label: 'the parasol changed its stripes' },
        { id: 'pigeon', x: 392, y: 380, r: 38, label: 'an extra rooftop pigeon arrived' },
      ] },
  ];

  global.TWIN_SCENES = SCENES;
  global.TWIN_W = W; global.TWIN_H = H;
  if (typeof module !== 'undefined' && module.exports) module.exports = { SCENES, W, H };
})(typeof window !== 'undefined' ? window : globalThis);
