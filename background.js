// Service worker: única porta de entrada da captura. O popup nunca abre a
// EyeDropper — ele pede a captura e fecha; a pipeta abre na página depois
// que o popup já morreu (abrir os dois ao mesmo tempo congela o Chrome
// em alguns ambientes Windows).

import { addColor } from './lib/storage.js';

// Páginas onde é possível injetar o content script da pipeta.
const INJECTABLE = /^(https?|file):/;

// Atraso entre o fechamento do popup e a abertura da pipeta.
const PICKER_DELAY_MS = 250;

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'pick-color') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id != null && INJECTABLE.test(tab.url || '')) {
    injectPicker(tab.id);
  } else {
    flashBadge('!', '#ff8a8a');
  }
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === 'start-pick' && typeof msg.tabId === 'number') {
    setTimeout(() => injectPicker(msg.tabId), PICKER_DELAY_MS);
  } else if (msg?.type === 'color-picked') {
    addColor(msg.hex, msg.url).then((item) => {
      flashBadge('OK', item ? item.hex : '#a388ee');
    });
  } else if (msg?.type === 'pick-error') {
    flashBadge('!', '#ff8a8a');
  }
});

async function injectPicker(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content/picker.js'],
    });
  } catch {
    // ex.: aba fechada ou página protegida por política
    flashBadge('!', '#ff8a8a');
  }
}

function flashBadge(text, color) {
  chrome.action.setBadgeBackgroundColor({ color });
  chrome.action.setBadgeText({ text });
  setTimeout(() => chrome.action.setBadgeText({ text: '' }), 2500);
}
