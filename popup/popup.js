import { getHistory, getSettings } from '../lib/storage.js';
import { ICONS } from '../lib/ui.js';
import { buildColorRow } from '../lib/row.js';

const $ = (sel) => document.querySelector(sel);
const INJECTABLE = /^(https?|file):/;

$('#open-history').innerHTML = ICONS.clock;
$('#open-options').innerHTML = ICONS.gear;

$('#open-options').addEventListener('click', () => chrome.runtime.openOptionsPage());
$('#open-history').addEventListener('click', () =>
  chrome.tabs.create({ url: chrome.runtime.getURL('history/history.html') })
);

// Mostra o atalho real configurado (pode ter sido alterado pelo usuário).
chrome.commands.getAll((commands) => {
  const cmd = commands.find((c) => c.name === 'pick-color');
  if (cmd?.shortcut) {
    const hint = document.querySelector('.hint');
    hint.replaceChildren();
    cmd.shortcut.split('+').forEach((key, i) => {
      if (i > 0) hint.appendChild(document.createTextNode('+'));
      const kbd = document.createElement('kbd');
      kbd.textContent = key;
      hint.appendChild(kbd);
    });
    hint.appendChild(document.createTextNode(' ativa a pipeta'));
  }
});

// ------------------------------------------------------------------ captura
// O popup NUNCA abre a EyeDropper: ele pede a captura ao service worker e
// fecha. A pipeta só abre depois que o popup morreu — abrir os dois ao mesmo
// tempo congela o navegador em alguns ambientes Windows.

$('#pick').addEventListener('click', async () => {
  $('#error').classList.add('hidden');
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (tab?.id == null || !INJECTABLE.test(tab.url || '')) {
    const el = $('#error');
    el.textContent =
      'A pipeta não funciona em páginas internas do Chrome ou protegidas. Abra um site comum e tente de novo.';
    el.classList.remove('hidden');
    return;
  }

  chrome.runtime.sendMessage({ type: 'start-pick', tabId: tab.id });
  window.close();
});

// ------------------------------------------------------------------ render

async function render() {
  const [settings, history] = await Promise.all([getSettings(), getHistory()]);
  const listEl = $('#recent-list');
  listEl.replaceChildren();
  for (const item of history.slice(0, 6)) {
    listEl.appendChild(buildColorRow(item, settings, render, { compact: true }));
  }
  $('#empty').hidden = history.length > 0;
}

// Reflete capturas feitas com o popup aberto (ex.: via atalho de teclado).
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.history) render();
});

render();
