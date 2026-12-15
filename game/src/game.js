// TWIN HARBOR — game state and play. Two canvases show the same scene; the
// right one is "the twin" with every difference applied. Click either
// picture: a hit rings BOTH panels, feeds the combo and pops confetti; a
// miss shakes the frame, breaks the combo and burns five seconds. Hints
// pulse a golden ring, the lens magnifies, and the keyboard reticle makes
// the whole hunt playable without a mouse.
(function () {
  'use strict';
  const SCENES = window.TWIN_SCENES, SFX = window.TWIN_SFX;
  const $ = id => document.getElementById(id);
  const views = [$('viewA'), $('viewB')], cvs = [$('cvA'), $('cvB')];
  const state = {
    scene: 0, found: new Set(), score: 0, combo: 1, bestCombo: 1,
    timeLeft: 0, timeTotal: 1, hints: 3, mistakes: 0, hintsUsed: 0,
    playing: false, paused: false, lens: false,
    cleared: {}, totalScore: 0, lastTickSec: -1,
    reticle: { panel: 1, x: 320, y: 240, shown: false },
  };
  let timer = null, lastTs = 0;

  function scene() { return SCENES[state.scene]; }
  function remaining() { return scene().diffs.length - state.found.size; }

  function paint() {
    cvs.forEach((cv, i) => {
      const c = cv.getContext('2d');
      c.clearRect(0, 0, 640, 480);
      scene().draw(c, i === 1);
    });
    $('sceneA').textContent = scene().name;
    $('sceneB').textContent = scene().sub;
  }
  function clearMarks() {
    views.forEach(v => v.querySelectorAll('.ring,.hintring,.wrongx,.floatpts')
      .forEach(el => el.remove()));
  }
  function mark(panel, cls, x, y, sizePx, text) {
    const el = document.createElement('div');
    el.className = cls;
    const rect = views[panel].getBoundingClientRect();
    el.style.left = (x / 640 * 100) + '%';
    el.style.top = (y / 480 * 100) + '%';
    if (sizePx) {
      const d = sizePx / 640 * rect.width;
      el.style.width = d + 'px'; el.style.height = d + 'px';
    }
    if (text) el.textContent = text;
    views[panel].appendChild(el);
    return el;
  }
  function syncHud() {
    $('score').textContent = state.score.toLocaleString('en-US');
    $('combo').textContent = '×' + state.combo;
    const left = remaining();
    $('left').textContent = left === 0 ? 'ALL FOUND!' : left + ' LEFT';
    const t = Math.max(0, Math.ceil(state.timeLeft));
    $('clock').textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
    $('timefill').style.width = (state.timeLeft / state.timeTotal * 100) + '%';
    $('timebar').className = state.timeLeft <= 20 && state.playing ? 'danger' : '';
    $('hints').textContent = '×' + state.hints;
    $('btnHint').disabled = state.hints <= 0 || !state.playing;
    const dots = $('dots'); dots.innerHTML = '';
    scene().diffs.forEach(d => {
      const el = document.createElement('div');
      el.className = 'dot' + (state.found.has(d.id) ? ' on' : '');
      dots.appendChild(el);
    });
  }
  function say(msg) { $('msg').textContent = msg; }

  function startScene(idx, keepScore) {
    state.scene = ((idx % SCENES.length) + SCENES.length) % SCENES.length;
    state.found = new Set(); state.combo = 1; state.bestCombo = 1;
    state.hints = 3; state.mistakes = 0; state.hintsUsed = 0;
    if (!keepScore) state.score = 0;
    state.timeTotal = scene().time; state.timeLeft = scene().time;
    state.playing = true; state.paused = false; state.lastTickSec = -1;
    $('btnPause').textContent = '⏸';
    $('ovEnd').classList.remove('show'); $('ovMap').classList.remove('show');
    clearMarks(); paint(); syncHud();
    say(scene().name + ' — find all ' + scene().diffs.length +
        ' differences. Click either picture!');
    startTimer();
  }
  function startTimer() {
    cancelAnimationFrame(timer); lastTs = performance.now();
    const step = ts => {
      if (!state.playing) return;
      const dt = Math.min(0.1, (ts - lastTs) / 1000); lastTs = ts;
      if (!state.paused) {
        state.timeLeft -= dt;
        const sec = Math.ceil(state.timeLeft);
        if (sec <= 10 && sec > 0 && sec !== state.lastTickSec) {
          state.lastTickSec = sec; SFX.tick();
        }
        if (state.timeLeft <= 0) { state.timeLeft = 0; syncHud(); return endScene(false); }
        syncHud();
      }
      timer = requestAnimationFrame(step);
    };
    timer = requestAnimationFrame(step);
  }

  // nearest unfound difference whose radius covers the click (nearest wins,
  // so overlapping zones like a train window inside the carriage resolve
  // to the smaller, more specific difference)
  function pick(x, y) {
    let best = null, bestD = Infinity;
    for (const d of scene().diffs) {
      if (state.found.has(d.id)) continue;
      const dist = Math.hypot(x - d.x, y - d.y);
      if (dist <= d.r && dist - d.r * 0.35 < bestD) { best = d; bestD = dist - d.r * 0.35; }
    }
    return best;
  }
  function guess(panel, x, y) {
    if (!state.playing || state.paused) return false;
    const hit = pick(x, y);
    if (!hit) {
      state.mistakes++; state.combo = 1;
      state.timeLeft = Math.max(0, state.timeLeft - 5);
      const xEl = mark(panel, 'wrongx', x, y, 0, '✕');
      setTimeout(() => xEl.remove(), 650);
      views[panel].classList.remove('shake'); void views[panel].offsetWidth;
      views[panel].classList.add('shake');
      SFX.wrong();
      say('Not there — that one is identical. −5 seconds, combo reset!');
      syncHud();
      if (state.timeLeft <= 0) endScene(false);
      return false;
    }
    state.found.add(hit.id);
    const pts = 100 * state.combo;
    state.score += pts;
    [0, 1].forEach(p => {
      mark(p, 'ring', hit.x, hit.y, hit.r * 1.55);
      const f = mark(p, 'floatpts', hit.x, hit.y - hit.r * 0.7, 0, '+' + pts);
      setTimeout(() => f.remove(), 1150);
    });
    burst(panel, hit.x, hit.y);
    SFX.find(state.combo);
    state.combo = Math.min(8, state.combo + 1);
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const left = remaining();
    say('Found it — ' + hit.label + '!' +
        (left ? '  ' + left + ' still hiding…' : ''));
    syncHud();
    if (left === 0) endScene(true);
    return true;
  }
  function useHint() {
    if (!state.playing || state.paused || state.hints <= 0) return;
    const unfound = scene().diffs.filter(d => !state.found.has(d.id));
    if (!unfound.length) return;
    const d = unfound[Math.floor(Math.random() * unfound.length)];
    state.hints--; state.hintsUsed++;
    state.score = Math.max(0, state.score - 50);
    state.combo = 1;
    [0, 1].forEach(p => {
      const el = mark(p, 'hintring', d.x, d.y, d.r * 2.3);
      setTimeout(() => el.remove(), 1600);
    });
    SFX.hint();
    say('Hint: look inside the golden ring… (−50, combo reset)');
    syncHud();
  }
  function endScene(won) {
    state.playing = false;
    cancelAnimationFrame(timer);
    const bonus = won ? Math.ceil(state.timeLeft) * 10 : 0;
    if (won) state.score += bonus;
    let stars = 0;
    if (won) {
      stars = 1 + (state.mistakes <= 3 && state.hintsUsed <= 1 ? 1 : 0) +
              (state.mistakes === 0 && state.hintsUsed === 0 ? 1 : 0);
      const prev = state.cleared[scene().id];
      if (!prev || state.score > prev.score)
        state.cleared[scene().id] = { stars: Math.max(stars, prev ? prev.stars : 0), score: state.score };
    }
    $('endTitle').innerHTML = won
      ? '🎉 ' + scene().name + ' cleared!'
      : '⏰ Time up in ' + scene().name;
    $('endStars').innerHTML = [1, 2, 3].map(i =>
      '<span class="' + (i <= stars ? 'lit' : '') + '">★</span>').join('');
    $('endText').textContent = won
      ? 'All ' + scene().diffs.length + ' differences found with ' +
        Math.ceil(state.timeLeft) + 's to spare (time bonus +' + bonus + '). ' +
        'Score ' + state.score.toLocaleString('en-US') + ' · best combo ×' + state.bestCombo +
        ' · ' + state.mistakes + ' wrong clicks · ' + state.hintsUsed + ' hints.'
      : 'You found ' + state.found.size + ' of ' + scene().diffs.length +
        ' — ' + remaining() + ' were still hiding. The twin wins this round; try again!';
    $('btnNext').style.display = won ? '' : 'none';
    $('btnNext').textContent = state.scene === SCENES.length - 1
      ? '↻ Back to Harbor Dawn' : 'Next scene ▶';
    syncHud();
    if (won) { SFX.win(); confettiRain(); } else SFX.lose();
    setTimeout(() => $('ovEnd').classList.add('show'), won ? 650 : 250);
  }

  // ---- confetti: a burst on each find, a rain on a clear ----
  const conf = $('confetti'), cctx = conf.getContext('2d');
  let parts = [], confRunning = false;
  function sizeConf() { conf.width = innerWidth; conf.height = innerHeight; }
  addEventListener('resize', sizeConf); sizeConf();
  function spawn(x, y, n, spread) {
    const cols = ['#ffb703', '#ff5d5d', '#2ee6a8', '#7ec8e3', '#ff8fa3'];
    for (let i = 0; i < n; i++) parts.push({
      x, y, vx: (Math.random() - 0.5) * spread, vy: -Math.random() * spread * 0.9 - 2,
      s: 5 + Math.random() * 7, col: cols[i % cols.length],
      rot: Math.random() * 7, vr: (Math.random() - 0.5) * 0.3, life: 70 + Math.random() * 40,
    });
    if (!confRunning) { confRunning = true; requestAnimationFrame(confStep); }
  }
  function burst(panel, x, y) {
    const r = views[panel].getBoundingClientRect();
    spawn(r.left + x / 640 * r.width, r.top + y / 480 * r.height, 26, 9);
  }
  function confettiRain() {
    for (let i = 0; i < 5; i++)
      setTimeout(() => spawn(innerWidth * (0.15 + i * 0.18), -10, 42, 7), i * 130);
  }
  function confStep() {
    cctx.clearRect(0, 0, conf.width, conf.height);
    parts = parts.filter(p => p.life > 0 && p.y < conf.height + 30);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.16; p.vx *= 0.99; p.rot += p.vr; p.life--;
      cctx.save(); cctx.translate(p.x, p.y); cctx.rotate(p.rot);
      cctx.fillStyle = p.col; cctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      cctx.restore();
    }
    if (parts.length) requestAnimationFrame(confStep);
    else { confRunning = false; cctx.clearRect(0, 0, conf.width, conf.height); }
  }

  // ---- pointer: click to guess, lens follows the mouse ----
  const lens = $('lens'), lensCv = $('lensCv');
  function toScene(panel, ev) {
    const r = views[panel].getBoundingClientRect();
    return { x: (ev.clientX - r.left) / r.width * 640,
             y: (ev.clientY - r.top) / r.height * 480 };
  }
  views.forEach((view, panel) => {
    view.addEventListener('click', ev => {
      const p = toScene(panel, ev);
      guess(panel, p.x, p.y);
    });
    view.addEventListener('mousemove', ev => {
      if (!state.lens) return;
      const p = toScene(panel, ev), zoom = 2.1, span = 190 / zoom;
      const lc = lensCv.getContext('2d');
      lc.imageSmoothingEnabled = true;
      lc.clearRect(0, 0, 380, 380);
      lc.drawImage(cvs[panel],
        Math.max(0, Math.min(640 - span, p.x - span / 2)),
        Math.max(0, Math.min(480 - span, p.y - span / 2)), span, span,
        0, 0, 380, 380);
      lens.style.display = 'block';
      lens.style.left = (ev.clientX - 95) + 'px';
      lens.style.top = (ev.clientY - 95) + 'px';
    });
    view.addEventListener('mouseleave', () => { lens.style.display = 'none'; });
  });

  // ---- keyboard reticle ----
  const cross = document.createElement('div'); cross.id = 'cross';
  function drawReticle() {
    const r = state.reticle;
    if (cross.parentNode !== views[r.panel]) views[r.panel].appendChild(cross);
    cross.style.display = r.shown ? 'block' : 'none';
    cross.style.left = (r.x / 640 * 100) + '%';
    cross.style.top = (r.y / 480 * 100) + '%';
  }
  addEventListener('keydown', ev => {
    const k = ev.key;
    if (k === 'Tab') { ev.preventDefault(); state.reticle.panel = 1 - state.reticle.panel;
      state.reticle.shown = true; drawReticle(); return; }
    const step = ev.shiftKey ? 42 : 16;
    const r = state.reticle;
    if (k.startsWith('Arrow')) {
      ev.preventDefault(); r.shown = true;
      if (k === 'ArrowLeft') r.x = Math.max(8, r.x - step);
      if (k === 'ArrowRight') r.x = Math.min(632, r.x + step);
      if (k === 'ArrowUp') r.y = Math.max(8, r.y - step);
      if (k === 'ArrowDown') r.y = Math.min(472, r.y + step);
      drawReticle();
    } else if (k === 'Enter' || k === ' ') {
      if ($('ovEnd').classList.contains('show') || $('ovMap').classList.contains('show')) return;
      ev.preventDefault(); r.shown = true; drawReticle();
      guess(r.panel, r.x, r.y);
    } else if (k === 'h' || k === 'H') useHint();
    else if (k === 'l' || k === 'L') toggleLens();
    else if (k === 'p' || k === 'P') togglePause();
    else if (k === 'm' || k === 'M') toggleSound();
    else if (/^[1-6]$/.test(k)) startScene(Number(k) - 1, true);
  });

  // ---- buttons & scene map ----
  function toggleLens() {
    state.lens = !state.lens;
    $('btnLens').classList.toggle('on', state.lens);
    if (!state.lens) lens.style.display = 'none';
    say(state.lens ? 'Lens on — hover a picture to magnify it.' : 'Lens off.');
    SFX.click();
  }
  function togglePause() {
    if (!state.playing) return;
    state.paused = !state.paused;
    $('btnPause').textContent = state.paused ? '▶' : '⏸';
    say(state.paused ? 'Paused. The twin waits…' : 'Back to the hunt!');
  }
  function toggleSound() {
    $('btnSound').textContent = SFX.toggleMute() ? '🔇' : '🔊';
  }
  function buildMap() {
    const grid = $('mapgrid'); grid.innerHTML = '';
    SCENES.forEach((s, i) => {
      const b = document.createElement('button'); b.className = 'lvl';
      const cv = document.createElement('canvas'); cv.width = 640; cv.height = 480;
      s.draw(cv.getContext('2d'), false);
      const done = state.cleared[s.id];
      const meta = document.createElement('div'); meta.className = 'meta';
      meta.innerHTML = '<span class="badge' + (done ? ' done' : '') + '">' +
        (done ? '★'.repeat(done.stars) + ' cleared' : s.diffs.length + ' to find') + '</span>' +
        '<div class="nm">' + (i + 1) + '. ' + s.name + '</div>' +
        '<div class="sub">' + s.sub + ' · ' + Math.floor(s.time / 60) + ':' +
        String(s.time % 60).padStart(2, '0') + ' on the clock</div>';
      b.appendChild(cv); b.appendChild(meta);
      b.addEventListener('click', () => { SFX.click(); startScene(i, true); });
      grid.appendChild(b);
    });
  }
  $('btnHint').addEventListener('click', useHint);
  $('btnLens').addEventListener('click', toggleLens);
  $('btnPause').addEventListener('click', togglePause);
  $('btnSound').addEventListener('click', toggleSound);
  $('btnMap').addEventListener('click', () => { buildMap(); $('ovMap').classList.add('show'); });
  $('btnCloseMap').addEventListener('click', () => $('ovMap').classList.remove('show'));
  $('btnNext').addEventListener('click', () => startScene(state.scene + 1, true));
  $('btnReplay').addEventListener('click', () => startScene(state.scene, true));
  $('btnEndMap').addEventListener('click', () => {
    $('ovEnd').classList.remove('show'); buildMap(); $('ovMap').classList.add('show');
  });

  // deterministic hooks for the screenshot script + tests (real play paths)
  window.TWIN = {
    state, scenes: SCENES, startScene, guess, useHint,
    findNext(n) {
      const unfound = scene().diffs.filter(d => !state.found.has(d.id));
      for (let i = 0; i < Math.min(n, unfound.length); i++)
        guess(1, unfound[i].x, unfound[i].y);
    },
    showMap() { buildMap(); $('ovMap').classList.add('show'); },
    setTime(sec) { state.timeLeft = sec; syncHud(); },
  };

  startScene(0, false);
})();
