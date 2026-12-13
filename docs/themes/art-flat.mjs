// The first, flat drawings of the theme artwork, kept beside the detailed ones in art.mjs so
// either can be chosen per theme. Same 300 × 620 phone, same colors.

export const n = (v) => +v.toFixed(1);
/** Repeatable scatter, so the page only changes when a theme does. */
export const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const at = (x, y, rot, body) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)})">${body}</g>`;
export const circle = (x, y, r, fill, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
export const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
export const line = (d, stroke, width, extra = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;

export const leaf = (x, y, len, rot, fill) =>
  at(x, y, rot, path(`M0 0 Q${len * 0.5} ${-len * 0.45} ${len} 0 Q${len * 0.5} ${len * 0.45} 0 0Z`, fill) + line(`M2 0 L${len * 0.75} 0`, '#FFFFFF', 0.8, 'opacity="0.45"'));
export const flower = (x, y, r, fill, heart = '#FFF3B0', petals = 5) =>
  at(x, y, 0, Array.from({ length: petals }, (_, i) => `<g transform="rotate(${(360 / petals) * i})"><ellipse cx="0" cy="${-r * 0.6}" rx="${r * 0.42}" ry="${r * 0.6}" fill="${fill}"/></g>`).join('') + circle(0, 0, r * 0.25, heart));
const star = (x, y, r, fill, rot = 0) => {
  const d = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const q = i % 2 ? r * 0.45 : r;
    return `${n(Math.cos(a) * q)} ${n(Math.sin(a) * q)}`;
  });
  return at(x, y, rot, path(`M${d.join(' L')}Z`, fill));
};
export const heart = (x, y, s, fill, rot = 0) =>
  at(x, y, rot, path(`M0 ${s * 0.8} C${-s * 1.4} ${-s * 0.2} ${-s * 0.6} ${-s * 1.1} 0 ${-s * 0.35} C${s * 0.6} ${-s * 1.1} ${s * 1.4} ${-s * 0.2} 0 ${s * 0.8}Z`, fill));
const cloud = (x, y, s, fill) =>
  at(x, y, 0, circle(-s, 0, s * 0.7, fill) + circle(0, -s * 0.45, s, fill) + circle(s, 0, s * 0.75, fill) + `<rect x="${-s}" y="${-s * 0.1}" width="${s * 2}" height="${s * 0.8}" fill="${fill}"/>`);
const bow = (x, y, s, fill, rot) =>
  at(x, y, rot, path(`M0 0 C${-s} ${-s * 0.9} ${-s * 1.5} ${-s * 0.2} ${-s} ${s * 0.15} C${-s * 1.5} ${s * 0.6} ${-s} ${s} 0 0Z M0 0 C${s} ${-s * 0.9} ${s * 1.5} ${-s * 0.2} ${s} ${s * 0.15} C${s * 1.5} ${s * 0.6} ${s} ${s} 0 0Z`, fill) + circle(0, 0, s * 0.28, fill, 'stroke="#FFFFFF" stroke-width="0.8"'));
const flame = (x, y, w, h, fill) =>
  path(`M${x} ${y} C${x - w} ${y - h * 0.15} ${x - w * 0.6} ${y - h * 0.6} ${x + w * 0.1} ${y - h} C${x} ${y - h * 0.6} ${x + w} ${y - h * 0.45} ${x + w * 0.8} ${y - h * 0.2} C${x + w * 0.7} ${y - h * 0.05} ${x + w * 0.35} ${y} ${x} ${y}Z`, fill);
const wave = (y, amp, step, fill, shift = 0, extra = '') => {
  let d = `M${-step + shift} ${y}`;
  for (let x = -step + shift; x < 320; x += step) d += ` q${step / 4} ${-amp} ${step / 2} 0 t${step / 2} 0`;
  return path(`${d} V640 H-40Z`, fill, extra);
};

/** A crescent opening to the right before `rot`. */
const crescent = (x, y, r, fill, rot) => at(x, y, rot, path(`M0 ${-r} A${r} ${r} 0 1 0 0 ${r} A${r * 1.3} ${r * 1.3} 0 0 1 0 ${-r}Z`, fill));
export const sparkle = (x, y, r, fill) => path(`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`, fill);

// ---------- Motifs: one per theme, `m` = its colors ----------

