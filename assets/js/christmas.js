(function () {
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ============================================================
   * Shared Web Audio context (unlocked on user gesture)
   * ============================================================ */
  var audioCtx = null;
  function getAudioCtx(createIfMissing) {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx && createIfMissing) {
      try {
        audioCtx = new Ctx();
      } catch (e) {
        return null;
      }
    }
    if (audioCtx && audioCtx.state === 'suspended' && createIfMissing) {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  /* ============================================================
   * 1. Top Fairy Lights -> Playable Music-Box Chime Strings
   * ============================================================ */
  var BULB_NOTES = [
    659.25, 659.25, 659.25, 659.25, 659.25, 659.25,
    659.25, 783.99, 523.25, 587.33, 659.25,
    698.46, 698.46, 698.46, 698.46, 698.46,
    659.25, 659.25, 783.99, 1046.5
  ];

  function playBellNote(freq) {
    var ctx = getAudioCtx(true);
    if (!ctx || ctx.state !== 'running') return;
    try {
      var now = ctx.currentTime;
      var osc = ctx.createOscillator();
      var overtone = ctx.createOscillator();
      var gain = ctx.createGain();
      var overGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);

      overGain.gain.setValueAtTime(0.001, now);
      overGain.gain.exponentialRampToValueAtTime(0.03, now + 0.01);
      overGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.35);

      osc.connect(gain);
      overtone.connect(overGain);
      gain.connect(ctx.destination);
      overGain.connect(ctx.destination);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 0.7);
      overtone.stop(now + 0.4);
    } catch (e) {}
  }

  var bulbs = document.querySelectorAll('.fairy-lights i');
  bulbs.forEach(function (bulb, idx) {
    var chimeTimer = null;
    var triggerBulb = function (allowCreate) {
      bulb.classList.remove('is-chimed');
      void bulb.offsetWidth;
      bulb.classList.add('is-chimed');
      if (chimeTimer) clearTimeout(chimeTimer);
      chimeTimer = setTimeout(function () { bulb.classList.remove('is-chimed'); }, 360);
      if (allowCreate) {
        playBellNote(BULB_NOTES[idx % BULB_NOTES.length]);
      } else if (audioCtx && audioCtx.state === 'running') {
        playBellNote(BULB_NOTES[idx % BULB_NOTES.length]);
      }
    };
    bulb.addEventListener('pointerenter', function () { triggerBulb(false); });
    bulb.addEventListener('click', function (e) {
      e.stopPropagation();
      triggerBulb(true);
    });
  });

  /* ============================================================
   * 4. Christmas Night-Sky Fireworks
   * ============================================================ */
  var fxCanvas = document.getElementById('xmas-fx');
  var fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;
  var W = window.innerWidth;
  var H = window.innerHeight;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeFx() {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (fxCanvas) {
      fxCanvas.width = Math.floor(W * dpr);
      fxCanvas.height = Math.floor(H * dpr);
    }
  }
  resizeFx();
  window.addEventListener('resize', resizeFx);

  var fireworks = [];
  var FX_COLORS = ['#ffe6a4', '#ef8896', '#9edfc3', '#d8b4fe', '#a5f3fc', '#ffffff'];

  function spawnFirework(x, y, count) {
    if (motion.matches) return;
    var n = count || 34;
    var baseColor = FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)];
    for (var i = 0; i < n; i++) {
      var angle = (Math.PI * 2 * i) / n + (Math.random() * 0.25 - 0.125);
      var speed = 1.6 + Math.random() * 4.4;
      fireworks.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        size: 1.5 + Math.random() * 2.2,
        alpha: 1,
        decay: 0.013 + Math.random() * 0.012,
        color: i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? baseColor : FX_COLORS[Math.floor(Math.random() * FX_COLORS.length)])
      });
    }
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('a, button, [role="button"], .fairy-lights, input')) return;
    spawnFirework(e.clientX, e.clientY, 36);
  });

  var greetingEl = document.querySelector('.season-greeting');
  if (greetingEl) {
    var fireGreeting = function (e) {
      e.stopPropagation();
      var rect = greetingEl.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.bottom + 24;
      spawnFirework(cx, cy, 42);
      setTimeout(function () { spawnFirework(cx - 110, cy + 20, 30); }, 160);
      setTimeout(function () { spawnFirework(cx + 110, cy + 20, 30); }, 320);
      playBellNote(783.99);
    };
    greetingEl.addEventListener('click', fireGreeting);
    greetingEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fireGreeting(e);
      }
    });
  }

  function animateFx() {
    requestAnimationFrame(animateFx);
    if (!fxCtx) return;
    if (fireworks.length === 0) {
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
      return;
    }

    fxCtx.save();
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxCtx.clearRect(0, 0, W, H);

    for (var i = fireworks.length - 1; i >= 0; i--) {
      var p = fireworks[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.vx *= 0.985;
      p.alpha -= p.decay;
      if (p.alpha <= 0) {
        fireworks.splice(i, 1);
        continue;
      }
      fxCtx.globalAlpha = p.alpha;
      fxCtx.fillStyle = p.color;
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      fxCtx.fill();
    }

    fxCtx.restore();
  }
  requestAnimationFrame(animateFx);

  /* ============================================================
   * 5. Avatar Holiday Dress-Up & Page Theme Switcher
   * ============================================================ */
  var THEME_KEY = 'lonivxy_xmas_theme_v1';
  var THEMES = ['santa', 'reindeer', 'crown'];
  var avatarEl = document.getElementById('avatar-dressup');
  var currentThemeIdx = 0;

  try {
    var savedTheme = localStorage.getItem(THEME_KEY);
    var idx = THEMES.indexOf(savedTheme);
    if (idx !== -1) currentThemeIdx = idx;
  } catch (e) {}

  function applyTheme(idx) {
    currentThemeIdx = ((idx % THEMES.length) + THEMES.length) % THEMES.length;
    document.documentElement.setAttribute('data-xmas-theme', THEMES[currentThemeIdx]);
    try {
      localStorage.setItem(THEME_KEY, THEMES[currentThemeIdx]);
    } catch (e) {}
  }
  applyTheme(currentThemeIdx);

  if (avatarEl) {
    var cycleAvatarTheme = function (e) {
      e.stopPropagation();
      applyTheme(currentThemeIdx + 1);
      var rect = avatarEl.getBoundingClientRect();
      spawnFirework(rect.left + rect.width / 2, rect.top + 10, 22);
      playBellNote(880);
    };
    avatarEl.addEventListener('click', cycleAvatarTheme);
    avatarEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        cycleAvatarTheme(e);
      }
    });
  }

  /* ============================================================
   * Background Snowfall
   * ============================================================ */
  var snow = document.createElement('div');
  snow.className = 'christmas-snow';
  snow.setAttribute('aria-hidden', 'true');
  for (var i = 0; i < 55; i++) {
    var flake = document.createElement('i');
    flake.style.setProperty('--x', (Math.random() * 100) + '%');
    flake.style.setProperty('--size', (2 + Math.random() * 4) + 'px');
    flake.style.setProperty('--alpha', (0.25 + Math.random() * 0.55).toFixed(2));
    flake.style.setProperty('--duration', (10 + Math.random() * 14) + 's');
    flake.style.setProperty('--delay', (-Math.random() * 24) + 's');
    snow.appendChild(flake);
  }
  document.body.appendChild(snow);
  function pauseSnow() {
    var paused = document.hidden || motion.matches;
    for (var j = 0; j < snow.children.length; j++) {
      snow.children[j].style.animationPlayState = paused ? 'paused' : 'running';
    }
  }
  document.addEventListener('visibilitychange', pauseSnow);
  motion.addEventListener('change', pauseSnow);
  pauseSnow();
})();
