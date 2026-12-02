/* J.K Serwis PC — wspólny skrypt: motyw, kopiowanie, wyszukiwarka */
(() => {
  const root = document.documentElement;

  /* ---- Przełącznik motywu (jasny / ciemny) ---- */
  const toggle = document.querySelector('.theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', () => {
      const current = root.dataset.theme ||
        (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
      const next = current === 'light' ? 'dark' : 'light';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) { /* tryb prywatny */ }
    });
  }

  /* ---- Kopiowanie do schowka ---- */
  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove();
      return ok;
    }
  };

  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('.copy');
    if (!btn) return;
    const code = btn.closest('.code')?.querySelector('code');
    if (!code) return;

    const ok = await copyText(code.textContent.trim());
    const label = btn.querySelector('span');
    const original = btn.dataset.label || (label ? label.textContent : '');
    btn.dataset.label = original;

    btn.classList.toggle('is-done', ok);
    if (label) label.textContent = ok ? 'Skopiowano' : 'Błąd';
    btn.setAttribute('aria-label', ok ? 'Skopiowano do schowka' : 'Nie udało się skopiować');

    clearTimeout(btn._t);
    btn._t = setTimeout(() => {
      btn.classList.remove('is-done');
      if (label) label.textContent = original;
      btn.setAttribute('aria-label', 'Kopiuj');
    }, 1800);
  });

  /* ---- Wyszukiwarka na liście programów ---- */
  const input = document.querySelector('[data-filter]');
  if (input) {
    const items = [...document.querySelectorAll('.grid .item')];
    const count = document.querySelector('[data-count]');
    const empty = document.querySelector('[data-empty]');

    // bez polskich znaków i wielkości liter ("ł" nie rozkłada się w NFD)
    const norm = (s) => s.toLowerCase().replace(/ł/g, 'l')
      .normalize('NFD').replace(/[̀-ͯ]/g, '');

    const index = items.map((el) => norm(
      (el.querySelector('.item-name')?.textContent || '') + ' ' +
      (el.querySelector('.item-desc')?.textContent || '')
    ));

    const run = () => {
      const q = norm(input.value.trim());
      let shown = 0;
      items.forEach((el, i) => {
        const match = !q || index[i].includes(q);
        el.hidden = !match;
        if (match) shown++;
      });
      if (count) count.textContent = q
        ? `Znaleziono: ${shown} z ${items.length}`
        : `Programów: ${items.length}`;
      if (empty) empty.classList.toggle('is-visible', shown === 0);
    };

    input.addEventListener('input', run);

    document.addEventListener('keydown', (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        input.focus();
      } else if (e.key === 'Escape' && document.activeElement === input) {
        input.value = '';
        run();
        input.blur();
      }
    });

    run();
  }
})();
