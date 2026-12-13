// Flat artwork for the comic packs (docs/themes/comic-packs.mjs), on the same 300 × 620 phone as
// art-flat.mjs: solid shapes, inked edges, no shading. `m` is the theme's ornament colors.
//
// Room to draw in: top right (x 205–300, y 0–95), the side margins, and the band between the Spin
// button and the tab bar (y 458–564), which may run on behind the tab bar.
import { at, circle, leaf, line, n, path, random, sparkle } from './art-flat.mjs';

const inked = (ink, width = 2.5) => `stroke="${ink}" stroke-width="${width}" stroke-linejoin="round"`;
const poly = (points, fill, extra = '') => path(`M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join(' L')}Z`, fill, extra);
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`;
/** Points alternating between two radii, for stars and impact bursts. */
const spikes = (x, y, outer, inner, count, turn = -90) =>
  Array.from({ length: count * 2 }, (_, i) => {
    const a = ((turn + (i * 180) / count) * Math.PI) / 180;
    const r = i % 2 ? inner : outer;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
const star = (x, y, r, fill, extra = '') => poly(spikes(x, y, r, r * 0.45, 5), fill, extra);
/** Comic-print dots that shrink to nothing `reach` away from (x, y). */
const halftone = (x, y, reach, color, opacity = 0.35, step = 9) => {
  let s = '';
  let row = 0;
  for (let dy = -reach; dy <= reach; dy += step * 0.87, row++) {
    for (let dx = -reach + (row % 2) * (step / 2); dx <= reach; dx += step) {
      const r = step * 0.38 * (1 - Math.hypot(dx, dy) / reach);
      if (r > 0.5) s += circle(x + dx, y + dy, r, color);
    }
  }
  return `<g opacity="${opacity}">${s}</g>`;
};
/** A flat cartoon cloud: the outline is drawn first so the puffs merge inside it. */
const cloud = (x, y, s, fill, ink) => {
  const puffs = [[-s * 1.25, s * 0.12, s * 0.66], [-s * 0.35, -s * 0.36, s * 0.92], [s * 0.72, -s * 0.12, s * 0.74], [s * 1.45, s * 0.24, s * 0.52]];
  const base = [-s * 1.25, s * 0.12, s * 2.7, s * 0.66];
  const draw = (extra, color) => puffs.map(([dx, dy, r]) => circle(x + dx, y + dy, r, color, extra)).join('') + rect(x + base[0], y + base[1], base[2], base[3], color, extra);
  return draw(`stroke="${ink}" stroke-width="5"`, ink) + draw('', fill);
};
/** A streak that is blunt at `x` and comes to a point `len` to the left. */
const streak = (x, y, len, h, fill) => path(`M${x} ${y - h / 2} L${x - len} ${y} L${x} ${y + h / 2} Q${x + h * 0.7} ${y} ${x} ${y - h / 2}Z`, fill);

// ---------- Splash Page ----------

/** A quarter or half web spun from (cx, cy) across the given angles. */
function web(cx, cy, from, to, spokes, rings, color) {
  const point = (deg, r) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
  const step = (to - from) / (spokes - 1);
  const reach = rings.at(-1) * 1.14;
  let d = '';
  for (let i = 0; i < spokes; i++) d += `M${cx} ${cy} L${point(from + i * step, reach).map(n).join(' ')} `;
  for (const r of rings) {
    d += `M${point(from, r).map(n).join(' ')} `;
    for (let i = 1; i < spokes; i++) d += `Q${point(from + (i - 0.5) * step, r * 0.84).map(n).join(' ')} ${point(from + i * step, r).map(n).join(' ')} `;
  }
  return line(d, color, 1.6);
}

/** Flat-roofed buildings with a grid of windows, some lit. */
function towers(list, fill, ink, lit, seed) {
  const r = random(seed);
  return list
    .map(([x, top, w]) => {
      let s = rect(x, top, w, 640 - top, fill, inked(ink));
      for (let wy = top + 9; wy < 610; wy += 14) for (let wx = x + 7; wx < x + w - 8; wx += 12) if (r() > 0.55) s += rect(wx, wy, 5, 7, lit);
      return s;
    })
    .join('');
}

const MOTIFS = {
  web([ink, blue, red, lit, strand]) {
    let s = halftone(0, 470, 74, red, 0.3);
    s += web(303, -3, 90, 180, 6, [24, 46, 70, 96], strand);
    s += web(-3, 148, -20, 90, 5, [18, 34, 50], strand);
    s += towers([[-8, 512, 46], [34, 492, 40], [70, 530, 52], [190, 520, 44], [230, 486, 42], [268, 508, 40]], blue, ink, lit, 5);
    s += towers([[118, 544, 40], [154, 534, 40]], blue, ink, lit, 9);
    // A water tower on the tallest left roof.
    s += line('M45 492 L42 506 M67 492 L70 506 M45 492 L67 506 M67 492 L45 506', ink, 2) + rect(42, 470, 28, 22, red, inked(ink)) + poly([[39, 470], [56, 458], [73, 470]], red, inked(ink));
    return s + line('M230 486 H272', ink, 4) + line('M251 486 V462', ink, 2.5) + circle(251, 461, 3.5, red, inked(ink, 1.5));
  },
  banner([ink, red, white, blue]) {
    let s = halftone(2, 300, 62, blue, 0.35);
    s += poly([[214, -4], [238, -4], [304, 62], [304, 86]], red, inked(ink));
    s += poly([[244, -4], [262, -4], [304, 38], [304, 56]], white, inked(ink));
    s += poly([[268, -4], [304, -4], [304, 32]], blue, inked(ink));
    [[220, 62, 11], [208, 30, 6], [286, 108, 7], [14, 178, 8], [285, 340, 9], [15, 400, 6]].forEach(([x, y, r]) => (s += star(x, y, r, white, inked(ink, 2))));
    const band = (y, fill) => path(`M-10 ${y} C50 ${y - 26} 100 ${y + 20} 160 ${y} S260 ${y - 24} 312 ${y - 6} V640 H-10Z`, fill, inked(ink));
    s += band(506, red) + band(524, white) + band(542, red) + band(560, white) + band(578, red);
    return s + star(36, 482, 16, blue, inked(ink)) + star(72, 474, 8, white, inked(ink, 2)) + star(262, 478, 12, blue, inked(ink)) + star(238, 468, 6, white, inked(ink, 2));
  },
  alloy([ink, red, gold, cyan, deep]) {
    let s = '';
    s += poly([[206, -4], [304, -4], [304, 104], [276, 92], [262, 56], [228, 44]], red, inked(ink, 3));
    s += poly([[240, -4], [304, -4], [304, 66], [284, 56], [274, 28], [250, 20]], gold, inked(ink, 3));
    s += line('M228 44 L240 12 M262 56 L290 74 M274 28 L304 12', ink, 2);
    [[220, 8], [236, 34], [270, 66], [294, 90]].forEach(([x, y]) => (s += circle(x, y, 2.4, ink)));
    s += at(256, 40, 35, rect(-11, -3, 22, 6, cyan, `rx="3" ${inked(ink, 1.8)}`));
    s += line('M6 190 V230 L18 242 V300 M294 190 V250 L282 262 V330 L294 342 V372', gold, 3);
    [[6, 190], [18, 300], [294, 190], [294, 372]].forEach(([x, y]) => (s += circle(x, y, 4.5, gold, inked(ink, 2))));
    s += poly([[-8, 482], [48, 476], [92, 512], [208, 512], [252, 476], [308, 482], [308, 640], [-8, 640]], red, inked(ink, 3));
    s += poly([[-8, 516], [40, 508], [86, 542], [214, 542], [260, 508], [308, 516], [308, 640], [-8, 640]], gold, inked(ink, 3));
    s += poly([[92, 512], [208, 512], [196, 532], [104, 532]], deep, inked(ink));
    s += line('M48 476 L40 508 M252 476 L260 508 M86 542 L76 564 M214 542 L224 564', ink, 2.5);
    [116, 141, 166].forEach((x) => (s += rect(x, 518, 18, 7, cyan, `rx="3.5" ${inked(ink, 1.8)}`)));
    [[12, 494], [288, 494], [20, 536], [280, 536]].forEach(([x, y]) => (s += circle(x, y, 3, ink)));
    return s;
  },
  rubble([ink, green, purple, rock, rockDeep]) {
    let s = poly(spikes(262, 40, 66, 36, 12, -82), purple, inked(ink, 3)) + poly(spikes(262, 40, 42, 22, 10, -70), green, inked(ink, 3));
    s += halftone(6, 190, 58, purple, 0.35) + halftone(294, 420, 58, green, 0.4);
    const chunk = (x, y, r, turn, fill) => at(x, y, turn, poly([[-r, -r * 0.3], [-r * 0.2, -r], [r * 0.9, -r * 0.5], [r, r * 0.55], [-r * 0.4, r * 0.85]], fill, inked(ink)));
    s += poly([[-8, 528], [34, 508], [62, 534], [96, 520], [128, 552], [150, 522], [176, 548], [204, 512], [240, 532], [268, 500], [308, 518], [308, 640], [-8, 640]], rock, inked(ink, 3));
    s += poly([[-8, 556], [40, 540], [92, 564], [148, 546], [212, 566], [262, 540], [308, 552], [308, 640], [-8, 640]], rockDeep, inked(ink, 3));
    s += line('M150 522 L140 500 L152 486 L142 470 M150 522 L164 498 M62 534 L70 560 M204 512 L196 536 L210 552 M268 500 L262 526', ink, 3);
    s += chunk(52, 484, 12, 20, rock) + chunk(90, 500, 7, -30, rockDeep) + chunk(238, 488, 13, -15, rock) + chunk(208, 472, 6, 40, rockDeep) + chunk(284, 474, 8, 10, rock);
    s += chunk(14, 330, 7, 25, rock) + chunk(284, 262, 8, -35, rock) + chunk(12, 436, 5, 60, rockDeep);
    return s + line('M108 470 L100 488 M192 468 L198 488 M28 462 L38 476 M270 450 L262 466', green, 4);
  },
  bridge([ink, puff, gold, rain]) {
    let s = '';
    for (const [x, y] of [[10, 190], [22, 232], [8, 300], [26, 352], [286, 150], [272, 210], [292, 292], [276, 380], [14, 420]]) s += line(`M${x} ${y} l-7 18`, rain, 2.5);
    s += poly([[262, 44], [236, 84], [252, 84], [232, 122], [282, 72], [264, 72], [284, 44]], gold, inked(ink));
    s += cloud(258, 34, 26, puff, ink) + cloud(214, 14, 14, puff, ink);
    // The bridge: stacked arcs of one very wide circle.
    const bands = ['#E5484D', '#F5873B', '#FFD447', '#4CC56B', '#3FA7E0', '#8E62D9'];
    const arc = (r) => `M${n(150 - r)} 830 A${r} ${r} 0 0 1 ${n(150 + r)} 830`;
    s += line(arc(343), ink, 3) + line(arc(299), ink, 3);
    bands.forEach((color, i) => (s += `<path d="${arc(338 - i * 7)}" fill="none" stroke="${color}" stroke-width="7.4"/>`));
    s += cloud(34, 552, 27, puff, ink) + cloud(268, 556, 30, puff, ink) + cloud(150, 578, 24, puff, ink);
    return s + sparkle(96, 470, 9, gold) + sparkle(214, 466, 6, gold);
  },
  prowl([ink, violet, silver, shadow]) {
    const slash = (x, y, len, width) => path(`M${x} ${y} Q${x - len * 0.32} ${y + len * 0.42} ${x - len * 0.72} ${y + len * 0.78} Q${x - len * 0.3 + width} ${y + len * 0.5} ${x} ${y}Z`, violet, inked(ink, 2));
    let s = halftone(300, 0, 96, violet, 0.3) + slash(262, 2, 82, 15) + slash(284, 14, 82, 15) + slash(304, 30, 76, 14);
    // Jungle leaves in the margins.
    const frond = (x, y, len, turn, fill) => leaf(x, y, len, turn, fill);
    s += frond(-8, 236, 34, -28, shadow) + frond(-8, 252, 40, 14, violet) + frond(-6, 268, 28, 50, shadow);
    s += frond(308, 372, 38, 196, violet) + frond(308, 388, 30, 150, shadow) + frond(306, 356, 28, 232, shadow);
    const teeth = (y, h, w, fill, shift) => {
      let out = '';
      for (let x = -w + shift; x < 310; x += w) out += poly([[x, y], [x + w / 2, y - h], [x + w, y]], fill, inked(ink, 2));
      return out;
    };
    s += teeth(516, 28, 30, silver, 0) + rect(-8, 516, 316, 124, violet, inked(ink, 3));
    s += teeth(542, 18, 20, shadow, 0) + rect(-8, 542, 316, 98, shadow, inked(ink, 3));
    for (let x = 10; x < 300; x += 20) s += poly([[x, 522], [x + 5, 528], [x, 534], [x - 5, 528]], silver);
    return s + teeth(566, 12, 15, silver, 0);
  },

  // ---------- Cape & Cowl ----------

  nightCity([ink, stone, lamp, far]) {
    let s = circle(262, 46, 30, lamp, inked(ink)) + circle(252, 38, 6, ink, 'opacity="0.12"') + circle(272, 54, 8, ink, 'opacity="0.12"') + circle(270, 34, 3.5, ink, 'opacity="0.12"');
    s += path('M206 60 q10 -14 26 -8 q10 -12 26 -2 q18 -2 22 12 h-72z', far, inked(ink, 2));
    const r = random(23);
    for (let i = 0; i < 26; i++) {
      const [x, y] = i % 2 ? [3 + r() * 24, 150 + r() * 300] : [273 + r() * 24, 130 + r() * 320];
      s += line(`M${n(x)} ${n(y)} l-4 11`, far, 1.6, 'opacity="0.8"');
    }
    // Two beams that stay under the Spin button and carry nothing.
    s += poly([[64, 566], [16, 458], [56, 458], [76, 566]], lamp, 'opacity="0.38"') + poly([[230, 566], [250, 458], [296, 458], [242, 566]], lamp, 'opacity="0.38"');
    s += towers([[-6, 526, 34], [56, 510, 36], [122, 534, 32], [186, 506, 34], [254, 522, 30]], far, ink, lamp, 3);
    s += towers([[26, 540, 34], [90, 530, 34], [152, 548, 36], [218, 532, 38], [282, 544, 30]], stone, ink, lamp, 8);
    const spire = (x, y, w, h, fill) => poly([[x, y], [x + w / 2, y - h], [x + w, y]], fill, inked(ink)) + line(`M${x + w / 2} ${y - h} v-10`, ink, 2);
    return s + spire(56, 510, 36, 30, far) + spire(186, 506, 34, 36, far) + spire(90, 530, 34, 22, stone) + spire(254, 522, 30, 24, far);
  },
  yonder([ink, red, sun, puff]) {
    let s = '';
    for (let i = 0; i < 7; i++) {
      const a = 92 + i * 14;
      const at_ = (deg, r) => [302 + r * Math.cos((deg * Math.PI) / 180), -4 + r * Math.sin((deg * Math.PI) / 180)];
      s += poly([[302, -4], at_(a, 112), at_(a + 7, 112)], sun, 'opacity="0.75"');
    }
    s += circle(302, -4, 44, sun, inked(ink, 3));
    s += halftone(0, 250, 56, red, 0.28);
    const trail = (width, color) => line('M-14 552 C60 556 96 470 170 478 C224 484 244 500 284 472', color, width);
    s += trail(17, ink) + trail(12, red) + line('M-14 568 C62 572 100 486 170 492 C222 497 246 510 280 492', sun, 5);
    s += sparkle(288, 468, 14, sun) + sparkle(264, 456, 6, sun);
    s += cloud(36, 556, 25, puff, ink) + cloud(128, 578, 27, puff, ink) + cloud(234, 560, 30, puff, ink) + cloud(306, 532, 18, puff, ink);
    return s + line('M18 318 q7 -8 14 0 q7 -8 14 0 M268 176 q6 -7 12 0 q6 -7 12 0', ink, 2);
  },
  laurel([ink, gold, red, blue]) {
    let s = halftone(0, 430, 66, gold, 0.4);
    const branch = (d, leaves) => line(d, gold, 3.5) + leaves.map(([x, y, turn]) => leaf(x, y, 19, turn, gold)).join('');
    s += branch('M306 92 C264 82 232 54 218 10', [[294, 89, 200], [288, 87, 140], [272, 79, 210], [264, 74, 145], [249, 62, 225], [242, 55, 158], [231, 41, 243], [227, 33, 175], [221, 21, 255], [219, 14, 292]]);
    [[268, 30, 10], [290, 56, 6], [15, 190, 7], [285, 290, 8], [16, 372, 5]].forEach(([x, y, r]) => (s += star(x, y, r, gold, inked(ink, 2))));
    s += rect(-8, 516, 316, 124, red, inked(ink, 3)) + rect(-8, 556, 316, 90, blue, inked(ink, 3));
    // The key pattern, one hook every 24 points.
    let d = '';
    for (let x = -4; x < 310; x += 24) d += `M${x} 548 V524 H${x + 18} V542 H${x + 7} V533 H${x + 12} M${x} 548 H${x + 24} `;
    s += line(d, gold, 3.2);
    s += branch('M8 506 C40 498 62 482 70 462', [[16, 504, 200], [22, 502, 310], [36, 495, 215], [44, 490, 330], [58, 480, 240], [63, 473, 350], [70, 462, 295]]);
    s += branch('M292 506 C260 498 238 482 230 462', [[284, 504, 340], [278, 502, 230], [264, 495, 325], [256, 490, 210], [242, 480, 300], [237, 473, 190], [230, 462, 245]]);
    return s + star(150, 486, 15, gold, inked(ink)) + star(118, 492, 7, red, inked(ink, 2)) + star(182, 492, 7, red, inked(ink, 2));
  },
  speed([ink, red, orange, white]) {
    let s = halftone(300, 0, 104, red, 0.35);
    [[304, 16, 96, 9, red], [296, 34, 66, 7, orange], [304, 52, 92, 11, red], [290, 70, 52, 5, white], [304, 86, 70, 7, orange]].forEach(([x, y, l, h, f]) => (s += streak(x, y, l, h, f)));
    for (const [x, y, l, h, f] of [[30, 172, 40, 6, red], [22, 190, 34, 4, orange], [300, 330, 36, 6, red], [300, 348, 28, 4, orange]]) s += streak(x, y, l, h, f);
    s += [[176, 480, 184, 20, red], [236, 502, 244, 26, orange], [150, 524, 158, 14, white], [272, 540, 282, 24, red], [196, 560, 204, 12, orange]].map(([x, y, l, h, f]) => streak(x, y, l, h, f)).join('');
    const chevron = (x, fill) => poly([[x, 470], [x + 20, 470], [x + 40, 496], [x + 20, 522], [x, 522], [x + 20, 496]], fill, inked(ink));
    s += chevron(196, white) + chevron(222, orange) + chevron(248, red);
    s += cloud(34, 562, 15, white, ink) + cloud(86, 570, 10, white, ink);
    return s + [[288, 462, 9], [162, 464, 7], [112, 550, 8], [14, 414, 7]].map(([x, y, r]) => sparkle(x, y, r, red)).join('');
  },
  orbit([ink, green, bright, white]) {
    let s = '';
    const r = random(31);
    for (let i = 0; i < 24; i++) {
      const [x, y] = i < 8 ? [200 + r() * 96, 6 + r() * 92] : i < 16 ? [3 + r() * 26, 150 + r() * 300] : [272 + r() * 25, 150 + r() * 300];
      s += i % 4 ? circle(x, y, 1 + r() * 1.3, green) : sparkle(x, y, 4 + r() * 4, green);
    }
    s += `<g transform="rotate(-24 262 46)"><ellipse cx="262" cy="46" rx="48" ry="14" fill="none" stroke="${ink}" stroke-width="7"/></g>`;
    s += circle(262, 46, 27, green, inked(ink, 3)) + path('M240 34 q18 6 44 -2 M236 52 q26 10 50 2', 'none', `stroke="${bright}" stroke-width="5" stroke-linecap="round"`);
    s += `<g transform="rotate(-24 262 46)">${line('M214 46 A48 14 0 0 0 310 46', ink, 7)}${line('M214 46 A48 14 0 0 0 310 46', bright, 3.5)}</g>`;
    const hexa = (x, y, rad, fill, extra = '') => poly(Array.from({ length: 6 }, (_, i) => [x + rad * Math.cos((i * Math.PI) / 3), y + rad * Math.sin((i * Math.PI) / 3)]), fill, extra);
    const block = (x, y, fill) => hexa(x, y, 25, fill, inked(ink, 3)) + hexa(x, y, 16, 'none', `stroke="${white}" stroke-width="1.8" opacity="0.75"`);
    s += line('M-10 470 L120 566 M310 466 L186 566', bright, 9, 'opacity="0.45"') + line('M-10 470 L120 566 M310 466 L186 566', white, 2.5);
    s += [[18, 540, green], [56, 562, bright], [56, 518, bright], [94, 540, green], [244, 540, green], [206, 562, bright], [282, 518, bright], [282, 562, green], [132, 562, green], [170, 562, bright]].map(([x, y, f]) => block(x, y, f)).join('');
    return s + sparkle(150, 492, 13, bright) + sparkle(122, 476, 6, green) + sparkle(184, 472, 7, green);
  },
  reef([ink, orange, teal, foam, amber]) {
    let s = poly([[214, -4], [232, -4], [196, 108], [172, 104]], foam, 'opacity="0.3"') + poly([[252, -4], [284, -4], [264, 118], [230, 112]], foam, 'opacity="0.3"');
    const fish = (x, y, k, fill, flip = 1) =>
      `<g transform="translate(${x} ${y}) scale(${k * flip} ${k})">${path('M-16 0 C-6 -12 10 -10 16 0 C10 10 -6 12 -16 0Z M-14 0 L-27 -9 L-25 9Z', fill, inked(ink, 2 / k))}${circle(8, -2, 2, ink)}</g>`;
    s += fish(252, 46, 1.2, orange, -1) + fish(282, 76, 0.75, amber, -1) + fish(226, 82, 0.6, amber, -1);
    [[286, 24, 8], [272, 8, 4], [14, 206, 9], [24, 184, 4], [286, 300, 7], [278, 278, 3.5], [16, 388, 5], [128, 478, 6], [142, 460, 3.5]].forEach(([x, y, r]) => (s += circle(x, y, r, 'none', `stroke="${teal}" stroke-width="2"`) + circle(x - r * 0.35, y - r * 0.35, r * 0.24, teal)));
    const kelp = (x, base, h, sway) => {
      const d = `M${x} ${base} C${x - sway} ${base - h * 0.3} ${x + sway} ${base - h * 0.62} ${x - sway * 0.4} ${base - h}`;
      return line(d, ink, 12) + line(d, teal, 7.5);
    };
    s += kelp(14, 560, 108, 20) + kelp(38, 560, 74, -15) + kelp(284, 560, 112, -20) + kelp(260, 560, 66, 14);
    // Scale mail: rows of half circles, each row over the one above.
    for (let row = 0; row < 6; row++) {
      for (let x = -10 + (row % 2) * 15; x < 320; x += 30) {
        const y = 514 + row * 13;
        s += path(`M${x - 15} ${y} a15 17 0 0 0 30 0Z`, row % 2 ? amber : orange, inked(ink, 2));
      }
    }
    return s + fish(104, 494, 0.9, orange) + fish(196, 484, 0.65, amber, -1);
  },
};

export function drawComic(name, colors) {
  if (!MOTIFS[name]) throw new Error(`No comic artwork called ${name}`);
  return MOTIFS[name](colors);
}
