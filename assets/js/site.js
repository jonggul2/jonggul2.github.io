// Theme toggle, hover video previews, email assembly, Selected/All filter.
(function () {
  var root = document.documentElement;
  if (location.protocol === 'file:') {
    var project = document.querySelector('.links a[href="instantgs/"]');
    if (project) project.setAttribute('href', 'instantgs/index.html');
  }

  var btn = document.querySelector('.theme');
  if (btn) {
    var sync = function () { btn.setAttribute('aria-pressed', root.dataset.theme === 'dark'); };
    sync();
    btn.addEventListener('click', function () {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';  // light by default
      try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
      sync();
    });
  }

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
    document.querySelectorAll('.thumb video').forEach(function (v) {
      var row = v.closest('.paper');
      row.addEventListener('mouseenter', function () { v.play().catch(function () {}); });
      row.addEventListener('mouseleave', function () { v.pause(); v.currentTime = 0; });
    });
  }

  // Email assembled at runtime (keeps the address out of naive scrapers).
  document.querySelectorAll('a.mail').forEach(function (a) {
    a.href = 'mailto:' + a.dataset.u + '@' + a.dataset.d;
    a.textContent = a.dataset.u + '@' + a.dataset.d;
  });

  // Selected / All filter (rendered only when there are more than six papers).
  var seg = document.querySelector('.seg');
  if (seg) {
    var apply = function (f) {
      seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.f === f); });
      document.querySelectorAll('#publications .paper').forEach(function (p) {
        p.hidden = f === 'selected' && p.dataset.selected !== '1';
      });
    };
    seg.addEventListener('click', function (e) { if (e.target.dataset.f) apply(e.target.dataset.f); });
    apply('selected');
  }
})();

// The 4 × 5 sheet contains source frames 30–46. Frame 47 is the static poster.
document.querySelectorAll('.training').forEach(function (player) {
  const canvas = player.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || !window.IntersectionObserver) return;

  const clock = player.querySelector('.training-time span');
  const fill = player.querySelector('.training-track div');
  const sheet = new Image();
  sheet.src = player.dataset.frames;
  const lead = 300, duration = 277, loop = lead + duration + 1500;
  let visible = false, request, start, previous, lastTime;

  function tick() {
    const now = performance.now();
    if (start === undefined) start = now;
    const elapsed = Math.min(duration, Math.max(0, (now - start) % loop - lead));
    const done = elapsed === duration;
    const frame = done ? 17 : Math.floor(elapsed * 60 / 1000);
    if (frame !== previous) {
      if (!done) {
        const {width, height} = canvas;
        ctx.drawImage(sheet, frame % 4 * width, Math.floor(frame / 4) * height,
                      width, height, 0, 0, width, height);
      }
      canvas.hidden = done;
      previous = frame;
    }
    if (elapsed !== lastTime) {
      clock.textContent = (elapsed / 1000).toFixed(2) + ' s';
      fill.style.width = elapsed / duration * 100 + '%';
      lastTime = elapsed;
    }
    request = requestAnimationFrame(tick);
  }

  function update() {
    cancelAnimationFrame(request);
    start = undefined;
    if (visible && !document.hidden) request = requestAnimationFrame(tick);
  }

  Promise.all([sheet.decode(), player.querySelector('img').decode()]).then(function () {
    document.addEventListener('visibilitychange', update);
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      update();
    }).observe(player);
  }, function () { /* Keep the static result if decoding fails. */ });
});
