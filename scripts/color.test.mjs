// Checagem rápida das conversões de cor: node scripts/color.test.mjs
import assert from 'node:assert';
import {
  normalizeHex, hexToRgb, rgbToHsl, formatRgb, formatHsl, formatColor, nearestName,
} from '../lib/color.js';

assert.strictEqual(normalizeHex('#BF8E8E'), '#bf8e8e');
assert.strictEqual(normalizeHex('bf8e8e'), '#bf8e8e');
assert.strictEqual(normalizeHex('#abc'), '#aabbcc');
assert.strictEqual(normalizeHex('xyz'), null);
assert.strictEqual(normalizeHex(null), null);
assert.strictEqual(normalizeHex('#bf8e8e11'), null);

assert.deepStrictEqual(hexToRgb('#bf8e8e'), { r: 191, g: 142, b: 142 });
assert.strictEqual(formatRgb('#bf8e8e'), 'rgb(191, 142, 142)');
assert.strictEqual(formatHsl('#bf8e8e'), 'hsl(0, 28%, 65%)');

assert.deepStrictEqual(rgbToHsl({ r: 255, g: 255, b: 255 }), { h: 0, s: 0, l: 100 });
assert.deepStrictEqual(rgbToHsl({ r: 0, g: 0, b: 0 }), { h: 0, s: 0, l: 0 });
assert.deepStrictEqual(rgbToHsl({ r: 255, g: 0, b: 0 }), { h: 0, s: 100, l: 50 });
assert.deepStrictEqual(rgbToHsl({ r: 0, g: 0, b: 255 }), { h: 240, s: 100, l: 50 });

assert.strictEqual(formatColor('#bf8e8e', 'cssvar'), '--color-primary: #bf8e8e;');
assert.strictEqual(
  formatColor('#bf8e8e', 'cssblock'),
  'color: #bf8e8e;\nbackground-color: #bf8e8e;'
);
assert.strictEqual(formatColor('#bf8e8e', 'hex'), '#bf8e8e');
assert.strictEqual(formatColor('inválido', 'hex'), '');

assert.strictEqual(nearestName('#000000'), 'Preto');
assert.strictEqual(nearestName('#ffffff'), 'Branco');
assert.strictEqual(nearestName('#ff0000'), 'Vermelho');
assert.ok(nearestName('#bf8e8e').length > 0);

console.log('color.test.mjs: todos os testes passaram.');
