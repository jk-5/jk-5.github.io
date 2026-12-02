/* J.K Serwis PC — miękka animacja pod kursorem.
   Rysuje tylko wtedy, gdy się ruszasz (nie obciąża procesora w spoczynku)
   i wyłącza się przy ustawieniu "ogranicz animacje". */
(() => {
  const canvas = document.getElementById('fluid-canvas');
  if (!canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const ctx = canvas.getContext('2d');
  const MAX_POINTS = 180;
  const sprites = new Map();
  let w = 0, h = 0, raf = 0, clock = 0, last = null;
  const points = [];

  // gotowy "plaster" światła dla danego odcienia (szybsze niż gradient na każdą klatkę)
  const sprite = (hue) => {
    const key = Math.round(hue / 6) * 6;
    let s = sprites.get(key);
    if (!s) {
      s = document.createElement('canvas');
      s.width = s.height = 128;
      const c = s.getContext('2d');
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, `hsla(${key}, 95%, 62%, 1)`);
      g.addColorStop(0.5, `hsla(${key}, 95%, 60%, .45)`);
      g.addColorStop(1, `hsla(${key}, 95%, 58%, 0)`);
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
      sprites.set(key, s);
    }
    return s;
  };

  const resize = () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  };
  window.addEventListener('resize', resize);
  resize();

  const emit = (x, y) => {
    clock += 1.2;
    for (let i = 0; i < 3; i++) {
      if (points.length >= MAX_POINTS) points.shift();
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 1.6 + 0.5;
      const accent = Math.random() < 0.22; // co jakiś czas ciepły, bursztynowy akcent z logo
      points.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        size: Math.random() * 30 + 22,
        hue: accent ? 32 : 205 + 60 * (0.5 + 0.5 * Math.sin(clock * 0.05)),
      });
    }
    if (!raf) raf = requestAnimationFrame(frame);
  };

  const frame = () => {
    ctx.clearRect(0, 0, w, h);
    for (let i = points.length - 1; i >= 0; i--) {
      const p = points[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.97;
      p.vy *= 0.97;
      p.life -= 0.007;
      p.size += 0.35;
      if (p.life <= 0) { points.splice(i, 1); continue; }
      ctx.globalAlpha = p.life * 0.36;
      ctx.drawImage(sprite(p.hue), p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
    }
    ctx.globalAlpha = 1;
    raf = points.length ? requestAnimationFrame(frame) : 0;
  };

  window.addEventListener('pointermove', (e) => {
    if (last && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 8) return;
    last = { x: e.clientX, y: e.clientY };
    emit(e.clientX, e.clientY);
  }, { passive: true });
})();
