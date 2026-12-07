(function () {
  var countdown = document.getElementById('christmas-countdown');
  function updateChristmas() {
    if (!countdown) return;
    var now = new Date();
    if (now.getMonth() === 11 && now.getDate() === 25) {
      countdown.textContent = 'It\u2019s my favourite day. Merry Christmas!';
      return;
    }
    var target = new Date(now.getFullYear(), 11, 25);
    if (now > target) target.setFullYear(target.getFullYear() + 1);
    var days = Math.ceil((target - now) / 86400000);
    countdown.textContent = days + (days === 1 ? ' sleep' : ' sleeps') + ' until Christmas';
  }
  updateChristmas();
  setInterval(updateChristmas, 60000);

  /* ---- Interactive Christmas Tree ---- */
  var STORAGE_KEY = 'lonivxy_xmas_tree_v1';
  var MAX_ORNAMENTS = 24;
  var LIGHT_MODES = [
    { id: 'warm', label: 'Warm' },
    { id: 'twinkle', label: 'Twinkle' },
    { id: 'aurora', label: 'Aurora' }
  ];
  var ORNAMENT_PALETTE = ['#ef8896', '#ffe6a4', '#9edfc3', '#ffc5e3', '#a5f3fc', '#d8b4fe'];
  var ORNAMENT_TYPES = ['bauble', 'bauble', 'star', 'candy'];
  var SVG_NS = 'http://www.w3.org/2000/svg';

  var svg = document.getElementById('christmas-tree-svg');
  var foliage = document.getElementById('tree-foliage');
  var ornamentsLayer = document.getElementById('user-ornaments');
  var sparklesLayer = document.getElementById('tree-sparkles');
  var treeBody = document.getElementById('tree-body');
  var treeStar = document.getElementById('tree-star');
  var giftLeft = document.getElementById('gift-left');
  var giftRight = document.getElementById('gift-right');
  var actions = document.getElementById('christmas-actions');
  var btnDecorate = document.getElementById('btn-decorate');
  var btnLights = document.getElementById('btn-lights');
  var btnFlurry = document.getElementById('btn-flurry');
  var btnClear = document.getElementById('btn-clear');
  var statusEl = document.getElementById('tree-status');

  if (!svg || !ornamentsLayer || !actions) return;

  var state = { modeIndex: 0, ornaments: [] };
  try {
    var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (typeof saved.modeIndex === 'number') {
        state.modeIndex = ((saved.modeIndex % LIGHT_MODES.length) + LIGHT_MODES.length) % LIGHT_MODES.length;
      }
      if (Array.isArray(saved.ornaments)) {
        state.ornaments = saved.ornaments.slice(0, MAX_ORNAMENTS).filter(function (o) {
          return o && typeof o.x === 'number' && typeof o.y === 'number';
        });
      }
    }
  } catch (e) {}

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) el.setAttribute(k, attrs[k]);
    }
    return el;
  }

  function isInsideTree(x, y) {
    if (y < 42 || y > 196) return false;
    var halfWidth = 0;
    if (y <= 92) {
      halfWidth = ((y - 28) / 64) * 38;
    } else if (y <= 149) {
      halfWidth = 18 + ((y - 92) / 57) * 42;
    } else {
      halfWidth = 28 + ((y - 149) / 52) * 44;
    }
    return Math.abs(x - 120) <= halfWidth;
  }

  function randomTreePoint() {
    for (var attempt = 0; attempt < 30; attempt++) {
      var y = 52 + Math.random() * 140;
      var x = 60 + Math.random() * 120;
      if (isInsideTree(x, y)) return { x: Math.round(x), y: Math.round(y) };
    }
    return { x: 120, y: 125 };
  }

  function spawnSparkles(cx, cy, colors, count) {
    if (!sparklesLayer) return;
    var palette = colors || ['#ffe6a4', '#ef8896', '#9edfc3'];
    var total = count || 8;
    for (var i = 0; i < total; i++) {
      var angle = (Math.PI * 2 * i) / total + (Math.random() * 0.4 - 0.2);
      var dist = 16 + Math.random() * 20;
      var dot = svgEl('circle', {
        cx: cx,
        cy: cy,
        r: (2 + Math.random() * 2).toFixed(1),
        fill: palette[i % palette.length],
        'class': 'tree-sparkle'
      });
      dot.style.setProperty('--dx', (Math.cos(angle) * dist).toFixed(1) + 'px');
      dot.style.setProperty('--dy', (Math.sin(angle) * dist).toFixed(1) + 'px');
      sparklesLayer.appendChild(dot);
      setTimeout(function (node) {
        if (node.parentNode) node.parentNode.removeChild(node);
      }, 780, dot);
    }
  }

  function renderOrnament(item) {
    var g = svgEl('g', { 'class': 'user-ornament' });
    if (item.type === 'star') {
      var pts = [];
      for (var i = 0; i < 10; i++) {
        var r = i % 2 === 0 ? 5.6 : 2.5;
        var a = -Math.PI / 2 + (i * Math.PI) / 5;
        pts.push((item.x + Math.cos(a) * r).toFixed(1) + ',' + (item.y + Math.sin(a) * r).toFixed(1));
      }
      g.appendChild(svgEl('polygon', { points: pts.join(' '), fill: item.color }));
    } else if (item.type === 'candy') {
      g.appendChild(svgEl('circle', { cx: item.x, cy: item.y, r: 4.8, fill: item.color }));
      g.appendChild(svgEl('circle', { cx: item.x - 1.3, cy: item.y - 1.4, r: 1.5, fill: '#ffffff', opacity: '0.65' }));
    } else {
      g.appendChild(svgEl('line', { x1: item.x, y1: item.y - 7, x2: item.x, y2: item.y - 4, stroke: '#ffe6a4', 'stroke-width': '1.2' }));
      g.appendChild(svgEl('circle', { cx: item.x, cy: item.y, r: 5.2, fill: item.color }));
      g.appendChild(svgEl('circle', { cx: item.x - 1.5, cy: item.y - 1.6, r: 1.4, fill: '#ffffff', opacity: '0.55' }));
    }
    ornamentsLayer.appendChild(g);
  }

  function syncUI(customNote) {
    var mode = LIGHT_MODES[state.modeIndex];
    document.documentElement.setAttribute('data-light-mode', mode.id);
    if (btnLights) {
      btnLights.textContent = '✨ Lights: ' + mode.label;
      btnLights.setAttribute('aria-pressed', state.modeIndex !== 0 ? 'true' : 'false');
    }
    var count = state.ornaments.length;
    if (btnClear) btnClear.hidden = count === 0;
    if (statusEl) {
      if (customNote) {
        statusEl.textContent = customNote;
      } else if (count === 0) {
        statusEl.textContent = mode.label + ' lights · Tap the tree to hang an ornament ✦';
      } else {
        statusEl.textContent = mode.label + ' lights · ' + count + (count === 1 ? ' ornament' : ' ornaments') + ' on the tree ✨';
      }
    }
  }

  function addOrnament(x, y) {
    if (state.ornaments.length >= MAX_ORNAMENTS) {
      state.ornaments.shift();
      if (ornamentsLayer.firstChild) ornamentsLayer.removeChild(ornamentsLayer.firstChild);
    }
    var item = {
      x: Math.round(x),
      y: Math.round(y),
      color: ORNAMENT_PALETTE[Math.floor(Math.random() * ORNAMENT_PALETTE.length)],
      type: ORNAMENT_TYPES[Math.floor(Math.random() * ORNAMENT_TYPES.length)]
    };
    state.ornaments.push(item);
    renderOrnament(item);
    spawnSparkles(item.x, item.y, [item.color, '#ffe6a4', '#ffffff'], 6);
    saveState();
    syncUI();
  }

  function cycleLights() {
    state.modeIndex = (state.modeIndex + 1) % LIGHT_MODES.length;
    spawnSparkles(120, 27, ['#ffe6a4', '#9edfc3', '#fbcfe8'], 10);
    saveState();
    syncUI();
  }

  function bounceGift(el, x, y, colors) {
    if (!el) return;
    el.classList.remove('is-bouncing');
    void el.getBoundingClientRect();
    el.classList.add('is-bouncing');
    spawnSparkles(x, y, colors, 10);
    syncUI('Sparkles unwrapped! Tap the tree to keep decorating 🎁');
  }

  function bindActivate(el, handler) {
    if (!el) return;
    el.addEventListener('click', handler);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handler(e);
      }
    });
  }

  if (foliage) {
    foliage.addEventListener('click', function (e) {
      var rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var svgX = ((e.clientX - rect.left) / rect.width) * 240;
      var svgY = ((e.clientY - rect.top) / rect.height) * 240;
      if (isInsideTree(svgX, svgY)) {
        addOrnament(svgX, svgY);
      } else {
        var pt = randomTreePoint();
        addOrnament(pt.x, pt.y);
      }
    });
  }

  bindActivate(treeStar, cycleLights);
  bindActivate(giftLeft, function () { bounceGift(giftLeft, 53, 192, ['#bd4054', '#ffe2a6', '#ffc5e3']); });
  bindActivate(giftRight, function () { bounceGift(giftRight, 187, 185, ['#e4c183', '#9edfc3', '#ffffff']); });

  actions.hidden = false;
  if (btnDecorate) {
    btnDecorate.addEventListener('click', function () {
      var pt = randomTreePoint();
      addOrnament(pt.x, pt.y);
    });
  }
  if (btnLights) btnLights.addEventListener('click', cycleLights);
  if (btnClear) {
    btnClear.addEventListener('click', function () {
      state.ornaments = [];
      ornamentsLayer.textContent = '';
      saveState();
      syncUI('Tree cleared — ready for fresh ornaments 🌲');
    });
  }

  state.ornaments.forEach(renderOrnament);
  syncUI();

  /* ---- Snowfall + Snow Flurry Burst ---- */
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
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

  var flurryTimer = null;
  if (btnFlurry) {
    btnFlurry.addEventListener('click', function () {
      if (treeBody) {
        treeBody.classList.remove('is-shaking');
        void treeBody.getBoundingClientRect();
        treeBody.classList.add('is-shaking');
      }
      spawnSparkles(120, 110, ['#e3fff5', '#ffffff', '#9edfc3'], 12);
      if (!motion.matches) {
        for (var k = 0; k < 28; k++) {
          var burst = document.createElement('i');
          burst.className = 'flurry-flake';
          burst.style.setProperty('--x', (Math.random() * 100) + '%');
          burst.style.setProperty('--size', (3 + Math.random() * 5) + 'px');
          burst.style.setProperty('--alpha', (0.5 + Math.random() * 0.45).toFixed(2));
          burst.style.setProperty('--duration', (2.6 + Math.random() * 2.4) + 's');
          burst.style.setProperty('--delay', (Math.random() * 0.6) + 's');
          snow.appendChild(burst);
          setTimeout(function (node) {
            if (node.parentNode) node.parentNode.removeChild(node);
          }, 5200, burst);
        }
      }
      if (flurryTimer) clearTimeout(flurryTimer);
      syncUI('Snow flurry! A fresh breeze of winter snow ❄️');
      flurryTimer = setTimeout(function () {
        syncUI();
      }, 3200);
    });
  }
})();
