// Utilitários puros de conversão de cor. Sem dependência de APIs do Chrome
// para poderem ser testados fora do navegador.

/** Normaliza qualquer entrada para "#rrggbb" minúsculo, ou null se inválida. */
export function normalizeHex(input) {
  if (typeof input !== 'string') return null;
  let h = input.trim().toLowerCase();
  if (h.startsWith('#')) h = h.slice(1);
  if (/^[0-9a-f]{3}$/.test(h)) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/.test(h)) return null;
  return '#' + h;
}

export function hexToRgb(hex) {
  const h = normalizeHex(hex);
  if (!h) return null;
  return {
    r: parseInt(h.slice(1, 3), 16),
    g: parseInt(h.slice(3, 5), 16),
    b: parseInt(h.slice(5, 7), 16),
  };
}

export function rgbToHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  switch (max) {
    case r: h = (g - b) / d + (g < b ? 6 : 0); break;
    case g: h = (b - r) / d + 2; break;
    default: h = (r - g) / d + 4;
  }
  return { h: Math.round(h * 60), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function formatRgb(hex) {
  const c = hexToRgb(hex);
  return c ? `rgb(${c.r}, ${c.g}, ${c.b})` : '';
}

export function formatHsl(hex) {
  const c = hexToRgb(hex);
  if (!c) return '';
  const { h, s, l } = rgbToHsl(c);
  return `hsl(${h}, ${s}%, ${l}%)`;
}

/** Formatos de exibição/cópia suportados. */
export const FORMATS = ['hex', 'rgb', 'hsl'];

/**
 * Formata a cor para cópia.
 * format: 'hex' | 'rgb' | 'hsl' | 'cssvar' | 'cssblock'
 */
export function formatColor(hex, format, varName = '--color-primary') {
  const h = normalizeHex(hex);
  if (!h) return '';
  switch (format) {
    case 'rgb': return formatRgb(h);
    case 'hsl': return formatHsl(h);
    case 'cssvar': return `${varName}: ${h};`;
    case 'cssblock': return `color: ${h};\nbackground-color: ${h};`;
    default: return h;
  }
}

// Paleta de referência para "nome aproximado" (pt-BR).
const NAMES = [
  ['Preto', '#000000'], ['Grafite', '#2f2f35'], ['Cinza-escuro', '#4b4b55'],
  ['Cinza', '#808080'], ['Prata', '#c0c0c0'], ['Cinza-claro', '#d9d9de'],
  ['Branco', '#ffffff'], ['Marfim', '#fffff0'], ['Creme', '#fffdd0'],
  ['Bege', '#f5f5dc'], ['Areia', '#f4a460'], ['Caqui', '#f0e68c'],
  ['Vermelho', '#ff0000'], ['Carmesim', '#dc143c'], ['Bordô', '#800020'],
  ['Vinho', '#722f37'], ['Terracota', '#e2725b'], ['Salmão', '#fa8072'],
  ['Coral', '#ff7f50'], ['Tomate', '#ff6347'], ['Pêssego', '#ffdab9'],
  ['Rosa', '#ffc0cb'], ['Rosa-choque', '#ff69b4'], ['Rosa-antigo', '#c08081'],
  ['Magenta', '#ff00ff'], ['Laranja', '#ffa500'], ['Laranja-escuro', '#ff8c00'],
  ['Âmbar', '#ffbf00'], ['Dourado', '#ffd700'], ['Amarelo', '#ffff00'],
  ['Caramelo', '#c68e17'], ['Chocolate', '#d2691e'], ['Marrom', '#8b4513'],
  ['Castanho', '#654321'], ['Oliva', '#808000'], ['Verde-limão', '#32cd32'],
  ['Verde-claro', '#90ee90'], ['Menta', '#98ff98'], ['Verde', '#008000'],
  ['Esmeralda', '#2ecc71'], ['Verde-escuro', '#006400'], ['Turquesa', '#40e0d0'],
  ['Ciano', '#00ffff'], ['Azul-petróleo', '#008080'], ['Azul-celeste', '#87ceeb'],
  ['Azul-claro', '#add8e6'], ['Azul-aço', '#4682b4'], ['Azul-royal', '#4169e1'],
  ['Azul', '#0000ff'], ['Azul-marinho', '#000080'], ['Índigo', '#4b0082'],
  ['Violeta', '#8a2be2'], ['Roxo', '#800080'], ['Púrpura', '#6a0dad'],
  ['Lavanda', '#e6e6fa'], ['Lilás', '#c8a2c8'], ['Ameixa', '#dda0dd'],
].map(([name, hex]) => ({ name, rgb: hexToRgb(hex) }));

/** Nome aproximado em pt-BR pela menor distância RGB ponderada pela percepção. */
export function nearestName(hex) {
  const c = hexToRgb(hex);
  if (!c) return '';
  let best = '';
  let bestDist = Infinity;
  for (const { name, rgb } of NAMES) {
    const dr = c.r - rgb.r, dg = c.g - rgb.g, db = c.b - rgb.b;
    const dist = 0.3 * dr * dr + 0.59 * dg * dg + 0.11 * db * db;
    if (dist < bestDist) { bestDist = dist; best = name; }
  }
  return best;
}

/** Cor de texto legível (preto/branco) sobre um fundo hex. */
export function readableOn(hex) {
  const c = hexToRgb(hex);
  if (!c) return '#000000';
  const lum = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
  return lum > 150 ? '#1b1b22' : '#ffffff';
}
