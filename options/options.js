import { getSettings, saveSettings, clearHistory, getHistory, exportData, importJSON } from '../lib/storage.js';
import { toast, downloadText } from '../lib/ui.js';

const $ = (sel) => document.querySelector(sel);

$('#open-history').addEventListener('click', () =>
  chrome.tabs.create({ url: chrome.runtime.getURL('history/history.html') })
);

// Atalho atual (o usuário pode ter alterado em chrome://extensions/shortcuts).
chrome.commands.getAll((commands) => {
  const cmd = commands.find((c) => c.name === 'pick-color');
  $('#shortcut').textContent = cmd?.shortcut || 'não definido';
});

$('#open-shortcuts').addEventListener('click', () =>
  chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })
);

// ------------------------------------------------------------- preferências

async function loadSettings() {
  const s = await getSettings();
  $('#default-format').value = s.defaultFormat;
  $('#history-limit').value = String(s.historyLimit);
  $('#protect-favorites').checked = s.protectFavorites;
  $('#show-names').checked = s.showNames;
}

function bind(id, key, read) {
  $(id).addEventListener('change', async (e) => {
    await saveSettings({ [key]: read(e.target) });
    toast('Configuração salva.');
  });
}
bind('#default-format', 'defaultFormat', (el) => el.value);
bind('#history-limit', 'historyLimit', (el) => Number(el.value));
bind('#protect-favorites', 'protectFavorites', (el) => el.checked);
bind('#show-names', 'showNames', (el) => el.checked);

// ------------------------------------------------------------ export/import

for (const kind of ['json', 'css', 'txt']) {
  $(`#export-${kind}`).addEventListener('click', async () => {
    const history = await getHistory();
    if (history.length === 0) { toast('Não há cores para exportar.', 'err'); return; }
    downloadText(await exportData(kind));
    toast(`Exportado como ${kind.toUpperCase()}.`);
  });
}

$('#import').addEventListener('click', () => $('#import-file').click());
$('#import-file').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = ''; // permite reimportar o mesmo arquivo
  if (!file) return;
  try {
    const result = await importJSON(await file.text());
    toast(`Importação concluída: ${result.added} nova(s), ${result.updated} atualizada(s).`);
  } catch (err) {
    toast(err.message || 'Não foi possível importar o arquivo.', 'err');
  }
});

// ---------------------------------------------------------------- histórico

$('#clear-history').addEventListener('click', async () => {
  const history = await getHistory();
  if (history.length === 0) { toast('O histórico já está vazio.'); return; }
  if (!confirm('Apagar todo o histórico, incluindo favoritos? Esta ação não pode ser desfeita.')) return;
  await clearHistory();
  toast('Histórico limpo.');
});

loadSettings();
