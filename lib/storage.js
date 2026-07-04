// Camada de persistência (chrome.storage.local). Todo dado fica no navegador
// do usuário — nada é enviado para servidores externos.

import { normalizeHex } from './color.js';

export const DEFAULT_SETTINGS = {
  defaultFormat: 'hex',      // 'hex' | 'rgb' | 'hsl'
  historyLimit: 50,          // 30 | 50 | 100
  protectFavorites: true,    // favoritos não saem quando o limite estoura
  showNames: true,           // exibir nome aproximado da cor
};

export async function getSettings() {
  try {
    const { settings } = await chrome.storage.local.get('settings');
    if (settings && typeof settings === 'object') {
      return { ...DEFAULT_SETTINGS, ...settings };
    }
  } catch { /* dados corrompidos → usa padrão */ }
  return { ...DEFAULT_SETTINGS };
}

export async function saveSettings(patch) {
  const settings = { ...(await getSettings()), ...patch };
  await chrome.storage.local.set({ settings });
  return settings;
}

/** Sempre retorna um array válido, mesmo com storage corrompido. */
export async function getHistory() {
  try {
    const { history } = await chrome.storage.local.get('history');
    if (!Array.isArray(history)) return [];
    return history.filter(
      (it) => it && typeof it === 'object' && typeof it.id === 'string' && normalizeHex(it.hex)
    );
  } catch {
    return [];
  }
}

async function setHistory(list) {
  await chrome.storage.local.set({ history: list });
}

function trim(list, settings) {
  const limit = Number(settings.historyLimit) || DEFAULT_SETTINGS.historyLimit;
  if (list.length <= limit) return list;
  if (!settings.protectFavorites) return list.slice(0, limit);
  // Remove os mais antigos não favoritos; favoritos podem ultrapassar o limite.
  const result = [...list];
  for (let i = result.length - 1; i >= 0 && result.length > limit; i--) {
    if (!result[i].favorite) result.splice(i, 1);
  }
  return result;
}

/**
 * Salva uma cor capturada. Se o mesmo HEX já existir, atualiza a data e move
 * para o topo em vez de duplicar. Retorna o item salvo (ou null se inválido).
 */
export async function addColor(rawHex, url) {
  const hex = normalizeHex(rawHex);
  if (!hex) return null;
  const settings = await getSettings();
  let list = await getHistory();
  let domain = '';
  try { domain = url ? new URL(url).hostname : ''; } catch { /* url interna/ inválida */ }
  const now = new Date().toISOString();

  const existing = list.find((it) => it.hex === hex);
  let item;
  if (existing) {
    item = { ...existing, capturedAt: now, domain: domain || existing.domain };
    list = [item, ...list.filter((it) => it.id !== existing.id)];
  } else {
    item = {
      id: crypto.randomUUID(),
      hex,
      favorite: false,
      format: settings.defaultFormat,
      domain,
      capturedAt: now,
    };
    list = [item, ...list];
  }
  await setHistory(trim(list, settings));
  return item;
}

export async function updateItem(id, patch) {
  const list = await getHistory();
  const idx = list.findIndex((it) => it.id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch };
  await setHistory(list);
  return list[idx];
}

export async function toggleFavorite(id) {
  const list = await getHistory();
  const it = list.find((x) => x.id === id);
  if (!it) return null;
  return updateItem(id, { favorite: !it.favorite });
}

export async function removeColor(id) {
  const list = await getHistory();
  await setHistory(list.filter((it) => it.id !== id));
}

export async function clearHistory({ keepFavorites = false } = {}) {
  if (!keepFavorites) {
    await setHistory([]);
    return;
  }
  const list = await getHistory();
  await setHistory(list.filter((it) => it.favorite));
}

// ---------------------------------------------------------------- export/import

export async function exportData(kind) {
  const list = await getHistory();
  const stamp = new Date().toISOString().slice(0, 10);
  if (kind === 'css') {
    const lines = list.map((it, i) => `  --color-${i + 1}: ${it.hex};`);
    return {
      filename: `colorfinder-${stamp}.css`,
      mime: 'text/css',
      text: `:root {\n${lines.join('\n')}\n}\n`,
    };
  }
  if (kind === 'txt') {
    return {
      filename: `colorfinder-${stamp}.txt`,
      mime: 'text/plain',
      text: list.map((it) => it.hex).join('\n') + '\n',
    };
  }
  return {
    filename: `colorfinder-${stamp}.json`,
    mime: 'application/json',
    text: JSON.stringify({ app: 'ColorFinder — ZenyTech', version: 1, colors: list }, null, 2),
  };
}

/**
 * Importa um JSON exportado (ou um array simples de cores). Valida cada item
 * antes de salvar. Lança Error com mensagem amigável em caso de dados inválidos.
 * Retorna { added, updated }.
 */
export async function importJSON(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('O arquivo não é um JSON válido.');
  }
  const raw = Array.isArray(data) ? data : data?.colors;
  if (!Array.isArray(raw)) {
    throw new Error('Formato não reconhecido: esperado uma lista de cores ou um export do ColorFinder.');
  }

  const settings = await getSettings();
  let list = await getHistory();
  let added = 0;
  let updated = 0;

  for (const entry of raw) {
    const hex = normalizeHex(typeof entry === 'string' ? entry : entry?.hex);
    if (!hex) continue; // item inválido é ignorado, não quebra a importação
    const src = typeof entry === 'object' && entry ? entry : {};
    const existing = list.find((it) => it.hex === hex);
    if (existing) {
      existing.favorite = existing.favorite || src.favorite === true;
      updated++;
    } else {
      list.push({
        id: crypto.randomUUID(),
        hex,
        favorite: src.favorite === true,
        format: ['hex', 'rgb', 'hsl'].includes(src.format) ? src.format : settings.defaultFormat,
        domain: typeof src.domain === 'string' ? src.domain : '',
        capturedAt: typeof src.capturedAt === 'string' && !isNaN(Date.parse(src.capturedAt))
          ? src.capturedAt
          : new Date().toISOString(),
      });
      added++;
    }
  }
  if (added === 0 && updated === 0) {
    throw new Error('Nenhuma cor válida encontrada no arquivo.');
  }
  await setHistory(trim(list, settings));
  return { added, updated };
}
