// Content script injetado sob demanda (activeTab). Abre a pipeta nativa
// (EyeDropper API) na página e envia a cor ao service worker.
// Autossuficiente: não usa imports (é injetado via chrome.scripting).

(async () => {
  if (window.__cfPicking) return; // evita duas pipetas simultâneas
  window.__cfPicking = true;

  const toast = (message, swatchHex) => {
    try {
      const el = document.createElement('div');
      el.style.cssText = [
        'position:fixed', 'top:16px', 'right:16px', 'z-index:2147483647',
        'display:flex', 'align-items:center', 'gap:10px',
        'padding:10px 14px', 'border-radius:8px',
        'background:#ffffff', 'color:#000',
        'border:2px solid #000', 'box-shadow:4px 4px 0 0 #000',
        "font:700 13px/1.4 'JetBrains Mono',ui-monospace,Consolas,monospace",
        'pointer-events:none',
      ].join(';');
      if (swatchHex) {
        const sw = document.createElement('span');
        sw.style.cssText = `width:18px;height:18px;border-radius:4px;background:${swatchHex};border:2px solid #000;flex:none`;
        el.appendChild(sw);
      }
      el.appendChild(document.createTextNode(message));
      document.documentElement.appendChild(el);
      setTimeout(() => el.remove(), 2400);
    } catch { /* página sem DOM utilizável — feedback fica só no badge */ }
  };

  try {
    if (!('EyeDropper' in window)) {
      toast('Seu navegador não suporta a pipeta de cor (requer Chrome 95+).');
      chrome.runtime.sendMessage({ type: 'pick-error', reason: 'eyedropper-unsupported' });
      return;
    }
    const { sRGBHex } = await new EyeDropper().open();
    chrome.runtime.sendMessage({ type: 'color-picked', hex: sRGBHex, url: location.href });
    toast(`Cor capturada: ${sRGBHex}`, sRGBHex);
  } catch (e) {
    if (e && e.name === 'AbortError') {
      // usuário cancelou (Esc) — sem erro
    } else {
      toast('Não foi possível capturar a cor nesta página.');
      chrome.runtime.sendMessage({ type: 'pick-error', reason: String(e) });
    }
  } finally {
    window.__cfPicking = false;
  }
})();
