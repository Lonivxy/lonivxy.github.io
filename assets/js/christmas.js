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
  // Jingle Bells chorus + festive sparkle notes across the 20 bulbs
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
    var triggerBulb = function (allowCreate) {
      bulb.classList.remove('is-chimed');
      void bulb.offsetWidth;
      bulb.classList.add('is-chimed');
      setTimeout(function () { bulb.classList.remove('is-chimed'); }, 360);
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
   * 2. Mini Christmas Music Box (User-Uploaded Track + Beat Sync)
   * ============================================================ */
  var musicPill = document.getElementById('xmas-music-pill');
  var musicToggle = document.getElementById('xmas-music-toggle');
  var musicStatus = document.getElementById('xmas-music-status');
  var audioEl = document.getElementById('xmas-audio');
  var analyser = null;
  var freqData = null;
  var mediaSourceConnected = false;

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00';
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function setupAnalyser() {
    if (mediaSourceConnected || !audioEl) return;
    if (window.location.protocol === 'file:') return;
    var ctx = getAudioCtx(true);
    if (!ctx) return;
    try {
      var src = ctx.createMediaElementSource(audioEl);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      freqData = new Uint8Array(analyser.frequencyBinCount);
      src.connect(analyser);
      analyser.connect(ctx.destination);
      mediaSourceConnected = true;
    } catch (e) {
      analyser = null;
    }
  }

  function updateMusicUI() {
    if (!musicPill || !musicToggle || !audioEl) return;
    var playing = !audioEl.paused;
    musicPill.classList.toggle('is-playing', playing);
    musicToggle.setAttribute('aria-pressed', playing ? 'true' : 'false');
    musicToggle.setAttribute('aria-label', playing ? 'Pause Christmas music' : 'Play Christmas music');
    if (musicStatus) {
      if (playing) {
        var dur = isFinite(audioEl.duration) ? ' / ' + formatTime(audioEl.duration) : '';
        musicStatus.textContent = formatTime(audioEl.currentTime) + dur;
      } else {
        musicStatus.textContent = audioEl.currentTime > 0 ? 'Paused · ' + formatTime(audioEl.currentTime) : 'Tap to play ✦';
      }
    }
  }

  if (musicToggle && audioEl) {
    musicToggle.addEventListener('click', function (e) {
      e.stopPropagation();
      if (audioEl.paused) {
        setupAnalyser();
        var p = audioEl.play();
        if (p && p.catch) {
          p.catch(function () {
            if (musicStatus) musicStatus.textContent = 'Tap again to allow audio';
          });
        }
      } else {
        audioEl.pause();
      }
      updateMusicUI();
    });
    audioEl.addEventListener('play', updateMusicUI);
    audioEl.addEventListener('pause', updateMusicUI);
    audioEl.addEventListener('timeupdate', updateMusicUI);
    audioEl.addEventListener('loadedmetadata', updateMusicUI);
  }

  /* ============================================================
   * 3 & 4. Interactive Canvas: Snow Globe, Frost Mist & Fireworks
   * ============================================================ */
  var fxCanvas = document.getElementById('xmas-fx');
  var fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;
  var frostCanvas = document.createElement('canvas');
  var frostCtx = frostCanvas.getContext('2d');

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
    frostCanvas.width = W;
    frostCanvas.height = H;
  }
  resizeFx();
  window.addEventListener('resize', resizeFx);

  var frostAlpha = 0;
  var windX = 0;
  var targetWindX = 0;
  var lastPointerX = W / 2;
  var fireworks = [];
  var globeFlakes = [];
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

  function triggerFrostMist() {
    if (!frostCtx || motion.matches) return;
    frostAlpha = 0.72;
    frostCtx.clearRect(0, 0, W, H);
    var grad = frostCtx.createRadialGradient(
      W / 2, H / 2, Math.min(W, H) * 0.28,
      W / 2, H / 2, Math.max(W, H) * 0.72
    );
    grad.addColorStop(0, 'rgba(220, 246, 255, 0)');
    grad.addColorStop(0.65, 'rgba(210, 240, 255, 0.22)');
    grad.addColorStop(1, 'rgba(235, 250, 255, 0.55)');
    frostCtx.fillStyle = grad;
    frostCtx.fillRect(0, 0, W, H);

    // Delicate frost crystals along edges
    frostCtx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    for (var i = 0; i < 90; i++) {
      var fx = Math.random() * W;
      var fy = Math.random() * H;
      var distFromCenter = Math.hypot((fx - W / 2) / (W / 2), (fy - H / 2) / (H / 2));
      if (distFromCenter < 0.55) continue;
      frostCtx.beginPath();
      frostCtx.arc(fx, fy, 1 + Math.random() * 2.5, 0, Math.PI * 2);
      frostCtx.fill();
    }
  }

  function wipeFrost(x, y) {
    if (!frostCtx || frostAlpha <= 0.02) return;
    frostCtx.save();
    frostCtx.globalCompositeOperation = 'destination-out';
    var r = frostCtx.createRadialGradient(x, y, 8, x, y, 68);
    r.addColorStop(0, 'rgba(0,0,0,1)');
    r.addColorStop(1, 'rgba(0,0,0,0)');
    frostCtx.fillStyle = r;
    frostCtx.beginPath();
    frostCtx.arc(x, y, 68, 0, Math.PI * 2);
    frostCtx.fill();
    frostCtx.restore();
  }

  function spawnGlobeSwirl() {
    if (motion.matches) return;
    for (var i = 0; i < 65; i++) {
      globeFlakes.push({
        x: Math.random() * W,
        y: -10 - Math.random() * (H * 0.35),
        vx: (Math.random() - 0.5) * 2.4,
        vy: 1.8 + Math.random() * 2.8,
        r: 1.8 + Math.random() * 3.2,
        alpha: 0.65 + Math.random() * 0.35,
        wobble: Math.random() * Math.PI * 2
      });
    }
  }

  document.addEventListener('pointermove', function (e) {
    var dx = e.clientX - lastPointerX;
    lastPointerX = e.clientX;
    targetWindX = Math.max(-2.2, Math.min(2.2, dx * 0.08));
    wipeFrost(e.clientX, e.clientY);
  }, { passive: true });

  // Snow Globe click
  var globeBtn = document.getElementById('xmas-globe');
  if (globeBtn) {
    globeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      globeBtn.classList.remove('is-shaking');
      void globeBtn.offsetWidth;
      globeBtn.classList.add('is-shaking');
      setTimeout(function () { globeBtn.classList.remove('is-shaking'); }, 600);
      spawnGlobeSwirl();
      triggerFrostMist();
      playBellNote(1046.5);
    });
  }

  // Click empty backdrop -> launch firework
  document.addEventListener('click', function (e) {
    if (e.target.closest('a, button, [role="button"], .fairy-lights, .xmas-dock, input')) return;
    spawnFirework(e.clientX, e.clientY, 36);
  });

  // Season greeting click -> 3-volley celebration fireworks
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

  var beatTick = 0;
  function animateFx() {
    requestAnimationFrame(animateFx);
    if (!fxCtx) return;

    // Beat sync with music box
    if (audioEl && !audioEl.paused && bulbs.length) {
      var energy = 0;
      if (analyser && freqData) {
        analyser.getByteFrequencyData(freqData);
        for (var b = 0; b < 8; b++) energy += freqData[b];
        energy /= (8 * 255);
      } else {
        beatTick += 0.09;
        energy = (Math.sin(beatTick * 2) + 1) * 0.35;
      }
      var active = energy > 0.42;
      for (var bi = 0; bi < bulbs.length; bi++) {
        bulbs[bi].classList.toggle('is-beat', active && (bi + Math.floor(performance.now() / 220)) % 3 === 0);
      }
    } else if (bulbs.length) {
      for (var bj = 0; bj < bulbs.length; bj++) {
        bulbs[bj].classList.remove('is-beat');
      }
    }

    var hasFx = fireworks.length > 0 || globeFlakes.length > 0 || frostAlpha > 0.01;
    if (!hasFx) {
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
      return;
    }

    fxCtx.save();
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fxCtx.clearRect(0, 0, W, H);

    // Draw frost mist edge vignette
    if (frostAlpha > 0.01) {
      fxCtx.globalAlpha = frostAlpha;
      fxCtx.drawImage(frostCanvas, 0, 0, W, H);
      frostAlpha = Math.max(0, frostAlpha - 0.0018);
    }

    // Wind-driven snow globe flakes
    windX += (targetWindX - windX) * 0.08;
    targetWindX *= 0.94;
    for (var s = globeFlakes.length - 1; s >= 0; s--) {
      var fl = globeFlakes[s];
      fl.wobble += 0.05;
      fl.x += fl.vx + windX + Math.sin(fl.wobble) * 0.55;
      fl.y += fl.vy;
      if (fl.y > H + 12) {
        globeFlakes.splice(s, 1);
        continue;
      }
      fxCtx.globalAlpha = fl.alpha;
      fxCtx.fillStyle = '#ffffff';
      fxCtx.beginPath();
      fxCtx.arc(fl.x, fl.y, fl.r, 0, Math.PI * 2);
      fxCtx.fill();
    }

    // Fireworks particles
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
