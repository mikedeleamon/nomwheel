// Draws the draft theme packs (docs/themes/packs.mjs) as phone previews in self-contained pages,
// and checks every derived palette's text pairs against WCAG AA, the same pairs as check-themes.mjs.
// Usage: node scripts/make-theme-drafts.mjs [--comics]   (exit code 1 if any pair fails)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { REVISED } from '../docs/themes/art-final.mjs';
import { drawFlat } from '../docs/themes/art-flat.mjs';
import { circle, draw, mix, n, path, rgb } from '../docs/themes/art.mjs';
import { drawComic } from '../docs/themes/art-comics.mjs';
import { COMIC_PACKS } from '../docs/themes/comic-packs.mjs';
import { finalPage } from '../docs/themes/final-page.mjs';
import { PACKS } from '../docs/themes/packs.mjs';
import { pickerPage } from '../docs/themes/picker-page.mjs';

// ---------- Color math ----------

const lum = (c) => {
  const [r, g, b] = rgb(c).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
/** Nudge `fg` toward black or white until it reads on every background. */
const readable = (fg, bgs, toward) => {
  let c = fg;
  for (let i = 1; i <= 25 && bgs.some((bg) => ratio(c, bg) < 4.5); i++) c = mix(fg, toward, i * 0.04);
  return c;
};
/** A fill and the label color on it, adjusting the fill if neither dark nor white reads. */
const labelled = (fill, ink) => {
  const onInk = ratio(ink, fill);
  const onWhite = ratio('#FFFFFF', fill);
  if (onInk >= onWhite) return { fill: readable(fill, [ink], '#FFFFFF'), ink };
  return { fill: readable(fill, ['#FFFFFF'], '#000000'), ink: '#FFFFFF' };
};

// ---------- Palettes ----------

function palette(t, mode) {
  const dark = mode === 'dark';
  const ink = t.ink;
  const background = dark ? t.dbg : t.bg;
  const surface = dark ? mix(t.dbg, '#FFFFFF', 0.07) : '#FFFFFF';
  const surfaceAlt = dark ? mix(t.dbg, '#FFFFFF', 0.12) : mix('#FFFFFF', t.bg, 0.45);
  const text = dark ? mix('#FFFFFF', t.bg, 0.25) : ink;
  const bgs = [background, surface, surfaceAlt];
  const away = dark ? '#FFFFFF' : '#000000';
  const main = labelled((dark && t.dprimary) || t.primary, ink);
  const primarySoft = mix(main.fill, surface, dark ? 0.72 : 0.8);
  // In the dark, pale slices glare and near-black ones vanish, so pull both in.
  const night = (c) => (lum(c) < 0.015 ? mix(c, '#FFFFFF', 0.14) : mix(c, t.dbg, lum(c) > 0.55 ? 0.14 : 0.05));
  const slices = t.wheel.map((c) => labelled(dark ? night(c) : c, ink));
  const outline = dark ? mix(text, background, 0.18) : ink;
  return {
    background,
    surface,
    surfaceAlt,
    text,
    textMuted: readable(mix(text, background, 0.28), bgs, away),
    border: mix(surface, text, 0.2),
    primary: main.fill,
    primaryText: main.ink,
    primaryInk: readable(main.fill, [background, surface, primarySoft], away),
    primarySoft,
    // A deep accent would vanish into a dark tab bar.
    accent: dark && ratio(t.accent, surface) < 2 ? main.fill : t.accent,
    success: readable(dark ? '#3DDC97' : '#0B6E46', [surface], away),
    danger: readable(dark ? '#FF8A80' : '#B3261E', [surface], away),
    star: readable(dark ? '#FFD93D' : '#8A5A00', [surface], away),
    outline,
    shadow: dark ? main.fill : ink,
    wheel: slices.map((s) => s.fill),
    wheelInk: slices.map((s) => s.ink),
    rim: outline,
    sliceStroke: dark ? background : ink,
    pointer: '#FFFFFF',
    pointerStroke: ink,
    hub: surface,
    hubText: text,
  };
}

const PAIRS = [
  ['text', 'background'], ['text', 'surface'], ['text', 'surfaceAlt'],
  ['textMuted', 'background'], ['textMuted', 'surface'], ['textMuted', 'surfaceAlt'],
  ['primaryText', 'primary'], ['primaryInk', 'background'], ['primaryInk', 'surface'], ['primaryInk', 'primarySoft'],
  ['hubText', 'hub'], ['success', 'surface'], ['danger', 'surface'],
];

let failures = 0;
function check(id, mode, c) {
  const pairs = [
    ...PAIRS.map(([fg, bg]) => [`${fg} on ${bg}`, c[fg], c[bg]]),
    ...c.wheel.map((fill, i) => [`wheel label ${i}`, c.wheelInk[i], fill]),
  ];
  for (const [name, fg, bg] of pairs) {
    if (ratio(fg, bg) < 4.5) {
      failures++;
      console.log(`FAIL ${id}.${mode}: ${name} ${fg} on ${bg} = ${ratio(fg, bg).toFixed(2)}`);
    }
  }
}

// ---------- The phone ----------

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const FOODS = ['Tacos', 'Ramen', 'Pizza', 'Sushi', 'Pho', 'Curry'];

function phone(pack, t, mode, render = draw) {
  const c = palette(t, mode);
  check(`${pack.id}.${t.id}`, mode, c);
  const { shape, type } = pack;
  const font = pack.font;
  const upper = (s) => (type.uppercase ? s.toUpperCase() : s);
  const text = (x, y, size, fill, body, f = font, extra = '') => `<text x="${x}" y="${y}" font-family="${f}" font-size="${n(size)}" fill="${fill}" ${extra}>${esc(body)}</text>`;
  const sys = (x, y, size, fill, body, extra = '') => text(x, y, size, fill, body, '-apple-system, system-ui, sans-serif', extra);
  const box = (x, y, w, h, r, fill, lift = 1) => {
    const d = shape.shadow * 0.8 * lift;
    const under = shape.glow
      ? [10, 6, 3].map((g) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${c.primary}" stroke-width="${g}" opacity="0.08"/>`).join('')
      : d
        ? `<rect x="${x + d}" y="${y + d}" width="${w}" height="${h}" rx="${r}" fill="${c.shadow}"/>`
        : '';
    return `${under}<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${c.outline}" stroke-width="${shape.line * 0.8}"/>`;
  };

  const art = render(t.motif, (mode === 'dark' && t.dm) || t.m, { dark: mode === 'dark', bg: c.background });
  let s = `<svg class="${mode}" viewBox="0 0 300 620" role="img" aria-label="${esc(t.name)} preview, ${mode}"><rect width="300" height="620" fill="${c.background}"/>${art}`;

  // Header on its own plate where art can run behind it.
  const halo = `paint-order="stroke" stroke="${c.background}" stroke-width="4" stroke-linejoin="round"`;
  s += sys(18, 22, 11, c.text, '9:41', `font-weight="700" ${halo}`);
  s += text(18, 66, 30 * type.scale, c.text, upper('Nomwheel'), font, halo);
  s += sys(18, 86, 12, c.textMuted, 'Where are we eating?', halo);

  // Mode chips.
  ['Quick', 'Ask', 'Presets', 'Picks'].forEach((label, i) => {
    const x = 18 + i * 68;
    s += box(x, 100, 60, 40, 11, i ? c.surface : c.primary, i ? 0 : 1);
    s += text(x + 30, 124, 10 * type.scale, i ? c.text : c.primaryText, upper(label), font, 'text-anchor="middle"');
  });

  // Wheel.
  const [cx, cy, r] = [150, 285, 108];
  const pt = (deg, q) => `${n(cx + q * Math.sin((deg * Math.PI) / 180))} ${n(cy - q * Math.cos((deg * Math.PI) / 180))}`;
  if (shape.glow) s += [16, 10, 6].map((g) => circle(cx, cy, r, 'none', `stroke="${c.primary}" stroke-width="${g + shape.rim}" opacity="0.1"`)).join('');
  else s += circle(cx + shape.shadow, cy + shape.shadow, r + shape.rim / 2, c.shadow);
  FOODS.forEach((food, i) => {
    s += path(`M${cx} ${cy} L${pt(i * 60, r)} A${r} ${r} 0 0 1 ${pt((i + 1) * 60, r)}Z`, c.wheel[i], `stroke="${c.sliceStroke}" stroke-width="${shape.stroke}"`);
    const mid = i * 60 + 30;
    s += `<g transform="rotate(${mid - 90} ${cx} ${cy})">${text(cx + r * 0.62, cy + 4, 11, c.wheelInk[i], food, pack.labelFont || font, 'text-anchor="middle"')}</g>`;
  });
  s += circle(cx, cy, r, 'none', `stroke="${c.rim}" stroke-width="${shape.rim}"`);
  s += circle(cx, cy, 27, c.hub, `stroke="${c.rim}" stroke-width="${Math.max(3, shape.line + 1)}"`);
  s += text(cx, cy + 4.5, 12 * type.scale, c.hubText, 'SPIN', font, 'text-anchor="middle"');
  s += path(`M${cx - 13} ${cy - r - 14} Q${cx} ${cy - r - 19} ${cx + 13} ${cy - r - 14} L${cx} ${cy - r + 16}Z`, c.pointer, `stroke="${c.pointerStroke}" stroke-width="2.5" stroke-linejoin="round"`);

  // Spin button.
  s += box(18, 414, 264, 42, 14, c.primary);
  s += text(150, 441, 16 * type.scale, c.primaryText, upper('Spin'), font, 'text-anchor="middle"');

  // Tab bar.
  const activeInk = labelled(c.accent, t.ink);
  s += box(14, 564, 272, 44, 22, c.surface);
  s += `<rect x="20" y="569" width="64" height="34" rx="17" fill="${activeInk.fill}"/>`;
  ['Spin', 'Spots', 'History', 'Settings'].forEach((label, i) => {
    s += text(52 + i * 65.5, 590, 9.5 * type.scale, i ? c.text : activeInk.ink, upper(label), font, 'text-anchor="middle"');
  });
  return { svg: `${s}</svg>`, c };
}

// ---------- The page ----------

const fontFace = (f) => `@font-face{font-family:'${f}';src:url(data:font/ttf;base64,${readFileSync(new URL(`../assets/fonts/${f}.ttf`, import.meta.url)).toString('base64')})}`;
const fontsFor = (packs) => [...new Set(packs.flatMap((p) => [p.font, p.labelFont].filter(Boolean)))].map(fontFace).join('\n');

// `--comics` writes only the review page for the comic packs, flat art, and leaves the other pages alone.
if (process.argv.includes('--comics')) {
  const flat = (p, t) => ({ light: phone(p, t, 'light', drawComic).svg, dark: phone(p, t, 'dark', drawComic).svg });
  const packs = COMIC_PACKS.map((p) => ({ ...p, themes: p.themes.map((t) => ({ ...t, phones: { flat: flat(p, t) } })) }));
  writeFileSync(new URL('../docs/themes/comic-picker.html', import.meta.url), pickerPage(packs, fontsFor(COMIC_PACKS), { title: 'Comic theme picks', styles: ['flat'] }));
  console.log(failures ? `${failures} failing pairs` : `All ${packs.flatMap((p) => p.themes).length * 2} comic palettes pass`);
  process.exit(failures ? 1 : 0);
}

const detailed = new Map();
const card = (pack, t) => {
  const light = phone(pack, t, 'light');
  const dark = phone(pack, t, 'dark');
  detailed.set(t, { light: light.svg, dark: dark.svg });
  const swatches = (c) => `<span class="sw">${[c.background, ...c.wheel].map((v) => `<i style="background:${v}" title="${v}"></i>`).join('')}</span>`;
  const shot = (p, label) => `<figure><button class="shot" aria-label="Enlarge ${esc(t.name)}, ${label.toLowerCase()}">${p.svg}</button><figcaption>${label}</figcaption>${swatches(p.c)}</figure>`;
  return `<article id="${t.id}">
<h3>${esc(t.name)}${t.close ? ' <em>close to source</em>' : ''}</h3>
<p>${esc(t.tagline)}</p>
<div class="pair">${shot(light, 'Light')}${shot(dark, 'Dark')}</div>
<p class="nod">${esc(t.nod)}</p>
</article>`;
};

const total = PACKS.reduce((sum, p) => sum + p.themes.length, 0);
// Each phone is drawn once and shared by the pages that show it.
const cards = new Map(PACKS.map((p) => [p.id, p.themes.map((t) => card(p, t)).join('\n')]));
const page = (packs, heading) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Nomwheel theme packs, draft</title>
<style>
${fontsFor(packs)}
:root{--page:#F6F5F8;--ink:#17141F;--mute:#5B566B;--rule:#DEDAE7;--chip:#fff}
@media (prefers-color-scheme:dark){:root{--page:#131119;--ink:#F3F1F8;--mute:#ABA5BD;--rule:#2F2B3B;--chip:#1F1C29}}
*{box-sizing:border-box}
body{margin:0;background:var(--page);color:var(--ink);font:15px/1.5 -apple-system,system-ui,sans-serif}
main{max-width:980px;margin:0 auto;padding:28px 20px 60px}
h1{font-size:28px;margin:0 0 6px}
h2{font-size:22px;margin:0}
h3{font-size:15px;margin:10px 0 0}
p{margin:2px 0;color:var(--mute)}
nav{position:sticky;top:0;z-index:1;background:var(--page);border-bottom:1px solid var(--rule);display:flex;flex-wrap:wrap;gap:8px;padding:12px 0;align-items:center}
nav a{font-size:13px;color:var(--ink);background:var(--chip);border:1px solid var(--rule);border-radius:99px;padding:5px 12px;text-decoration:none}
section{padding-top:34px;scroll-margin-top:60px}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:34px 36px;margin-top:14px}
@media (max-width:760px){.grid{grid-template-columns:minmax(0,1fr)}nav{position:static}}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:8px}
figure{margin:0}
article{content-visibility:auto;contain-intrinsic-size:auto 640px}
figcaption{font-size:11px;font-weight:600;color:var(--mute);text-align:center;margin-top:5px}
.shot{display:block;width:100%;padding:0;border:1px solid var(--rule);border-radius:28px;overflow:hidden;background:none;cursor:zoom-in}
svg{display:block;width:100%;height:auto}
.sw{display:flex;justify-content:center;gap:3px;margin:5px 0}
.sw i{width:14px;height:14px;border-radius:4px;border:1px solid var(--rule)}
.nod{font-size:12.5px}
em{font-style:normal;font-size:11px;font-weight:600;border:1px solid #C77700;color:#C77700;border-radius:99px;padding:1px 7px;white-space:nowrap}
dialog{border:0;padding:0;border-radius:36px;overflow:hidden;width:min(390px,92vw,44vh);background:none}
dialog::backdrop{background:rgba(0,0,0,.7)}
</style>
</head>
<body>
<main>
<h1>${esc(heading)}</h1>
<p>${packs.reduce((sum, p) => sum + p.themes.length, 0)} themes, each shown in light and dark. Tap a phone to enlarge it.</p>
<p>The notes under each theme are internal. Franchise and character names stay out of the app and its store listing.</p>
${packs.length > 1 ? `<nav>${packs.map((p) => `<a href="#${p.id}">${esc(p.name)}</a>`).join('')}</nav>` : ''}
${packs.map((p) => `<section id="${p.id}">
<h2>${esc(p.name)}</h2>
<p>Inspired by ${esc(p.inspiredBy)}. ${esc(p.look)}</p>
<div class="grid">
${cards.get(p.id)}
</div>
</section>`).join('\n')}
</main>
<dialog></dialog>
<script>
const dialog = document.querySelector('dialog');
document.querySelectorAll('.shot').forEach((shot) => {
  shot.onclick = () => {
    dialog.replaceChildren(shot.firstElementChild.cloneNode(true));
    dialog.showModal();
  };
});
dialog.onclick = () => dialog.close();
</script>
</body>
</html>
`;

// Everything on one page for a web browser, and a page per pack that is light enough for a preview pane.
writeFileSync(new URL('../docs/themes/theme-packs.html', import.meta.url), page(PACKS, 'Theme packs · draft'));
mkdirSync(new URL('../docs/themes/preview/', import.meta.url), { recursive: true });
PACKS.forEach((p, i) => {
  const file = `${i + 1}-${p.id.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`)}.html`;
  writeFileSync(new URL(`../docs/themes/preview/${file}`, import.meta.url), page([p], `${p.name} · draft`));
});
// The form for choosing between the flat and detailed drawings.
const choices = PACKS.map((p) => ({
  ...p,
  themes: p.themes.map((t) => ({
    ...t,
    phones: { detailed: detailed.get(t), flat: { light: phone(p, t, 'light', drawFlat).svg, dark: phone(p, t, 'dark', drawFlat).svg } },
  })),
}));
writeFileSync(new URL('../docs/themes/theme-picker.html', import.meta.url), pickerPage(choices, fontsFor(PACKS)));
// The picked set, with the drawings changed to follow the notes.
const picks = JSON.parse(readFileSync(new URL('../docs/themes/picks.json', import.meta.url), 'utf8'));
const phones = (p, t, render) => ({ light: phone(p, t, 'light', render).svg, dark: phone(p, t, 'dark', render).svg });
const styles = { flat: drawFlat, detailed: draw };
const revised = (key) => (name, colors, env) => REVISED[key](colors, env);
const changes = [];
const set = PACKS.map((p) => ({
  name: p.name,
  themes: p.themes.map((t) => {
    const key = `${p.id}-${t.id}`;
    const pick = picks[key];
    if (!pick) return { name: t.name, tiles: ['flat', 'detailed'].map((style) => ({ kind: `Not picked yet: ${style}`, tone: 'open', phones: phones(p, t, styles[style]) })) };
    if (!REVISED[key]) return { name: t.name, tiles: [{ kind: pick.choice === 'flat' ? 'Flat' : 'Detailed', tone: '', phones: phones(p, t, styles[pick.choice]) }] };
    changes.push({ name: t.name, pack: p.name, note: pick.note, before: phones(p, t, styles[pick.choice]), after: phones(p, t, revised(key)) });
    return { name: t.name, tiles: [{ kind: 'Changed', tone: 'new', phones: phones(p, t, revised(key)) }] };
  }),
}));
writeFileSync(new URL('../docs/themes/theme-final.html', import.meta.url), finalPage(changes, set, fontsFor(PACKS)));
console.log(`${PACKS.length} packs, ${total} themes (${PACKS.map((p) => p.themes.length).join(' + ')})`);
console.log(failures ? `${failures} failing pairs` : `All ${total * 2} palettes pass`);
process.exit(failures ? 1 : 0);