const MOTIFS = {
  vines: ([vine, a, b, bud]) => {
    let s = line('M306 -4 C250 20 292 80 262 120 C238 152 296 170 290 215', vine, 3.5) + line('M-6 440 C40 470 6 505 46 530 C70 545 108 532 128 562', vine, 3.5) + line('M120 -4 C160 26 200 4 232 26', vine, 2.5);
    [[288, 12, 24, 150, a], [262, 38, 30, 205, b], [276, 76, 22, 20, a], [262, 118, 28, 165, a], [277, 148, 20, -25, b], [288, 190, 24, 150, a], [158, 12, 18, 100, b], [204, 14, 20, 60, a], [20, 468, 30, -35, a], [14, 505, 26, 195, b], [44, 530, 34, -60, a], [78, 540, 24, 40, b], [122, 556, 28, -45, a]].forEach(([x, y, l, r, f]) => (s += leaf(x, y, l, r, f)));
    return s + circle(246, 505, 15, bud) + leaf(246, 516, 34, 160, b) + leaf(246, 516, 34, 20, a) + circle(246, 496, 8, bud) + circle(240, 500, 3, '#FFFFFF', 'opacity="0.55"');
  },
  stripes: ([a, b]) =>
    path('M310 470 C250 468 200 476 150 492 C138 500 140 512 154 512 C206 500 255 502 310 508Z', a) +
    path('M310 522 C262 520 218 526 176 540 C166 548 170 558 184 557 C228 548 268 550 310 556Z', b) +
    path('M-10 476 C28 474 52 482 66 494 C70 504 62 508 52 505 C34 497 14 496 -10 498Z', b) +
    path('M300 -6 C270 22 262 48 270 62 C282 66 292 48 310 30 L310 -6Z', a),
  embers: ([belly, a, b]) => {
    let s = `<ellipse cx="96" cy="590" rx="170" ry="112" fill="${belly}"/>`;
    s += flame(262, 552, 30, 82, a) + flame(264, 550, 17, 48, b) + flame(232, 550, 14, 38, a) + flame(292, 550, 16, 44, a);
    const r = random(7);
    for (let i = 0; i < 14; i++) s += flame(190 + r() * 110, 30 + r() * 68, 3 + r() * 3, 9 + r() * 9, i % 2 ? a : b);
    return s;
  },
  shells: ([plate, edge, white]) => {
    let s = '';
    const hexa = (x, y, r) => path(`M${Array.from({ length: 6 }, (_, i) => `${n(x + r * Math.cos((i * Math.PI) / 3))} ${n(y + r * Math.sin((i * Math.PI) / 3))}`).join(' L')}Z`, plate, `stroke="${edge}" stroke-width="3"`);
    [[268, 500], [268, 545], [230, 522], [230, 567], [306, 522], [192, 545]].forEach(([x, y]) => (s += hexa(x, y, 25)));
    [[222, 40, 12], [250, 70, 7], [268, 34, 18], [14, 180, 9], [24, 204, 5], [286, 160, 10], [30, 505, 16], [52, 476, 8], [88, 530, 6]].forEach(([x, y, r]) => (s += circle(x, y, r, white, 'opacity="0.55"') + circle(x - r * 0.3, y - r * 0.3, r * 0.28, white)));
    return s;
  },
  sleep: ([belly, z]) => {
    let s = circle(232, 625, 135, belly);
    [[214, 76, 14], [232, 58, 20], [258, 38, 28]].forEach(([x, y, size]) => (s += `<text x="${x}" y="${y}" font-family="Fredoka-Bold" font-size="${size}" fill="${z}">z</text>`));
    return s + circle(30, 512, 22, belly, 'opacity="0.7"') + circle(60, 540, 11, belly, 'opacity="0.7"');
  },
  notes: ([a, b]) => {
    let s = '';
    const note = (x, y, k, f, r) => at(x, y, r, `<ellipse cx="0" cy="0" rx="${6 * k}" ry="${4.5 * k}" fill="${f}"/>` + line(`M${5.4 * k} 0 V${-20 * k} q${9 * k} ${3 * k} ${7 * k} ${11 * k}`, f, 2.2 * k));
    [[222, 70, 1.2, a, -8], [252, 48, 0.9, b, 10], [280, 86, 1, a, 14], [14, 230, 0.8, b, -12], [286, 300, 0.9, a, 8], [40, 510, 1.4, b, -10], [110, 540, 1, a, 12], [190, 505, 1.2, b, -6], [258, 535, 1.6, a, 10]].forEach(([x, y, k, f, r]) => (s += note(x, y, k, f, r)));
    return s + circle(78, 484, 8, a, 'opacity="0.35"') + circle(226, 560, 14, b, 'opacity="0.3"') + circle(152, 515, 5, a, 'opacity="0.4"');
  },
  weave: ([straw, red, sea]) => {
    let s = '';
    for (let x = -40; x < 340; x += 11) s += line(`M${x} -4 l34 38 M${x + 34} -4 l-34 38`, straw, 2, 'opacity="0.55"');
    s += `<rect x="0" y="32" width="300" height="7" fill="${red}"/>`;
    return s + wave(505, 16, 56, sea) + wave(530, 14, 48, '#FFFFFF', 18, 'opacity="0.35"') + wave(548, 14, 60, sea, 30);
  },
  cuts: ([steel, green]) =>
    [0, 1, 2].map((i) => path(`M${170 + i * 34} -10 L${318 + i * 6} ${96 - i * 30} L${318 + i * 6} ${101 - i * 30}Z`, steel)).join('') +
    [0, 1, 2].map((i) => path(`M-10 ${470 + i * 26} L190 ${548 + i * 22} L-10 ${478 + i * 26}Z`, steel)).join('') +
    [[250, 500, 34, -30], [276, 528, 28, -60], [226, 536, 26, -10]].map(([x, y, l, r]) => leaf(x, y, l, r, green)).join(''),
  chart: ([ink, fruit, leafy, sea]) => {
    let s = line('M16 540 C60 478 110 560 160 505 S240 470 262 498', ink, 2.5, 'stroke-dasharray="2 8"');
    s += line('M254 488 l16 18 M270 488 l-16 18', ink, 4);
    s += line('M232 62 c22 -18 52 -2 40 18 c-10 15 -34 7 -26 -6 c5 -8 17 -4 14 3', sea, 3);
    [[40, 500, 15], [68, 520, 11], [192, 540, 17]].forEach(([x, y, r]) => (s += circle(x, y, r, fruit) + leaf(x, y - r, r, -25, leafy) + circle(x - r * 0.35, y - r * 0.35, r * 0.2, '#FFFFFF', 'opacity="0.7"')));
    return s + circle(284, 30, 14, fruit) + leaf(284, 16, 14, -30, leafy);
  },
  curls: ([gold, navy, fire]) => {
    let s = '';
    for (let x = 6; x < 300; x += 18) s += line(`M${x} 466 V556`, navy, 1, 'opacity="0.3"');
    s += line('M308 20 C262 8 228 40 246 64 C260 82 286 66 274 52 C266 44 256 52 262 58', gold, 5);
    s += line('M-8 548 C40 560 92 540 86 508 C80 484 48 494 56 514 C62 526 76 520 72 512', gold, 5);
    return s + flame(236, 552, 26, 64, fire) + flame(238, 550, 14, 38, gold) + flame(266, 552, 18, 46, gold);
  },
  snowBlossom: ([pink, ice, white]) => {
    let s = `<ellipse cx="60" cy="590" rx="150" ry="70" fill="${white}"/><ellipse cx="250" cy="600" rx="150" ry="70" fill="${white}" opacity="0.85"/>`;
    const flake = (x, y, r) => [0, 60, 120].map((a) => at(x, y, a, line(`M${-r} 0 H${r} M${-r * 0.55} ${-r * 0.3} L${-r * 0.35} 0 L${-r * 0.55} ${r * 0.3} M${r * 0.55} ${-r * 0.3} L${r * 0.35} 0 L${r * 0.55} ${r * 0.3}`, ice, 1.6))).join('');
    [[218, 30, 9], [284, 100, 7], [14, 200, 8], [286, 340, 9], [130, 510, 10], [200, 486, 6], [16, 380, 6]].forEach(([x, y, r]) => (s += flake(x, y, r)));
    [[252, 56, 17], [280, 36, 11], [36, 505, 19], [66, 528, 11], [256, 516, 15]].forEach(([x, y, r]) => (s += flower(x, y, r, pink)));
    return s;
  },
  nightSea: ([w1, w2, w3, gold]) => {
    let s = circle(258, 56, 24, gold) + circle(248, 49, 21, 'var(--bg)');
    [[196, 30, 4], [224, 80, 3], [286, 106, 4], [16, 190, 3], [286, 260, 3]].forEach(([x, y, r]) => (s += star(x, y, r, gold)));
    return s + wave(490, 16, 64, w1) + wave(512, 16, 54, w2, 20) + wave(536, 14, 66, w3, 40);
  },
  dash: ([a, b, c]) => {
    const stroke = (x, y, w, h, f) => path(`M${x} ${y} q${w * 0.55} ${-h} ${w} ${-h * 0.2} q${-w * 0.4} ${h * 0.1} ${-w} ${h * 0.2}Z`, f);
    return stroke(180, 46, 140, 20, a) + stroke(214, 70, 100, 12, b) + stroke(240, 90, 80, 9, a) + stroke(-20, 500, 220, 26, a) + stroke(40, 522, 250, 20, b) + stroke(-10, 548, 190, 16, a) + stroke(150, 508, 120, 7, c) +
      line('M206 492 L300 470 M222 548 L306 532', b, 3);
  },
  static: ([a, b]) =>
    line('M306 14 L268 34 L284 40 L244 66 L256 70 L232 92', a, 3.5) + line('M276 36 L296 62 L286 64 L304 86', b, 2) + line('M244 66 L220 62 L212 74', b, 2) +
    line('M-6 488 L38 508 L28 516 L82 522 L70 534 L128 548', a, 3.5) + line('M38 508 L60 486 L70 494', b, 2) + line('M180 544 L206 520 L196 516 L236 500 L226 494 L262 476', b, 2.5) + line('M236 500 L268 510 L264 520 L302 532', a, 2.5),
  petalCrack: ([a, b, c]) => {
    let s = line('M150 640 L142 556 L162 532 L146 510 L158 486 M142 556 L104 538 L94 512 L66 504 M162 532 L204 524 L222 498 L256 494 M104 538 L72 548 L46 538 M204 524 L228 546 L272 550', c, 2.5);
    const r = random(11);
    for (let i = 0; i < 26; i++) {
      const [x, y] = i < 9 ? [196 + r() * 104, 24 + r() * 70] : i < 14 ? [r() * 26, 160 + r() * 240] : [r() * 300, 470 + r() * 84];
      s += leaf(x, y, 9 + r() * 8, r() * 360, i % 3 ? a : b);
    }
    return s;
  },
  paws: ([soft, dark, red]) => {
    let s = path('M182 -6 L232 -6 L310 58 L310 96Z', soft, 'opacity="0.45"') + line('M226 -6 L310 62', red, 3);
    const paw = (x, y, r, f) => at(x, y, r, `<ellipse cx="0" cy="4" rx="7" ry="6" fill="${f}"/>` + [[-8, -4], [-3, -9], [3, -9], [8, -4]].map(([px, py]) => circle(px, py, 2.8, f)).join(''));
    [[30, 544, 50], [56, 516, 66], [96, 522, 52], [122, 496, 68], [164, 502, 54], [190, 476, 70], [252, 540, 35], [276, 508, 50]].forEach(([x, y, r], i) => (s += paw(x, y, r, i % 2 ? dark : soft)));
    return s;
  },
  crows: ([red, black]) => {
    let s = circle(256, 58, 34, red);
    const feather = (x, y, l, r) => at(x, y, r, path(`M0 0 C${l * 0.3} ${-l * 0.28} ${l * 0.8} ${-l * 0.18} ${l} 0 C${l * 0.7} ${l * 0.16} ${l * 0.3} ${l * 0.2} 0 0Z`, black) + line(`M${-l * 0.15} 0 H${l * 0.85}`, red, 1));
    [[214, 80, 42, -28], [262, 40, 30, 200], [8, 190, 30, 70], [286, 330, 34, 110], [24, 506, 54, -20], [60, 540, 38, 14], [140, 500, 30, 150], [214, 536, 48, -38], [262, 494, 36, 40]].forEach(([x, y, l, r]) => (s += feather(x, y, l, r)));
    const bird = (x, y, k) => path(`M${x} ${y} q${6 * k} ${-7 * k} ${12 * k} 0 q${6 * k} ${-7 * k} ${12 * k} 0 q${-7 * k} ${-2 * k} ${-12 * k} ${5 * k} q${-5 * k} ${-7 * k} ${-12 * k} ${-5 * k}Z`, black);
    return s + bird(232, 54, 1.1) + bird(258, 74, 0.8) + bird(196, 34, 0.7);
  },
  dunes: ([a, b, c]) => {
    let s = path('M-10 520 C60 476 122 488 180 522 C222 546 262 500 310 490 V640 H-10Z', b) + path('M-10 552 C50 530 100 546 150 540 C208 530 242 512 310 540 V640 H-10Z', a);
    s += line('M184 52 C214 24 268 26 284 50 C298 72 264 88 250 72 C240 60 254 50 264 58', c, 3, 'stroke-dasharray="1 6"');
    const r = random(5);
    for (let i = 0; i < 40; i++) s += circle(160 + r() * 140, 24 + r() * 76, 0.8 + r() * 1.4, a);
    return s + line('M20 506 C60 488 100 494 130 508', c, 2.5, 'stroke-dasharray="1 7"');
  },
  rays: ([a, b]) => {
    let s = '';
    for (let i = 0; i < 24; i += 2) {
      const p = (k) => {
        const t = (k / 24) * Math.PI * 2;
        return `${n(150 + 520 * Math.cos(t))} ${n(285 + 520 * Math.sin(t))}`;
      };
      s += path(`M150 285 L${p(i)} L${p(i + 1)}Z`, a, 'opacity="0.65"');
    }
    return s + star(262, 56, 26, b, 12) + star(30, 512, 16, b, -10) + star(268, 520, 22, b, 20);
  },
  aura: ([a, b, c]) => {
    const spikes = (base, peaks, fill) => path(`M-10 640 L-10 ${base} ${peaks.map(([x, y]) => `L${x} ${y} L${x + 14} ${base}`).join(' ')} L310 ${base - 40} V640Z`, fill);
    return spikes(520, [[0, 410], [44, 478], [90, 466], [140, 488], [190, 470], [236, 474], [284, 400]], a) + spikes(540, [[16, 470], [70, 500], [124, 492], [180, 506], [232, 488], [272, 466]], c) + spikes(560, [[40, 516], [104, 524], [170, 520], [240, 514]], b) +
      line('M230 30 L222 66 M256 22 L252 80 M280 36 L290 72', c, 4);
  },
  armor: ([white, gold, blue]) => {
    let s = '';
    [0, 1, 2].forEach((i) => (s += line(`M-10 ${478 + i * 26} L150 ${520 + i * 26} L310 ${478 + i * 26}`, [white, gold, blue][i], 14)));
    return s + path('M224 -6 H310 V76 L276 58 C262 30 240 14 224 -6Z', white) + line('M224 -2 C244 18 264 34 278 60 L310 78', gold, 6);
  },
  rings: ([ring, rock]) => {
    let s = [44, 66, 90].map((r, i) => circle(266, 52, r, 'none', `stroke="${ring}" stroke-width="${4 - i}" opacity="${0.55 - i * 0.14}"`)).join('');
    [[24, 502, 18, 12], [62, 534, 11, -20], [240, 522, 22, -8], [282, 486, 12, 30], [150, 546, 15, 5], [14, 214, 8, 40], [288, 372, 9, -30]].forEach(([x, y, r, a]) => (s += at(x, y, a, path(`M${-r} ${r * 0.2} L${-r * 0.5} ${-r * 0.7} L${r * 0.5} ${-r * 0.6} L${r} ${r * 0.1} L${r * 0.3} ${r * 0.8} L${-r * 0.6} ${r * 0.7}Z`, rock))));
    return s + line('M32 476 V486 M240 488 V498 M150 520 V530', ring, 2.5);
  },
  shards: ([soft, deep]) => {
    const shard = (x, y, w, h, r, f) => at(x, y, r, path(`M0 ${-h} L${w} 0 L0 ${h * 0.35} L${-w} 0Z`, f) + path(`M0 ${-h} L${w} 0 L0 ${h * 0.35}Z`, '#FFFFFF', 'opacity="0.3"'));
    let s = '';
    [[282, 40, 14, 56, 25, deep], [252, 26, 9, 34, -10, soft], [292, 84, 8, 30, 60, soft], [24, 540, 18, 70, -18, soft], [52, 552, 12, 48, 14, deep], [262, 548, 20, 78, 16, soft], [236, 556, 12, 46, -22, deep], [150, 560, 9, 30, 0, soft]].forEach(([x, y, w, h, r, f]) => (s += shard(x, y, w, h, r, f)));
    return s + circle(120, 506, 7, deep) + circle(186, 494, 4, soft) + circle(94, 528, 3, deep);
  },
  steam: ([puff, a, b]) =>
    cloud(262, 56, 17, puff) + cloud(232, 30, 9, puff) + cloud(20, 196, 8, puff) + cloud(34, 526, 24, puff) + cloud(100, 552, 30, puff) + cloud(214, 540, 27, puff) + cloud(282, 514, 20, puff) +
    line('M70 500 q-12 -12 0 -22 q10 -8 2 -16 M168 516 q-12 -12 0 -22 q10 -8 2 -16 M248 494 q-10 -10 0 -18', a, 3) + circle(132, 488, 7, b) + circle(204, 480, 4, b),
  ribbons: ([red, pink]) => {
    let s = '';
    for (let x = 0; x < 300; x += 24) s += `<rect x="${x}" y="466" width="12" height="92" fill="${pink}" opacity="0.4"/>`;
    for (let y = 466; y < 558; y += 24) s += `<rect x="0" y="${y}" width="300" height="12" fill="${pink}" opacity="0.4"/>`;
    [[244, 42, 13, -14], [280, 80, 9, 18], [212, 24, 7, 8], [46, 500, 14, 12], [122, 532, 10, -16], [196, 498, 11, 20], [262, 528, 15, -10]].forEach(([x, y, k, r]) => (s += bow(x, y, k, red, r)));
    return s;
  },
  clouds: ([white, pink]) =>
    cloud(256, 52, 18, white) + cloud(214, 26, 9, pink) + cloud(14, 210, 10, white) + cloud(290, 368, 11, white) + cloud(40, 532, 30, white) + cloud(110, 550, 24, pink) + cloud(196, 536, 34, white) + cloud(282, 550, 22, pink) + star(130, 494, 6, white) + star(262, 492, 8, white),
  berries: ([berry, green, milk]) => {
    let s = path('M0 0 H300 V20 q-14 2 -16 16 q-2 16 -14 14 q-12 -2 -10 -18 q1 -12 -18 -12 H0Z', milk);
    const fruit = (x, y, k, r) => at(x, y, r, path(`M0 ${k * 1.2} C${-k * 1.3} ${k * 0.3} ${-k * 1.1} ${-k} 0 ${-k * 0.7} C${k * 1.1} ${-k} ${k * 1.3} ${k * 0.3} 0 ${k * 1.2}Z`, berry) + [[-0.4, -0.2], [0.35, -0.15], [0, 0.35], [-0.3, 0.55]].map(([a, b]) => circle(a * k, b * k, 1.1, '#FFF3B0')).join('') + leaf(0, -k * 0.7, k * 0.8, -20, green) + leaf(0, -k * 0.7, k * 0.8, 200, green));
    [[250, 66, 13, 12], [288, 100, 8, -10], [36, 510, 18, -14], [86, 540, 11, 18], [190, 520, 14, -8], [262, 534, 20, 14]].forEach(([x, y, k, r]) => (s += fruit(x, y, k, r)));
    return s + flower(136, 502, 10, milk) + flower(226, 488, 7, milk);
  },
  starsHearts: ([a, b, c]) => {
    let s = '';
    [[232, 38, 14, a, 8], [276, 76, 9, b, -12], [30, 506, 17, a, -10], [118, 540, 9, c, 20], [206, 500, 12, b, 10], [268, 536, 19, c, -16], [14, 214, 7, b, 0], [288, 356, 8, a, 14]].forEach(([x, y, r, f, t]) => (s += star(x, y, r, f, t)));
    [[258, 40, 8, b], [210, 72, 5, c], [78, 528, 12, b], [154, 500, 8, a], [240, 506, 7, b]].forEach(([x, y, k, f]) => (s += heart(x, y, k, f)));
    return s;
  },
  drip: ([caramel, cream, cherry]) =>
    path('M0 0 H300 V30 C288 30 290 78 276 78 C262 78 268 36 252 34 C236 32 242 54 230 54 C218 54 222 26 204 26 H86 C70 26 74 40 62 40 C50 40 54 24 40 24 H0Z', caramel) +
    [[40, 506, 9], [70, 532, 14], [118, 500, 6], [176, 540, 11], [220, 508, 8], [266, 536, 16]].map(([x, y, r]) => circle(x, y, r, cream, 'opacity="0.85"')).join('') +
    circle(148, 512, 11, cherry) + line('M148 502 q4 -14 16 -16', caramel, 2.5),
  pond: ([deep, pad, bloom, water]) => {
    let s = '';
    for (let y = 478; y < 560; y += 22) for (let x = (y / 22) % 2 ? 12 : 26; x < 300; x += 28) s += circle(x, y, 3.5, water, 'opacity="0.55"');
    const lily = (x, y, r, f) => path(`M${x} ${y} L${x + r} ${y - r * 0.25} A${r} ${r * 0.55} 0 1 1 ${x + r * 0.7} ${y - r * 0.42}Z`, f);
    s += lily(52, 528, 40, pad) + lily(232, 540, 48, deep) + lily(136, 556, 30, pad) + flower(62, 514, 13, bloom) + flower(246, 522, 16, bloom);
    return s + lily(262, 54, 26, pad) + flower(270, 44, 10, bloom) + circle(214, 30, 5, water) + circle(230, 76, 3, water);
  },
  wisteria: ([a, b, green]) => {
    let s = line('M120 -2 C190 16 250 0 306 14', green, 3);
    const drop = (x, len) => {
      let g = line(`M${x} 8 q4 ${len / 2} 0 ${len}`, green, 1);
      for (let i = 0; i < len / 7; i++) {
        const w = 6 * (1 - i / (len / 7)) + 2;
        g += circle(x - w * 0.6 + (i % 2), 14 + i * 7, w * 0.7, i % 2 ? a : b) + circle(x + w * 0.6, 17 + i * 7, w * 0.62, i % 2 ? b : a);
      }
      return g;
    };
    [[196, 44], [218, 76], [240, 56], [262, 96], [284, 66]].forEach(([x, l]) => (s += drop(x, l)));
    [[140, 10, 16, 40], [176, 9, 14, 120], [250, 8, 16, 60]].forEach(([x, y, l, r]) => (s += leaf(x, y, l, r, green)));
    const r = random(3);
    for (let i = 0; i < 34; i++) s += leaf(r() * 300, 468 + r() * 86, 5 + r() * 6, r() * 360, i % 2 ? a : b);
    return s;
  },
  inkWaves: ([a, b, c]) => {
    const curl = (x, y, k, f) => path(`M${x - 70 * k} ${y + 34 * k} C${x - 40 * k} ${y - 26 * k} ${x + 34 * k} ${y - 36 * k} ${x + 46 * k} ${y - 2 * k} C${x + 30 * k} ${y - 16 * k} ${x + 6 * k} ${y - 12 * k} ${x + 8 * k} ${y + 4 * k} C${x + 10 * k} ${y + 22 * k} ${x + 40 * k} ${y + 30 * k} ${x + 80 * k} ${y + 34 * k}Z`, f);
    let s = wave(540, 14, 70, a) + curl(70, 516, 1, a) + curl(212, 524, 0.9, b) + curl(150, 536, 0.6, a) + curl(262, 62, 0.55, b);
    [[84, 486], [100, 494], [232, 494], [246, 504], [292, 42], [280, 28]].forEach(([x, y], i) => (s += circle(x, y, i % 2 ? 2 : 3.5, c)));
    return s + line('M14 500 q30 -18 60 -6 M170 502 q26 -16 54 -4', c, 2);
  },
  storm: ([a, b]) => {
    let s = line('M276 -6 L250 34 L268 38 L232 98', a, 4) + line('M250 34 L226 46 L220 62', a, 2) + line('M268 38 L296 54 L290 72', b, 2);
    s += line('M62 464 L44 500 L62 502 L30 556', a, 3) + line('M244 470 L222 504 L240 508 L214 556', b, 3.5) + line('M222 504 L196 514 L190 536', b, 2);
    const r = random(13);
    for (let i = 0; i < 34; i++) s += line(`M${n(r() * 310)} ${n(466 + r() * 82)} l-5 11`, i % 2 ? a : b, 1.2, 'opacity="0.55"');
    return s;
  },
  fire: ([a, b, c]) => {
    let s = '';
    [[14, 74], [52, 52], [92, 90], [136, 60], [178, 84], [222, 54], [262, 98], [296, 66]].forEach(([x, h]) => (s += flame(x, 562, 30, h, a) + flame(x + 6, 562, 19, h * 0.68, b) + flame(x + 9, 562, 10, h * 0.4, c)));
    return s + flame(262, 96, 24, 78, a) + flame(264, 94, 15, 52, b) + flame(266, 92, 8, 30, c) + flame(226, 72, 9, 30, b) + flame(292, 118, 9, 28, b);
  },
  butterflies: ([a, b, c]) => {
    let s = '';
    const fly = (x, y, k, f, r) => at(x, y, r, `<path d="M0 0 C${-k * 1.5} ${-k * 1.5} ${-k * 2} ${-k * 0.1} ${-k * 0.3} ${k * 0.1} C${-k * 1.3} ${k * 0.3} ${-k * 0.9} ${k * 1.3} 0 ${k * 0.3} C${k * 0.9} ${k * 1.3} ${k * 1.3} ${k * 0.3} ${k * 0.3} ${k * 0.1} C${k * 2} ${-k * 0.1} ${k * 1.5} ${-k * 1.5} 0 0Z" fill="${f}"/>` + line(`M0 ${-k * 0.25} V${k * 0.55} M0 ${-k * 0.25} L${-k * 0.3} ${-k * 0.8} M0 ${-k * 0.25} L${k * 0.3} ${-k * 0.8}`, '#14203A', 1.2));
    [[246, 48, 15, a, 18], [208, 30, 7, b, -20], [282, 92, 9, c, -8], [14, 214, 8, b, 24], [286, 368, 9, a, -22], [44, 508, 17, b, -18], [118, 536, 10, c, 14], [196, 502, 13, a, -8], [260, 534, 19, c, 22]].forEach(([x, y, k, f, r]) => (s += fly(x, y, k, f, r)));
    return s + line('M60 520 q30 20 56 14 M208 512 q20 26 44 20', a, 1, 'stroke-dasharray="1 5"');
  },
  peaks: ([sun, haze, mid, near]) =>
    circle(206, 520, 46, sun) +
    path('M-10 530 L46 486 L92 518 L150 472 L214 526 L262 494 L310 522 V640 H-10Z', mid, 'opacity="0.75"') +
    path('M-10 556 L60 514 L110 544 L170 520 L236 556 L282 532 L310 548 V640 H-10Z', near) +
    circle(264, 52, 24, sun, 'opacity="0.9"') + path('M180 82 Q214 60 244 74 Q274 56 310 68 V88 Q270 76 244 90 Q214 80 180 82Z', haze, 'opacity="0.8"'),
  crescents: ([gold, red, blue]) => {
    let s = crescent(262, 54, 30, gold, -28);
    s += line('M-10 500 C50 462 100 540 170 506 S270 478 312 512', red, 9) + line('M-10 528 C60 500 104 566 182 530 S276 510 312 544', blue, 9) + line('M-10 516 C54 484 102 552 176 518 S272 494 312 528', gold, 2.5);
    [[212, 30, 9], [236, 86, 5], [288, 104, 7], [14, 200, 7], [286, 330, 6], [30, 478, 8], [130, 486, 5], [224, 550, 9], [96, 552, 6], [276, 478, 5]].forEach(([x, y, r], i) => (s += sparkle(x, y, r, i % 3 ? gold : red)));
    return s + crescent(64, 552, 9, gold, -28) + crescent(242, 492, 11, gold, 18);
  },
  droplets: ([deep, light, white]) => {
    let s = '';
    const drop = (x, y, k, f) => path(`M${x} ${y - k * 1.7} C${x + k * 0.3} ${y - k} ${x + k} ${y - k * 0.4} ${x + k} ${y + k * 0.1} A${k} ${k} 0 0 1 ${x - k} ${y + k * 0.1} C${x - k} ${y - k * 0.4} ${x - k * 0.3} ${y - k} ${x} ${y - k * 1.7}Z`, f) + circle(x - k * 0.35, y, k * 0.22, white, 'opacity="0.85"');
    [[[250, 548], [deep, light]], [[66, 540], [light, deep]]].forEach(([[x, y], colors]) => [46, 30, 16].forEach((r, i) => (s += `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.3}" fill="none" stroke="${colors[i % 2]}" stroke-width="2" opacity="${0.45 + i * 0.2}"/>`)));
    s += line('M-10 486 C40 470 80 502 130 486 S230 470 310 490', light, 5, 'opacity="0.45"') + line('M-10 504 C50 492 96 518 160 502 S262 492 310 508', light, 3, 'opacity="0.35"') + line('M180 86 C210 74 232 96 262 84 S292 78 310 86', light, 4, 'opacity="0.5"');
    [[250, 512, 11, deep], [66, 508, 9, light], [160, 520, 7, deep], [266, 56, 16, deep], [236, 40, 8, light], [290, 30, 6, light], [16, 214, 6, light], [286, 342, 7, deep]].forEach(([x, y, k, f]) => (s += drop(x, y, k, f)));
    return s + sparkle(208, 66, 7, light) + sparkle(122, 546, 6, white);
  },
  shrine: ([red, plum, paper]) => {
    // A plain torii gate, blank paper slips and a few flames.
    let s = path('M150 486 Q215 500 290 484 L288 495 Q215 509 152 497Z', red) + `<rect x="162" y="510" width="118" height="7" fill="${red}"/><rect x="177" y="496" width="10" height="70" fill="${red}"/><rect x="254" y="496" width="10" height="70" fill="${red}"/><rect x="217" y="501" width="8" height="10" fill="${red}"/>`;
    const slip = (x, y, r) => at(x, y, r, `<rect x="-6" y="0" width="12" height="32" rx="1.5" fill="${paper}" stroke="${red}" stroke-width="1.5"/>` + line('M-2.5 6 H2.5', plum, 2));
    [[238, 24, 12], [266, 38, -8], [290, 20, 18], [34, 492, -16], [66, 514, 10]].forEach(([x, y, r]) => (s += slip(x, y, r)));
    [[22, 556, 30], [92, 558, 20], [128, 556, 26]].forEach(([x, y, h]) => (s += flame(x, y, h * 0.4, h, red) + flame(x + 2, y, h * 0.22, h * 0.6, plum)));
    return s + flame(212, 92, 9, 28, plum) + flame(226, 74, 6, 18, red) + flame(12, 232, 7, 22, plum) + flame(288, 352, 8, 24, red);
  },
  roses: ([rose, leafy, deep]) => {
    let s = '';
    const bloom = (x, y, r) =>
      leaf(x, y, r * 2, 155, leafy) + leaf(x, y, r * 2, 20, leafy) + circle(x, y, r, rose) +
      line(`M${x - r * 0.65} ${y + r * 0.1} a${r * 0.65} ${r * 0.65} 0 0 1 ${r * 1.2} ${-r * 0.35} M${x + r * 0.6} ${y + r * 0.1} a${r * 0.55} ${r * 0.55} 0 0 1 ${-r} ${r * 0.35} M${x - r * 0.25} ${y} a${r * 0.28} ${r * 0.28} 0 1 1 ${r * 0.3} ${r * 0.28}`, deep, Math.max(1.2, r * 0.12));
    [[258, 52, 17], [286, 90, 9], [46, 514, 18], [86, 540, 11], [250, 526, 20], [212, 550, 10]].forEach(([x, y, r]) => (s += bloom(x, y, r)));
    [[214, 34, 8], [232, 84, 5], [288, 22, 6], [140, 494, 9], [172, 522, 6], [118, 514, 5], [14, 210, 7], [286, 344, 7]].forEach(([x, y, r], i) => (s += sparkle(x, y, r, i % 2 ? rose : leafy)));
    return s + line('M142 552 l10 -14 h-8 l10 -16', leafy, 2.5);
  },
  heartChain: ([gold, pink, white]) => {
    let s = '';
    /** Linked hearts hung along a quadratic curve from `a` through `b` to `c`. */
    const chain = (a, b, c, count, k) => {
      const p = (t) => [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * (1 - t) * t * b[i] + t ** 2 * c[i]);
      s += line(`M${a} Q${b} ${c}`, gold, 2);
      for (let i = 1; i < count; i++) {
        const [x, y] = p(i / count);
        s += heart(x, y, k, i % 2 ? pink : gold) + circle(x - k * 0.45, y - k * 0.3, k * 0.18, white);
      }
    };
    chain([176, -6], [236, 118], [310, 30], 7, 8);
    chain([-10, 476], [140, 574], [310, 470], 10, 10);
    [[212, 72, 6], [288, 98, 5], [16, 206, 7], [286, 340, 6], [70, 546, 8], [152, 488, 6], [238, 546, 9], [32, 520, 5]].forEach(([x, y, r], i) => (s += sparkle(x, y, r, i % 2 ? pink : gold)));
    return s;
  },
  gala: ([red, deep, stem, silver]) => {
    let s = path('M186 -6 C220 14 244 40 310 46 V-6Z', deep) + path('M214 -6 C240 8 262 24 310 26 V-6Z', red);
    s += line('M-10 540 C60 494 110 560 180 536 S258 488 312 500', silver, 3, 'opacity="0.6"');
    s += line('M236 512 C232 534 220 548 200 570', stem, 4) + leaf(224, 542, 24, 195, stem) + leaf(230, 530, 22, -10, stem);
    s += circle(240, 500, 22, red) + line('M226 502 a15 15 0 0 1 27 -8 M254 502 a13 13 0 0 1 -23 9 M235 500 a6 6 0 1 1 7 6 M222 492 a21 21 0 0 1 22 -11', deep, 2.5);
    [[40, 506, 30], [66, 540, 140], [112, 514, 250], [158, 548, 80], [288, 540, 200], [262, 76, 110], [14, 208, 40], [286, 336, 300]].forEach(([x, y, r]) => (s += leaf(x, y, 13, r, red)));
    [[224, 66, 7], [290, 90, 5], [92, 488, 6], [180, 500, 8], [28, 550, 5]].forEach(([x, y, r]) => (s += sparkle(x, y, r, silver)));
    return s;
  },
};

export const drawFlat = (name, colors, { bg }) => MOTIFS[name](colors).replaceAll('var(--bg)', bg);
