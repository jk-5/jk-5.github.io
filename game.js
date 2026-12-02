/* J.K Serwis PC — wspólny kod gier: dźwięk, okna dialogowe, gest przesunięcia palca */

/* ---- Dźwięk ----
   Kontekst audio powstaje dopiero przy pierwszym dźwięku (po geście użytkownika),
   dzięki czemu przeglądarka nie wyświetla ostrzeżeń. Klawisz M wycisza. */
const GameAudio = (() => {
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem('games-muted') === '1'; } catch (e) { /* tryb prywatny */ }

  const refresh = () => {
    document.querySelectorAll('[data-mute]').forEach((b) => {
      b.textContent = muted ? 'Dźwięk: wył. (M)' : 'Dźwięk: wł. (M)';
      b.setAttribute('aria-pressed', String(muted));
    });
  };

  const context = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };

  function tone(freq, type = 'sine', dur = 0.1, vol = 0.08, endFreq = null) {
    if (muted) return;
    const c = context();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  function toggle() {
    muted = !muted;
    try { localStorage.setItem('games-muted', muted ? '1' : '0'); } catch (e) { /* ignoruj */ }
    refresh();
  }

  document.addEventListener('DOMContentLoaded', () => {
    refresh();
    document.querySelectorAll('[data-mute]').forEach((b) => b.addEventListener('click', () => {
      toggle();
      b.blur(); // żeby spacja nie przełączała dźwięku
    }));
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey) toggle();
  });

  return { tone };
})();

/* ---- Okno dialogowe ---- */
const GameUI = (() => {
  const el = () => document.getElementById('overlay');

  function show({ title, html = '', buttons = [] }) {
    const ov = el();
    ov.innerHTML = '<div class="dialog" tabindex="-1"><h1></h1><div class="body"></div><div class="actions"></div></div>';
    ov.querySelector('h1').textContent = title;
    ov.querySelector('.body').innerHTML = html;
    const actions = ov.querySelector('.actions');
    buttons.forEach((b) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn' + (b.ghost ? ' btn--ghost' : '');
      btn.textContent = b.label;
      btn.addEventListener('click', () => { hide(); b.action(); });
      actions.appendChild(btn);
    });
    ov.classList.add('is-open');
    const first = actions.querySelector('button');
    (first || ov.querySelector('.dialog')).focus({ preventScroll: true });
  }

  function hide() {
    el().classList.remove('is-open');
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }

  const isOpen = () => el().classList.contains('is-open');

  return { show, hide, isOpen };
})();

/* ---- Gest przesunięcia palca (sterowanie na telefonie) ---- */
const GameInput = {
  onSwipe(handler, min = 26) {
    let sx = 0, sy = 0, active = false;
    window.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      sx = t.clientX; sy = t.clientY; active = true;
    }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (!active) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < min) return;
      handler(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      sx = t.clientX; sy = t.clientY; // kolejny zakręt bez odrywania palca
    }, { passive: true });
    window.addEventListener('touchend', () => { active = false; }, { passive: true });
  },
};
