// Linha de cor reutilizada no popup (compacta) e na página de histórico (completa).

import { formatColor, nearestName } from './color.js';
import { copyText, toast, formatDate, ICONS } from './ui.js';
import { updateItem, toggleFavorite, removeColor } from './storage.js';

/**
 * Cria o elemento de uma linha de cor.
 * compact: true → só copiar + favoritar (popup); false → formato, menu e meta
 * completa (histórico). onChange roda após qualquer mutação.
 * Dados dinâmicos (domínio pode vir de import externo) entram só via
 * textContent/style — nunca interpolados em innerHTML.
 */
export function buildColorRow(item, settings, onChange, { compact = false } = {}) {
  const row = document.createElement('div');
  row.className = 'color-row' + (item.favorite ? ' is-fav' : '');

  const format = item.format || settings.defaultFormat;
  const value = formatColor(item.hex, format);
  const name = settings.showNames ? nearestName(item.hex) : '';
  const meta = compact
    ? name
    : [name, item.domain, formatDate(item.capturedAt)].filter(Boolean).join(' · ');

  // Estrutura estática — sem dados do usuário.
  row.innerHTML = `
    <div class="swatch"></div>
    <div class="color-info">
      <div class="color-value"></div>
      <div class="color-meta"></div>
    </div>
    ${compact ? '' : `
    <select class="format-select" title="Formato de exibição">
      <option value="hex">HEX</option>
      <option value="rgb">RGB</option>
      <option value="hsl">HSL</option>
    </select>`}
    <button class="act act-copy">${ICONS.copy}</button>
    <button class="act fav act-fav">${ICONS.star}</button>
    ${compact ? '' : `
    <details class="menu">
      <summary class="act" title="Mais ações">${ICONS.dots}</summary>
      <div class="menu-items">
        <button class="act-cssvar">Copiar variável CSS</button>
        <button class="act-cssblock">Copiar bloco CSS</button>
        <button class="act-remove danger">Remover</button>
      </div>
    </details>`}`;

  const swatch = row.querySelector('.swatch');
  swatch.style.background = item.hex; // hex já validado por normalizeHex no storage
  swatch.title = item.hex;

  row.querySelector('.color-value').textContent = value;
  const metaEl = row.querySelector('.color-meta');
  if (meta) { metaEl.textContent = meta; metaEl.title = meta; }
  else metaEl.remove();

  const copyBtn = row.querySelector('.act-copy');
  copyBtn.title = `Copiar ${format.toUpperCase()}`;
  copyBtn.addEventListener('click', async () => {
    const ok = await copyText(value);
    toast(ok ? `Copiado: ${value}` : 'Não foi possível copiar.', ok ? 'ok' : 'err');
  });

  const favBtn = row.querySelector('.act-fav');
  favBtn.title = item.favorite ? 'Remover dos favoritos' : 'Favoritar';
  if (item.favorite) {
    favBtn.classList.add('on');
    favBtn.innerHTML = ICONS.starFilled;
  }
  favBtn.addEventListener('click', async () => {
    await toggleFavorite(item.id);
    onChange();
  });

  if (compact) return row;

  const select = row.querySelector('.format-select');
  select.value = format;
  select.addEventListener('change', async (e) => {
    await updateItem(item.id, { format: e.target.value });
    onChange();
  });

  row.querySelector('.act-cssvar').addEventListener('click', async () => {
    await copyText(formatColor(item.hex, 'cssvar'));
    toast('Variável CSS copiada.');
    row.querySelector('details.menu').removeAttribute('open');
  });
  row.querySelector('.act-cssblock').addEventListener('click', async () => {
    await copyText(formatColor(item.hex, 'cssblock'));
    toast('Bloco CSS copiado.');
    row.querySelector('details.menu').removeAttribute('open');
  });
  row.querySelector('.act-remove').addEventListener('click', async () => {
    await removeColor(item.id);
    onChange();
  });

  return row;
}
