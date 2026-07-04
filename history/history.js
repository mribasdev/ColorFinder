import { formatRgb, formatHsl, nearestName } from '../lib/color.js';
import { getHistory, getSettings, toggleFavorite, removeColor, clearHistory } from '../lib/storage.js';
import { copyText, toast, ICONS, installMenuAutoClose } from '../lib/ui.js';
import { buildColorRow } from '../lib/row.js';

const $ = (sel) => document.querySelector(sel);
installMenuAutoClose();

let view = 'list';

$('#open-options').addEventListener('click', () => chrome.runtime.openOptionsPage());

$('#clear-all').addEventListener('click', async () => {
  const history = await getHistory();
  if (history.length === 0) { toast('O histórico já está vazio.'); return; }
  const hasFavs = history.some((it) => it.favorite);
  let keepFavorites = false;
  if (hasFavs) {
    keepFavorites = confirm(
      'Você tem cores favoritas.\n\nOK = manter favoritos e apagar o resto\nCancelar = escolher de novo'
    );
    if (!keepFavorites) {
      const wipeAll = confirm('Apagar TODO o histórico, incluindo favoritos? Esta ação não pode ser desfeita.');
      if (!wipeAll) return;
    }
  } else if (!confirm('Apagar todo o histórico? Esta ação não pode ser desfeita.')) {
    return;
  }
  await clearHistory({ keepFavorites });
  toast('Histórico limpo.');
  render();
});

$('#search').addEventListener('input', render);
$('#domain-filter').addEventListener('change', render);
$('#fav-filter').addEventListener('change', render);
$('#view-list').addEventListener('click', () => setView('list'));
$('#view-grid').addEventListener('click', () => setView('grid'));

function setView(v) {
  view = v;
  $('#view-list').classList.toggle('active', v === 'list');
  $('#view-grid').classList.toggle('active', v === 'grid');
  render();
}

function matches(item, query, showNames) {
  if (!query) return true;
  const q = query.toLowerCase();
  return (
    item.hex.includes(q) ||
    formatRgb(item.hex).toLowerCase().includes(q) ||
    formatHsl(item.hex).toLowerCase().includes(q) ||
    (showNames && nearestName(item.hex).toLowerCase().includes(q)) ||
    (item.domain || '').toLowerCase().includes(q)
  );
}

async function render() {
  const [settings, history] = await Promise.all([getSettings(), getHistory()]);

  // Popula o filtro de domínios preservando a seleção atual.
  const domainSel = $('#domain-filter');
  const selected = domainSel.value;
  const domains = [...new Set(history.map((it) => it.domain).filter(Boolean))].sort();
  domainSel.replaceChildren(new Option('Todos os sites', ''));
  for (const d of domains) domainSel.appendChild(new Option(d, d));
  if (domains.includes(selected)) domainSel.value = selected;

  const query = $('#search').value.trim();
  const onlyFavs = $('#fav-filter').checked;
  const domain = domainSel.value;

  const filtered = history.filter(
    (it) =>
      (!onlyFavs || it.favorite) &&
      (!domain || it.domain === domain) &&
      matches(it, query, settings.showNames)
  );

  $('#count').textContent = history.length
    ? `${filtered.length} de ${history.length} cor(es)` +
      (history.filter((i) => i.favorite).length ? ` · ${history.filter((i) => i.favorite).length} favorita(s)` : '')
    : '';

  const listEl = $('#list');
  const gridEl = $('#grid');
  listEl.replaceChildren();
  gridEl.replaceChildren();
  listEl.classList.toggle('hidden', view !== 'list');
  gridEl.classList.toggle('hidden', view !== 'grid');

  const emptyEl = $('#empty');
  if (filtered.length === 0) {
    emptyEl.classList.remove('hidden');
    $('#empty-msg').textContent = history.length
      ? 'Nenhuma cor corresponde aos filtros atuais.'
      : 'Capture sua primeira cor pelo popup da extensão ou com o atalho de teclado.';
    return;
  }
  emptyEl.classList.add('hidden');

  if (view === 'list') {
    for (const item of filtered) listEl.appendChild(buildColorRow(item, settings, render));
  } else {
    for (const item of filtered) gridEl.appendChild(buildTile(item, settings));
  }
}

function buildTile(item, settings) {
  const tile = document.createElement('div');
  tile.className = 'tile' + (item.favorite ? ' is-fav' : '');
  tile.innerHTML = `
    <div class="tile-swatch"></div>
    <div class="tile-body">
      <div class="tile-hex mono"></div>
      <div class="tile-name"></div>
      <div class="tile-actions">
        <button class="act act-copy" title="Copiar HEX">${ICONS.copy}</button>
        <button class="act fav act-fav">${ICONS.star}</button>
        <button class="act remove act-remove" title="Remover">${ICONS.trash}</button>
      </div>
    </div>`;

  const swatch = tile.querySelector('.tile-swatch');
  swatch.style.background = item.hex;
  if (item.favorite) {
    const mark = document.createElement('span');
    mark.className = 'tile-fav-mark';
    mark.innerHTML = ICONS.starFilled;
    swatch.appendChild(mark);
  }
  tile.querySelector('.tile-hex').textContent = item.hex;
  const nameEl = tile.querySelector('.tile-name');
  const name = [settings.showNames ? nearestName(item.hex) : '', item.domain]
    .filter(Boolean).join(' • ');
  nameEl.textContent = name;
  nameEl.title = name;

  const favBtn = tile.querySelector('.act-fav');
  favBtn.title = item.favorite ? 'Remover dos favoritos' : 'Favoritar';
  if (item.favorite) { favBtn.classList.add('on'); favBtn.innerHTML = ICONS.starFilled; }

  tile.querySelector('.act-copy').addEventListener('click', async () => {
    const ok = await copyText(item.hex);
    toast(ok ? `Copiado: ${item.hex}` : 'Não foi possível copiar.', ok ? 'ok' : 'err');
  });
  favBtn.addEventListener('click', async () => { await toggleFavorite(item.id); render(); });
  tile.querySelector('.act-remove').addEventListener('click', async () => {
    await removeColor(item.id);
    render();
  });

  return tile;
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.history) render();
});

render();
