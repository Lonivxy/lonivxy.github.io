(function () {
  var countdown = document.getElementById('christmas-countdown');
  function updateChristmas() {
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
  var button = document.getElementById('open-gift');
  var message = document.getElementById('gift-message');
  var wishes = [
    'A pocketful of starlight, just for you. ✨',
    'One cozy evening, hot chocolate included. ☕',
    'May your favourite people feel a little closer tonight. ♡',
    'A fresh start, wrapped in a little courage. 🎀',
    'You make this little corner of the internet warmer. 🎄'
  ];
  var next = 0;
  button.hidden = false;
  button.addEventListener('click', function () {
    message.textContent = wishes[next];
    next = (next + 1) % wishes.length;
    button.textContent = '🎁 Unwrap another wish';
  });
})();

(function () {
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
})();
