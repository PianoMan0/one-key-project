(() => {
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d', { alpha: false });

  const overlay = document.getElementById('overlay');
  const overlayHint = document.getElementById('overlayHint');
  const toast = document.getElementById('toast');

  if (overlay && !overlayHint) {
  }


  const pillScore = document.getElementById('pillScore');
  const pillBest = document.getElementById('pillBest');
  const btnRestart = document.getElementById('btnRestart');
  const btnMute = document.getElementById('btnMute');

  const personalBestEl = document.getElementById('personalBest');


  // One keyyyyy
  const KEY_CODE = 'Space';

  const playerImg = new Image();
  playerImg.src = 'assets/player.png';


  let dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  function resize() {
    dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const targetW = Math.floor(900 * dpr);
    const targetH = Math.floor(540 * dpr);
    if (canvas.width !== targetW) canvas.width = targetW;
    if (canvas.height !== targetH) canvas.height = targetH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);


  const state = {
    running: false,
    dead: false,
    started: false,

    best: Number(localStorage.getItem('onekey_best') || 0),
    score: 0,

    personalBestName: 'You',

    down: false,
    justPressed: false,

    x: 140,
    y: 0,
    vy: 0,
    onGround: true,

    t: 0,
    speed: 220, // might change this at some point

    groundY: 420,
    gravity: 2600,

    jumpLock: 0,

    spikes: [],

    particles: [],

    difficulty: 0
  };

  if (pillBest) pillBest.textContent = `Best: ${state.best}`;
  if (pillScore) pillScore.textContent = `Score: ${state.score}`;


  function toastMsg(text) {
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.remove('show'), 600);
  }

  let audioCtx = null;
  let muted = false;
  function ensureAudio() {
    if (muted) return;
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  function beep(freq = 260, dur = 0.05, type = 'square', gain = 0.02) {
    if (muted) return;
    ensureAudio();
    if (!audioCtx) return;
    const t0 = audioCtx.currentTime;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.01);
  }

  if (btnMute) {
    btnMute.addEventListener('click', () => {
      muted = !muted;
      btnMute.setAttribute('aria-pressed', String(!muted));
      btnMute.textContent = `Sound: ${muted ? 'Off' : 'On'}`;
      if (!muted) ensureAudio();
    });
  }


  function showOverlay(msg) {
    if (!overlay) return;
    overlay.classList.remove('hidden');
    if (overlayHint && msg) overlayHint.textContent = msg;
  }
  function hideOverlay() {
    if (!overlay) return;
    overlay.classList.add('hidden');
  }


  if (btnRestart) {
    btnRestart.addEventListener('click', () => start(true));
  }


  function reset() {
    state.running = true;
    state.dead = false;
    state.started = true;

    state.t = 0;
    state.score = 0;
    state.difficulty = 0;
    state.speed = 220;

    state.down = false;
    state.justPressed = false;

    state.vy = 0;
    state.y = state.groundY;
    state.onGround = true;

    state.jumpLock = 0;

    state.spikes = [];
    state.particles = [];

    if (pillScore) pillScore.textContent = `Score: ${Math.floor(state.score)}`;
    hideOverlay();

  }

  function start(fromButton) {
    reset();
    if (!fromButton) {
      toastMsg('Go');
      beep(280, 0.05, 'square', 0.02);
      setTimeout(() => beep(420, 0.04, 'square', 0.018), 70);
    }
  }

  function pressAction() {
    if (!state.started) {
      start(false);
      return;
    }

    if (state.dead) {
      start(true);
      return;
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.code !== KEY_CODE) return;
    if (!state.down) state.justPressed = true;
    state.down = true;
    e.preventDefault();

    pressAction();
  }, { passive: false });


  window.addEventListener('keyup', (e) => {
    if (e.code !== KEY_CODE) return;
    state.down = false;
    e.preventDefault();
  }, { passive: false });

  const inputEl = canvas?.parentElement || canvas;
  function setDownFromPointer(down) {
    if (state.dead && down) {
      start(true);
    }
    state.down = down;
    state.justPressed = down;
  }

  if (inputEl) {
    inputEl.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      try {
        inputEl.setPointerCapture(e.pointerId);
      } catch (_) {
      }
      setDownFromPointer(true);

      if (!state.started) start(false);
    }, { passive: false });

    inputEl.addEventListener('pointerup', (e) => {
      e.preventDefault();
      setDownFromPointer(false);
    }, { passive: false });

    inputEl.addEventListener('pointercancel', (e) => {
      e.preventDefault();
      setDownFromPointer(false);
    }, { passive: false });

    inputEl.addEventListener('pointerleave', (e) => {
      if (e.buttons) return;
      setDownFromPointer(false);
    }, { passive: false });
  }


  function addParticles(x, y) {
    const count = 10;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const sp = 90 + Math.random() * 140;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.25 + Math.random() * 0.25,
        t: 0
      });
    }
  }

  function spawnSpike() {
    const baseX = 900 + 40;
    const hMin = 16;
    const hMax = 100;

    const k = state.difficulty;
    const spikeH = hMin + (hMax - hMin) * Math.min(1, 0.25 + k * 0.75) + Math.random() * (10 + 20 * k);

    const shortChance = Math.max(0, 0.25 - k * 0.02);
    const finalH = Math.random() < shortChance ? Math.max(hMin, spikeH * 0.65) : spikeH;

    state.spikes.push({
      x: baseX,
      h: finalH,
      w: 26,
      passed: false
    });
  }

  let nextSpawnIn = 0;
  function resetSpawner() {
    nextSpawnIn = 0.8;
  }

  function die() {
    if (state.dead) return;
    state.dead = true;
    state.running = false;

    const currentScore = Math.floor(state.score);
    const prevBest = state.best;
    const nextBest = Math.max(prevBest, currentScore);

    state.best = nextBest;
    localStorage.setItem('onekey_best', String(state.best));

    if (pillBest) pillBest.textContent = `Best: ${state.best}`;

    if (personalBestEl) {
      personalBestEl.textContent = `Your high score: ${state.best}`;
    }


    addParticles(state.x, state.y);

    addParticles(state.x + 8, state.y - 10);


    overlayHint.textContent = `Score: ${Math.floor(state.score)}. Press Space to try again.`;
    showOverlay(null);


    beep(160, 0.08, 'sawtooth', 0.03);
    setTimeout(() => beep(95, 0.11, 'square', 0.02), 65);
  }

  function tryJump() {
    if (state.jumpLock > 0) return;
    if (!state.onGround) return;

    const holdBoost = state.down ? 760 : 610;
    state.vy = -holdBoost;

    state.onGround = false;
    state.jumpLock = 0.06;

    beep(360, 0.04, 'square', 0.018);
  }

  function update(dt) {
    state.t += dt;
    if (state.jumpLock > 0) state.jumpLock -= dt;

    state.difficulty = Math.min(10, state.score / 450);

    state.score += dt * (90 + state.difficulty * 18);
    if (pillScore) pillScore.textContent = `Score: ${Math.floor(state.score)}`;
    state.speed = 220 + Math.min(380, state.difficulty * 45);


    state.justPressed = false;


    const interval = Math.max(0.42, 0.95 - state.difficulty * 0.045);
    nextSpawnIn -= dt;
    if (nextSpawnIn <= 0) {
      spawnSpike();
      nextSpawnIn = interval;
    }

    if (state.down && state.onGround) {
      tryJump();
    }

    if (!state.onGround) {
      if (state.down && state.vy < 0) {
        state.vy -= 980 * dt * (0.7 + Math.min(0.7, state.difficulty * 0.06));
      }


      state.vy += state.gravity * dt;
      state.y += state.vy * dt;

      if (state.y >= state.groundY) {
        state.y = state.groundY;
        state.vy = 0;
        state.onGround = true;
      }
    }

    for (const sp of state.spikes) {
      sp.x -= state.speed * dt;

      const playerW = 18;
      const playerH = 22;
      const px = state.x;
      const pyTop = state.y - playerH;

      const rectLeft = sp.x - sp.w / 2;
      const rectRight = sp.x + sp.w / 2;
      const rectTop = state.groundY - sp.h;
      const rectBottom = state.groundY;

      const overlapX = px + playerW / 2 > rectLeft && px - playerW / 2 < rectRight;
      const overlapY = pyTop < rectBottom && state.y > rectTop;

      if (overlapX && overlapY) {
        die();
        break;
      }
    }

    state.spikes = state.spikes.filter(sp => sp.x > -120);

    for (const p of state.particles) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 1200 * dt;
    }
    state.particles = state.particles.filter(p => p.t < p.life);
  }

  function draw() {
    ctx.fillStyle = '#0b0b0f';
    ctx.fillRect(0, 0, 900, 540);

    ctx.fillStyle = '#12121a';
    ctx.fillRect(0, state.groundY + 6, 900, 20);

    ctx.strokeStyle = 'rgba(255,255,255,.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, state.groundY);
    ctx.lineTo(900, state.groundY);
    ctx.stroke();

    for (const sp of state.spikes) {
      const left = sp.x - sp.w / 2;
      const right = sp.x + sp.w / 2;
      const top = state.groundY - sp.h;

      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.75;
      ctx.fillRect(left, top, sp.w, sp.h);

      ctx.globalAlpha = 1;
      ctx.fillStyle = '#f2f4ff';
      ctx.fillRect(left, top, sp.w, 6);

      ctx.strokeStyle = 'rgba(255,255,255,.25)';
      ctx.lineWidth = 1;
      ctx.strokeRect(left, top, sp.w, sp.h);

      ctx.globalAlpha = 1;
    }

    const px = state.x;
    const py = state.y;

    const spriteSize = 32;
    if (playerImg && playerImg.complete && playerImg.naturalWidth > 0) {
      ctx.drawImage(playerImg, px - spriteSize / 2, py - spriteSize, spriteSize, spriteSize);
    } else {
      const r = 12;
      ctx.fillStyle = '#f2f4ff';
      ctx.beginPath();
      ctx.arc(px, py - 10, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0b0b0f';
      ctx.fillRect(px - 3, py - 16, 6, 3);

      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.fillRect(px - 14, py - 2, 28, 6);
    }


    for (const p of state.particles) {
      const a = 1 - p.t / p.life;
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      ctx.fillStyle = '#f2f4ff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;

    if (state.running && !state.dead) update(dt);

    draw();
    requestAnimationFrame(loop);
  }

  resize();
  if (pillBest) pillBest.textContent = `Best: ${state.best}`;
  if (pillScore) pillScore.textContent = `Score: 0`;

  state.y = state.groundY;
  hideOverlay();
  resetSpawner();

  // Init personal best UI from localStorage
  if (personalBestEl) personalBestEl.textContent = `Your high score: ${state.best}`;

  draw();
  requestAnimationFrame(loop);
})();

