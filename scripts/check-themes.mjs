// Checks every theme palette's text pairs against WCAG AA (4.5:1).
// Usage: node scripts/check-themes.mjs   (exit code 1 if any pair fails)
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const src = readFileSync(new URL('../src/theme/themes.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { THEMES } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));

function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const PAIRS = [
  ['text', 'background'], ['text', 'surface'], ['text', 'surfaceAlt'],
  ['textMuted', 'background'], ['textMuted', 'surface'], ['textMuted', 'surfaceAlt'],
  ['primaryText', 'primary'], ['primaryInk', 'background'], ['primaryInk', 'surface'], ['primaryInk', 'primarySoft'],
  ['hubText', 'hub'], ['success', 'surface'], ['danger', 'surface'],
];
let failures = 0;
for (const t of THEMES) {
  for (const mode of ['light', 'dark']) {
    const c = t[mode];
    for (const [fg, bg] of PAIRS) {
      const r = ratio(c[fg], c[bg]);
      if (r < 4.5) {
        failures++;
        console.log(`FAIL ${t.id}.${mode}: ${fg} ${c[fg]} on ${bg} ${c[bg]} = ${r.toFixed(2)}`);
      }
    }
    c.wheel.forEach((fill, i) => {
      const ink = c.wheelInk?.[i];
      if (ink && ratio(ink, fill) < 4.5) {
        failures++;
        console.log(`FAIL ${t.id}.${mode}: wheel label ${ink} on ${fill} = ${ratio(ink, fill).toFixed(2)}`);
      }
    });
  }
}
console.log(failures ? `${failures} failing pairs` : `All ${THEMES.length * 2} palettes pass`);
process.exit(failures ? 1 : 0);
