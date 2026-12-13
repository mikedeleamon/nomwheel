// The drawings changed after the themes were picked, keyed `packId-themeId` as in picks.json.
// All are flat: solid shapes, no shading. Same 300 × 620 phone and colors as the other artwork.
import { at, circle, drawFlat, flower, heart, leaf, line, n, path, random, sparkle } from './art-flat.mjs';
import { mix } from './art.mjs';

let uid = 0;
const repeat = (count, make) => Array.from({ length: count }, (_, i) => make(i)).join('');
const ellipse = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${extra}/>`;
/** A point on the curve from `a`, pulled toward `b`, to `c`. */
const along = (a, b, c, t) => [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * (1 - t) * t * b[i] + t ** 2 * c[i]);

/** A cherry blossom: five notched petals and a ring of dots. */
const blossom = (x, y, r, fill, centre, turn = 0) => {
  const petal = `M0 0 C${n(-r * 0.62)} ${n(-r * 0.22)} ${n(-r * 0.66)} ${n(-r * 0.92)} ${n(-r * 0.22)} ${n(-r)} L0 ${n(-r * 0.8)} L${n(r * 0.22)} ${n(-r)} C${n(r * 0.66)} ${n(-r * 0.92)} ${n(r * 0.62)} ${n(-r * 0.22)} 0 0Z`;
  return at(x, y, turn,
    repeat(5, (i) => `<g transform="rotate(${72 * i})">${path(petal, fill)}</g>`) +
      repeat(5, (i) => circle(Math.cos(((36 + 72 * i) * Math.PI) / 180) * r * 0.34, Math.sin(((36 + 72 * i) * Math.PI) / 180) * r * 0.34, r * 0.07, centre)) +
      circle(0, 0, r * 0.15, centre));
};

export const REVISED = {
  // The flat weave and sea, with the red ribbon knotted on the band.
  'highSeas-strawSail': (colors, env) => {
    const red = colors[1];
    return (
      drawFlat('weave', colors, env) +
      path('M274 34 C284 48 290 58 304 66 L292 68 L296 80 C284 66 272 54 264 36Z', mix(red, '#000000', 0.25)) +
      path('M262 34 C268 52 258 68 266 88 L274 80 L282 90 C276 70 286 52 278 34Z', red) +
      ellipse(272, 34.5, 11, 9.5, red, `stroke="${mix(red, '#000000', 0.3)}" stroke-width="1.6"`)
    );
  },

  'highSeas-greenSteel': ([steel, green], { dark }) => {
    const r = random(47);
    const pale = mix(steel, '#FFFFFF', 0.5);
    const spark = dark ? '#FFE9A0' : steel;
    /** A sword stroke: a long, thin lens from `a` to `b`, lit along one side, over a wider green one. */
    const slash = ([x1, y1], [x2, y2], width) => {
      const len = Math.hypot(x2 - x1, y2 - y1);
      const turn = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
      const lens = (over, under) => `M0 0 Q${n(len * 0.58)} ${n(over)} ${n(len)} 0 Q${n(len * 0.58)} ${n(under)} 0 0Z`;
      return at(x1, y1, turn, path(lens(-width * 2.2, width * 0.8), green, 'opacity="0.3"') + path(lens(-width, width * 0.35), steel) + path(lens(-width, -width * 0.3), pale));
    };
    let s = slash([166, -12], [318, 100], 9) + slash([198, -14], [314, 66], 11) + slash([236, -14], [312, 36], 8);
    s += slash([-14, 466], [212, 556], 12) + slash([-14, 500], [190, 570], 14) + slash([-14, 532], [150, 578], 10);
    for (const [x, y, count, reach] of [[204, 552, 16, 24], [268, 58, 11, 18]]) {
      for (let i = 0; i < count; i++) {
        const angle = r() * Math.PI * 2;
        const [from, to] = [8 + r() * 6, 17 + r() * reach];
        s += line(`M${n(x + Math.cos(angle) * from)} ${n(y + Math.sin(angle) * from)} L${n(x + Math.cos(angle) * to)} ${n(y + Math.sin(angle) * to)}`, spark, 1.2);
      }
    }
    s += sparkle(206, 552, 12, spark) + sparkle(268, 58, 9, spark);
    // Leaves caught mid-cut, their halves drifting apart.
    const halved = ([x, y, len, turn]) =>
      at(x, y, turn, path(`M0 -2 C${n(len * 0.22)} ${n(-len * 0.48)} ${n(len * 0.68)} ${n(-len * 0.4)} ${len} -2Z`, mix(green, '#FFFFFF', 0.28)) + path(`M3 4 C${n(len * 0.22)} ${n(len * 0.5)} ${n(len * 0.68)} ${n(len * 0.42)} ${len + 3} 4Z`, green));
    s += [[236, 496, 34, -24], [262, 530, 30, -56], [218, 530, 26, 8], [274, 474, 20, 30], [282, 330, 14, -40], [10, 210, 14, 20]].map(halved).join('');
    for (let i = 0; i < 24; i++) s += circle(150 + r() * 150, 466 + r() * 90, 0.8 + r() * 1.2, i % 2 ? green : steel);
    return s;
  },

  'fullPower-greenSage': ([ring, stone], { dark }) => {
    const r = random(107);
    const c = dark ? mix(ring, '#FFFFFF', 0.25) : ring;
    let s = repeat(4, (i) => `<circle cx="262" cy="50" r="${[26, 44, 64, 88][i]}" fill="none" stroke="${c}" stroke-width="${n(3.4 - i * 0.6)}" opacity="${n(0.9 - i * 0.17)}"${i > 1 ? ' stroke-dasharray="30 8 6 8"' : ''}/>`);
    s += circle(262, 50, 13, c) + circle(257, 45, 3.5, '#FFFFFF', 'opacity="0.8"');
    s += repeat(4, (i) => ellipse(150, 544, [40, 76, 114, 154][i], [40, 76, 114, 154][i] * 0.2, 'none', `stroke="${c}" stroke-width="${n(3 - i * 0.45)}" opacity="${n(0.9 - i * 0.16)}"`));
    for (let i = 0; i < 18; i++) s += line(`M${n(40 + r() * 220)} ${n(500 + r() * 46)} v${n(-8 - r() * 22)}`, c, 1.4, 'opacity="0.45"');
    const rock = ([x, y, k, turn]) =>
      at(x, y, turn,
        path(`M${-k} ${n(k * 0.1)} L${n(-k * 0.55)} ${n(-k * 0.7)} L${n(k * 0.35)} ${n(-k * 0.75)} L${k} ${n(-k * 0.1)} L${n(k * 0.55)} ${n(k * 0.7)} L${n(-k * 0.45)} ${n(k * 0.72)}Z`, stone) +
          path(`M${n(k * 0.35)} ${n(-k * 0.75)} L${k} ${n(-k * 0.1)} L${n(k * 0.55)} ${n(k * 0.7)} L${n(k * 0.05)} ${n(-k * 0.05)}Z`, mix(stone, '#000000', 0.28)));
    s += [[30, 496, 19, 12], [68, 532, 11, -20], [246, 516, 24, -8], [284, 478, 12, 30], [152, 484, 9, 5], [112, 510, 6, 40], [200, 540, 8, -30], [14, 218, 9, 40], [288, 372, 10, -30], [198, 476, 5, 10]].map(rock).join('');
    s += leaf(96, 478, 18, -30, '#5F9E3A') + leaf(212, 500, 14, 150, '#5F9E3A') + leaf(204, 26, 16, 40, '#5F9E3A');
    for (let i = 0; i < 26; i++) s += circle(r() * 300, 462 + r() * 96, 1 + r() * 1.4, c, 'opacity="0.6"');
    return s;
  },

  'highSeas-tangerineChart': ([ink, fruit, leafy, seaColor], { dark }) => {
    const paper = dark ? '#3A2A17' : '#F6D89A';
    const land = mix(leafy, paper, 0.35);
    let s = path('M-12 476 C30 462 70 478 110 470 S190 460 230 474 S290 466 312 470 V640 H-12Z', paper);
    s += line('M-12 476 C30 462 70 478 110 470 S190 460 230 474 S290 466 312 470', ink, 1.6, 'opacity="0.55"');
    s += line('M-10 500 H310 M-10 530 H310 M40 468 V600 M120 468 V600 M200 468 V600 M270 468 V600', ink, 0.7, 'opacity="0.25"');
    for (const d of ['M112 486 C132 474 160 480 164 494 C176 500 168 514 150 512 C140 526 116 520 118 508 C102 506 100 492 112 486Z', 'M230 520 C246 506 276 510 280 526 C296 536 282 552 262 548 C244 558 224 546 232 536 C220 532 220 524 230 520Z']) {
      s += path(d, land, `stroke="${ink}" stroke-width="1.4" stroke-linejoin="round"`);
    }
    s += line('M66 530 C96 500 124 548 160 530 S206 476 250 494', ink, 2.4, 'stroke-dasharray="3 6"') + line('M250 488 l14 14 M264 488 l-14 14', '#C0341D', 4.2);
    const point = (turn, long, wide) => at(0, 0, turn, path(`M0 ${-long} L${wide} ${-wide} L0 0Z`, ink) + path(`M0 ${-long} L${-wide} ${-wide} L0 0Z`, fruit));
    s += at(42, 518, 0, circle(0, 0, 25, 'none', `stroke="${ink}" stroke-width="1.2"`) + [45, 135, 225, 315].map((t) => point(t, 17, 4)).join('') + [0, 90, 180, 270].map((t) => point(t, 32, 5)).join('') + circle(0, 0, 3.4, fruit));
    for (const [x, y, k] of [[206, 546, 17], [96, 552, 13], [184, 508, 11]]) s += circle(x, y, k, fruit) + leaf(x, y - k, k * 1.1, -28, leafy) + circle(x - k * 0.35, y - k * 0.35, k * 0.2, '#FFFFFF', 'opacity="0.7"');
    // The top corner as it was.
    s += line('M232 62 c22 -18 52 -2 40 18 c-10 15 -34 7 -26 -6 c5 -8 17 -4 14 3', seaColor, 3);
    return s + circle(284, 30, 14, fruit) + leaf(284, 16, 14, -30, leafy);
  },

  'scrollShadow-indigoStatic': ([a, b], { dark }) => {
    const id = `z${uid++}`;
    const bolts = [
      ['M306 14 L268 34 L284 40 L244 66 L256 70 L232 92', a, 3.5], ['M276 36 L296 62 L286 64 L304 86', b, 2], ['M244 66 L220 62 L212 74', b, 2],
      ['M-6 488 L38 508 L28 516 L82 522 L70 534 L128 548', a, 3.5], ['M38 508 L60 486 L70 494', b, 2], ['M180 544 L206 520 L196 516 L236 500 L226 494 L262 476', b, 2.5], ['M236 500 L268 510 L264 520 L302 532', a, 2.5],
    ];
    const halo = bolts.map(([d, c, w]) => line(d, dark ? c : '#35B5FF', w * 3.8, `opacity="${dark ? 0.55 : 0.6}"`)).join('');
    return (
      `<defs><filter id="${id}" filterUnits="userSpaceOnUse" x="-40" y="-40" width="380" height="700"><feGaussianBlur stdDeviation="3.6"/></filter></defs>` +
      `<g filter="url(#${id})">${halo}</g>` +
      bolts.map(([d, c, w]) => line(d, c, w)).join('')
    );
  },

  'scrollShadow-petalPunch': ([a, b, c]) => {
    let s = line('M150 640 L142 556 L162 532 L146 510 L158 486 M142 556 L104 538 L94 512 L66 504 M162 532 L204 524 L222 498 L256 494 M104 538 L72 548 L46 538 M204 524 L228 546 L272 550', c, 2.5);
    const r = random(11);
    for (let i = 0; i < 26; i++) {
      const [x, y] = i < 9 ? [196 + r() * 104, 24 + r() * 70] : i < 14 ? [r() * 26, 160 + r() * 240] : [r() * 300, 470 + r() * 84];
      s += leaf(x, y, 9 + r() * 8, r() * 360, i % 3 ? a : b);
    }
    const pale = mix(a, '#FFFFFF', 0.35);
    [[262, 38, 18, a, 8], [229, 66, 11, pale, -16], [290, 92, 9, a, 30], [42, 494, 17, a, -10], [88, 546, 12, pale, 22], [264, 486, 19, a, 14], [216, 546, 11, pale, 40], [13, 232, 10, a, 0], [288, 352, 9, pale, 24]].forEach(([x, y, k, fill, turn]) => (s += blossom(x, y, k, fill, b, turn)));
    return s;
  },

  'scrollShadow-crowDusk': ([red, black], { dark }) => {
    const r = random(89);
    const eye = mix(red, '#FFFFFF', 0.4);
    let s = circle(252, 58, 40, red) + [[238, 46, 9], [264, 72, 11], [270, 40, 5.5], [240, 76, 4.5]].map(([x, y, k]) => circle(x, y, k, mix(red, '#000000', 0.22))).join('');
    s += path('M190 82 C220 70 240 84 262 76 C280 70 294 80 312 74 V86 C290 92 270 84 252 90 C232 96 208 88 190 82Z', black, 'opacity="0.55"');
    /** A crow in flight, wings up, facing left. */
    const crow = (x, y, k, turn, flap) => {
      const wing = `M-2 -1 C-6 ${-12 * flap} -16 ${-20 * flap} -32 ${-22 * flap} L-27 ${-17 * flap} L-35 ${-15 * flap} L-27 ${-12 * flap} L-33 ${-8 * flap} L-24 ${-7 * flap} L-27 ${-3 * flap} C-18 ${-4 * flap} -10 1 -4 4Z`;
      return at(x, y, turn,
        `<g transform="scale(${k})"><g transform="translate(5 -1) scale(-0.82 0.9)">${path(wing, black)}</g>` + path('M6 1 L20 -2 L18 2 L23 4 L17 5 L20 9 L6 5Z', black) + ellipse(1, 2, 10, 4.6, black) + circle(-9, -0.5, 4, black) + path('M-12 -2 L-19 0.5 L-12 2Z', black) + path(wing, black) + circle(-10, -1.4, 1, eye) + '</g>');
    };
    s += crow(234, 62, 1.45, -8, 1) + crow(282, 94, 0.75, 6, 0.6) + crow(198, 24, 0.62, -14, 1) + crow(286, 24, 0.55, 10, 0.45);
    // The one that stayed behind, on its branch.
    s += path('M-12 560 C24 540 52 544 80 528 C104 514 126 520 150 504 L152 508 C132 524 108 522 86 536 C58 552 30 552 -12 574Z', black) + path('M80 528 C86 510 80 500 88 486 L91 488 C86 500 94 514 88 526Z', black) + path('M42 546 C50 558 68 558 80 566 L78 570 C64 562 46 564 36 550Z', black);
    s += ellipse(116, 505, 14, 8, black, 'transform="rotate(-20 116 505)"') + circle(128, 495, 5.6, black) + path('M132 492 L143 495 L132 498Z', black) + path('M106 508 L84 522 L90 524 L86 528 L108 514Z', black) + path('M108 501 C116 496 126 500 130 506 C120 512 108 514 98 516Z', black) + line('M114 511 v8 M120 510 v8', black, 1.6) + circle(130, 493.5, 1.2, eye);
    const feather = ([x, y, len, turn]) => {
      const w = len * 0.13;
      return at(x, y, turn,
        path(`M0 0 C${n(len * 0.16)} ${n(-w)} ${n(len * 0.44)} ${n(-w * 1.15)} ${n(len * 0.6)} ${n(-w * 0.95)} L${n(len * 0.56)} ${n(-w * 0.35)} L${n(len * 0.68)} ${n(-w * 0.82)} C${n(len * 0.82)} ${n(-w * 0.65)} ${n(len * 0.95)} ${n(-w * 0.3)} ${len} 0 C${n(len * 0.86)} ${n(w * 0.6)} ${n(len * 0.66)} ${n(w * 0.85)} ${n(len * 0.46)} ${n(w * 0.9)} L${n(len * 0.4)} ${n(w * 0.25)} L${n(len * 0.34)} ${n(w * 0.85)} C${n(len * 0.22)} ${n(w * 0.75)} ${n(len * 0.1)} ${n(w * 0.4)} 0 0Z`, black) +
          line(`M${n(-len * 0.2)} 0 Q${n(len * 0.4)} ${n(-w * 0.18)} ${n(len * 0.92)} 0`, mix(black, '#FFFFFF', 0.55), 1));
    };
    s += [[4, 186, 42, 72], [288, 322, 46, 112], [172, 548, 66, -22], [214, 514, 78, 30], [250, 470, 52, -48], [238, 564, 44, 172], [26, 482, 34, 118], [184, 470, 34, 64]].map(feather).join('');
    for (let i = 0; i < 24; i++) s += circle(140 + r() * 160, 462 + r() * 96, 0.8 + r() * 1.3, i % 2 ? red : black);
    return s;
  },

  'sugarParlor-lilyPond': ([deep, pad, bloom, water], { dark }) => {
    const r = random(151);
    const foam = dark ? '#BFE2F5' : '#FFFFFF';
    const surface = 'M-12 482 C50 462 90 486 150 472 S250 462 312 480';
    let s = path(`${surface} V640 H-12Z`, water) + line(surface, foam, 2.2, 'opacity="0.85"');
    for (let i = 0; i < 22; i++) s += line(`M${n(r() * 290)} ${n(486 + r() * 74)} h${n(6 + r() * 20)}`, foam, 1.6, 'opacity="0.55"');
    const rings = (x, y, sizes, color) => sizes.map((k, i) => ellipse(x, y, k, k * 0.3, 'none', `stroke="${color}" stroke-width="1.5" opacity="${n(0.75 - i * 0.22)}"`)).join('');
    s += rings(76, 528, [52, 66], foam) + rings(256, 540, [58, 72], foam) + rings(154, 510, [12, 22], foam);
    const lily = (x, y, k, f) => path(`M${x} ${y} L${x + k} ${y - k * 0.25} A${k} ${k * 0.55} 0 1 1 ${x + k * 0.7} ${y - k * 0.42}Z`, f);
    s += lily(52, 528, 40, pad) + lily(232, 540, 48, deep) + lily(136, 556, 30, pad) + flower(62, 514, 13, bloom) + flower(246, 522, 16, bloom);
    return s + rings(264, 58, [36, 46], water) + lily(262, 54, 26, pad) + flower(270, 44, 10, bloom);
  },

  'moonBlossom-stillWater': ([a, b, c]) => {
    /** A spiral drawn from its eye outward. */
    const whorl = (x, y, size, turns) =>
      `M${Array.from({ length: 60 }, (_, i) => {
        const t = i / 59;
        const angle = -Math.PI / 2 - (1 - t) * turns * Math.PI * 2;
        return `${n(x + Math.cos(angle) * (1.5 + size * t))} ${n(y + Math.sin(angle) * (1.5 + size * t) * 0.85)}`;
      }).join(' L')}`;
    /** A curling wave, lined with Kanzemizu: streams running up its back and rolling into an eddy. */
    const curl = (x, y, k, fill) => {
      const id = `z${uid++}`;
      const p = (dx, dy) => `${n(x + dx * k)} ${n(y + dy * k)}`;
      const shape = `M${p(-70, 34)} C${p(-40, -26)} ${p(34, -36)} ${p(46, -2)} C${p(30, -16)} ${p(6, -12)} ${p(8, 4)} C${p(10, 22)} ${p(40, 30)} ${p(80, 34)}Z`;
      const streams = repeat(5, (i) => line(`M${p(-70 + i * 11, 34 + i)} C${p(-40 + i * 8, -26 + i * 9)} ${p(22 - i * 2, -35 + i * 9)} ${p(42 - i * 4, -8 + i * 6)}`, c, Math.max(0.9, 1.7 * k)));
      return (
        `<clipPath id="${id}"><path d="${shape}"/></clipPath>` + path(shape, fill) +
        `<g clip-path="url(#${id})">${streams}${circle(x - 12 * k, y + 7 * k, 15 * k, fill)}${line(whorl(x - 12 * k, y + 7 * k, 13 * k, 2.4), c, Math.max(0.9, 1.6 * k))}</g>`
      );
    };
    let s = curl(72, 496, 1, a) + curl(214, 502, 0.92, b) + curl(152, 514, 0.6, a) + curl(262, 62, 0.55, b);
    [[86, 462], [102, 470], [234, 470], [248, 482], [292, 42], [280, 28]].forEach(([x, y], i) => (s += circle(x, y, i % 2 ? 2 : 3.5, b)));
    // The sea itself is Seigaiha: overlapping rows of concentric arcs, each row laid over the one behind.
    const size = 20;
    s += `<rect x="-10" y="534" width="320" height="100" fill="${a}"/>`;
    for (let row = 0; row < 8; row++) {
      for (let x = row % 2 ? 0 : -size; x <= 300 + size; x += size * 2) {
        const y = 534 + row * (size / 2);
        s += circle(x, y, size, a, `stroke="${c}" stroke-width="1.5"`) + [0.72, 0.45, 0.18].map((t) => circle(x, y, size * t, 'none', `stroke="${c}" stroke-width="1.5"`)).join('');
      }
    }
    return s;
  },

  // The flat storm without its rain.
  'moonBlossom-thunderhead': ([a, b]) =>
    line('M276 -6 L250 34 L268 38 L232 98', a, 4) + line('M250 34 L226 46 L220 62', a, 2) + line('M268 38 L296 54 L290 72', b, 2) +
    line('M62 464 L44 500 L62 502 L30 556', a, 3) + line('M244 470 L222 504 L240 508 L214 556', b, 3.5) + line('M222 504 L196 514 L190 536', b, 2),

  'moonBlossom-flutterGarden': ([a, b, c], { dark }) => {
    const r = random(173);
    const ink = dark ? '#0B1020' : '#14203A';
    const stem = dark ? '#3E7A68' : '#3F8A6E';
    const green = dark ? '#4C9A80' : '#2F7D62';
    const fly = (x, y, k, color, turn) => {
      const fore = 'M-0.5 -2 C-4 -12 -14 -19 -21 -16 C-25 -12 -20 -4 -13 -1 C-9 1 -4 1 -0.5 0Z';
      const hind = 'M-0.5 1 C-9 0 -18 4 -17 10 C-16 17 -9 17 -5 12 C-2 9 -1 5 -0.5 3Z';
      const pale = mix(color, '#FFFFFF', 0.45);
      const side = path(fore, color) + path(hind, color) + `<g transform="translate(-4 -1) scale(0.55)">${path(fore, pale)}</g><g transform="translate(-3 2.6) scale(0.55)">${path(hind, pale)}</g>` + circle(-19.5, -13, 1.3, '#FFFFFF') + circle(-13.5, 10.5, 1.2, '#FFFFFF');
      const body = ellipse(0, 1, 1.7, 8.5, ink) + circle(0, -8.5, 2.2, ink) + line('M0 -10 Q-4 -15 -7 -16 M0 -10 Q4 -15 7 -16', dark ? pale : ink, 0.9);
      return at(x, y, turn, `<g transform="scale(${n(k / 17)})">${side}<g transform="scale(-1 1)">${side}</g>${body}</g>`);
    };
    let s = line('M60 520 q30 26 56 6 M208 512 q20 30 48 20 M150 470 q26 -10 44 30 M246 48 q-26 34 -48 40', a, 1.3, 'stroke-dasharray="1 6"');
    s += line('M20 620 Q28 566 12 538 M52 620 Q50 570 66 546 M118 620 Q124 574 112 556 M188 620 Q180 572 196 550 M288 620 Q280 566 296 532 M236 620 Q240 580 230 562', stem, 2.4);
    s += leaf(30, 560, 24, -140, green) + leaf(190, 564, 24, -40, green) + leaf(284, 558, 26, -150, green) + leaf(114, 566, 20, -30, green);
    [[12, 534, 14, c, 20], [66, 544, 11, a, 0], [112, 554, 9, c, 40], [196, 548, 12, a, 15], [296, 530, 14, c, -10], [232, 560, 10, a, 30]].forEach(([x, y, k, color, turn]) => (s += blossom(x, y, k, mix(color, '#FFFFFF', 0.38), color, turn)));
    s += fly(248, 46, 19, a, 18) + fly(206, 28, 8, b, -22) + fly(283, 94, 11, c, -10) + fly(14, 214, 10, b, 26) + fly(287, 368, 11, a, -24);
    s += fly(46, 500, 21, b, -18) + fly(118, 528, 12, c, 16) + fly(184, 486, 17, a, -10) + fly(262, 514, 23, c, 22) + fly(96, 472, 8, a, -30);
    for (let i = 0; i < 26; i++) s += circle(r() * 300, 456 + r() * 100, 0.8 + r() * 1.3, i % 2 ? b : c);
    return s;
  },

  'starlightCharm-sweetheartGold': ([gold, pink, white], { dark }) => {
    const r = random(199);
    const paleGold = mix(gold, '#FFFFFF', 0.45);
    const charm = (x, y, k, color, turn) => at(x, y, turn, heart(0, 0, k * 1.3, gold) + heart(0, 0, k * 0.92, color === gold ? paleGold : color) + circle(-k * 0.38, -k * 0.34, k * 0.16, '#FFFFFF', 'opacity="0.9"'));
    /** A chain of links along a curve, hung with hearts. */
    const chain = (a, b, c, links, hung) => {
      let out = '';
      for (let i = 0; i <= links; i++) {
        const [x, y] = along(a, b, c, i / links);
        const [nx, ny] = along(a, b, c, Math.min(1, (i + 0.5) / links));
        const turn = (Math.atan2(ny - y, nx - x) * 180) / Math.PI;
        out += at(x, y, turn, i % 2 ? line('M-4 0 H4', gold, 2.6) : ellipse(0, 0, 6, 3.8, 'none', `stroke="${gold}" stroke-width="2.2"`));
      }
      hung.forEach(([t, k, color]) => {
        const [x, y] = along(a, b, c, t);
        out += line(`M${n(x)} ${n(y)} v${n(k * 0.7)}`, gold, 1.6) + charm(x, y + k * 1.6, k, color, (r() - 0.5) * 22);
      });
      return out;
    };
    let s = chain([172, -8], [240, 112], [312, 22], 26, [[0.3, 8, pink], [0.55, 12, gold], [0.8, 8, pink]]);
    s += chain([-12, 462], [146, 556], [312, 456], 46, [[0.07, 8, gold], [0.2, 12, pink], [0.34, 9, gold], [0.5, 19, pink], [0.66, 9, gold], [0.8, 12, pink], [0.93, 8, gold]]);
    s += charm(30, 552, 11, pink, -20) + charm(272, 548, 13, gold, 18) + charm(86, 468, 6, pink, 12) + charm(214, 470, 7, gold, -14) + charm(14, 214, 7, pink, -18) + charm(287, 342, 8, gold, 16);
    [[206, 74, 7], [292, 100, 6], [16, 188, 6], [134, 552, 8], [190, 544, 6], [62, 500, 6], [244, 502, 7], [120, 480, 5], [286, 24, 5]].forEach(([x, y, k], i) => (s += sparkle(x, y, k, i % 2 ? pink : dark ? white : gold)));
    for (let i = 0; i < 40; i++) s += circle(r() * 300, 456 + r() * 104, 0.7 + r() * 1.2, i % 2 ? gold : pink);
    return s;
  },
};
