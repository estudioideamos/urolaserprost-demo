(() => {
  const root = document.documentElement;
  if (!root.hasAttribute('data-palette-preview')) return;
  const validPalettes = ['original', 'petroleo', 'luminoso'];
  const preferenceKey = 'urolaser-palette';
  const preview = new URLSearchParams(location.search).get('paleta');
  let saved;
  try { saved = localStorage.getItem(preferenceKey); } catch {}
  const palette = validPalettes.includes(preview) ? preview : saved;
  if (validPalettes.includes(palette)) root.dataset.palette = palette;

  document.addEventListener('DOMContentLoaded', () => {
    const paletteSwitcher = document.querySelector('.palette-switcher');
    const paletteMeta = document.querySelector('meta[name="theme-color"]');
    const paletteTrigger = paletteSwitcher.querySelector('summary');
    const paletteInputs = [...paletteSwitcher.querySelectorAll('input')];
    const activePalette = root.dataset.palette || 'original';
    paletteInputs.forEach(input => { input.checked = input.value === activePalette; });
    const syncThemeColor = () => {
      paletteMeta.content = getComputedStyle(root).getPropertyValue('--navy').trim();
    };
    syncThemeColor();
    paletteSwitcher.addEventListener('change', (event) => {
      const palette = event.target.value;
      root.dataset.palette = palette;
      syncThemeColor();
      try { localStorage.setItem(preferenceKey, palette); } catch {}
      const preview = new URL(location.href);
      preview.searchParams.set('paleta', palette);
      try { history.replaceState(history.state, '', preview); } catch {}
    });
    paletteSwitcher.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !paletteSwitcher.open) return;
      paletteSwitcher.open = false;
      paletteTrigger.focus();
    });
    document.addEventListener('click', (event) => {
      if (paletteSwitcher.open && !paletteSwitcher.contains(event.target)) paletteSwitcher.open = false;
    });
    paletteSwitcher.hidden = false;
  }, { once: true });
})();
