// The theme artwork: one drawing per motif on the 300 × 620 phone, layered back to front and lit
// from the top left. `draw(name, colors, { dark, bg })` returns the SVG that sits behind the screen.
//
// Room to draw in: top right (x 195–300, y 0–95), the side margins, and the band between the Spin
// button and the tab bar (y 458–564).

// ---------- Numbers and color ----------

export const n = (v) => +v.toFixed(1);
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
  const to = rgb(b);
  return '#' + rgb(a).map((x, i) => Math.round(x + (to[i] - x) * t).toString(16).padStart(2, '0')).join('').toUpperCase();
};
const tint = (c, t) => mix(c, '#FFFFFF', t);
const shade = (c, t) => mix(c, '#000000', t);
/** Repeatable scatter, so the page only changes when a theme does. */
const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- Shapes ----------

export const circle = (x, y, r, fill, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra}/>`;
export const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const ellipse = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${extra}/>`;
const rect = (x, y, w, h, fill, extra = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${extra}/>`;
const line = (d, stroke, width, extra = '') =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${n(width)}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const group = (body, attrs) => `<g ${attrs}>${body}</g>`;
const at = (x, y, rot, body, extra = '') => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot)})" ${extra}>${body}</g>`;
const repeat = (count, make) => Array.from({ length: count }, (_, i) => make(i)).join('');
const pts = (list) => list.map(([x, y]) => `${n(x)} ${n(y)}`).join(' L');
/** A point on the curve from `a`, pulled toward `b`, to `c`. */
const along = (a, b, c, t) => [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * (1 - t) * t * b[i] + t ** 2 * c[i]);

// ---------- Paint and filters ----------

// Ids must not repeat: every phone is on the page at once.
let uid = 0;
let defs = '';
const define = (tag, attrs, body) => {
  const id = `a${uid++}`;
  defs += `<${tag} id="${id}" ${attrs}>${body}</${tag}>`;
  return `url(#${id})`;
};
const stops = (list) => list.map(([offset, color, opacity = 1]) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('');
/** A gradient across each shape it fills, top to bottom unless told otherwise. */
const fade = (list, [x1, y1, x2, y2] = [0, 0, 0, 1]) => define('linearGradient', `x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"`, stops(list));
/** A gradient across a stretch of the screen. */
const span = (x1, y1, x2, y2, list) => define('linearGradient', `gradientUnits="userSpaceOnUse" x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}"`, stops(list));
/** A lit ball: highlight up and to the left, shadow round the far edge. */
const ball = (c, light = tint(c, 0.55), dark = shade(c, 0.3)) => define('radialGradient', 'cx="0.5" cy="0.5" r="0.62" fx="0.32" fy="0.28"', stops([[0, light], [0.45, c], [1, dark]]));
const halo = (c, strength) => define('radialGradient', '', stops([[0, c, strength], [1, c, 0]]));
const glow = (x, y, r, c, strength) => circle(x, y, r, halo(c, strength));
const REGION = 'filterUnits="userSpaceOnUse" x="-40" y="-40" width="380" height="700"';
const blur = (amount) => define('filter', REGION, `<feGaussianBlur stdDeviation="${amount}"/>`);
/** A cast shadow, so a thing sits above what is behind it. */
const lift = (depth = 2.5, strength = 0.3) =>
  define('filter', REGION, `<feDropShadow dx="${n(depth * 0.6)}" dy="${depth}" stdDeviation="${n(depth * 0.7)}" flood-opacity="${strength}"/>`);
/** Breaks up clean edges: flame, fur, foam, smoke. */
const ripple = (fx, fy, amount, seed) =>
  define('filter', REGION, `<feTurbulence type="fractalNoise" baseFrequency="${fx} ${fy}" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="${amount}" xChannelSelector="R" yChannelSelector="G"/>`);

// ---------- Things ----------

const sparkle = (x, y, r, fill, extra = '') =>
  path(`M${n(x)} ${n(y - r)} Q${n(x)} ${n(y)} ${n(x + r)} ${n(y)} Q${n(x)} ${n(y)} ${n(x)} ${n(y + r)} Q${n(x)} ${n(y)} ${n(x - r)} ${n(y)} Q${n(x)} ${n(y)} ${n(x)} ${n(y - r)}Z`, fill, extra);
/** A catch of light: a sparkle with a bloom round it. */
const glint = (x, y, r, color, core = '#FFFFFF') => glow(x, y, r * 2.2, color, 0.65) + sparkle(x, y, r, color) + sparkle(x, y, r * 0.55, core);
const motes = (r, count, x, y, w, h, colors, size = 1.4) =>
  repeat(count, (i) => circle(x + r() * w, y + r() * h, 0.4 + r() * size, colors[i % colors.length], `opacity="${n(0.4 + r() * 0.55)}"`));

/** A leaf with a lit half, a shaded half and its veins. It grows from (x, y) toward `rot`. */
const blade = (x, y, len, rot, light, dark, saw = false) => {
  const w = len * 0.46;
  const half = (side) => {
    if (!saw) return `M0 0 C${n(len * 0.22)} ${n(w * side)} ${n(len * 0.68)} ${n(w * 0.85 * side)} ${n(len)} 0Z`;
    const teeth = [0.14, 0.28, 0.42, 0.56, 0.7, 0.84].map((t) => {
      const h = w * 0.74 * Math.sin(Math.PI * t * 0.92) * side;
      return `L${n(len * t)} ${n(h * 1.06)} L${n(len * (t + 0.06))} ${n(h * 0.84)}`;
    });
    return `M0 0 ${teeth.join(' ')} L${n(len)} 0Z`;
  };
  let veins = `M0 0 Q${n(len * 0.5)} ${n(-w * 0.07)} ${n(len * 0.93)} 0`;
  for (const t of [0.22, 0.42, 0.62]) veins += ` M${n(len * t)} 0 l${n(len * 0.15)} ${n(-w * 0.4 * (1 - t * 0.5))} M${n(len * t)} 0 l${n(len * 0.15)} ${n(w * 0.4 * (1 - t * 0.5))}`;
  return at(x, y, rot, path(half(-1), light) + path(half(1), dark) + line(veins, tint(light, 0.45), 0.7, 'opacity="0.7"'));
};

/** An S-curved tongue of flame: wide at `base`, its tip drifting `s` to the side. */
const tongue = (x, base, w, h, s, fill, extra = '') => {
  const p = (dx, dy) => `${n(x + dx)} ${n(base - h * dy)}`;
  return path(
    `M${p(-w / 2, 0)} C${p(-w * 0.75, 0.25)} ${p(-w * 0.05 + s * 0.2, 0.42)} ${p(-w * 0.12 + s * 0.55, 0.64)} C${p(-w * 0.18 + s * 0.8, 0.8)} ${p(s * 0.65, 0.88)} ${p(s, 1)} ` +
      `C${p(s * 0.8, 0.82)} ${p(w * 0.3 + s * 0.55, 0.72)} ${p(w * 0.22 + s * 0.35, 0.52)} C${p(w * 0.14 + s * 0.15, 0.38)} ${p(w * 0.8, 0.26)} ${p(w / 2, 0)}Z`,
    fill,
    extra,
  );
};
/** One whole flame in three heats, edges flickering. */
const blaze = (x, base, w, h, deep, warm, hot, seed = 4) => {
  const outer = fade([[0, deep, 0.15], [0.45, deep], [1, warm]]);
  const inner = fade([[0, warm, 0.35], [0.5, warm], [1, hot]]);
  const heart = fade([[0, hot, 0.2], [0.55, tint(hot, 0.65)], [1, '#FFFFFF']]);
  const body =
    tongue(x - w * 0.3, base, w * 0.55, h * 0.68, -w * 0.26, outer) + tongue(x + w * 0.3, base, w * 0.55, h * 0.6, w * 0.28, outer) + tongue(x, base, w, h, w * 0.1, outer) +
    tongue(x - w * 0.1, base, w * 0.62, h * 0.68, -w * 0.12, inner) + tongue(x + w * 0.2, base, w * 0.4, h * 0.46, w * 0.18, inner) +
    tongue(x, base, w * 0.36, h * 0.38, w * 0.04, heart);
  return glow(x, base - h * 0.3, h * 0.85, warm, 0.45) + group(body, `filter="${ripple(0.05, 0.035, Math.max(5, w * 0.16), seed)}"`);
};

/** A forked path between two points. */
const jag = (a, b, rough, depth, r) => {
  let points = [a, b];
  for (let d = 0; d < depth; d++, rough *= 0.55) {
    points = points.flatMap((p, i) => {
      const q = points[i + 1];
      if (!q) return [p];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const off = (r() - 0.5) * rough;
      return [p, [(p[0] + q[0]) / 2 - ((q[1] - p[1]) / len) * off, (p[1] + q[1]) / 2 + ((q[0] - p[0]) / len) * off]];
    });
  }
  return points;
};
/** Lightning: a bloom, the colored arc and a white-hot core. */
const zap = (points, color, width, soft) => {
  const d = `M${pts(points)}`;
  return line(d, color, width * 4, `filter="${soft}" opacity="0.6"`) + line(d, color, width) + line(d, '#FFFFFF', width * 0.38);
};

/** A heap of rounded puffs, lit from above. */
const cloud = (x, y, s, top, bottom) => {
  const fill = span(x, y - s * 1.4, x, y + s * 0.8, [[0, top], [0.5, top], [1, bottom]]);
  return (
    circle(x - s * 1.15, y + s * 0.1, s * 0.62, fill) + circle(x + s * 1.3, y + s * 0.18, s * 0.54, fill) + circle(x + s * 0.6, y - s * 0.15, s * 0.82, fill) +
    circle(x - s * 0.35, y - s * 0.42, s * 0.98, fill) + rect(x - s * 1.25, y, s * 2.6, s * 0.72, fill, `rx="${n(s * 0.36)}"`)
  );
};
const bubble = (x, y, r, color) =>
  circle(x, y, r, define('radialGradient', '', stops([[0.45, color, 0.05], [0.85, color, 0.35], [1, color, 0.85]]))) +
  line(`M${n(x - r * 0.62)} ${n(y - r * 0.12)} A${n(r * 0.66)} ${n(r * 0.66)} 0 0 1 ${n(x - r * 0.08)} ${n(y - r * 0.64)}`, '#FFFFFF', Math.max(0.9, r * 0.15), 'opacity="0.95"') +
  circle(x + r * 0.42, y + r * 0.46, r * 0.1, '#FFFFFF', 'opacity="0.8"');
/** A hanging drop of water. */
const droplet = (x, y, k, color) =>
  path(`M${n(x)} ${n(y - k * 1.8)} C${n(x + k * 0.3)} ${n(y - k)} ${n(x + k)} ${n(y - k * 0.4)} ${n(x + k)} ${n(y + k * 0.1)} A${n(k)} ${n(k)} 0 0 1 ${n(x - k)} ${n(y + k * 0.1)} C${n(x - k)} ${n(y - k * 0.4)} ${n(x - k * 0.3)} ${n(y - k)} ${n(x)} ${n(y - k * 1.8)}Z`, ball(color, tint(color, 0.8), shade(color, 0.2))) +
  ellipse(x - k * 0.38, y - k * 0.1, k * 0.18, k * 0.34, '#FFFFFF', `opacity="0.9" transform="rotate(25 ${n(x - k * 0.38)} ${n(y - k * 0.1)})"`) +
  line(`M${n(x - k * 0.45)} ${n(y + k * 0.7)} Q${n(x + k * 0.2)} ${n(y + k)} ${n(x + k * 0.65)} ${n(y + k * 0.45)}`, '#FFFFFF', Math.max(0.6, k * 0.12), 'opacity="0.55"');

/** A rose built from rings of petals round a tight cup. */
const rose = (x, y, r, color) => {
  const outer = fade([[0, tint(color, 0.28)], [0.55, color], [1, shade(color, 0.35)]]);
  const inner = fade([[0, tint(color, 0.18)], [1, shade(color, 0.45)]]);
  const ring = (count, size, turn, fill) =>
    repeat(count, (i) =>
      group(
        path(`M0 0 C${n(-size * 0.95)} ${n(-size * 0.1)} ${n(-size * 0.85)} ${n(-size * 1.05)} 0 ${n(-size * 0.96)} C${n(size * 0.85)} ${n(-size * 1.05)} ${n(size * 0.95)} ${n(-size * 0.1)} 0 0Z`, fill, `stroke="${tint(color, 0.35)}" stroke-width="0.7" stroke-opacity="0.8"`),
        `transform="rotate(${turn + (360 / count) * i})"`,
      ),
    );
  const cup = line(
    `M${n(-r * 0.24)} ${n(r * 0.02)} C${n(-r * 0.22)} ${n(-r * 0.28)} ${n(r * 0.24)} ${n(-r * 0.3)} ${n(r * 0.24)} 0 C${n(r * 0.22)} ${n(r * 0.24)} ${n(-r * 0.1)} ${n(r * 0.2)} ${n(-r * 0.06)} ${n(-r * 0.02)} C0 ${n(-r * 0.1)} ${n(r * 0.1)} ${n(-r * 0.04)} ${n(r * 0.05)} ${n(r * 0.04)}`,
    shade(color, 0.5), Math.max(0.8, r * 0.07));
  return at(x, y, 0, ring(5, r, 8, outer) + ring(5, r * 0.74, 44, outer) + circle(0, 0, r * 0.46, shade(color, 0.3)) + ring(4, r * 0.46, 20, inner) + cup, `filter="${lift(2.2, 0.35)}"`);
};
/** A cherry blossom: five notched petals and its stamens. */
const sakura = (x, y, r, color, turn = 0) => {
  const fill = fade([[0, tint(color, 0.6)], [0.6, color], [1, shade(color, 0.22)]]);
  const petal = `M0 0 C${n(-r * 0.62)} ${n(-r * 0.22)} ${n(-r * 0.66)} ${n(-r * 0.92)} ${n(-r * 0.22)} ${n(-r)} L0 ${n(-r * 0.82)} L${n(r * 0.22)} ${n(-r)} C${n(r * 0.66)} ${n(-r * 0.92)} ${n(r * 0.62)} ${n(-r * 0.22)} 0 0Z`;
  const stamens = repeat(7, (i) => {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const [sx, sy] = [Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36];
    return line(`M0 0 L${n(sx)} ${n(sy)}`, shade(color, 0.3), 0.6) + circle(sx, sy, Math.max(0.7, r * 0.06), '#FFD95A');
  });
  return at(x, y, turn, repeat(5, (i) => group(path(petal, fill) + line(`M0 ${n(-r * 0.18)} L0 ${n(-r * 0.62)}`, tint(color, 0.55), 0.6), `transform="rotate(${72 * i})"`)) + stamens + circle(0, 0, r * 0.11, shade(color, 0.25)), `filter="${lift(1.6, 0.25)}"`);
};
const berry = (x, y, k, turn, color, green) => {
  const body = `M0 ${n(k * 1.3)} C${n(-k * 0.7)} ${n(k * 0.95)} ${n(-k * 1.3)} ${n(k * 0.05)} ${n(-k * 0.9)} ${n(-k * 0.55)} C${n(-k * 0.55)} ${n(-k)} ${n(-k * 0.1)} ${n(-k * 0.75)} 0 ${n(-k * 0.65)} C${n(k * 0.1)} ${n(-k * 0.75)} ${n(k * 0.55)} ${n(-k)} ${n(k * 0.9)} ${n(-k * 0.55)} C${n(k * 1.3)} ${n(k * 0.05)} ${n(k * 0.7)} ${n(k * 0.95)} 0 ${n(k * 1.3)}Z`;
  const seeds = [[-0.55, -0.25], [-0.05, -0.2], [0.48, -0.3], [-0.35, 0.25], [0.25, 0.2], [0.65, 0.08], [-0.65, 0.18], [-0.02, 0.62], [0.35, 0.6], [-0.3, 0.72]]
    .map(([a, b]) => ellipse(a * k, b * k, k * 0.085, k * 0.11, shade(color, 0.35)) + ellipse(a * k, b * k - k * 0.02, k * 0.045, k * 0.065, '#FFE9A0'))
    .join('');
  const crown = [-72, -36, 0, 36, 72].map((a) => at(0, -k * 0.66, a - 90, path(`M0 0 Q${n(k * 0.35)} ${n(-k * 0.2)} ${n(k * 0.72)} 0 Q${n(k * 0.35)} ${n(k * 0.2)} 0 0Z`, a % 72 === 0 ? green : shade(green, 0.2)))).join('');
  return at(x, y, turn, path(body, ball(color, tint(color, 0.45))) + seeds + ellipse(-k * 0.45, -k * 0.35, k * 0.22, k * 0.36, '#FFFFFF', 'opacity="0.45" transform="rotate(30)"') + crown + line(`M0 ${n(-k * 0.75)} q${n(k * 0.1)} ${n(-k * 0.45)} ${n(k * 0.4)} ${n(-k * 0.6)}`, shade(green, 0.25), k * 0.14), `filter="${lift(2.5, 0.3)}"`);
};
/** An ice crystal with two lit faces and a bright ridge. */
const crystal = (x, y, w, h, turn, soft, deep) =>
  at(x, y, turn,
    path(`M0 ${n(-h)} L${n(-w)} ${n(-h * 0.68)} L${n(-w * 0.85)} ${n(h * 0.18)} L0 ${n(h * 0.3)}Z`, fade([[0, '#FFFFFF', 0.95], [0.5, soft, 0.92], [1, deep, 0.85]])) +
    path(`M0 ${n(-h)} L${n(w)} ${n(-h * 0.68)} L${n(w * 0.85)} ${n(h * 0.18)} L0 ${n(h * 0.3)}Z`, fade([[0, soft, 0.95], [1, shade(deep, 0.2), 0.95]])) +
    path(`M0 ${n(-h)} L${n(-w)} ${n(-h * 0.68)} L0 ${n(-h * 0.56)} L${n(w)} ${n(-h * 0.68)}Z`, '#FFFFFF', 'opacity="0.42"') +
    line(`M0 ${n(-h * 0.56)} L0 ${n(h * 0.26)} M${n(-w)} ${n(-h * 0.68)} L0 ${n(-h)} L${n(w)} ${n(-h * 0.68)}`, '#FFFFFF', 1, 'opacity="0.85"') +
    line(`M${n(-w * 0.55)} ${n(-h * 0.5)} L${n(-w * 0.45)} ${n(-h * 0.1)}`, '#FFFFFF', 1.4, 'opacity="0.6"'),
  );
/** A faceted stone. */
const rock = (x, y, r, turn, color) =>
  at(x, y, turn,
    path(`M${n(-r)} ${n(r * 0.1)} L${n(-r * 0.55)} ${n(-r * 0.7)} L${n(r * 0.35)} ${n(-r * 0.75)} L${n(r)} ${n(-r * 0.1)} L${n(r * 0.55)} ${n(r * 0.7)} L${n(-r * 0.45)} ${n(r * 0.72)}Z`, shade(color, 0.22)) +
    path(`M${n(-r)} ${n(r * 0.1)} L${n(-r * 0.55)} ${n(-r * 0.7)} L${n(r * 0.35)} ${n(-r * 0.75)} L${n(r * 0.05)} ${n(-r * 0.05)}Z`, tint(color, 0.28)) +
    path(`M${n(r * 0.35)} ${n(-r * 0.75)} L${n(r)} ${n(-r * 0.1)} L${n(r * 0.05)} ${n(-r * 0.05)}Z`, color) +
    path(`M${n(r * 0.05)} ${n(-r * 0.05)} L${n(r)} ${n(-r * 0.1)} L${n(r * 0.55)} ${n(r * 0.7)}Z`, shade(color, 0.4)) +
    line(`M${n(-r)} ${n(r * 0.1)} L${n(r * 0.05)} ${n(-r * 0.05)} L${n(-r * 0.45)} ${n(r * 0.72)}`, shade(color, 0.45), 0.7, 'opacity="0.7"'),
  );
const heartPath = (s) => `M0 ${n(s * 0.85)} C${n(-s * 1.45)} ${n(-s * 0.15)} ${n(-s * 0.62)} ${n(-s * 1.15)} 0 ${n(-s * 0.38)} C${n(s * 0.62)} ${n(-s * 1.15)} ${n(s * 1.45)} ${n(-s * 0.15)} 0 ${n(s * 0.85)}Z`;
const starPath = (r, inner = 0.48) =>
  `M${pts(Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const q = i % 2 ? r * inner : r;
    return [Math.cos(a) * q, Math.sin(a) * q];
  }))}Z`;
/** A plump, glossy charm. */
const puffy = (x, y, r, turn, d, color) =>
  at(x, y, turn, path(d, ball(color, tint(color, 0.65), shade(color, 0.25)), `stroke="${tint(color, 0.45)}" stroke-width="0.8" stroke-linejoin="round"`) + ellipse(-r * 0.32, -r * 0.34, r * 0.26, r * 0.14, '#FFFFFF', `opacity="0.85" transform="rotate(-35 ${n(-r * 0.32)} ${n(-r * 0.34)})"`) + circle(-r * 0.02, -r * 0.52, r * 0.07, '#FFFFFF', 'opacity="0.8"'), `filter="${lift(2, 0.3)}"`);
/** A crescent opening to the right before `turn`. */
const crescentPath = (r) => `M0 ${-r} A${r} ${r} 0 1 0 0 ${r} A${n(r * 1.3)} ${n(r * 1.3)} 0 0 1 0 ${-r}Z`;
/** A ribbon of satin following a wave, with a sheen along it. */
const satin = (y, amp, length, shift, thick, color) => {
  const edge = (offset) => Array.from({ length: 34 }, (_, i) => {
    const x = -12 + i * 10;
    return [x, y + offset * (0.55 + 0.45 * Math.abs(Math.cos((x + shift) / (length * 0.8)))) + amp * Math.sin((x + shift) / length)];
  });
  const top = edge(0);
  const mid = edge(thick * 0.35);
  return (
    path(`M${pts(top)} L${pts(edge(thick).reverse())}Z`, span(0, 0, 300, 0, [[0, shade(color, 0.2)], [0.25, tint(color, 0.35)], [0.45, color], [0.7, shade(color, 0.25)], [0.88, tint(color, 0.25)], [1, color]])) +
    line(`M${pts(mid)}`, tint(color, 0.6), thick * 0.14, 'opacity="0.65"') + line(`M${pts(top)}`, tint(color, 0.45), 0.8)
  );
};
/** Waves with pointed crests and broad troughs, filled to the bottom. */
const swell = (y, amp, length, shift) =>
  Array.from({ length: 96 }, (_, i) => {
    const x = -20 + i * 3.5;
    return [x, y - amp * (1 - Math.abs(Math.sin(((x + shift) * Math.PI) / length))) ** 1.7];
  });
const sea = (y, amp, length, shift, color, foam = '#FFFFFF') => {
  const crest = swell(y, amp, length, shift);
  const r = random(Math.round(y * 7 + shift) + 3);
  let spray = '';
  for (let x = length - (shift % length); x < 320; x += length) {
    for (let i = 0; i < 9; i++) spray += circle(x + (r() - 0.35) * 18, y - amp + 1 + r() * r() * 7 - (i < 3 ? r() * 7 : 0), 0.6 + r() * 1.7, foam, `opacity="${n(0.6 + r() * 0.4)}"`);
  }
  return (
    path(`M${pts(crest)} L320 640 L-20 640Z`, fade([[0, tint(color, 0.25)], [0.3, color], [1, shade(color, 0.35)]])) +
    line(`M${pts(crest)}`, foam, 1.6, 'opacity="0.8"') +
    line(`M${pts(swell(y + 5, amp * 0.7, length, shift + 3))}`, tint(color, 0.45), 0.9, 'opacity="0.5" stroke-dasharray="14 9"') +
    spray
  );
};

// ---------- Motifs, by pack ----------

const MOTIFS = {
  // ----- Field Friends -----

  vines: ([vine, a, b, bud]) => {
    const r = random(41);
    const leafy = [[tint(a, 0.15), shade(a, 0.18)], [tint(b, 0.15), shade(b, 0.2)], [tint(vine, 0.2), shade(vine, 0.15)]];
    let back = '';
    for (let i = 0; i < 22; i++) {
      const [x, y] = i < 10 ? [195 + r() * 115, -10 + r() * 100] : [-15 + r() * (i < 18 ? 90 : 320), 462 + r() * 100];
      back += blade(x, y, 22 + r() * 24, r() * 360, a, b);
    }
    const stem = (d, w) => line(d, shade(vine, 0.3), w) + line(d, vine, w * 0.66) + line(d, tint(a, 0.35), w * 0.22, 'opacity="0.75"');
    let s = group(back, `filter="${blur(2.6)}" opacity="0.38"`);
    let front = stem('M306 -8 C250 18 296 76 262 120 C236 154 300 172 289 222', 5) + stem('M-8 444 C40 468 4 508 48 532 C74 548 112 528 134 566', 5) + stem('M112 -6 C156 28 198 0 238 28 C256 42 280 34 292 20', 3.4) + stem('M48 532 C80 500 92 478 122 486', 2.2);
    for (const d of ['M262 120 c-22 2 -30 -16 -18 -22 c10 -4 14 8 5 10', 'M122 486 c16 4 18 -12 8 -14 c-8 -1 -9 9 -2 9', 'M238 28 c4 20 -14 24 -17 14 c-2 -8 8 -10 9 -4', 'M46 532 c-26 -4 -30 -28 -16 -30 c11 -1 12 13 3 13']) front += line(d, vine, 1.3);
    [[290, 10, 30, 148], [262, 40, 34, 208], [276, 78, 26, 24], [263, 118, 32, 162], [278, 150, 24, -22], [288, 196, 28, 146], [158, 14, 22, 98], [204, 14, 24, 56], [240, 28, 20, 130], [18, 470, 34, -38], [14, 508, 30, 192], [42, 530, 38, -64], [76, 540, 28, 36], [122, 558, 32, -48], [88, 494, 22, -100], [110, 484, 18, 30]].forEach(([x, y, len, turn], i) => (front += blade(x, y, len, turn, ...leafy[i % 3])));
    s += group(front, `filter="${lift(3, 0.28)}"`);
    s += blade(248, 540, 46, 164, tint(b, 0.1), shade(b, 0.25)) + blade(248, 540, 48, 14, tint(a, 0.1), shade(a, 0.25)) + rose(248, 512, 23, bud);
    s += sakura(92, 556, 12, tint(bud, 0.3), 20) + sakura(286, 190, 9, tint(bud, 0.3), 50);
    s += [[272, 66, 3.4], [44, 502, 4], [176, 16, 2.6], [110, 546, 3]].map(([x, y, k]) => droplet(x, y, k, tint(a, 0.5))).join('');
    return s + motes(r, 26, 0, 462, 300, 98, [tint(a, 0.6), '#FFF6B0'], 1.3);
  },

  stripes: ([a, b], { bg, dark }) => {
    const r = random(17);
    const hair = (color, width, count, x, y, w, h, len, lean, opacity) => {
      let d = '';
      for (let i = 0; i < count; i++) {
        const [px, py] = [x + r() * w, y + r() * h];
        const l = len * (0.6 + r() * 0.8);
        d += `M${n(px)} ${n(py)} q${n(l * 0.5 + (r() - 0.5) * 3)} ${n(lean * l * 0.2)} ${n(l)} ${n(lean * l * 0.8 + (r() - 0.5) * 3)}`;
      }
      return line(d, color, width, `opacity="${opacity}"`);
    };
    const light = dark ? mix(bg, '#FFD84A', 0.22) : tint(bg, 0.6);
    const deep = dark ? shade(bg, 0.45) : mix(bg, '#E07B00', 0.55);
    // A rounded back: warm light in the middle, falling away at the sides.
    let s = rect(0, 0, 300, 620, define('radialGradient', 'cx="0.45" cy="0.45" r="0.72"', stops([[0, light, 0.55], [0.55, light, 0], [1, deep, 0.75]])));
    s += hair(deep, 1, 420, -10, 440, 320, 180, 9, 0.5, 0.6) + hair(light, 0.9, 380, -10, 440, 320, 180, 9, 0.5, 0.85);
    s += hair(deep, 0.9, 110, 196, -8, 112, 112, 8, 0.6, 0.55) + hair(light, 0.8, 90, -10, 0, 320, 420, 7, 0.6, 0.55);
    const coat = fade([[0, tint(a, 0.12)], [0.5, a], [1, b]]);
    const stripes =
      path('M312 462 C268 458 214 468 158 488 C132 498 138 516 158 515 C212 502 262 505 312 514Z', coat) +
      path('M312 526 C266 520 214 528 168 546 C150 558 160 574 182 570 C230 556 270 556 312 566Z', coat) +
      path('M-12 470 C24 466 56 478 74 492 C82 506 70 514 56 509 C36 498 14 496 -12 500Z', coat) +
      path('M-12 530 C20 528 46 538 60 550 C62 562 50 564 40 560 C24 554 6 554 -12 558Z', coat) +
      path('M316 -8 C286 2 256 20 228 46 C250 44 284 34 316 30Z', coat) +
      path('M316 48 C292 56 268 70 248 94 C270 90 294 82 316 82Z', coat);
    s += group(stripes, `filter="${ripple(0.3, 0.3, 9, 5)}"`);
    s += hair(b, 1, 120, 170, 468, 130, 44, 8, 0.45, 0.8) + hair(tint(a, 0.25), 0.8, 90, 175, 482, 125, 24, 8, 0.45, 0.7) + hair(b, 1, 90, 185, 528, 115, 34, 8, 0.45, 0.8) + hair(b, 1, 60, -4, 476, 70, 24, 7, 0.55, 0.8) + hair(b, 0.9, 50, 262, 6, 36, 62, 7, 1.1, 0.8);
    return s + hair(light, 0.8, 130, -10, 462, 320, 110, 10, 0.4, 0.5);
  },

  embers: ([belly, a, b], { dark }) => {
    const r = random(7);
    const deep = shade(a, 0.28);
    const cream = dark ? tint(belly, 0.45) : belly;
    let s = rect(-10, 450, 320, 170, fade([[0, deep, 0], [1, deep, dark ? 0.35 : 0.3]]));
    s += ellipse(222, 548, 104, 30, halo(b, 0.9));
    /** A river stone, warmed on the side nearest the fire. */
    const stone = (x, y, rx) => ellipse(x, y, rx, rx * 0.66, ball(cream, '#FFFFFF', mix(belly, '#5A2A14', dark ? 0.7 : 0.55))) + ellipse(x, y - rx * 0.42, rx * 0.6, rx * 0.18, b, 'opacity="0.55"');
    const ring = (from, to, count) => repeat(count, (i) => {
      const t = from + ((to - from) * i) / (count - 1);
      return stone(222 + Math.cos(t) * 62, 546 + Math.sin(t) * 15, 11 + r() * 4);
    });
    s += group(ring(Math.PI * 1.05, Math.PI * 1.95, 6), `filter="${lift(2, 0.3)}"`);
    s += blaze(222, 542, 66, 118, deep, a, b, 6) + blaze(194, 546, 28, 56, deep, a, b, 9) + blaze(252, 547, 32, 64, deep, a, b, 2);
    const log = (x, y, turn) =>
      at(x, y, turn,
        rect(-40, -8, 80, 16, fade([[0, '#9C5A2E'], [0.45, '#6B3A1C'], [1, '#35190A']]), 'rx="7"') +
        line('M-30 -3 q14 3 28 0 t26 1 M-24 4 q12 -2 22 0 M10 4 h18', '#2A1206', 1.1, 'opacity="0.7"') +
        ellipse(39, 0, 5.5, 8, '#D9A066') + ellipse(39, 0, 3.4, 5, 'none', 'stroke="#8A5228" stroke-width="1"') + ellipse(39, 0, 1.3, 2, '#8A5228'));
    s += group(log(208, 544, 13) + log(236, 544, -14), `filter="${lift(3, 0.35)}"`);
    s += group(ring(Math.PI * 0.06, Math.PI * 0.94, 7), `filter="${lift(2.5, 0.35)}"`);
    /** A marshmallow on its stick, browning on the fire side. */
    const toast = (x1, y1, x2, y2, k) => {
      const turn = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
      const skin = fade([[0, '#FFFFFF'], [0.55, mix(belly, '#FFFFFF', 0.3)], [1, mix(belly, '#C98A4B', 0.55)]]);
      const brown = define('radialGradient', '', stops([[0, '#7A3A12', 0.95], [0.5, '#C9772E', 0.8], [1, '#E9A54A', 0]]));
      const body = 'M-15 -10 C-15 -15 -8 -14 0 -14 C9 -14 16 -15 16 -9 C18 -3 18 4 16 10 C15 15 8 14 0 14 C-9 14 -16 15 -16 9 C-18 3 -17 -4 -15 -10Z';
      return (
        line(`M${x1} ${y1} L${x2} ${y2}`, '#5A3418', 4) + line(`M${x1} ${y1 - 1} L${x2} ${y2 - 1}`, '#A8744A', 1.3) +
        at(x2, y2, turn, group(
          path(body, skin, `stroke="${mix(belly, '#8A4A1E', 0.45)}" stroke-width="0.8"`) + ellipse(10, 3, 9, 9, brown) + ellipse(4, 9, 8, 4.5, brown) + ellipse(-4, -7, 7, 3.4, '#FFFFFF', 'opacity="0.95"') +
          line('M-10 -13 C-7 -5 -7 5 -10 13', mix(belly, '#C98A4B', 0.45), 1, 'opacity="0.7"'), `transform="scale(${k})"`), `filter="${lift(3, 0.35)}"`)
      );
    };
    s += toast(-12, 566, 104, 502, 1.25) + toast(-14, 516, 58, 478, 0.95);
    s += motes(r, 42, 168, 420, 126, 105, [a, b, '#FFF3B0'], 1.6) + motes(r, 20, 196, 4, 100, 88, [a, b], 1.5);
    s += blaze(262, 92, 26, 60, deep, a, b, 11) + tongue(236, 60, 7, 17, -4, a, 'opacity="0.8"') + tongue(288, 34, 5, 13, 3, a, 'opacity="0.7"');
    return s;
  },

  shells: ([plate, edge, white]) => {
    const r = random(23);
    let s = '';
    for (let i = 0; i < 7; i++) {
      const y = 4 + i * 15;
      s += line(`M${150 + r() * 60} ${y} q22 ${-9 + r() * 18} 46 0 t50 ${-4 + r() * 8} t50 0`, white, 1 + r() * 2.4, `opacity="${n(0.18 + r() * 0.3)}"`);
    }
    s += sea(496, 14, 88, 0, mix(edge, '#2E9AD0', 0.8)) + sea(522, 10, 70, 30, '#2277AC');
    /** A domed shell: a ridge of hexagonal scutes, smaller plates down the flanks and round the rim. */
    const shell = (x, y, k) => {
      const clip = `c${uid++}`;
      const dome = `M-70 22 C-70 -22 -40 -52 0 -52 C40 -52 70 -22 70 22 C46 34 -46 34 -70 22Z`;
      const scute = (points) => {
        const [cx, cy] = [0, 1].map((i) => points.reduce((sum, p) => sum + p[i], 0) / points.length);
        const inset = (t) => `M${pts(points.map(([px, py]) => [cx + (px - cx) * t, cy + (py - cy) * t]))}Z`;
        return (
          path(inset(1), ball(plate, tint(plate, 0.45), shade(plate, 0.28)), `stroke="${shade(edge, 0.45)}" stroke-width="2.4" stroke-linejoin="round"`) +
          [0.72, 0.46, 0.22].map((t) => path(inset(t), 'none', `stroke="${shade(edge, 0.2)}" stroke-width="0.9" opacity="0.7"`) + path(inset(t - 0.07), 'none', `stroke="${tint(plate, 0.55)}" stroke-width="0.6" opacity="0.65"`)).join('')
        );
      };
      let plates = '';
      // Down the middle of the back.
      plates += scute([[-13, -52], [13, -52], [20, -38], [12, -27], [-12, -27], [-20, -38]]);
      plates += scute([[-12, -27], [12, -27], [23, -11], [13, 4], [-13, 4], [-23, -11]]);
      plates += scute([[-13, 4], [13, 4], [22, 17], [14, 27], [-14, 27], [-22, 17]]);
      // Down each flank.
      for (const m of [-1, 1]) {
        plates += scute([[13 * m, -52], [42 * m, -40], [40 * m, -20], [23 * m, -11], [12 * m, -27], [20 * m, -38]]);
        plates += scute([[23 * m, -11], [40 * m, -20], [62 * m, -10], [58 * m, 12], [22 * m, 17], [13 * m, 4]]);
        plates += scute([[42 * m, -40], [66 * m, -24], [74 * m, 4], [62 * m, -10], [40 * m, -20]]);
      }
      // The rim, plate by plate.
      let rim = '';
      for (let i = 0; i < 11; i++) {
        const t = i / 11;
        const at1 = along([-72, 18], [0, 42], [72, 18], t);
        const at2 = along([-72, 18], [0, 42], [72, 18], (i + 1) / 11);
        rim += path(`M${n(at1[0])} ${n(at1[1])} L${n(at2[0])} ${n(at2[1])} L${n(at2[0] * 1.03)} ${n(at2[1] + 9)} L${n(at1[0] * 1.03)} ${n(at1[1] + 9)}Z`, fade([[0, tint(plate, 0.4)], [1, shade(plate, 0.2)]]), `stroke="${shade(edge, 0.45)}" stroke-width="1.6" stroke-linejoin="round"`);
      }
      defs += `<clipPath id="${clip}"><path d="${dome}"/></clipPath>`;
      return at(x, y, 0, group(
        path(dome, shade(edge, 0.3)) + group(plates, `clip-path="url(#${clip})"`) +
        path(dome, define('radialGradient', 'cx="0.38" cy="0.3" r="0.75"', stops([[0, '#FFFFFF', 0.35], [0.4, '#FFFFFF', 0], [0.75, '#000000', 0], [1, '#000000', 0.45]])), `stroke="${shade(edge, 0.45)}" stroke-width="2"`) +
        rim + line('M-48 -26 C-36 -42 -18 -48 -2 -49', '#FFFFFF', 3, 'opacity="0.55"'),
        `transform="scale(${k})"`), `filter="${lift(4, 0.38)}"`);
    };
    s += shell(228, 530, 1.02) + shell(46, 546, 0.55);
    [[222, 40, 13], [252, 72, 8], [270, 32, 20], [206, 20, 5], [14, 180, 10], [24, 208, 5], [286, 160, 11], [281, 186, 4], [36, 494, 18], [58, 466, 9], [100, 524, 7], [128, 486, 11], [150, 540, 5], [140, 470, 4], [286, 362, 8], [292, 480, 9]].forEach(([x, y, k]) => (s += bubble(x, y, k, white)));
    return s + motes(r, 30, 0, 462, 190, 90, [white], 1.2);
  },

  sleep: ([belly, z], { dark }) => {
    const r = random(31);
    let s = motes(r, 46, 0, 0, 300, 100, [z], 1.1) + [[206, 22, 4], [288, 82, 5], [18, 196, 3.5], [282, 352, 4]].map(([x, y, k]) => sparkle(x, y, k, z)).join('');
    // A patchwork quilt over something large and fast asleep.
    const hump = 'M66 640 C62 552 112 474 208 470 C270 468 312 500 320 530 V640Z';
    const clip = `c${uid++}`;
    defs += `<clipPath id="${clip}"><path d="${hump}"/></clipPath>`;
    const cloths = dark ? [shade(z, 0.3), belly, shade(z, 0.1), tint(belly, 0.15)] : [z, belly, tint(z, 0.45), '#FFFFFF'];
    const knot = (i, j) => [50 + i * 33 + j * 4, 468 + j * 25 + ((50 + i * 33 - 214) / 150) ** 2 * 70];
    let patches = '';
    let thread = '';
    for (let j = -1; j < 7; j++) {
      for (let i = -1; i < 9; i++) {
        const quad = [knot(i, j), knot(i + 1, j), knot(i + 1, j + 1), knot(i, j + 1)];
        const [cx, cy] = [0, 1].map((k) => quad.reduce((sum, p) => sum + p[k], 0) / 4);
        const kind = (((i * 3 + j * 2) % 4) + 4) % 4;
        patches += path(`M${pts(quad)}Z`, cloths[kind]) + path(`M${pts(quad)}Z`, define('radialGradient', 'cx="0.4" cy="0.35" r="0.65"', stops([[0, '#FFFFFF', dark ? 0.14 : 0.35], [1, '#000000', 0.16]])));
        thread += `M${pts(quad.map(([x, y]) => [cx + (x - cx) * 0.8, cy + (y - cy) * 0.8]))}Z`;
        if (kind === 1) patches += path(heartPath(4.5), mix(z, '#FFFFFF', 0.25), `transform="translate(${n(cx)} ${n(cy)})"`);
        if (kind === 3) patches += sparkle(cx, cy, 5, z);
      }
    }
    s += group(path(hump, cloths[0]), `filter="${lift(-3, 0.3)}"`);
    s += group(patches + line(thread, dark ? tint(z, 0.5) : shade(z, 0.1), 0.8, 'opacity="0.6" stroke-dasharray="3 2.5"') + path(hump, define('radialGradient', 'cx="0.4" cy="0.12" r="0.85"', stops([[0, '#FFFFFF', dark ? 0.12 : 0.3], [0.5, '#FFFFFF', 0], [1, '#000000', 0.4]]))), `clip-path="url(#${clip})"`);
    // The sheet turned back over the top.
    const cuff = 'M74 548 C92 494 140 471 208 470 C264 469 298 488 322 522';
    s += line(cuff, '#000000', 13, 'opacity="0.14" transform="translate(1 6)"') + line(cuff, dark ? tint(belly, 0.3) : '#FFFFFF', 11) + line(cuff, shade(z, 0.05), 0.9, 'stroke-dasharray="3 3" transform="translate(0 2)"');
    // A plump pillow with pinched corners.
    const pillow = 'M4 500 C18 508 38 506 56 500 C78 492 100 496 116 490 C112 504 106 510 110 524 C112 540 124 550 126 560 C108 556 94 560 74 564 C48 572 30 560 8 566 C14 552 16 544 12 532 C8 518 8 512 4 500Z';
    s += group(
      path(pillow, define('radialGradient', 'cx="0.42" cy="0.35" r="0.72"', stops([[0, dark ? tint(belly, 0.3) : '#FFFFFF'], [0.65, belly], [1, shade(belly, dark ? 0.4 : 0.25)]]))) +
      line('M14 510 C36 518 54 512 66 514 M108 496 C94 508 96 516 92 522 M18 558 C30 546 36 548 48 546 M112 550 C100 544 94 546 84 540', shade(belly, 0.3), 1.2, 'opacity="0.55"') +
      line('M24 518 C38 508 62 510 74 508', '#FFFFFF', 4, 'opacity="0.6"'), `filter="${lift(4, 0.32)}"`);
    const face = fade([[0, tint(z, dark ? 0.6 : 0.35)], [1, z]]);
    [[212, 62, 12, -12], [230, 36, 18, 6], [258, 8, 26, -8]].forEach(([x, y, k, turn]) => {
      s += at(x, y, turn, path(`M0 0 H${k} V${n(k * 0.22)} L${n(k * 0.38)} ${n(k * 0.82)} H${k} V${k} H0 V${n(k * 0.8)} L${n(k * 0.62)} ${n(k * 0.2)} H0Z`, face, `stroke="${tint(z, 0.6)}" stroke-width="0.9" stroke-linejoin="round"`), `filter="${lift(2.5, 0.3)}"`);
    });
    return s + bubble(128, 508, 13, tint(z, 0.4)) + bubble(148, 484, 7, tint(z, 0.4)) + bubble(161, 469, 4, tint(z, 0.4));
  },

  notes: ([a, b], { dark }) => {
    const r = random(37);
    let s = glow(244, 54, 80, a, 0.3) + glow(80, 520, 100, b, 0.25) + glow(240, 530, 110, a, 0.3);
    const staff = (y, amp, length, shift) =>
      repeat(5, (i) => line(`M${pts(Array.from({ length: 34 }, (_, k) => [-12 + k * 10, y + i * 6.5 + amp * Math.sin((-12 + k * 10 + shift) / length)]))}`, a, 0.8, 'opacity="0.38"'));
    s += staff(500, 16, 44, 10);
    const head = (color) => ball(color, tint(color, 0.6), shade(color, 0.2));
    const oval = (x, y, k, fill) => ellipse(x, y, 7 * k, 5.2 * k, fill, `transform="rotate(-22 ${n(x)} ${n(y)})"`) + ellipse(x - 2 * k, y - 1.8 * k, 2.2 * k, 1.2 * k, '#FFFFFF', `opacity="0.8" transform="rotate(-22 ${n(x - 2 * k)} ${n(y - 1.8 * k)})"`);
    const single = (x, y, k, color, turn) =>
      at(x, y, turn, line(`M${n(6 * k)} 0 V${n(-24 * k)}`, color, 2.2 * k) + path(`M${n(6 * k)} ${n(-24 * k)} c${n(2 * k)} ${n(8 * k)} ${n(14 * k)} ${n(7 * k)} ${n(10 * k)} ${n(18 * k)} c${n(1 * k)} ${n(-9 * k)} ${n(-6 * k)} ${n(-9 * k)} ${n(-10 * k)} ${n(-11 * k)}Z`, color) + oval(0, 0, k, head(color)), `filter="${lift(2.5, 0.3)}"`);
    const pair = (x, y, k, color, turn) =>
      at(x, y, turn, line(`M${n(6 * k)} 0 V${n(-22 * k)} M${n(28 * k)} ${n(-5 * k)} V${n(-27 * k)}`, color, 2.2 * k) + path(`M${n(5 * k)} ${n(-24 * k)} L${n(29 * k)} ${n(-29 * k)} V${n(-23 * k)} L${n(5 * k)} ${n(-18 * k)}Z`, color) + oval(0, 0, k, head(color)) + oval(22 * k, -5 * k, k, head(color)), `filter="${lift(2.5, 0.3)}"`);
    s += pair(214, 76, 1.05, a, -8) + single(270, 46, 0.85, b, 12) + single(282, 100, 0.8, a, 16) + single(12, 232, 0.8, b, -14) + single(284, 306, 0.85, a, 10);
    s += single(34, 516, 1.35, b, -10) + pair(84, 544, 1, a, 8) + single(156, 500, 1.1, a, -4) + pair(188, 532, 1.15, b, -6) + single(262, 542, 1.55, a, 12);
    [[70, 478, 9], [232, 476, 13], [128, 466, 5], [288, 500, 7], [120, 556, 6], [196, 30, 6]].forEach(([x, y, k], i) => (s += bubble(x, y, k, i % 2 ? b : a)));
    [[244, 14, 5], [116, 508, 6], [230, 506, 4], [18, 486, 4]].forEach(([x, y, k], i) => (s += glint(x, y, k, i % 2 ? b : a, dark ? '#FFFFFF' : tint(a, 0.7))));
    return s + motes(r, 30, 0, 462, 300, 96, [a, b], 1.2);
  },

  // ----- High Seas -----

  weave: ([straw, red, seaColor], { dark }) => {
    const r = random(43);
    const flat = fade([[0, tint(straw, 0.55)], [0.5, straw], [1, shade(straw, 0.35)]]);
    const upright = fade([[0, tint(straw, 0.4)], [0.5, shade(straw, 0.08)], [1, shade(straw, 0.4)]], [0, 0, 1, 0]);
    let s = rect(0, -2, 300, 46, shade(straw, 0.45));
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 38; col++) {
        s += (row + col) % 2 ? rect(col * 8, row * 7.4 - 2, 8.6, 6.4, flat, 'rx="2.6"') : rect(col * 8 + 0.8, row * 7.4 - 3, 6.4, 8.8, upright, 'rx="2.6"');
      }
    }
    let frayed = '';
    for (let x = 0; x < 300; x += 3.5) frayed += `M${n(x)} ${n(40 + r() * 2)} l${n(-2 + r() * 4)} ${n(3 + r() * 6)}`;
    s += line(frayed, straw, 1.1);
    const silk = fade([[0, tint(red, 0.3)], [0.4, red], [1, shade(red, 0.35)]]);
    s += group(
      rect(-6, 26, 312, 15, silk) + line('M0 29 H300 M0 38 H300', tint(red, 0.4), 0.7, 'stroke-dasharray="3 2.5"') +
      path('M262 34 C268 52 258 68 266 88 L274 80 L282 90 C276 70 286 52 278 34Z', silk) + path('M274 34 C284 48 290 58 304 66 L292 68 L296 80 C284 66 272 54 264 36Z', fade([[0, red], [1, shade(red, 0.45)]])) +
      ellipse(272, 34, 10, 9, ball(red)), `filter="${lift(3, 0.35)}"`);
    // Open water, with the sun on it.
    s += sea(494, 17, 92, 0, tint(seaColor, dark ? 0 : 0.2)) + sea(514, 15, 74, 40, seaColor) + sea(538, 13, 96, 12, shade(seaColor, 0.25));
    for (let i = 0; i < 40; i++) s += line(`M${n(r() * 300)} ${n(500 + r() * 62)} h${n(3 + r() * 9)}`, '#FFFFFF', 1, `opacity="${n(0.25 + r() * 0.5)}"`);
    return s + motes(r, 46, 0, 474, 300, 34, ['#FFFFFF'], 1.3);
  },

  cuts: ([steel, green], { dark }) => {
    const r = random(47);
    const soft = blur(4);
    /** A sword stroke: a long, thin lens of light from `a` to `b`. */
    const slash = ([x1, y1], [x2, y2], width) => {
      const len = Math.hypot(x2 - x1, y2 - y1);
      const turn = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
      const lens = (w) => `M0 0 Q${n(len * 0.58)} ${n(-w)} ${n(len)} 0 Q${n(len * 0.58)} ${n(w * 0.35)} 0 0Z`;
      const metal = span(0, -width, 0, width * 0.4, [[0, '#FFFFFF'], [0.45, tint(steel, 0.55)], [0.75, steel], [1, shade(steel, 0.35)]]);
      return at(x1, y1, turn, path(lens(width * 2.4), dark ? tint(green, 0.4) : green, `opacity="0.45" filter="${soft}"`) + path(lens(width), metal) + line(`M${n(len * 0.12)} ${n(-width * 0.12)} Q${n(len * 0.6)} ${n(-width * 0.6)} ${n(len * 0.96)} 0`, '#FFFFFF', 0.9, 'opacity="0.95"'));
    };
    let s = slash([166, -12], [318, 100], 9) + slash([198, -14], [314, 66], 11) + slash([236, -14], [312, 36], 8);
    s += slash([-14, 466], [212, 556], 12) + slash([-14, 500], [190, 570], 14) + slash([-14, 532], [150, 578], 10);
    const spray = (x, y, count, reach) =>
      repeat(count, () => {
        const a = r() * Math.PI * 2;
        const [from, to] = [4 + r() * 8, 14 + r() * reach];
        return line(`M${n(x + Math.cos(a) * from)} ${n(y + Math.sin(a) * from)} L${n(x + Math.cos(a) * to)} ${n(y + Math.sin(a) * to)}`, dark ? '#FFF6C8' : steel, 0.6 + r() * 1.2, `opacity="${n(0.5 + r() * 0.5)}"`);
      });
    s += spray(204, 552, 22, 26) + spray(268, 58, 14, 20) + glint(206, 552, 11, dark ? '#FFE9A0' : '#FFFFFF') + glint(268, 58, 7, dark ? '#FFE9A0' : '#FFFFFF');
    // Leaves caught mid-cut, their halves drifting apart.
    const halved = (x, y, len, turn) =>
      at(x, y, turn, path(`M0 -2 C${n(len * 0.22)} ${n(-len * 0.48)} ${n(len * 0.68)} ${n(-len * 0.4)} ${len} -2Z`, fade([[0, tint(green, 0.45)], [1, green]])) + path(`M3 4 C${n(len * 0.22)} ${n(len * 0.5)} ${n(len * 0.68)} ${n(len * 0.42)} ${len + 3} 4Z`, fade([[0, green], [1, shade(green, 0.4)]])) + line(`M0 -2 H${len} M3 4 H${len + 3}`, '#FFFFFF', 0.8, 'opacity="0.7"'), `filter="${lift(3, 0.3)}"`);
    s += halved(236, 496, 34, -24) + halved(262, 530, 30, -56) + halved(218, 530, 26, 8) + halved(274, 474, 20, 30) + halved(282, 330, 14, -40) + halved(10, 210, 14, 20);
    return s + motes(r, 24, 150, 466, 150, 90, [green, steel], 1.2);
  },

  chart: ([ink, fruit, leafy, seaColor], { dark }) => {
    const r = random(53);
    const paper = fade([[0, dark ? '#4A3620' : '#FFF4D6'], [1, dark ? '#2C1F11' : '#EBCB8E']]);
    let s = path('M-12 476 C30 462 70 478 110 470 S190 460 230 474 S290 466 312 470 V640 H-12Z', paper, `filter="${lift(4, 0.3)} "`);
    s += line('M-10 500 H310 M-10 530 H310 M40 466 V600 M120 466 V600 M200 466 V600 M270 466 V600', ink, 0.5, 'opacity="0.22"');
    const island = (d) => path(d, mix(leafy, dark ? '#000000' : '#FFF1CC', 0.45), `stroke="${ink}" stroke-width="1.2" filter="${ripple(0.12, 0.12, 9, 4)}"`);
    s += island('M112 486 C132 474 160 480 164 494 C176 500 168 514 150 512 C140 526 116 520 118 508 C102 506 100 492 112 486Z') + island('M230 520 C246 506 276 510 280 526 C296 536 282 552 262 548 C244 558 224 546 232 536 C220 532 220 524 230 520Z');
    s += line('M66 530 C96 500 124 548 160 530 S206 476 250 494', ink, 2.2, 'stroke-dasharray="3 6"') + line('M250 488 l14 14 M264 488 l-14 14', '#C0341D', 4.2);
    const point = (turn, long, wide) => at(0, 0, turn, path(`M0 ${-long} L${wide} ${-wide} L0 0Z`, ink) + path(`M0 ${-long} L${-wide} ${-wide} L0 0Z`, fruit));
    s += at(42, 518, 0, circle(0, 0, 25, 'none', `stroke="${ink}" stroke-width="1"`) + circle(0, 0, 21, 'none', `stroke="${ink}" stroke-width="0.6" stroke-dasharray="1.5 3"`) + [45, 135, 225, 315].map((t) => point(t, 17, 4)).join('') + [0, 90, 180, 270].map((t) => point(t, 32, 5)).join('') + circle(0, 0, 3, ball(fruit)));
    const orange = (x, y, k) => {
      let pores = '';
      for (let i = 0; i < k * 2; i++) {
        const [a, d] = [r() * Math.PI * 2, Math.sqrt(r()) * k * 0.82];
        pores += circle(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.6, shade(fruit, 0.25), 'opacity="0.55"');
      }
      return group(circle(x, y, k, ball(fruit, '#FFE3A0', shade(fruit, 0.28))) + pores + ellipse(x - k * 0.38, y - k * 0.42, k * 0.26, k * 0.16, '#FFFFFF', 'opacity="0.75"') + circle(x, y - k * 0.9, k * 0.13, '#5E4A1E') + blade(x, y - k * 0.9, k * 1.35, -28, tint(leafy, 0.2), shade(leafy, 0.25)), `filter="${lift(3, 0.35)}"`);
    };
    s += orange(206, 546, 18) + orange(96, 550, 14) + orange(184, 508, 11);
    s += line('M312 8 C290 16 280 24 270 40', '#6B4A22', 3.5) + blade(296, 16, 26, 118, tint(leafy, 0.2), shade(leafy, 0.3)) + blade(280, 27, 30, 196, tint(leafy, 0.15), shade(leafy, 0.3)) + blade(284, 24, 22, 20, tint(leafy, 0.3), shade(leafy, 0.2)) + orange(268, 48, 15) + orange(292, 40, 11);
    for (const [d, w] of [['M196 78 c22 -16 54 -4 44 14 c-8 14 -28 6 -20 -5 c5 -7 14 -3 11 2', 2.6], ['M186 90 q22 2 34 -6', 1.6], ['M192 22 q20 -10 40 -2 q12 4 12 -6', 1.8]]) s += line(d, seaColor, w);
    return s;
  },

  curls: ([gold, navy, flameColor], { dark }) => {
    const r = random(59);
    // The galley wall: glazed tiles, warmed from below.
    const grout = dark ? shade(navy, 0.35) : mix(navy, '#FFFFFF', 0.6);
    let s = rect(-10, 450, 320, 180, fade([[0, grout, 0], [0.25, grout, 0.75], [1, grout]]));
    const glaze = fade([[0, dark ? tint(navy, 0.24) : '#FFFFFF'], [1, dark ? tint(navy, 0.06) : mix(navy, '#FFFFFF', 0.86)]], [0, 0, 1, 1]);
    for (let row = 0; row < 5; row++) {
      for (let x = -30 + (row % 2) * 17; x < 310; x += 34) s += rect(x, 478 + row * 22, 31, 19, glaze, `rx="3" opacity="${n(Math.min(1, 0.45 + row * 0.25))}"`) + line(`M${x + 4} ${482 + row * 22} h10`, '#FFFFFF', 1.5, `opacity="${dark ? 0.3 : 0.95}"`);
    }
    s += glow(232, 556, 120, flameColor, 0.55);
    const deep = shade(flameColor, 0.3);
    s += blaze(230, 572, 76, 84, deep, flameColor, gold, 6) + blaze(196, 572, 28, 50, deep, flameColor, gold, 13) + blaze(268, 572, 32, 62, deep, flameColor, gold, 3);
    s += blaze(46, 572, 26, 56, deep, flameColor, gold, 17) + blaze(262, 96, 20, 44, deep, flameColor, gold, 21);
    // A black iron skillet, mid-toss.
    const iron = fade([[0, '#5A5F6E'], [0.3, '#2A2D38'], [1, '#0C0D12']]);
    s += at(222, 522, -7, group(
      path('M44 -3 L104 -17 C112 -18 114 -8 106 -6 L46 9Z', iron) + circle(103, -11.5, 2.6, '#0C0D12') + line('M50 -1 L100 -13', '#A7AEC2', 1.4, 'opacity="0.7"') +
      path('M-52 0 C-46 30 46 30 52 0Z', iron) + ellipse(0, 0, 52, 13, '#3A3E4C') + ellipse(0, 1.5, 45, 9.5, define('radialGradient', 'cx="0.5" cy="0.7" r="0.6"', stops([[0, '#4A2A1C'], [1, '#14151C']]))) +
      line('M-51 0 C-34 -17 34 -17 51 0', '#B9C0D4', 1.4, 'opacity="0.8"') + line('M-36 17 C-18 23 14 23 30 19', '#FF9A4A', 2.2, 'opacity="0.75"'), ''), `filter="${lift(4, 0.35)}"`);
    const morsel = (x, y, k, turn, color) => at(x, y, turn, rect(-k, -k * 0.75, k * 2, k * 1.5, ball(color, tint(color, 0.55)), `rx="${n(k * 0.45)}"`) + line(`M${n(-k * 0.6)} ${n(-k * 0.35)} h${n(k * 0.8)}`, '#FFFFFF', 1, 'opacity="0.75"'), `filter="${lift(2, 0.3)}"`);
    const prawn = (x, y, k, turn) => at(x, y, turn, line(`M${-k} ${n(k * 0.2)} C${n(-k * 0.8)} ${n(-k * 1.2)} ${k} ${n(-k * 1.1)} ${k} ${n(k * 0.3)}`, '#F2733F', k * 0.85) + line(`M${n(-k * 0.55)} ${n(-k * 0.6)} l${n(k * 0.2)} ${n(k * 0.55)} M0 ${n(-k * 0.9)} v${n(k * 0.65)} M${n(k * 0.6)} ${n(-k * 0.6)} l${n(-k * 0.2)} ${n(k * 0.55)}`, '#FFD9BC', 1) + path(`M${k} ${n(k * 0.3)} l${n(k * 0.55)} ${n(k * 0.45)} l${n(-k * 0.85)} ${n(k * 0.15)}Z`, '#F2733F'), `filter="${lift(2, 0.3)}"`);
    s += line('M188 510 C194 476 226 462 258 478', dark ? '#FFF3D0' : '#FFFFFF', 1.6, 'opacity="0.8" stroke-dasharray="3 6"');
    s += prawn(196, 490, 7.5, -30) + morsel(218, 470, 6, 24, '#5DAA55') + prawn(241, 466, 7, 40) + morsel(262, 486, 5.5, -18, '#E5483B') + morsel(206, 468, 3.6, 40, gold) + morsel(276, 464, 3.4, 10, '#5DAA55');
    const gilt = span(0, 0, 300, 620, [[0, '#FFF3B8'], [0.2, gold], [0.4, shade(gold, 0.35)], [0.55, '#FFF3B8'], [0.72, gold], [0.85, shade(gold, 0.3)], [1, '#FFE99A']]);
    const flourish = (d, w) => line(d, shade(gold, 0.5), w + 1.6) + line(d, gilt, w) + line(d, '#FFF9DA', w * 0.24, 'opacity="0.8"');
    s += group(
      flourish('M310 18 C260 4 224 40 244 66 C260 84 290 66 276 50 C266 40 252 52 262 60', 5.5) + flourish('M244 66 C232 82 208 84 196 72', 2.6) +
      flourish('M-10 548 C40 566 98 544 90 506 C84 478 44 492 56 516 C64 530 82 522 74 508', 5.5) + flourish('M90 506 C104 486 128 488 138 500', 2.6) + flourish('M20 556 C16 530 -2 520 -10 524', 2.6), `filter="${lift(3, 0.35)}"`);
    s += motes(r, 36, 176, 440, 118, 96, [gold, flameColor, '#FFF3B0'], 1.4);
    return s + glint(150, 512, 7, gold) + glint(228, 30, 5, gold) + glint(114, 544, 5, gold) + glint(14, 204, 4, gold);
  },

  snowBlossom: ([pink, ice, white], { dark }) => {
    const r = random(61);
    const cold = dark ? mix(white, '#8FC7EA', 0.3) : tint(ice, 0.55);
    let s = path('M-12 512 C40 470 96 478 140 508 C190 470 250 462 312 500 V640 H-12Z', fade([[0, dark ? mix(white, ice, 0.22) : white], [1, dark ? white : tint(ice, 0.35)]]), 'opacity="0.8"');
    s += path('M-12 540 C30 510 90 514 130 540 C170 558 210 524 252 522 C280 520 300 530 312 536 V640 H-12Z', fade([[0, dark ? tint(white, 0.22) : '#FFFFFF'], [0.45, dark ? white : tint(ice, 0.75)], [1, cold]]), `filter="${lift(-2, 0.18)}"`);
    s += line('M-12 540 C30 510 90 514 130 540 C170 558 210 524 252 522 C280 520 300 530 312 536', '#FFFFFF', 1.4, 'opacity="0.7"');
    const bark = fade([[0, '#8A5B45'], [1, '#3D2318']]);
    s += group(
      path('M312 -4 C284 16 262 20 240 34 C224 44 214 58 196 62 L198 66 C218 64 230 52 244 44 C266 32 288 32 312 20Z', bark) +
      path('M262 26 C258 44 268 58 262 78 L266 78 C276 60 268 44 272 28Z', bark) + path('M240 36 C232 26 232 16 222 8 L220 11 C228 20 226 32 232 42Z', bark) +
      line('M300 6 C280 20 262 24 246 34', '#B98468', 1.2, 'opacity="0.7"'), `filter="${lift(2, 0.25)}"`);
    s += sakura(252, 40, 17, pink, 10) + sakura(281, 22, 13, pink, -20) + sakura(264, 76, 12, pink, 34) + sakura(222, 14, 10, pink, 5) + sakura(208, 64, 11, pink, 50) + sakura(290, 52, 9, pink, 0);
    for (const [x, y] of [[196, 60], [266, 92], [232, 48]]) s += ellipse(x, y, 3.6, 5, ball(pink)) + path(`M${x - 4} ${y - 4} q4 4 8 0 l-4 -4z`, '#8A5B45');
    s += sakura(36, 516, 19, pink, 14) + sakura(66, 540, 12, pink, -30) + sakura(258, 540, 15, pink, 40);
    for (let i = 0; i < 16; i++) s += at(r() * 300, 500 + r() * 58, r() * 360, path('M0 0 Q4 -5 9 0 Q4 5 0 0Z', i % 2 ? pink : tint(pink, 0.3)));
    const snow = dark ? '#FFFFFF' : tint(ice, 0.15);
    const flake = (x, y, k) =>
      at(x, y, r() * 60, repeat(6, (i) => group(line(`M0 0 V${-k} M0 ${n(-k * 0.55)} l${n(-k * 0.28)} ${n(-k * 0.25)} M0 ${n(-k * 0.55)} l${n(k * 0.28)} ${n(-k * 0.25)}`, snow, Math.max(0.8, k * 0.13)), `transform="rotate(${60 * i})"`)));
    s += motes(r, 70, 0, 0, 300, 100, [snow], 1.4) + motes(r, 90, 0, 420, 300, 140, ['#FFFFFF', snow], 1.6) + motes(r, 24, -6, 150, 40, 260, [snow], 1.4) + motes(r, 24, 266, 150, 40, 260, [snow], 1.4);
    s += group(motes(r, 16, 0, 0, 300, 560, ['#FFFFFF'], 4.5), `filter="${blur(1.8)}"`);
    [[212, 34, 9], [292, 100, 8], [14, 202, 9], [286, 340, 10], [132, 508, 11], [200, 482, 7], [16, 382, 7], [98, 478, 8]].forEach(([x, y, k]) => (s += flake(x, y, k)));
    return s;
  },

  nightSea: ([w1, w2, w3, gold], { dark }) => {
    const r = random(67);
    let s = rect(0, 0, 300, 160, fade([[0, w3, dark ? 0.45 : 0.3], [1, w3, 0]]));
    s += motes(r, 70, 0, 0, 300, 130, [dark ? '#FFFFFF' : gold], 1) + motes(r, 24, -4, 150, 42, 260, [gold], 1) + motes(r, 24, 262, 150, 42, 260, [gold], 1);
    s += glow(256, 56, 64, gold, 0.6) + circle(256, 56, 24, ball(gold, '#FFFBE8', shade(gold, 0.15)));
    [[248, 48, 5], [264, 62, 6.5], [266, 44, 3], [250, 66, 3.2], [243, 59, 2]].forEach(([x, y, k]) => (s += circle(x, y, k, shade(gold, 0.18), 'opacity="0.4"') + circle(x - 0.6, y - 0.6, k * 0.72, shade(gold, 0.08), 'opacity="0.45"')));
    s += path('M196 72 C216 60 232 70 248 66 C262 62 276 70 306 62 V74 C282 80 268 74 250 78 C232 82 214 76 196 72Z', dark ? tint(w2, 0.15) : tint(w2, 0.55), `opacity="0.75" filter="${blur(2)}"`);
    [[206, 26, 5], [292, 104, 4], [18, 188, 4], [288, 262, 4.5], [226, 96, 3]].forEach(([x, y, k]) => (s += glint(x, y, k, gold)));
    // A ship on the horizon.
    const sail = fade([[0, dark ? '#D8E2F2' : '#FFF6DC'], [1, dark ? '#6F83A8' : '#D9B978']], [0, 0, 1, 1]);
    const hull = shade(w3, 0.55);
    s += at(66, 509, -3,
      group(line('M-18 -2 V-44 M2 -2 V-54 M20 -2 V-40 M20 -8 L44 -18', hull, 1.8) +
      path('M-30 -38 Q-12 -34 -8 -38 Q-4 -24 -9 -14 Q-18 -18 -30 -14 Q-24 -26 -30 -38Z', sail) + path('M-8 -50 Q10 -46 15 -50 Q20 -32 14 -14 Q4 -20 -8 -14 Q0 -32 -8 -50Z', sail) + path('M13 -34 Q28 -30 30 -33 Q34 -22 28 -12 Q22 -16 13 -12 Q19 -22 13 -34Z', sail) +
      path('M-36 -4 L-28 -7 C-10 -1 14 -1 34 -9 C32 4 22 10 4 10 C-16 10 -32 8 -36 -4Z', hull) + line('M-32 0 C-10 4 14 3 31 -2', gold, 1.1, 'stroke-dasharray="2 4"') + line('M2 -54 q9 0 13 4 q-6 0 -13 3', gold, 1.6), 'transform="scale(1.02)"'), `filter="${lift(2, 0.4)}"`);
    s += sea(516, 13, 84, 0, w1) + sea(532, 15, 70, 22, w2) + sea(550, 12, 92, 40, w3);
    for (let i = 0; i < 46; i++) {
      const y = 492 + r() * 68;
      const w = 4 + r() * 16 * ((y - 470) / 90);
      s += line(`M${n(248 - w / 2 + (r() - 0.5) * (y - 470) * 0.75)} ${n(y)} h${n(w)}`, gold, 1.2, `opacity="${n(0.45 + r() * 0.5)}"`);
    }
    return s + motes(r, 30, 0, 474, 300, 30, ['#FFFFFF'], 1.1);
  },

  // ----- Scroll & Shadow -----

  dash: ([a, b, c], { dark }) => {
    const r = random(71);
    const rough = ripple(0.09, 0.2, 6, 9);
    /** A dry brush pulled from (x1, y) toward the right: thick where it lands, breaking into bristles. */
    const brush = (x1, y, length, width, rise, color) => {
      const curve = (t, offset) => along([x1, y + offset], [x1 + length * 0.5, y - rise + offset * 0.8], [x1 + length, y - rise * 0.35 + offset * 0.2], t);
      const run = (from, to, offset) => Array.from({ length: 9 }, (_, i) => curve(from + ((to - from) * i) / 8, offset));
      let s = path(`M${pts(run(0.02, 0.72, -width / 2))} L${pts(run(0.02, 0.68, width / 2).reverse())}Z`, color);
      for (let i = 0; i < width * 1.3; i++) {
        const offset = (r() - 0.5) * width * 1.2;
        s += line(`M${pts(run(r() * 0.25, 0.65 + r() * 0.42, offset))}`, i % 5 ? color : tint(color, 0.3), 0.5 + r() * 1.8, `opacity="${n(0.45 + r() * 0.55)}"`);
      }
      return group(s, `filter="${rough}"`);
    };
    let s = glow(268, 40, 96, a, 0.5) + circle(268, 40, 24, ball(mix(a, '#FFC15E', 0.55), '#FFF2CC', a));
    s += brush(168, 54, 148, 13, 16, a) + brush(206, 76, 108, 8, 8, b) + brush(232, 98, 84, 5, 6, a);
    s += brush(-20, 508, 236, 22, 34, a) + brush(34, 530, 288, 15, 20, b) + brush(-24, 554, 208, 12, 14, a) + brush(146, 500, 170, 6, 20, c);
    for (let i = 0; i < 26; i++) s += line(`M${n(r() * 280)} ${n(466 + r() * 96)} h${n(14 + r() * 44)}`, i % 3 ? b : a, 0.6 + r(), `opacity="${n(0.25 + r() * 0.4)}"`);
    for (let i = 0; i < 30; i++) s += circle(190 + r() * 110, 476 + r() * 70, 0.6 + r() * r() * 4, dark ? a : b, `opacity="${n(0.6 + r() * 0.4)}"`);
    return s + motes(r, 20, 190, 6, 108, 92, [a, b], 1.6);
  },

  static: ([a, b], { dark }) => {
    const r = random(73);
    const soft = blur(3);
    const color = dark ? b : a;
    const arc = (from, to, width, c = color) => zap(jag(from, to, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.38, 4, r), c, width, soft);
    let s = glow(262, 40, 80, b, 0.45) + glow(60, 528, 90, a, 0.45) + glow(236, 524, 90, b, 0.45);
    s += arc([312, 4], [224, 98], 3) + arc([276, 40], [306, 100], 1.6, b) + arc([258, 56], [204, 52], 1.3, b) + arc([282, 34], [238, 4], 1.2);
    s += arc([-8, 484], [136, 552], 3) + arc([44, 506], [100, 474], 1.5, b) + arc([74, 522], [20, 560], 1.3) + arc([150, 556], [272, 476], 2.6, b) + arc([206, 522], [312, 548], 2.2) + arc([232, 500], [180, 470], 1.2, b) + arc([136, 552], [152, 556], 1);
    s += arc([4, 192], [22, 262], 1.1, b) + arc([296, 300], [280, 372], 1.1, b);
    for (const [x, y, k] of [[224, 98, 8], [136, 553, 10], [272, 476, 9], [-2, 488, 6]]) s += glow(x, y, k * 2.6, b, 0.8) + circle(x, y, k * 0.55, ball(b, '#FFFFFF', a));
    for (let i = 0; i < 40; i++) {
      const [x, y] = [r() * 300, i < 30 ? 464 + r() * 98 : r() * 100];
      s += sparkle(x, y, 1.2 + r() * 3, i % 2 ? b : a);
    }
    return s;
  },

  petalCrack: ([a, b, c], { dark }) => {
    const r = random(79);
    const dust = dark ? tint(c, 0.25) : shade(a, 0.05);
    let s = ellipse(150, 540, 170, 62, fade([[0, c, 0.12], [1, c, 0.42]]));
    const hit = [150, 524];
    const crack = (to, width) => {
      const points = jag(hit, to, 26, 3, r);
      let out = '';
      points.slice(1).forEach((p, i) => {
        const q = points[i];
        const w = width * (1 - i / points.length);
        out += line(`M${n(q[0] + 1)} ${n(q[1] + 1.6)} L${n(p[0] + 1)} ${n(p[1] + 1.6)}`, '#FFFFFF', w, `opacity="${dark ? 0.2 : 0.7}"`) + line(`M${pts([q, p])}`, dark ? '#0E0408' : shade(c, 0.45), w);
      });
      return out;
    };
    const ends = [[-8, 500], [10, 548], [70, 578], [160, 590], [262, 580], [312, 542], [308, 488], [236, 470], [96, 468]];
    ends.forEach((end) => (s += crack(end, 7.5)));
    ends.forEach((end, i) => {
      const next = ends[(i + 1) % ends.length];
      const mid = (p, t) => [hit[0] + (p[0] - hit[0]) * t, hit[1] + (p[1] - hit[1]) * t];
      for (const t of [0.34, 0.66]) s += line(`M${pts(jag(mid(end, t), mid(next, t), 14, 3, r))}`, dark ? '#0E0408' : shade(c, 0.35), t < 0.5 ? 2 : 1.2, 'opacity="0.85"');
    });
    s += group([[116, 516, 18], [182, 512, 22], [150, 540, 26], [228, 530, 18], [74, 536, 16]].map(([x, y, k]) => circle(x, y, k, dust, 'opacity="0.3"')).join(''), `filter="${blur(9)}"`);
    s += group([[118, 490, 11, 20], [188, 478, 14, -25], [214, 506, 8, 50], [88, 508, 7, -40], [160, 468, 6, 10], [252, 498, 9, 15], [44, 486, 8, 60], [140, 500, 5, 0]].map(([x, y, k, turn]) => rock(x, y, k, turn, dark ? '#7A4A5A' : '#B98A95')).join(''), `filter="${lift(5, 0.35)}"`);
    const petal = (x, y, k, turn, color) => at(x, y, turn, path(`M0 0 C${n(k * 0.3)} ${n(-k * 0.7)} ${n(k)} ${n(-k * 0.55)} ${n(k * 1.1)} ${n(-k * 0.12)} L${n(k * 0.94)} 0 L${n(k * 1.1)} ${n(k * 0.14)} C${n(k)} ${n(k * 0.55)} ${n(k * 0.3)} ${n(k * 0.6)} 0 0Z`, fade([[0, tint(color, 0.45)], [1, color]], [1, 0, 0, 0])));
    let flurry = '';
    for (let i = 0; i < 46; i++) {
      const [x, y] = i < 16 ? [190 + r() * 110, r() * 100] : i < 24 ? [-6 + r() * 30, 150 + r() * 250] : [r() * 300, 456 + r() * 102];
      flurry += petal(x, y, 6 + r() * 9, r() * 360, i % 3 ? a : b);
    }
    s += group(repeat(10, () => petal(r() * 300, r() * 560, 14 + r() * 8, r() * 360, a)), `filter="${blur(2.2)}" opacity="0.55"`) + group(flurry, `filter="${lift(2, 0.25)}"`);
    return s + sakura(266, 38, 16, a, 12) + sakura(240, 72, 10, a, -15) + motes(r, 30, 60, 468, 180, 70, [dust], 1.6);
  },

  paws: ([soft, deep, red], { dark }) => {
    const r = random(83);
    const cloth = (from, to) => fade([[0, from], [1, to]], [0, 1, 1, 0]);
    // A fold of grey cloth, stitched.
    let s = group(
      path('M170 -10 C204 22 250 36 312 108 V-10Z', cloth(shade(soft, 0.15), tint(soft, 0.35))) +
      path('M196 -10 C232 20 268 36 312 80 V60 C276 30 240 14 222 -10Z', cloth(deep, soft)) +
      path('M240 -10 C262 8 290 20 312 40 V22 C296 12 280 2 268 -10Z', cloth(tint(soft, 0.15), tint(soft, 0.55))), `filter="${lift(3, 0.3)}"`);
    s += line('M176 -4 C208 24 252 40 308 101', tint(soft, 0.65), 1, 'stroke-dasharray="4 3"') + line('M220 -6 C244 18 278 32 310 57', red, 2.6, 'stroke-dasharray="9 4"');
    s += ellipse(150, 560, 220, 96, fade([[0, dark ? '#2A313B' : '#FFFFFF'], [1, dark ? '#1A1F27' : '#C6CDD6']]));
    for (const [x, y, rx] of [[50, 486, 80], [250, 506, 90], [110, 560, 120], [260, 570, 80]]) s += ellipse(x, y, rx, 7, soft, `opacity="0.4" filter="${blur(5)}"`);
    s += motes(r, 90, -6, 470, 312, 90, [deep, tint(soft, 0.4)], 1) + motes(r, 120, -6, 470, 312, 90, ['#FFFFFF'], 1.2);
    /** A print sunk into the snow: a pushed-up rim, a shaded hollow and claw marks. */
    const paw = (x, y, turn, k) => {
      const toes = [[-10.5, -4.5], [-4.2, -11.8], [4.2, -11.8], [10.5, -4.5]];
      const pad = 'M0 -2.5 C5.5 -2.5 10.5 3 10.5 8 C10.5 13 4.5 12 0 10 C-4.5 12 -10.5 13 -10.5 8 C-10.5 3 -5.5 -2.5 0 -2.5Z';
      const shape = (fill, grow = 1) =>
        group(path(pad, fill) + toes.map(([px, py]) => ellipse(px, py, 3.3, 4.4, fill, `transform="rotate(${n(px * 2.6)} ${px} ${py})"`) + path(`M${n(px * 1.1 - 1.3)} ${n(py * 1.12 - 5)} L${n(px * 1.22)} ${n(py * 1.18 - 8.5)} L${n(px * 1.1 + 1.3)} ${n(py * 1.12 - 5)}Z`, fill)).join(''), `transform="scale(${grow})"`);
      return at(x, y, turn, group(
        group(shape(dark ? '#3A4452' : '#FFFFFF', 1.2), `filter="${blur(1.4)}"`) +
        at(-1, -1.4, 0, shape(dark ? '#0B0E13' : shade(soft, 0.4))) +
        shape(fade([[0, dark ? '#0F131A' : mix(deep, '#8796AC', 0.35)], [1, dark ? '#39434F' : mix(soft, '#FFFFFF', 0.35)]])), `transform="scale(${k})"`));
    };
    [[26, 548, 52, 1.15], [56, 520, 68, 1.1], [98, 530, 54, 1.05], [124, 500, 70, 1], [166, 506, 56, 0.95], [190, 480, 72, 0.9], [220, 478, 60, 0.85]].forEach(([x, y, turn, k]) => (s += paw(x, y, turn, k)));
    s += paw(246, 540, 36, 1.35) + paw(282, 512, 52, 1.25) + paw(14, 204, 20, 0.8) + paw(286, 330, -20, 0.8);
    s += blade(158, 540, 24, 20, tint(red, 0.25), shade(red, 0.2)) + blade(96, 484, 18, 150, tint(red, 0.25), shade(red, 0.2)) + blade(204, 68, 18, -30, tint(red, 0.3), shade(red, 0.15));
    return s + motes(r, 24, 176, 8, 124, 92, [soft], 1.4);
  },

  crows: ([red, black], { dark }) => {
    const r = random(89);
    let s = glow(252, 58, 92, red, dark ? 0.6 : 0.4) + circle(252, 58, 40, ball(red, tint(red, 0.3), shade(red, 0.4)));
    s += group([[238, 46, 11], [262, 70, 14], [268, 42, 7], [240, 74, 6], [252, 56, 5]].map(([x, y, k]) => circle(x, y, k, shade(red, 0.3), 'opacity="0.5"')).join(''), `filter="${ripple(0.12, 0.12, 9, 2)}"`);
    s += group(path('M190 82 C220 70 240 84 262 76 C280 70 294 80 312 74 V86 C290 92 270 84 252 90 C232 96 208 88 190 82Z', black, 'opacity="0.55"'), `filter="${blur(2)}"`);
    const sheen = fade([[0, tint(black, 0.24)], [0.5, black], [1, shade(black, 0.2)]], [0, 0, 1, 1]);
    /** A crow in flight, wings up, facing left. */
    const crow = (x, y, k, turn, flap) => {
      const wing = `M-2 -1 C-6 ${-12 * flap} -16 ${-20 * flap} -32 ${-22 * flap} L-27 ${-17 * flap} L-35 ${-15 * flap} L-27 ${-12 * flap} L-33 ${-8 * flap} L-24 ${-7 * flap} L-27 ${-3 * flap} C-18 ${-4 * flap} -10 1 -4 4Z`;
      return at(x, y, turn, group(
        group(path(wing, black), 'transform="translate(5 -1) scale(-0.82 0.9)"') + path('M6 1 L20 -2 L18 2 L23 4 L17 5 L20 9 L6 5Z', black) + ellipse(1, 2, 10, 4.6, sheen) + circle(-9, -0.5, 4, sheen) + path('M-12 -2 L-19 0.5 L-12 2Z', black) + path(wing, sheen) + circle(-10, -1.4, 0.9, tint(red, 0.3)) +
        line(`M-6 ${-8 * flap} L-24 ${-16 * flap} M-6 ${-4 * flap} L-22 ${-9 * flap}`, tint(black, 0.35), 0.6, 'opacity="0.7"'), `transform="scale(${k})"`), `filter="${lift(1.5, 0.25)}"`);
    };
    s += crow(234, 62, 1.45, -8, 1) + crow(282, 94, 0.75, 6, 0.6) + crow(198, 24, 0.62, -14, 1) + crow(286, 24, 0.55, 10, 0.45);
    // A bare branch and the one that stayed behind.
    s += group(
      path('M-12 560 C24 540 52 544 80 528 C104 514 126 520 150 504 L152 508 C132 524 108 522 86 536 C58 552 30 552 -12 574Z', black) +
      path('M80 528 C86 510 80 500 88 486 L91 488 C86 500 94 514 88 526Z', black) + path('M42 546 C50 558 68 558 80 566 L78 570 C64 562 46 564 36 550Z', black) +
      ellipse(116, 505, 14, 8, sheen, 'transform="rotate(-20 116 505)"') + circle(128, 495, 5.6, sheen) + path('M132 492 L143 495 L132 498Z', black) + path('M106 508 L84 522 L90 524 L86 528 L108 514Z', black) + path('M108 501 C116 496 126 500 130 506 C120 512 108 514 98 516Z', sheen) + line('M114 511 v8 M120 510 v8', black, 1.6) + circle(130, 493.5, 1.1, tint(red, 0.35)), `filter="${lift(2.5, 0.3)}"`);
    /** A long flight feather: narrow, split in places, with a pale quill and a cold sheen. */
    const feather = (x, y, len, turn) => {
      const w = len * 0.13;
      const vane = `M0 0 C${n(len * 0.16)} ${n(-w)} ${n(len * 0.44)} ${n(-w * 1.15)} ${n(len * 0.6)} ${n(-w * 0.95)} L${n(len * 0.56)} ${n(-w * 0.35)} L${n(len * 0.68)} ${n(-w * 0.82)} C${n(len * 0.82)} ${n(-w * 0.65)} ${n(len * 0.95)} ${n(-w * 0.3)} ${len} 0 C${n(len * 0.86)} ${n(w * 0.6)} ${n(len * 0.66)} ${n(w * 0.85)} ${n(len * 0.46)} ${n(w * 0.9)} L${n(len * 0.4)} ${n(w * 0.25)} L${n(len * 0.34)} ${n(w * 0.85)} C${n(len * 0.22)} ${n(w * 0.75)} ${n(len * 0.1)} ${n(w * 0.4)} 0 0Z`;
      let barbs = '';
      for (let t = 0.08; t < 0.92; t += 0.045) barbs += `M${n(len * t)} 0 l${n(len * 0.09)} ${n(-w * 0.8 * Math.sin(Math.PI * t * 0.95))} M${n(len * t)} 0 l${n(len * 0.09)} ${n(w * 0.72 * Math.sin(Math.PI * t * 0.95))}`;
      return at(x, y, turn, path(vane, fade([[0, mix(black, '#8890C0', 0.55)], [0.48, black], [0.52, shade(black, 0.3)], [1, mix(black, '#5A6090', 0.35)]])) + line(barbs, mix(black, '#A8B0D8', 0.45), 0.5, 'opacity="0.6"') + line(`M${n(-len * 0.2)} 0 Q${n(len * 0.4)} ${n(-w * 0.18)} ${n(len * 0.94)} 0`, '#D8D0D8', 1.1), `filter="${lift(3, 0.3)}"`);
    };
    [[4, 186, 42, 72], [288, 322, 46, 112], [172, 548, 66, -22], [214, 514, 78, 30], [250, 470, 52, -48], [238, 564, 44, 172], [26, 482, 34, 118], [184, 470, 34, 64]].forEach(([x, y, len, turn]) => (s += feather(x, y, len, turn)));
    return s + motes(r, 40, 140, 462, 160, 96, [red, black], 1.3);
  },

  dunes: ([a, b, c], { dark }) => {
    const r = random(97);
    let s = rect(0, 400, 300, 220, fade([[0, b, 0], [1, b, 0.5]]));
    s += glow(70, 486, 74, dark ? b : '#FFD98A', 0.75) + circle(70, 486, 20, ball(dark ? tint(a, 0.3) : '#FFD27A', '#FFF6DA', dark ? a : '#F0A13C'));
    const hill = (ridge, fill, shadow) => path(`M${ridge} V640 H-12Z`, fill) + (shadow ? path(shadow, shade(a, 0.3), 'opacity="0.5"') : '') + line(`M${ridge}`, tint(b, dark ? 0.15 : 0.55), 1.3, 'opacity="0.9"');
    s += hill('-12 512 C30 486 62 484 96 506 C140 476 176 470 214 494 C246 478 282 470 312 480', fade([[0, mix(b, a, 0.3)], [1, a]]), 'M214 494 C222 510 210 530 226 556 L170 556 C190 530 196 508 214 494Z');
    s += hill('-12 522 C40 504 74 516 110 532 C160 506 204 500 240 514 C268 520 294 508 312 500', fade([[0, b], [0.7, a], [1, shade(a, 0.3)]]), 'M240 514 C236 532 256 548 250 566 L312 566 V500 C290 512 262 522 240 514Z');
    s += hill('-12 556 C34 528 80 530 128 548 C180 556 230 528 312 548', fade([[0, tint(b, 0.12)], [1, a]]));
    for (let i = 0; i < 9; i++) s += line(`M${-12 + i * 6} ${544 + i * 6} q34 -9 68 0 t68 2 t68 -3 t68 2`, shade(a, 0.22), 0.9, 'opacity="0.45"');
    // Sand lifted into a turning stream.
    const vortex = (cx, cy, size, turns, count) => {
      let out = '';
      for (let i = 0; i < count; i++) {
        const t = i / count;
        const angle = t * Math.PI * 2 * turns + (r() - 0.5) * 0.35;
        const radius = 4 + t * size + (r() - 0.5) * 9 * t;
        out += circle(cx + Math.cos(angle) * radius * 1.35, cy + Math.sin(angle) * radius * 0.72, 0.5 + r() * 2 * (1 - t * 0.5), i % 3 ? a : c, `opacity="${n(0.95 - t * 0.5)}"`);
      }
      return out;
    };
    s += vortex(246, 56, 46, 2.6, 260) + vortex(252, 482, 40, 2.2, 170);
    const stream = (d, w) => line(d, c, w * 3, `opacity="0.28" filter="${blur(4)}"`) + line(d, tint(b, 0.3), w, 'opacity="0.85" stroke-dasharray="18 7 5 7"');
    s += stream('M-12 492 C40 466 96 506 150 484 S226 470 252 482', 2.4) + stream('M180 90 C210 72 228 92 246 56', 2);
    return s + motes(r, 170, -6, 500, 312, 62, [shade(a, 0.3), tint(b, 0.45), c], 0.9) + motes(r, 50, 160, 0, 140, 110, [a, c], 1.1);
  },

  // ----- Full Power -----

  rays: ([a, b], { dark }) => {
    const r = random(101);
    const beam = define('radialGradient', 'gradientUnits="userSpaceOnUse" cx="150" cy="285" r="390"', stops([[0.2, a, 1], [0.6, a, 0.75], [1, a, 0.15]]));
    let s = '';
    const ray = (turn, spread, fill, opacity) => {
      const p = (t) => `${n(150 + 520 * Math.cos(t))} ${n(285 + 520 * Math.sin(t))}`;
      return path(`M150 285 L${p(turn - spread)} L${p(turn + spread)}Z`, fill, `opacity="${opacity}"`);
    };
    for (let i = 0; i < 16; i++) s += ray((i / 16) * Math.PI * 2, 0.1, beam, 0.75);
    for (let i = 0; i < 16; i++) s += ray(((i + 0.5) / 16) * Math.PI * 2, 0.025, dark ? b : '#FFFFFF', 0.35);
    s += glow(150, 285, 200, dark ? b : '#FFFFFF', 0.7) + glow(150, 560, 190, b, 0.6);
    // A rocky training ground.
    s += path('M-12 548 L18 512 L34 524 L58 488 L78 530 L104 516 L124 544 L156 530 L190 546 L214 508 L232 522 L256 478 L274 518 L294 500 L312 520 V640 H-12Z', fade([[0, mix(b, '#7A3A12', 0.35)], [1, '#4A1F0C']]), `filter="${lift(-3, 0.25)}"`);
    s += path('M18 512 L34 524 L24 556 L-12 560 L-12 548Z M58 488 L78 530 L64 570 L52 530Z M214 508 L232 522 L222 566 L200 560Z M256 478 L274 518 L262 570 L246 530Z', tint(b, 0.25), 'opacity="0.55"');
    s += group([[96, 488, 9, 15], [140, 506, 6, -20], [176, 484, 11, 30], [124, 470, 4, 0], [30, 470, 6, 45], [236, 478, 5, -15], [162, 462, 3, 10]].map(([x, y, k, turn]) => rock(x, y, k, turn, '#A8673A')).join(''), `filter="${lift(5, 0.35)}"`);
    for (let i = 0; i < 46; i++) {
      const x = r() * 300;
      s += line(`M${n(x)} ${n(470 + r() * 90)} v${n(-10 - r() * 34)}`, i % 3 ? '#FFFFFF' : b, 0.6 + r() * 1.4, `opacity="${n(0.3 + r() * 0.55)}"`);
    }
    s += motes(r, 50, 0, 440, 300, 120, ['#FFF3B0', b], 1.6) + motes(r, 24, 190, 4, 108, 90, ['#FFF3B0', b], 1.6);
    // The sun coming up.
    const sun = dark ? '#FFB547' : a;
    s += glow(262, 52, 66, sun, 0.95) + circle(262, 52, 25, ball(sun, '#FFFBE0', dark ? '#E8622C' : mix(a, b, 0.55)));
    for (let i = 0; i < 12; i++) s += at(262, 52, i * 30 + 8, path(`M31 -2.6 L${i % 2 ? 41 : 50} 0 L31 2.6Z`, dark ? '#FFD58A' : '#FFFFFF', 'opacity="0.9"'));
    const haze = dark ? ['#8E7FA8', '#453A62'] : ['#FFFFFF', mix(a, '#FFFFFF', 0.4)];
    s += group(cloud(226, 82, 11, ...haze) + cloud(292, 92, 9, ...haze), 'opacity="0.95"');
    return s + glint(150, 466, 5, sun) + glint(236, 496, 6, sun) + glint(56, 516, 5, sun);
  },

  aura: ([a, b, c], { dark }) => {
    const r = random(103);
    const sway = (k) => (r() - 0.5) * 2 * k;
    const edge = dark ? c : '#EE6C00';
    const outer = fade([[0, edge, 0.25], [0.3, edge], [0.65, edge], [1, a]]);
    const inner = fade([[0, a, 0.2], [0.4, a], [1, b]]);
    const hot = fade([[0, b, 0.2], [0.4, tint(b, 0.4)], [1, '#FFFFFF']]);
    const wild = ripple(0.05, 0.022, 12, 12);
    let s = rect(-10, 420, 320, 200, fade([[0, edge, 0], [0.6, edge, 0.45], [1, edge, 0.85]])) + glow(-10, 380, 130, edge, 0.6) + glow(310, 380, 130, edge, 0.6);
    let flames = '';
    // Sheets of power streaming up both sides.
    for (const [x, turn] of [[0, -1], [300, 1]]) {
      flames += tongue(x, 590, 66, 410, turn * 12, outer) + tongue(x - turn * 24, 590, 34, 262, turn * -20, outer);
      flames += tongue(x - turn * 4, 590, 40, 310, turn * -10, inner) + tongue(x, 590, 22, 200, turn * 6, hot);
      flames += tongue(x - turn * 8, 260, 14, 74, turn * 12, outer) + tongue(x - turn * 14, 190, 10, 52, turn * 6, inner);
    }
    for (let x = 6; x < 300; x += 27 + r() * 14) flames += tongue(x, 588, 30 + r() * 22, 76 + r() * 64, sway(12), outer);
    for (let x = 18; x < 290; x += 31 + r() * 16) flames += tongue(x, 590, 22 + r() * 16, 48 + r() * 46, sway(9), inner);
    for (let x = 30; x < 284; x += 38 + r() * 20) flames += tongue(x, 592, 14 + r() * 12, 34 + r() * 30, sway(6), hot);
    flames += tongue(244, 102, 24, 74, -12, outer) + tongue(269, 108, 34, 104, 8, outer) + tongue(291, 104, 20, 64, 14, outer) + tongue(268, 108, 19, 70, -5, inner) + tongue(268, 108, 10, 38, 2, hot);
    s += group(flames, `filter="${wild}"`);
    s += rect(-10, 582, 320, 46, fade([[0, b], [1, a]]));
    // Streaks of rising force.
    for (let i = 0; i < 34; i++) {
      const x = i < 22 ? r() * 300 : i < 28 ? r() * 34 : 266 + r() * 34;
      s += line(`M${n(x)} ${n(i < 22 ? 478 + r() * 76 : 140 + r() * 320)} v${n(-10 - r() * 26)}`, '#FFFFFF', 0.8 + r() * 1.4, `opacity="${n(0.4 + r() * 0.55)}"`);
    }
    const soft = blur(3);
    const arc = (from, to) => zap(jag(from, to, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.45, 4, r), dark ? '#7FE9FF' : '#0B95AD', 1.6, soft);
    s += arc([24, 470], [96, 506]) + arc([206, 512], [284, 462]) + arc([222, 14], [296, 58]) + arc([10, 250], [30, 326]) + arc([290, 196], [272, 268]);
    s += group([[70, 486, 8, 20], [130, 468, 5, -10], [184, 490, 9, 35], [228, 466, 4, 0], [44, 514, 5, 15], [262, 500, 6, -25]].map(([x, y, k, turn]) => rock(x, y, k, turn, '#8A6A2E')).join(''), `filter="${lift(4, 0.3)}"`);
    return s + motes(r, 70, 0, 420, 300, 140, ['#FFFFFF', b, a], 1.7) + motes(r, 30, 190, 0, 110, 100, ['#FFFFFF', a], 1.6);
  },

  armor: ([white, gold, blue], { dark }) => {
    const steelPlate = fade([[0, '#FFFFFF'], [0.35, white], [0.55, shade(white, 0.22)], [0.7, white], [1, shade(white, 0.28)]], [0, 0, 0.35, 1]);
    const goldPlate = fade([[0, '#FFF3C4'], [0.3, gold], [0.55, shade(gold, 0.35)], [0.72, '#FFE9A0'], [1, shade(gold, 0.25)]], [0, 0, 0.3, 1]);
    const bluePlate = fade([[0, tint(blue, 0.45)], [0.4, blue], [1, shade(blue, 0.4)]]);
    const rivet = (x, y) => circle(x, y, 3.4, ball(gold, '#FFF8D8', shade(gold, 0.45))) + circle(x, y, 3.4, 'none', `stroke="${shade(gold, 0.5)}" stroke-width="0.7"`);
    const edged = (d, fill) => path(d, fill, `stroke="${shade(blue, 0.45)}" stroke-width="1.1" stroke-linejoin="round"`);
    // The shoulder guard, in three lapped plates.
    let s = group(
      edged('M200 -12 C212 40 248 82 312 96 V-12Z', steelPlate) + line('M210 -8 C224 36 256 70 308 84', goldPlate, 7) +
      edged('M226 -12 C238 24 266 52 312 62 V-12Z', steelPlate) + line('M236 -8 C248 22 272 42 308 50', goldPlate, 4.5) +
      edged('M254 -12 C262 10 284 26 312 30 V-12Z', bluePlate) + rivet(222, 30) + rivet(246, 62) + rivet(284, 82) + rivet(250, 12) + rivet(286, 46), `filter="${lift(4, 0.35)}"`);
    s += line('M214 14 C228 46 250 66 280 78', '#FFFFFF', 2.2, 'opacity="0.75"');
    // The breast and belly plates, lapping downward.
    let chest = edged('M-12 468 C50 474 108 494 150 516 C192 494 250 474 312 468 V640 H-12Z', bluePlate);
    chest += edged('M-12 468 C50 474 108 494 150 516 C192 494 250 474 312 468 V490 C250 494 192 514 150 538 C108 514 50 494 -12 490Z', steelPlate);
    chest += line('M-12 490 C50 494 108 514 150 538 C192 514 250 494 312 490', goldPlate, 6);
    for (const [i, y] of [[0, 512], [1, 532], [2, 552]]) {
      chest += edged(`M${20 + i * 6} ${y} C60 ${y + 6} 108 ${y + 20} 146 ${y + 40} L146 ${y + 54} C108 ${y + 34} 60 ${y + 22} ${20 + i * 6} ${y + 18}Z`, steelPlate);
      chest += edged(`M${280 - i * 6} ${y} C240 ${y + 6} 192 ${y + 20} 154 ${y + 40} L154 ${y + 54} C192 ${y + 34} 240 ${y + 22} ${280 - i * 6} ${y + 18}Z`, steelPlate);
    }
    chest += path('M150 504 L168 522 L150 556 L132 522Z', goldPlate, `stroke="${shade(gold, 0.45)}" stroke-width="1.2"`) + path('M150 504 L150 556 L132 522Z', '#FFFFFF', 'opacity="0.3"') + circle(150, 522, 6, ball(dark ? tint(blue, 0.2) : blue));
    s += group(chest, `filter="${lift(-3, 0.3)}"`);
    s += rivet(14, 479) + rivet(60, 486) + rivet(108, 503) + rivet(192, 503) + rivet(240, 486) + rivet(286, 479);
    s += line('M-6 473 C50 479 106 497 148 519', '#FFFFFF', 1.8, 'opacity="0.8"');
    return s + glint(96, 493, 8, gold) + glint(236, 58, 6, gold) + glint(276, 476, 6, '#FFFFFF') + glint(206, 8, 4, gold) + glint(14, 206, 4, gold) + glint(288, 352, 4, gold);
  },

  rings: ([ring, stone], { dark }) => {
    const r = random(107);
    const soft = blur(3.5);
    const aura = dark ? tint(ring, 0.3) : ring;
    let s = glow(262, 50, 100, aura, 0.45) + glow(150, 540, 170, aura, 0.45);
    [26, 44, 64, 88].forEach((k, i) => {
      const at262 = `cx="262" cy="50" r="${k}" fill="none" stroke="${aura}"`;
      s += `<circle ${at262} stroke-width="${7 - i}" opacity="${0.4 - i * 0.06}" filter="${soft}"/><circle ${at262} stroke-width="${2.4 - i * 0.4}" opacity="${0.85 - i * 0.14}"${i > 1 ? ' stroke-dasharray="30 8 6 8"' : ''}/>`;
    });
    s += circle(262, 50, 13, ball(aura, '#FFFFFF', shade(ring, 0.2)));
    [40, 76, 114, 154].forEach((k, i) => {
      const flat = `cx="150" cy="544" rx="${k}" ry="${k * 0.2}" fill="none" stroke="${aura}"`;
      s += `<ellipse ${flat} stroke-width="7" opacity="${0.35 - i * 0.05}" filter="${soft}"/><ellipse ${flat} stroke-width="${2 - i * 0.3}" opacity="${0.9 - i * 0.16}"/>`;
    });
    for (let i = 0; i < 22; i++) {
      const x = 40 + r() * 220;
      s += line(`M${n(x)} ${n(500 + r() * 46)} v${n(-8 - r() * 28)}`, aura, 0.8 + r(), `opacity="${n(0.25 + r() * 0.4)}"`);
    }
    const floating = [[30, 496, 19, 12], [68, 532, 11, -20], [246, 516, 24, -8], [284, 478, 12, 30], [152, 484, 9, 5], [112, 510, 6, 40], [200, 540, 8, -30], [14, 218, 9, 40], [288, 372, 10, -30], [198, 476, 5, 10]];
    floating.forEach(([x, y, k]) => (s += ellipse(x, y + k * 2.4, k * 0.9, k * 0.22, '#000000', `opacity="${dark ? 0.4 : 0.18}" filter="${soft}"`)));
    s += group(floating.map(([x, y, k, turn]) => rock(x, y, k, turn, stone)).join(''), `filter="${lift(3, 0.3)}"`);
    s += blade(96, 478, 18, -30, '#8FCB5A', '#47802A') + blade(212, 500, 14, 150, '#8FCB5A', '#47802A') + blade(204, 26, 16, 40, '#8FCB5A', '#47802A');
    return s + motes(r, 46, 0, 462, 300, 96, [aura, '#FFFFFF'], 1.3);
  },

  shards: ([soft, deep], { dark }) => {
    const r = random(109);
    const mist = dark ? tint(soft, 0.1) : '#FFFFFF';
    let s = glow(270, 44, 90, soft, 0.6) + glow(50, 540, 110, soft, 0.55) + glow(250, 540, 120, deep, 0.4);
    // Frost creeping in from the corner.
    let frost = '';
    const branch = (x, y, angle, len, depth) => {
      const [ex, ey] = [x + Math.cos(angle) * len, y + Math.sin(angle) * len];
      frost += `M${n(x)} ${n(y)} L${n(ex)} ${n(ey)}`;
      if (depth) for (const t of [0.4, 0.72]) for (const side of [-0.85, 0.85]) branch(x + (ex - x) * t, y + (ey - y) * t, angle + side, len * 0.34, depth - 1);
    };
    for (const [angle, len] of [[2.0, 74], [2.55, 96], [2.95, 66], [1.6, 52]]) branch(304, -4, angle, len, 2);
    s += line(frost, dark ? soft : deep, 0.8, 'opacity="0.55"');
    let cluster = '';
    cluster += crystal(282, 46, 9, 46, 34, soft, deep) + crystal(264, 24, 6, 28, -6, soft, deep) + crystal(296, 76, 6, 26, 62, soft, deep);
    cluster += crystal(14, 548, 12, 66, -28, soft, deep) + crystal(62, 556, 10, 46, 24, soft, deep) + crystal(34, 556, 15, 86, -4, soft, deep) + crystal(84, 566, 8, 30, 46, soft, deep);
    cluster += crystal(240, 560, 11, 54, -32, soft, deep) + crystal(284, 552, 11, 58, 20, soft, deep) + crystal(262, 558, 17, 96, -6, soft, deep) + crystal(214, 566, 8, 32, -48, soft, deep) + crystal(300, 566, 9, 40, 40, soft, deep) + crystal(150, 566, 8, 30, 3, soft, deep) + crystal(134, 570, 6, 20, -30, soft, deep);
    s += group(cluster, `filter="${lift(3, 0.3)}"`);
    s += group([[40, 560, 80, 18], [256, 562, 90, 20], [150, 570, 120, 16]].map(([x, y, rx, ry]) => ellipse(x, y, rx, ry, mist, 'opacity="0.75"')).join(''), `filter="${blur(8)}"`);
    [[106, 500, 9, 14], [180, 486, 7, -20], [204, 514, 5, 35], [86, 470, 5, -30]].forEach(([x, y, k, turn]) => (s += crystal(x, y, k * 0.6, k * 1.6, turn, soft, deep)));
    [[292, 16, 9], [36, 472, 8], [262, 466, 9], [150, 514, 5], [210, 60, 5], [16, 208, 5], [288, 346, 6], [118, 540, 4]].forEach(([x, y, k]) => (s += glint(x, y, k, soft)));
    return s + motes(r, 70, 0, 430, 300, 130, [mist, soft], 1.4) + motes(r, 24, 180, 0, 120, 100, [mist, soft], 1.2);
  },

  steam: ([puff, a, b], { dark }) => {
    const r = random(113);
    const wild = ripple(0.045, 0.045, 16, 6);
    const under = dark ? mix(a, '#14000C', 0.35) : mix(a, '#FFFFFF', 0.42);
    /** A billow: lit puffs heaped together, each shading the one behind. */
    const billow = (cx, cy, w, h, count) => {
      const puffs = Array.from({ length: count }, () => [cx + (r() - 0.5) * w, cy + (r() - 0.5) * h, h * (0.24 + r() * 0.24)]).sort((p, q) => p[1] - q[1]);
      return group(puffs.map(([x, y, k]) => circle(x, y, k, span(x, y - k, x + k * 0.35, y + k, [[0, '#FFFFFF'], [0.45, puff], [1, under]]))).join(''), `filter="${wild}"`);
    };
    let s = glow(262, 44, 80, a, 0.45) + glow(150, 540, 200, a, 0.6);
    s += group(billow(66, 506, 150, 56, 13) + billow(232, 500, 160, 62, 14), 'opacity="0.6"');
    s += billow(264, 46, 62, 40, 12) + billow(226, 18, 34, 20, 6) + billow(10, 204, 22, 34, 6) + billow(292, 348, 22, 34, 6);
    s += billow(40, 538, 116, 46, 17) + billow(264, 532, 112, 54, 18) + billow(152, 562, 180, 40, 20);
    const wisp = (x, y, h, w) => {
      const d = `M${x} ${y} c-16 ${-h * 0.18} 18 ${-h * 0.34} 2 ${-h * 0.52} c-14 ${-h * 0.18} 12 ${-h * 0.3} 6 ${-h * 0.48}`;
      return line(d, under, w * 3, `opacity="0.45" filter="${blur(4)}"`) + line(d, '#FFFFFF', w, 'opacity="0.95"') + line(`M${x + 3} ${y - 2} c-12 ${-h * 0.2} 18 ${-h * 0.32} 4 ${-h * 0.5}`, a, 1.3, 'opacity="0.6"');
    };
    s += wisp(66, 512, 56, 5) + wisp(152, 534, 72, 6) + wisp(236, 504, 52, 5) + wisp(194, 100, 66, 3.5);
    [[132, 486, 9], [206, 478, 6], [104, 468, 4], [280, 470, 5], [22, 478, 6], [210, 64, 5]].forEach(([x, y, k]) => (s += bubble(x, y, k, dark ? b : a)));
    [[172, 496, 7], [40, 466, 5], [256, 480, 6], [286, 22, 6]].forEach(([x, y, k]) => (s += glint(x, y, k, b)));
    return s + motes(r, 34, 0, 456, 300, 80, [b, a], 1.4);
  },

  // ----- Sugar Parlor -----

  ribbons: ([red, pink], { dark }) => {
    const r = random(127);
    const cloth = dark ? '#3A1218' : '#FFFFFF';
    let s = rect(0, 468, 300, 152, cloth);
    for (let x = 0; x < 300; x += 24) s += rect(x, 468, 12, 152, pink, 'opacity="0.5"');
    for (let y = 468; y < 620; y += 24) s += rect(0, y, 300, 12, pink, 'opacity="0.5"');
    let weft = '';
    for (let x = -160; x < 300; x += 4) weft += `M${x} 620 l152 -152`;
    s += line(weft, cloth, 0.6, 'opacity="0.35"');
    // A scalloped lace edge.
    let lace = '';
    for (let x = 0; x <= 300; x += 15) lace += circle(x, 468, 8.5, cloth) + circle(x, 464, 2, pink) + circle(x + 7.5, 470, 1.2, pink);
    s += group(lace + rect(-6, 468, 312, 6, cloth), `filter="${lift(-2.5, 0.2)}"`) + line('M0 473 H300', pink, 1, 'stroke-dasharray="3 3"');
    const silk = fade([[0, tint(red, 0.45)], [0.35, red], [1, shade(red, 0.3)]]);
    const fold = fade([[0, shade(red, 0.45)], [1, red]]);
    const bow = (x, y, k, turn) => {
      const s2 = (v) => n(v * k);
      const loop = (side) => path(`M0 0 C${s2(8 * side)} ${s2(-12)} ${s2(22 * side)} ${s2(-14)} ${s2(21 * side)} ${s2(-2)} C${s2(22 * side)} ${s2(10)} ${s2(10 * side)} ${s2(9)} 0 ${s2(2)}Z`, silk) + path(`M0 0 C${s2(8 * side)} ${s2(-5)} ${s2(14 * side)} ${s2(-5)} ${s2(15 * side)} ${s2(-1)} C${s2(12 * side)} ${s2(3)} ${s2(6 * side)} ${s2(3)} 0 ${s2(2)}Z`, fold) + line(`M${s2(9 * side)} ${s2(-9)} Q${s2(17 * side)} ${s2(-10)} ${s2(18 * side)} ${s2(-4)}`, '#FFFFFF', 1.3 * k, 'opacity="0.55"');
      const tail = (side) => path(`M${s2(2 * side)} ${s2(2)} C${s2(9 * side)} ${s2(9)} ${s2(9 * side)} ${s2(15)} ${s2(16 * side)} ${s2(22)} L${s2(9 * side)} ${s2(20)} L${s2(6 * side)} ${s2(26)} C${s2(3 * side)} ${s2(17)} ${s2(-1 * side)} ${s2(10)} 0 ${s2(3)}Z`, silk);
      return at(x, y, turn, tail(-1) + tail(1) + loop(-1) + loop(1) + rect(-4.5 * k, -5 * k, 9 * k, 11 * k, ball(red, tint(red, 0.45)), `rx="${n(3.5 * k)}"`), `filter="${lift(2.5, 0.35)}"`);
    };
    [[248, 40, 0.95, -14], [280, 84, 0.6, 18], [212, 22, 0.45, 8], [14, 206, 0.45, -20], [286, 340, 0.45, 22]].forEach(([x, y, k, turn]) => (s += bow(x, y, k, turn)));
    s += bow(48, 508, 1.15, 12) + bow(120, 540, 0.75, -16) + bow(192, 500, 0.85, 20) + bow(262, 526, 1.2, -10);
    const cherry = (x, y) => line(`M${x - 6} ${y} Q${x - 2} ${y - 18} ${x + 8} ${y - 22} M${x + 9} ${y + 3} Q${x + 10} ${y - 12} ${x + 8} ${y - 22}`, '#4C7A34', 1.6) + blade(x + 8, y - 22, 14, -20, '#8FC46A', '#4C7A34') + [[x - 7, y + 3], [x + 9, y + 6]].map(([cx, cy]) => circle(cx, cy, 8, ball(red, '#FF9AA8', shade(red, 0.4))) + ellipse(cx - 3, cy - 3, 2.4, 1.6, '#FFFFFF', 'opacity="0.85"')).join('');
    s += group(cherry(154, 530) + cherry(84, 490), `filter="${lift(3, 0.3)}"`);
    return s + motes(r, 26, 180, 4, 116, 100, [pink, red], 1.8);
  },

  clouds: ([white, pink], { dark }) => {
    const r = random(131);
    const lit = dark ? tint(white, 0.18) : '#FFFFFF';
    const under = dark ? shade(white, 0.15) : mix(white, '#8FC4F0', 0.42);
    const rosy = dark ? shade(pink, 0.15) : mix(pink, '#C78FD0', 0.35);
    let s = motes(r, 50, 0, 0, 300, 110, [dark ? '#FFFFFF' : '#FFF2A8'], 1.3);
    s += group(cloud(70, 506, 30, lit, under) + cloud(236, 500, 34, tint(pink, dark ? 0 : 0.35), rosy), `opacity="0.55" filter="${blur(1.6)}"`);
    const fluffy = (body) => group(body, `filter="${ripple(0.12, 0.12, 4, 4)}"`);
    s += fluffy(cloud(258, 52, 19, lit, under) + cloud(212, 24, 10, tint(pink, dark ? 0.1 : 0.45), rosy) + cloud(12, 214, 11, lit, under) + cloud(292, 372, 12, lit, under));
    s += fluffy(cloud(34, 540, 34, lit, under)) + fluffy(cloud(112, 562, 30, tint(pink, dark ? 0.1 : 0.45), rosy)) + fluffy(cloud(266, 560, 28, tint(pink, dark ? 0.1 : 0.45), rosy)) + fluffy(cloud(192, 546, 38, lit, under));
    const moon = '#FFE27A';
    [[132, 484, 9], [268, 486, 11], [54, 476, 6], [230, 90, 5], [196, 60, 4]].forEach(([x, y, k], i) => {
      s += line(`M${x} 458 V${y - k}`, dark ? tint(white, 0.2) : '#7FB4E0', y > 400 ? 0.8 : 0, 'opacity="0.7" stroke-dasharray="1.5 3"');
      s += glow(x, y, k * 2.4, moon, 0.7) + puffy(x, y, k, i % 2 ? 12 : -12, starPath(k, 0.55), moon);
    });
    s += [[244, 92], [280, 98], [18, 244], [110, 490], [222, 474]].map(([x, y]) => droplet(x, y, 3, '#7FC3F2')).join('');
    return s + [[206, 80, 5], [158, 500, 6], [288, 20, 5], [12, 488, 5]].map(([x, y, k]) => glint(x, y, k, dark ? '#BFE3FF' : '#6FB6EC')).join('');
  },

  berries: ([berryColor, green, milk], { dark }) => {
    const r = random(137);
    const cream = fade([[0, tint(milk, dark ? 0.1 : 0)], [0.7, milk], [1, mix(milk, '#E58AA0', 0.3)]]);
    let s = group(path('M-6 -6 H306 V20 C292 20 298 40 286 42 C274 44 276 20 262 22 C250 24 256 62 242 62 C228 62 236 20 216 18 H150 C136 18 140 34 128 34 C116 34 120 16 104 16 H-6Z', cream), `filter="${lift(3, 0.22)}"`);
    s += line('M0 6 H300', tint(milk, 0.6), 3, 'opacity="0.7"') + line('M241 28 V52 M285 26 V34 M128 22 V27', '#FFFFFF', 2.4, 'opacity="0.75"');
    s += droplet(242, 80, 5, mix(milk, '#FFFFFF', 0.4));
    // A splash in the glass.
    s += path('M-12 540 C30 524 70 548 110 536 C118 520 112 500 120 496 C128 500 126 522 136 530 C140 512 144 482 152 480 C160 484 156 514 166 528 C174 516 176 494 186 494 C192 500 184 522 190 536 C230 550 270 524 312 538 V640 H-12Z', cream, `filter="${lift(-3, 0.2)}"`);
    s += line('M-12 544 C30 528 70 552 110 540 M192 540 C232 554 270 528 312 542', '#FFFFFF', 2.2, 'opacity="0.7"');
    [[120, 484, 5], [152, 464, 6.5], [188, 480, 4.5], [102, 512, 3], [206, 508, 3.4], [172, 468, 2.4]].forEach(([x, y, k]) => (s += circle(x, y, k, ball(milk, '#FFFFFF', mix(milk, '#E58AA0', 0.45)))));
    s += berry(36, 514, 20, -16, berryColor, green) + berry(84, 546, 13, 20, berryColor, green) + berry(262, 526, 23, 14, berryColor, green) + berry(226, 552, 13, -22, berryColor, green);
    s += berry(256, 82, 12, 14, berryColor, green) + berry(289, 108, 8, -12, berryColor, green) + berry(14, 220, 7, -20, berryColor, green);
    s += sakura(66, 484, 10, '#FFC4D2', 10) + sakura(216, 484, 8, '#FFC4D2', -20) + sakura(288, 352, 8, '#FFC4D2', 30);
    return s + motes(r, 34, 0, 456, 300, 80, [berryColor, dark ? milk : '#FFFFFF'], 1.3);
  },

  starsHearts: ([a, b, c], { dark }) => {
    const r = random(139);
    const soft = blur(1.5);
    let s = glow(250, 50, 90, b, 0.3) + glow(60, 520, 100, a, 0.35) + glow(250, 525, 110, b, 0.3);
    const swoosh = (d, color) => line(d, color, 7, `opacity="0.22" filter="${blur(3)}"`) + line(d, color, 1.6, 'opacity="0.75" stroke-dasharray="1 6"');
    s += swoosh('M168 96 C196 40 250 108 296 36', b) + swoosh('M-8 520 C50 450 100 580 160 520 S256 474 312 516', a) + swoosh('M-8 552 C70 512 130 578 204 546', b);
    s += motes(r, 40, 190, 0, 110, 110, [a, b], 1.5) + motes(r, 80, 0, 456, 300, 100, [a, b, c], 1.5);
    const star = (x, y, k, color, turn) => glow(x, y, k * 1.9, color, 0.4) + puffy(x, y, k, turn, starPath(k, 0.54), color);
    const love = (x, y, k, color, turn) => glow(x, y, k * 2, color, 0.35) + puffy(x, y, k, turn, heartPath(k), color);
    s += star(234, 38, 17, a, 10) + star(278, 80, 10, b, -14) + love(262, 36, 8, b, 14) + love(208, 74, 6, c, -10) + star(14, 214, 8, b, 0) + love(288, 356, 8, a, 16) + star(286, 262, 5, b, 8);
    s += star(32, 510, 22, a, -12) + love(80, 536, 14, b, -8) + star(120, 500, 10, c, 20) + love(154, 540, 10, a, 10) + star(202, 498, 14, b, 12) + love(234, 532, 9, b, -18) + star(268, 532, 24, c, -16) + love(286, 482, 8, a, 20);
    // Little wings on the biggest heart.
    s += [-1, 1].map((side) => path(`M${80 + side * 12} 532 C${80 + side * 24} 512 ${80 + side * 40} 516 ${80 + side * 40} 522 C${80 + side * 34} 524 ${80 + side * 36} 530 ${80 + side * 30} 530 C${80 + side * 28} 538 ${80 + side * 18} 540 ${80 + side * 12} 536Z`, dark ? '#F4ECFF' : '#FFFFFF', `stroke="${a}" stroke-width="1.2" stroke-linejoin="round"`)).join('');
    return s + [[192, 30, 5], [62, 478, 6], [170, 484, 5], [296, 118, 4]].map(([x, y, k]) => sparkle(x, y, k, dark ? '#FFFFFF' : b, `filter="${soft}"`) + sparkle(x, y, k, dark ? '#FFFFFF' : a)).join('');
  },

  drip: ([caramel, cream, cherryColor], { dark }) => {
    const r = random(149);
    const glaze = fade([[0, shade(caramel, 0.25)], [0.45, caramel], [0.8, tint(caramel, 0.18)], [1, shade(caramel, 0.1)]]);
    let s = group(path('M-6 -6 H306 V30 C290 30 294 82 278 82 C262 82 270 36 252 34 C236 32 244 58 231 58 C218 58 224 24 204 24 H96 C76 24 82 44 68 44 C54 44 60 24 40 24 H-6Z', glaze), `filter="${lift(4, 0.35)}"`);
    s += line('M273 40 C272 54 272 66 275 73 M228 34 V48 M65 26 V35 M8 8 C50 14 90 6 130 10 M196 12 C230 6 262 16 296 10', '#FFF0D0', 2.6, 'opacity="0.65"');
    s += droplet(278, 100, 5.5, caramel);
    const custard = fade([[0, '#FFF0B0'], [0.45, '#FFD75E'], [1, '#E8A52C']], [0, 0, 1, 1]);
    /** A custard pudding on its plate, caramel running down the sides. */
    const pudding = (x, y, k) =>
      at(x, y, 0, group(
        ellipse(0, 36, 62, 12, fade([[0, '#FFFFFF'], [1, '#C9C2D0']])) + ellipse(0, 33, 46, 7, '#000000', 'opacity="0.12"') +
        path('M-28 -24 C-32 0 -40 20 -44 30 C-30 40 30 40 44 30 C40 20 32 0 28 -24Z', custard) +
        path('M-28 -24 C-30 -12 -32 2 -27 6 C-22 8 -22 -8 -15 -9 C-8 -8 -10 14 -2 14 C6 14 3 -10 11 -11 C18 -11 17 2 23 2 C29 0 29 -14 28 -24 C18 -33 -18 -33 -28 -24Z', glaze) +
        ellipse(0, -25, 28, 7, fade([[0, tint(caramel, 0.3)], [1, caramel]])) +
        line('M-20 -27 q10 -4 24 -3 M-22 -16 v12 M-31 4 q-4 14 -7 22', '#FFF6DA', 2.2, 'opacity="0.7"') +
        circle(2, -36, 9.5, ball(cherryColor, '#FF9A9C', shade(cherryColor, 0.45))) + ellipse(-1.5, -39.5, 3, 2, '#FFFFFF', 'opacity="0.9"') + line('M3 -45 q3 -13 16 -15', '#5E7A2E', 1.8),
        `transform="scale(${k})"`), `filter="${lift(4, 0.3)}"`);
    s += pudding(150, 522, 1.1) + pudding(38, 540, 0.62) + pudding(266, 540, 0.66);
    [[92, 500, 7], [216, 492, 9], [104, 544, 4], [200, 548, 5], [16, 486, 5], [284, 488, 6], [210, 62, 5], [14, 214, 5], [286, 340, 5]].forEach(([x, y, k]) => (s += glint(x, y, k, dark ? '#FFE9A0' : caramel, dark ? '#FFFFFF' : cream)));
    return s + motes(r, 40, 0, 456, 300, 90, [caramel, cream], 1.4);
  },

  pond: ([deep, pad, bloom, water], { dark }) => {
    const r = random(151);
    let s = path('M-12 482 C50 462 90 486 150 472 S250 462 312 480 V640 H-12Z', fade([[0, water, dark ? 0.55 : 0.5], [1, shade(water, 0.35), 0.95]]));
    for (let i = 0; i < 26; i++) s += line(`M${n(r() * 290)} ${n(484 + r() * 76)} h${n(6 + r() * 22)}`, '#FFFFFF', 1.1, `opacity="${n(0.2 + r() * 0.45)}"`);
    for (const [x, y] of [[152, 512], [262, 488], [40, 486]]) for (const k of [12, 22, 32]) s += ellipse(x, y, k, k * 0.28, 'none', `stroke="#FFFFFF" stroke-width="1" opacity="${n(0.75 - k / 60)}"`);
    const lily = (x, y, rx, turn, color) => {
      const ry = rx * 0.42;
      let veins = '';
      for (let a = turn + 40; a < turn + 330; a += 36) veins += `M${x} ${y} L${n(x + rx * 0.86 * Math.cos((a * Math.PI) / 180))} ${n(y + ry * 0.86 * Math.sin((a * Math.PI) / 180))}`;
      const p = (a) => `${n(x + rx * Math.cos((a * Math.PI) / 180))} ${n(y + ry * Math.sin((a * Math.PI) / 180))}`;
      const d = `M${x} ${y} L${p(turn + 18)} A${rx} ${n(ry)} 0 1 1 ${p(turn - 18)}Z`;
      return ellipse(x + 3, y + 6, rx, ry, '#000000', 'opacity="0.18"') + path(d, ball(color, tint(color, 0.35), shade(color, 0.35))) + line(veins, tint(color, 0.45), 0.8, 'opacity="0.7"') + path(d, 'none', `stroke="${tint(color, 0.5)}" stroke-width="1.2" opacity="0.8"`);
    };
    const waterLily = (x, y, k) => {
      const outer = fade([[0, tint(bloom, 0.6)], [1, shade(bloom, 0.15)]]);
      const inner = fade([[0, '#FFFFFF'], [1, bloom]]);
      const petal = (angle, len, fill) => at(x, y, angle, path(`M0 0 C${n(-len * 0.34)} ${n(-len * 0.3)} ${n(-len * 0.22)} ${n(-len * 0.8)} 0 ${-len} C${n(len * 0.22)} ${n(-len * 0.8)} ${n(len * 0.34)} ${n(-len * 0.3)} 0 0Z`, fill, `stroke="${tint(bloom, 0.55)}" stroke-width="0.7"`));
      return group([-96, -66, 66, 96, -36, 36, 0].map((a) => petal(a, k * (Math.abs(a) > 60 ? 0.95 : 1.1), outer)).join('') + [-52, 52, -24, 24, 0].map((a) => petal(a, k * 0.74, inner)).join('') + ellipse(x, y - k * 0.16, k * 0.22, k * 0.13, '#FFD24A') + motes(r, 10, x - k * 0.18, y - k * 0.34, k * 0.36, k * 0.18, ['#F2A900'], 1), `filter="${lift(3, 0.3)}"`);
    };
    s += lily(52, 532, 46, -60, pad) + lily(236, 546, 58, 200, deep) + lily(134, 560, 36, -20, pad) + lily(202, 500, 24, 130, pad) + lily(96, 494, 18, 40, deep);
    s += waterLily(60, 524, 24) + waterLily(250, 532, 30) + waterLily(202, 496, 12);
    s += lily(266, 56, 30, 130, pad) + waterLily(270, 52, 17) + droplet(30, 532, 4, '#BFE8FF') + droplet(208, 552, 4.5, '#BFE8FF') + droplet(150, 558, 3.5, '#BFE8FF');
    const wing = (turn, len) => at(0, 0, turn, ellipse(len / 2, 0, len / 2, len * 0.16, '#FFFFFF', `opacity="0.7" stroke="${water}" stroke-width="0.7"`));
    s += at(150, 484, -24, group(wing(-62, 22) + wing(-108, 20) + wing(62, 18) + wing(104, 16) + line('M-2 0 H-24', shade(water, 0.45), 2.6) + circle(1, 0, 3.6, ball(shade(water, 0.25))) + circle(5, 0, 2.8, shade(water, 0.5)), ''), `filter="${lift(5, 0.25)}"`);
    return s + bubble(214, 30, 7, water) + bubble(232, 80, 4, water) + bubble(14, 208, 6, water) + bubble(286, 344, 6, water);
  },

  // ----- Moon Blossom -----

  wisteria: ([a, b, green], { dark }) => {
    const r = random(157);
    /** A hanging cluster: broad at the top, closing to buds at the tip. */
    const raceme = (x, y, length, size, light, mid) => {
      let s = line(`M${x} ${y} q${n(3 - r() * 6)} ${n(length / 2)} ${n(2 - r() * 4)} ${length}`, shade(green, 0.1), 1.1);
      const keel = fade([[0, tint(mid, 0.2)], [1, shade(mid, 0.25)]]);
      const banner = fade([[0, tint(light, 0.6)], [1, light]]);
      for (let t = 0; t < 1; t += 5.4 / length) {
        const spread = size * (1 - t * 0.78);
        for (let i = 0; i < 3; i++) {
          const [px, py] = [x + (r() - 0.5) * spread * 2.4, y + t * length + r() * 5];
          const k = Math.max(1.6, spread * (0.42 + r() * 0.22));
          s += circle(px, py, k, banner) + path(`M${n(px - k * 0.8)} ${n(py + k * 0.3)} Q${n(px)} ${n(py + k * 1.9)} ${n(px + k * 0.8)} ${n(py + k * 0.3)} Q${n(px)} ${n(py)} ${n(px - k * 0.8)} ${n(py + k * 0.3)}Z`, keel) + (k > 3 ? circle(px, py + k * 0.15, k * 0.2, '#FFF2B8') : '');
        }
      }
      return s;
    };
    let s = glow(244, 40, 100, a, 0.35);
    s += group(raceme(186, 0, 62, 8, b, a) + raceme(232, 0, 108, 9, b, a) + raceme(298, 4, 116, 10, b, a) + raceme(8, -6, 34, 6, b, a), `filter="${blur(1.8)}" opacity="0.5"`);
    s += line('M110 -6 C150 20 190 -4 232 14 C262 26 286 6 312 14', '#5C4030', 4.5) + line('M128 -6 C160 8 176 20 212 4 C248 -10 270 30 312 30', '#4A3226', 2.6) + line('M112 -6 C150 18 190 -5 232 12 C262 24 286 5 312 12', '#A07A5E', 1, 'opacity="0.7"');
    s += group(raceme(204, 8, 56, 7.5, b, a) + raceme(222, 10, 86, 8.5, b, a) + raceme(246, 14, 64, 7.5, b, a) + raceme(267, 14, 104, 9.5, b, a) + raceme(289, 14, 74, 8, b, a), `filter="${lift(2, 0.25)}"`);
    const frond = (x, y, turn, len) => at(x, y, turn, line(`M0 0 Q${len * 0.5} -5 ${len} 0`, green, 1.2) + [0.25, 0.5, 0.75].map((t) => blade(len * t, -2.5, 13, -52, tint(green, 0.35), green) + blade(len * t, -1, 13, 52, green, shade(green, 0.3))).join('') + blade(len, 0, 13, 0, tint(green, 0.35), shade(green, 0.2)));
    s += frond(150, 10, 164, 34) + frond(236, 14, 150, 26) + frond(312, 18, 128, 30) + frond(180, 6, 30, 26);
    // A garden rail with more blossom trained along it.
    const timber = fade([[0, dark ? '#8A6448' : '#B98A66'], [1, dark ? '#3E2A1E' : '#6A4630']]);
    s += group([14, 108, 200, 290].map((x) => rect(x - 4, 470, 8, 140, fade([[0, '#A87C5C'], [1, '#4C3224']], [0, 0, 1, 0]), 'rx="2"')).join('') + rect(-8, 476, 316, 9, timber, 'rx="3"') + line('M-4 479 H304', '#E0BC98', 1, 'opacity="0.7"'), `filter="${lift(3, 0.3)}"`);
    const vine = 'M-10 486 C24 462 56 492 96 474 C136 458 168 496 208 474 C244 456 278 490 312 468';
    s += line(vine, '#4A3226', 4.2) + line(vine, '#8D6A50', 1.4);
    const hanging = [[22, 482, 58, 8.5], [46, 478, 38, 7], [74, 484, 70, 9], [128, 472, 34, 6.5], [156, 480, 52, 8], [186, 484, 30, 6], [222, 474, 66, 9], [250, 470, 44, 7.5], [278, 480, 74, 9]];
    s += group(hanging.map(([x, y, len, k]) => raceme(x, y, len, k, b, a)).join(''), `filter="${lift(2.5, 0.3)}"`);
    for (const [x, y, turn] of [[4, 482, -30], [34, 474, -130], [60, 480, 20], [98, 474, -60], [110, 472, 140], [146, 476, -20], [172, 484, -140], [198, 478, 30], [236, 468, -110], [264, 476, 40], [296, 472, -40]]) s += blade(x, y, 19, turn, tint(green, 0.35), shade(green, 0.2));
    // Petals gathering below.
    for (let i = 0; i < 80; i++) {
      const [x, y] = i < 14 ? [i % 2 ? r() * 34 : 266 + r() * 34, 150 + r() * 250] : [r() * 300, 504 + r() * 62];
      s += at(x, y, r() * 360, path(`M0 0 Q${n(4 + r() * 2)} -5 ${n(9 + r() * 4)} 0 Q5 ${n(3 + r() * 2)} 0 0Z`, i % 3 ? (i % 2 ? a : b) : tint(b, 0.4)));
    }
    s += line('M-10 500 C40 470 90 520 150 488', b, 0.8, `opacity="0.6" stroke-dasharray="2 7"`) + line('M140 548 C190 516 244 560 312 524', a, 0.8, 'opacity="0.6" stroke-dasharray="2 7"');
    return s + motes(r, 40, 0, 456, 300, 100, [dark ? '#FFE9A8' : a, b], 1.6);
  },

  inkWaves: ([a, b, c], { dark }) => {
    const r = random(163);
    const foam = dark ? '#EAF7FA' : c;
    const deepInk = shade(a, 0.4);
    /** A curling woodblock wave with combed water lines and clawed foam. */
    const wave = (x, y, k, color) => {
      const p = (px, py) => `${n(x + px * k)} ${n(y + py * k)}`;
      let s = path(`M${p(-92, 62)} C${p(-70, 24)} ${p(-42, -34)} ${p(6, -42)} C${p(40, -46)} ${p(62, -26)} ${p(58, -2)} C${p(48, -18)} ${p(28, -20)} ${p(18, -8)} C${p(4, 8)} ${p(16, 34)} ${p(52, 46)} C${p(66, 52)} ${p(84, 56)} ${p(104, 62)}Z`, fade([[0, tint(color, 0.2)], [0.55, color], [1, shade(color, 0.35)]]));
      for (let i = 1; i <= 5; i++) {
        s += line(`M${p(-92 + i * 17, 62)} C${p(-72 + i * 14, 30)} ${p(-42 + i * 9, -34 + i * 9)} ${p(6 + i, -42 + i * 8)} C${p(30, -42 + i * 8)} ${p(42 - i * 3, -30 + i * 6)} ${p(44 - i * 3, -18 + i * 5)}`, i % 2 ? foam : tint(color, 0.35), 1.5 * k, 'opacity="0.55"');
      }
      // The broken crest.
      const rim = [];
      for (let t = 0; t <= 1; t += 0.085) rim.push(along([-44, -16], [6, -68], [58, -12], t));
      s += line(`M${rim.map(([px, py]) => p(px, py)).join(' L')}`, foam, 6 * k);
      rim.forEach(([px, py], i) => {
        const size = 4.5 + r() * 5;
        s += at(x + px * k, y + py * k, -40 + i * 11, path(`M${n(-size * k)} 0 C${n(-size * k)} ${n(-size * 1.5 * k)} ${n(size * 0.7 * k)} ${n(-size * 1.6 * k)} ${n(size * 1.1 * k)} ${n(-size * 0.2 * k)} C${n(size * 0.4 * k)} ${n(-size * 0.8 * k)} ${n(-size * 0.1 * k)} ${n(-size * 0.5 * k)} 0 0Z`, foam));
        for (let j = 0; j < 3; j++) s += circle(x + (px + (r() - 0.3) * 18) * k, y + (py - 6 - r() * 16) * k, (0.7 + r() * 1.7) * k, foam);
      });
      return group(s + line(`M${p(-92, 62)} C${p(-70, 24)} ${p(-42, -34)} ${p(6, -42)}`, deepInk, 1.4 * k), `filter="${lift(2.5, 0.3)}"`);
    };
    let s = circle(62, 486, 24, dark ? '#E8DCC0' : '#D9822B', 'opacity="0.85"');
    s += path(`M-12 520 C40 496 80 528 130 510 S230 490 312 514 V640 H-12Z`, mix(b, dark ? '#000000' : '#FFFFFF', 0.35));
    s += wave(232, 516, 0.8, b) + wave(82, 522, 1.08, a) + wave(190, 556, 0.62, a) + wave(300, 558, 0.55, b);
    s += path('M-12 562 q28 -16 56 0 t56 0 t56 0 t56 0 t56 0 t56 0 V640 H-12Z', deepInk) + line('M-12 562 q28 -16 56 0 t56 0 t56 0 t56 0 t56 0 t56 0', foam, 2.2);
    s += wave(268, 60, 0.45, b) + wave(12, 226, 0.22, b);
    for (let i = 0; i < 60; i++) s += circle(i < 40 ? r() * 300 : 200 + r() * 100, i < 40 ? 458 + r() * 70 : 4 + r() * 66, 0.5 + r() * r() * 2.6, dark ? foam : i % 2 ? a : b, `opacity="${n(0.4 + r() * 0.6)}"`);
    return s;
  },

  storm: ([a, b], { dark }) => {
    const r = random(167);
    const bolt = dark ? a : b;
    const soft = blur(3.5);
    const strike = (from, to, width) => zap(jag(from, to, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.3, 5, r), bolt, width, soft);
    const top = dark ? '#3D3768' : '#7B739C';
    const under = dark ? '#151228' : '#2E2A44';
    const wild = ripple(0.05, 0.07, 13, 4);
    let s = glow(256, 44, 110, bolt, 0.4) + glow(258, 66, 80, under, 0.75);
    s += strike([262, 46], [222, 112], 2.8) + strike([250, 66], [206, 70], 1.2) + strike([276, 46], [306, 118], 1.6);
    s += group(cloud(230, 14, 24, top, under) + cloud(288, 24, 28, top, under) + cloud(256, 38, 22, top, under), `filter="${wild}"`);
    s += rect(-10, 452, 320, 180, fade([[0, under, 0], [0.22, under, 0.62], [1, under, 0.96]]));
    const bank = [[14, 476, 20], [70, 466, 16], [120, 480, 22], [178, 468, 17], [232, 478, 24], [292, 466, 20]];
    s += group(bank.map(([x, y, k]) => cloud(x, y, k, top, under)).join(''), `filter="${wild}"`);
    s += group(bank.map(([x, y, k]) => line(`M${n(x - k * 1.1)} ${n(y - k * 0.6)} q${n(k * 0.7)} ${n(-k * 0.9)} ${n(k * 1.7)} ${n(-k * 0.45)}`, '#FFF1B8', 1.6)).join(''), `filter="${wild}" opacity="0.6"`);
    s += glow(36, 540, 52, bolt, 0.6) + glow(232, 540, 66, bolt, 0.65) + strike([48, 476], [26, 566], 2.8) + strike([38, 512], [72, 548], 1.3) + strike([252, 474], [212, 566], 3.2) + strike([232, 516], [182, 540], 1.5) + strike([264, 478], [292, 544], 1.4);
    let rain = '';
    let drizzle = '';
    for (let i = 0; i < 90; i++) rain += `M${n(r() * 320)} ${n(458 + r() * 100)} l-5 ${n(10 + r() * 7)}`;
    for (let i = 0; i < 60; i++) drizzle += `M${n(i % 2 ? 200 + r() * 110 : r() * 320)} ${n(i % 2 ? 40 + r() * 62 : 140 + r() * 270)} l-4 ${n(8 + r() * 6)}`;
    s += line(rain, '#C9C2F0', 1, 'opacity="0.45"') + line(drizzle, dark ? '#B9B2E8' : a, 0.8, 'opacity="0.25"');
    s += path('M-12 560 L30 548 L66 562 L110 552 L150 564 L198 552 L240 566 L282 550 L312 558 V640 H-12Z', fade([[0, under], [1, shade(under, 0.4)]]));
    for (const [x, y] of [[26, 564], [212, 565], [292, 546]]) s += glow(x, y, 24, '#FFF3B0', 0.9) + repeat(7, (i) => line(`M${x} ${y} l${n(-18 + i * 6 + r() * 4)} ${n(-8 - r() * 14)}`, i % 2 ? '#FFFFFF' : bolt, 1.1));
    return s + motes(r, 30, 0, 462, 300, 96, [bolt, '#FFFFFF'], 1.3);
  },

  fire: ([red, orange, gold]) => {
    const r = random(29);
    const sway = (k) => (r() - 0.5) * 2 * k;
    /** Heat rises from white-gold at the base to see-through red at the tips. */
    const heat = (base, top) => [
      span(0, base, 0, top, [[0, orange], [0.45, red], [1, red, 0.1]]),
      span(0, base, 0, base - (base - top) * 0.75, [[0, gold], [0.45, orange], [1, red, 0.4]]),
      span(0, base, 0, base - (base - top) * 0.55, [[0, '#FFF3B0'], [0.5, gold], [1, orange, 0.3]]),
      span(0, base, 0, base - (base - top) * 0.35, [[0, '#FFFFFF'], [0.55, '#FFF3B0'], [1, gold, 0]]),
    ];
    const sparks = (count, x, y, w, h) =>
      Array.from({ length: count }, (_, i) => circle(x + r() * w, y + r() * h, 0.7 + r() * 1.4, i % 3 ? orange : gold, `opacity="${n(0.45 + r() * 0.5)}"`)).join('');

    // The fire along the bottom: taller and shorter clumps, never a picket fence.
    const base = 572;
    const [back, mid, front, core] = heat(base, base - 140);
    const floor = span(0, base, 0, 620, [[0, gold], [0.45, orange], [1, red]]);
    const clump = (x) => 1 + 0.3 * Math.sin(x / 27) + 0.15 * Math.sin(x / 11);
    const wild = ripple(0.045, 0.03, 13, 8);
    let s = glow(150, 586, 230, orange, 0.65) + sparks(56, 0, 404, 300, 116);
    let flames = '';
    for (let x = -10; x < 320; x += 17 + r() * 14) flames += tongue(x, base, 30 + r() * 28, (54 + r() * 56) * clump(x), sway(28), back);
    for (let x = 2; x < 312; x += 20 + r() * 16) flames += tongue(x, base, 24 + r() * 22, (36 + r() * 44) * clump(x + 9), sway(20), mid);
    for (let x = -4; x < 312; x += 22 + r() * 16) flames += tongue(x, base, 18 + r() * 18, (24 + r() * 34) * clump(x + 4), sway(13), front);
    for (let x = 8; x < 300; x += 26 + r() * 18) flames += tongue(x, base, 14 + r() * 12, 18 + r() * 26, sway(8), core);
    s += `<rect x="-10" y="${base - 2}" width="320" height="60" fill="${floor}"/><g filter="${wild}">${flames}</g>`;
    // Licks that have broken free.
    [[34, 462, 9, 20, 6], [118, 446, 7, 16, -5], [204, 470, 8, 19, 7], [276, 440, 6, 14, -4]].forEach(([x, y, w, h, t]) => (s += tongue(x, y, w, h, t, orange, `opacity="0.8" filter="${wild}"`)));

    // A wisp beside the title.
    const [b2, m2, f2, c2] = heat(106, 8);
    s += glow(262, 84, 72, orange, 0.5) + sparks(16, 210, 10, 86, 76);
    let wisp = tongue(249, 104, 22, 52, -14, b2) + tongue(277, 104, 22, 62, 13, b2) + tongue(262, 106, 40, 96, -9, b2);
    wisp += tongue(263, 106, 28, 68, 10, m2) + tongue(261, 106, 19, 46, -7, f2) + tongue(262, 106, 11, 26, 3, c2);
    s += `<g filter="${wild}">${wisp}</g>`;
    return s + tongue(228, 62, 7, 17, -4, orange, 'opacity="0.75"') + tongue(288, 30, 5, 13, 3, orange, 'opacity="0.65"');
  },

  butterflies: ([a, b, c], { dark }) => {
    const r = random(173);
    const ink = dark ? '#0B1020' : '#14203A';
    const fly = (x, y, k, color, turn) => {
      const wing = fade([[0, shade(color, 0.3)], [0.55, color], [1, tint(color, 0.55)]], [1, 0.7, 0, 0.2]);
      const fore = 'M-0.5 -2 C-4 -12 -14 -19 -21 -16 C-25 -12 -20 -4 -13 -1 C-9 1 -4 1 -0.5 0Z';
      const hind = 'M-0.5 1 C-9 0 -18 4 -17 10 C-16 17 -9 17 -5 12 C-2 9 -1 5 -0.5 3Z';
      const side = path(fore, wing, `stroke="${ink}" stroke-width="1.2"`) + path(hind, wing, `stroke="${ink}" stroke-width="1.2"`) +
        line('M-1 -2 L-18 -14 M-1 -2 L-19 -8 M-1 -1 L-13 -2 M-1 2 L-14 8 M-1 3 L-9 13', ink, 0.45, 'opacity="0.55"') +
        [[-19.5, -13, 1.3], [-20.5, -9, 1], [-14, 10, 1.2], [-10, 13.5, 0.9]].map(([px, py, pr]) => circle(px, py, pr, '#FFFFFF', 'opacity="0.95"')).join('');
      const body = ellipse(0, 1, 1.7, 8.5, ink) + circle(0, -8.5, 2.2, ink) + line('M0 -10 Q-4 -15 -7 -16 M0 -10 Q4 -15 7 -16', ink, 0.8) + circle(-7, -16, 1, ink) + circle(7, -16, 1, ink);
      return glow(x, y, k * 1.9, color, 0.35) + at(x, y, turn, group(side + group(side, 'transform="scale(-1 1)"') + body, `transform="scale(${n(k / 17)})"`), `filter="${lift(k / 5, 0.28)}"`);
    };
    const trail = (d) => line(d, a, 1.1, 'stroke-dasharray="1 6" opacity="0.6"');
    let s = trail('M60 520 q30 26 56 6 M208 512 q20 30 48 20 M150 470 q26 -10 44 30 M246 48 q-26 34 -48 40');
    s += line('M20 620 Q28 566 12 538 M52 620 Q50 570 66 546 M118 620 Q124 574 112 556 M188 620 Q180 572 196 550 M288 620 Q280 566 296 532 M236 620 Q240 580 230 562', dark ? '#3E7A68' : '#3F8A6E', 2.4);
    s += blade(30, 560, 24, -140, '#6FBE9E', '#2F7D62') + blade(190, 564, 24, -40, '#6FBE9E', '#2F7D62') + blade(284, 558, 26, -150, '#6FBE9E', '#2F7D62') + blade(114, 566, 20, -30, '#6FBE9E', '#2F7D62');
    s += sakura(12, 534, 14, tint(c, 0.25), 20) + sakura(66, 544, 11, tint(a, 0.35), 0) + sakura(112, 554, 9, tint(c, 0.25), 40) + sakura(196, 548, 12, tint(a, 0.35), 15) + sakura(296, 530, 14, tint(c, 0.25), -10) + sakura(232, 560, 10, tint(a, 0.35), 30);
    s += fly(248, 46, 19, a, 18) + fly(206, 28, 8, b, -22) + fly(283, 94, 11, c, -10) + fly(14, 214, 10, b, 26) + fly(287, 368, 11, a, -24);
    s += fly(46, 500, 21, b, -18) + fly(118, 528, 12, c, 16) + fly(184, 486, 17, a, -10) + fly(262, 514, 23, c, 22) + fly(96, 472, 8, a, -30);
    return s + motes(r, 50, 0, 456, 300, 100, [dark ? '#FFE9A8' : c, b], 1.6) + motes(r, 18, 180, 4, 120, 100, [dark ? '#FFE9A8' : c], 1.5);
  },

  peaks: ([sun, haze, mid, near], { dark }) => {
    const r = random(179);
    const ridge = (points, rough) => points.slice(1).flatMap((p, i) => jag(points[i], p, rough, 4, r));
    const range = (line2, fill, extra = '') => path(`M${pts(line2)} L320 640 L-20 640Z`, fill, extra);
    let s = glow(212, 500, 120, sun, 0.65) + circle(212, 506, 40, fade([[0, tint(sun, 0.5)], [1, sun]]));
    const far = ridge([[-12, 524], [40, 484], [96, 520], [150, 470], [214, 522], [268, 488], [312, 516]], 16);
    s += range(far, fade([[0, mix(mid, haze, 0.5)], [1, mix(mid, haze, 0.8)]]));
    // Snow on the high shoulders.
    for (const [x, y] of [[40, 484], [150, 470], [268, 488]]) s += path(`M${x} ${y} L${x + 15} ${y + 13} L${x + 8} ${y + 11} L${x + 4} ${y + 18} L${x - 3} ${y + 10} L${x - 9} ${y + 16} L${x - 14} ${y + 12}Z`, dark ? '#B9B4C4' : '#FFF7F0');
    const fog = (y, opacity) => group(ellipse(70, y, 110, 9, haze, `opacity="${opacity}"`) + ellipse(230, y + 6, 120, 8, haze, `opacity="${opacity}"`), `filter="${blur(6)}"`);
    s += fog(524, 0.85) + range(ridge([[-12, 540], [62, 508], [112, 544], [176, 514], [240, 550], [284, 522], [312, 540]], 14), fade([[0, mid], [1, mix(mid, haze, 0.4)]])) + fog(546, 0.6);
    const front = ridge([[-12, 560], [54, 540], [120, 564], [190, 544], [250, 566], [312, 542]], 10);
    s += range(front, fade([[0, near], [1, shade(near, 0.35)]]));
    const pine = (x, y, h) => path(`M${x} ${y - h} ${[0.28, 0.52, 0.76, 1].map((t) => `L${n(x + h * 0.3 * t)} ${n(y - h + h * t)} L${n(x + h * 0.12 * t)} ${n(y - h + h * t * 0.92)}`).join(' ')} L${n(x - h * 0.12)} ${n(y - h * 0.08)} ${[1, 0.76, 0.52, 0.28].map((t) => `L${n(x - h * 0.3 * t)} ${n(y - h + h * t)} L${n(x - h * 0.12 * t * 0.7)} ${n(y - h + h * t * 0.8)}`).join(' ')}Z`, shade(near, 0.2));
    for (const [x, y, h] of [[14, 562, 40], [32, 560, 28], [52, 556, 20], [262, 570, 46], [284, 562, 32], [300, 556, 22], [132, 572, 24]]) s += pine(x, y, h);
    // Smoke from the charcoal kiln.
    const vapor = halo(dark ? '#C9C5D4' : '#FFFFFF', 0.95);
    let smoke = '';
    for (let i = 0; i < 26; i++) {
      const t = i / 25;
      smoke += circle(94 + Math.sin(t * 6) * 9 * t + t * 22 + (r() - 0.5) * 8 * t, 558 - t * 92, 4 + t * 13 + r() * 3, vapor, `opacity="${n(0.9 - t * 0.55)}"`);
    }
    s += group(smoke, `filter="${ripple(0.08, 0.08, 9, 3)}"`);
    s += path('M80 566 q14 -16 28 0z', shade(near, 0.3)) + glow(94, 563, 12, '#FF9A4A', 0.95);
    s += glow(264, 52, 56, sun, 0.55) + circle(264, 52, 23, fade([[0, tint(sun, 0.55)], [1, sun]]));
    s += group(path('M176 76 C204 62 226 74 246 70 C262 64 282 70 312 62 V74 C284 80 266 76 250 82 C228 88 200 82 176 76Z M206 92 C226 86 250 94 286 88 C270 98 232 100 206 92Z', haze, 'opacity="0.85"'), `filter="${blur(1.6)}"`);
    const bird = (x, y, k) => line(`M${x} ${y} q${4 * k} ${-4 * k} ${8 * k} 0 q${4 * k} ${-4 * k} ${8 * k} 0`, near, 1.3);
    return s + bird(196, 34, 1) + bird(214, 46, 0.7) + bird(180, 48, 0.55) + motes(r, 30, 180, 440, 90, 80, [sun], 1.2);
  },

  // ----- Starlight Charm -----

  crescents: ([gold, red, blue], { dark }) => {
    const r = random(181);
    let s = glow(256, 54, 100, gold, 0.45) + glow(70, 540, 120, blue, 0.35) + glow(240, 505, 120, red, 0.3);
    s += motes(r, 70, 0, 0, 300, 130, [dark ? '#FFFFFF' : gold, red], 1.1) + motes(r, 30, -4, 150, 42, 260, [gold], 1.1) + motes(r, 30, 262, 150, 42, 260, [gold], 1.1);
    const metal = fade([[0, '#FFF8D0'], [0.45, gold], [1, shade(gold, 0.3)]], [0, 0, 1, 1]);
    s += at(264, 54, -28, path(crescentPath(33), metal) + line('M-27 -17 C-37 4 -24 28 -3 31', '#FFFFFF', 1.6, 'opacity="0.75"') + circle(-25, 4, 3.4, shade(gold, 0.18), 'opacity="0.45"') + circle(-19, 18, 2.4, shade(gold, 0.18), 'opacity="0.45"') + circle(-20, -13, 2, shade(gold, 0.18), 'opacity="0.45"'), `filter="${lift(3, 0.3)}"`);
    s += group(satin(504, 24, 34, 20, 15, red) + satin(532, 22, 38, 130, 17, blue), `filter="${lift(4, 0.35)}"`) + satin(522, 24, 34, 24, 3.5, gold);
    // Stardust, thickest where it has just passed.
    for (let i = 0; i < 150; i++) {
      const t = r();
      const [x, y] = along([306, 450], [190, 590], [-8, 470], t);
      s += circle(x + (r() - 0.5) * 30 * (0.3 + t), y + (r() - 0.5) * 30 * (0.3 + t), 0.4 + r() * 1.6 * (1 - t), i % 4 ? gold : dark ? '#FFFFFF' : red, `opacity="${n(0.95 - t * 0.5)}"`);
    }
    [[208, 28, 9], [232, 90, 5], [296, 108, 6], [14, 200, 7], [286, 330, 6], [30, 478, 10], [134, 472, 6], [222, 556, 10], [96, 556, 7], [276, 474, 7], [176, 52, 4]].forEach(([x, y, k], i) => (s += glint(x, y, k, i % 3 ? gold : red, '#FFFFFF')));
    return s + at(62, 476, -20, path(crescentPath(10), metal), `filter="${lift(2, 0.3)}"`) + at(252, 470, 18, path(crescentPath(12), metal), `filter="${lift(2, 0.3)}"`);
  },

  droplets: ([deep, light, white], { dark }) => {
    const r = random(191);
    let s = glow(250, 50, 90, light, 0.4) + rect(0, 470, 300, 150, fade([[0, light, 0], [0.45, light, 0.4], [1, deep, 0.6]]));
    const mist = (d, w, opacity) => line(d, light, w, `opacity="${opacity}" filter="${blur(5)}"`) + line(d, white, 1, 'opacity="0.55"');
    s += mist('M-10 486 C40 466 80 506 130 486 S230 466 310 490', 11, 0.45) + mist('M-10 510 C50 496 96 524 160 506 S262 494 310 512', 7, 0.35) + mist('M170 94 C204 74 232 102 262 86 S292 74 312 86', 9, 0.45);
    /** Rings spreading where a drop has landed, with the water jumping back. */
    const splash = (x, y, k) => {
      let out = '';
      [[46, 1], [33, 1.8], [19, 2.6]].forEach(([size, w]) => {
        out += ellipse(x, y + 1.5, size * k, size * k * 0.27, 'none', `stroke="${deep}" stroke-width="${w}" opacity="0.7"`) + ellipse(x, y, size * k, size * k * 0.27, 'none', `stroke="${white}" stroke-width="${n(w * 0.65)}" opacity="0.9"`);
      });
      out += path(`M${n(x - 10 * k)} ${y} C${n(x - 6 * k)} ${n(y - 4 * k)} ${n(x - 3 * k)} ${n(y - 6 * k)} ${n(x - 2 * k)} ${n(y - 22 * k)} C${n(x)} ${n(y - 27 * k)} ${n(x + 3 * k)} ${n(y - 25 * k)} ${n(x + 3 * k)} ${n(y - 20 * k)} C${n(x + 3 * k)} ${n(y - 6 * k)} ${n(x + 7 * k)} ${n(y - 4 * k)} ${n(x + 11 * k)} ${y}Z`, fade([[0, white], [1, light]]));
      out += [[-13, -10, 2.2], [14, -13, 2.6], [-8, -24, 1.6], [8, -30, 2]].map(([dx, dy, pr]) => circle(x + dx * k, y + dy * k, pr * k, ball(light, '#FFFFFF', deep))).join('');
      return out + droplet(x + 0.5 * k, y - 38 * k, 6 * k, light);
    };
    s += splash(250, 546, 1.15) + splash(66, 540, 0.95) + splash(160, 556, 0.7);
    [[116, 500, 9], [200, 508, 12], [292, 494, 7], [22, 492, 8], [266, 56, 18], [236, 40, 9], [291, 32, 6], [208, 74, 5], [16, 220, 7], [286, 346, 8]].forEach(([x, y, k]) => (s += droplet(x, y, k, k > 7 ? light : mix(light, deep, 0.4))));
    [[92, 472, 11], [140, 482, 6], [228, 474, 8], [180, 464, 4], [210, 26, 7], [282, 170, 6], [18, 396, 5]].forEach(([x, y, k]) => (s += bubble(x, y, k, dark ? white : deep)));
    return s + glint(206, 62, 7, light) + glint(124, 548, 6, light) + glint(294, 70, 4, light) + motes(r, 46, 0, 456, 300, 100, [white, light], 1.3);
  },

  shrine: ([red, plum, paper], { dark }) => {
    const r = random(193);
    let s = glow(214, 510, 120, red, dark ? 0.55 : 0.3) + glow(40, 540, 80, plum, 0.45);
    // Stone steps up to a gate.
    for (let i = 0; i < 4; i++) s += rect(160 - i * 14, 540 + i * 10, 110 + i * 28, 10, fade([[0, dark ? '#8A7A82' : '#E2D8D6'], [1, dark ? '#453A42' : '#A2959A']]), 'rx="1.5"');
    const lacquer = fade([[0, tint(red, 0.3)], [0.35, red], [1, shade(red, 0.4)]], [0, 0, 1, 0]);
    const beam = fade([[0, tint(red, 0.3)], [0.4, red], [1, shade(red, 0.35)]]);
    const stone = fade([[0, '#6A5A60'], [1, '#241A20']]);
    s += group(
      path('M178 486 L188 486 L190 542 L174 542Z', lacquer) + path('M242 486 L252 486 L256 542 L240 542Z', lacquer) +
      rect(160, 497, 110, 7.5, beam) + rect(210, 487, 10, 11, lacquer) +
      path('M146 476 C180 488 250 488 284 476 L282 486 C250 496 180 496 148 486Z', beam) + path('M142 468 C180 482 250 482 288 468 L284 477 C250 489 180 489 146 477Z', fade([[0, '#4A2A30'], [1, '#160B0E']])) +
      rect(171, 537, 22, 8, stone, 'rx="2"') + rect(237, 537, 22, 8, stone, 'rx="2"'), `filter="${lift(3, 0.35)}"`);
    /** A twisted straw rope hung with folded paper. */
    const rope = (from, sag, to, sizes) => {
      const curve = `M${from} Q${sag} ${to}`;
      let out = line(curve, '#8A6524', 4.6) + line(curve, '#E5C069', 3) + line(curve, '#8A6524', 3, 'stroke-dasharray="1 3.4"');
      sizes.forEach(([t, k]) => {
        const [x, y] = along(from, sag, to, t);
        out += at(x, y + 1, 0, path(`M-3 0 H3 L3 ${k} H9 L9 ${k * 2} H1 L1 ${k} H-3Z M1 ${k * 2} H9 L9 ${k * 3} H4 L4 ${k * 2}Z`, paper, `stroke="${shade(red, 0.1)}" stroke-width="0.7" stroke-linejoin="round"`), `filter="${lift(1.6, 0.35)}"`);
      });
      return out;
    };
    s += rope([188, 505], [215, 515], [242, 505], [[0.18, 5.5], [0.5, 6], [0.82, 5.5]]) + rope([180, -6], [240, 46], [314, 8], [[0.22, 8], [0.45, 9], [0.68, 9], [0.88, 8]]);
    const lantern = (x, y, k) =>
      glow(x, y, 26 * k, '#FFC46A', 0.95) + at(x, y, 0, group(
        line('M0 -18 V-13', '#2A0F12', 1.6) + rect(-7, -14, 14, 4, '#2A0F12', 'rx="1"') + ellipse(0, 0, 10, 12, define('radialGradient', '', stops([[0, '#FFF6C8'], [0.55, '#FFA94D'], [1, red]]))) +
        line('M-9 -5 H9 M-10 0 H10 M-9 5 H9 M0 -12 V12', shade(red, 0.2), 0.6, 'opacity="0.55"') + rect(-7, 10, 14, 4, '#2A0F12', 'rx="1"') + line('M0 14 v7 M-3 14 v5 M3 14 v5', '#E5B94E', 1), `transform="scale(${k})"`), `filter="${lift(2, 0.3)}"`);
    s += lantern(128, 500, 1) + lantern(286, 512, 0.8) + lantern(18, 484, 0.8);
    const spirit = (x, base, w, h, seed) => blaze(x, base, w, h, plum, red, '#FFC46A', seed);
    s += spirit(46, 560, 30, 68, 5) + spirit(20, 562, 18, 36, 8) + spirit(78, 564, 20, 44, 14) + spirit(108, 564, 14, 28, 19);
    s += spirit(214, 100, 12, 30, 2) + spirit(12, 240, 10, 26, 23) + spirit(289, 356, 11, 30, 27);
    for (let i = 0; i < 12; i++) s += at(r() * 300, 462 + r() * 92, r() * 360, path('M0 0 Q4 -4 8 0 Q4 4 0 0Z', i % 2 ? red : plum));
    return s + motes(r, 46, 0, 440, 130, 116, ['#FFC46A', red], 1.5) + motes(r, 16, 190, 30, 108, 70, ['#FFC46A', red], 1.4);
  },

  roses: ([roseColor, leafy, deep], { dark }) => {
    const r = random(197);
    const light = tint(leafy, 0.3);
    const under = shade(leafy, 0.25);
    const stem = (d, w = 3) => line(d, under, w) + line(d, light, w * 0.3, 'opacity="0.7"');
    let back = '';
    for (let i = 0; i < 18; i++) back += blade(i < 8 ? 196 + r() * 110 : r() * 300, i < 8 ? r() * 100 : 480 + r() * 80, 22 + r() * 18, r() * 360, light, under, true);
    let s = group(back, `filter="${blur(2.4)}" opacity="0.42"`);
    s += stem('M312 6 C284 26 276 52 258 52 M286 30 C296 54 282 76 286 90 M270 40 C250 20 232 26 214 34') + stem('M-10 562 C20 550 26 520 46 512 C70 500 80 526 90 540 M46 512 C60 478 90 484 104 476', 3.4) + stem('M312 560 C288 556 274 540 252 524 C236 512 228 532 214 550', 3.4);
    s += line('M20 540 l-6 -6 M36 516 l-2 -8 M70 508 l6 -6 M278 544 l6 -6 M262 532 l-2 -8 M290 62 l8 -2', under, 2);
    let leaves = '';
    [[258, 56, 30, 140], [260, 50, 28, 25], [286, 90, 20, 200], [236, 30, 20, 215], [44, 516, 34, 165], [52, 512, 32, -20], [88, 540, 22, 40], [104, 478, 20, -30], [252, 528, 36, 170], [258, 522, 34, -12], [216, 548, 24, 130], [16, 552, 26, -70]].forEach(([x, y, len, turn]) => (leaves += blade(x, y, len, turn, light, under, true)));
    s += group(leaves, `filter="${lift(3, 0.3)}"`);
    s += rose(258, 52, 22, roseColor) + rose(287, 92, 12, deep) + rose(214, 36, 10, roseColor) + rose(46, 514, 25, roseColor) + rose(90, 542, 15, deep) + rose(106, 478, 10, roseColor) + rose(250, 524, 28, roseColor) + rose(213, 551, 14, deep) + rose(14, 214, 9, roseColor) + rose(288, 348, 10, deep);
    const soft = blur(2.5);
    const spark = dark ? '#C9FFB8' : '#2F9E5B';
    const arc = (from, to) => zap(jag(from, to, Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.55, 3, r), spark, 1.3, soft);
    s += arc([122, 506], [168, 540]) + arc([148, 522], [196, 500]) + arc([182, 20], [212, 8]) + arc([286, 118], [262, 98]) + arc([12, 484], [30, 468]);
    for (let i = 0; i < 14; i++) s += at(r() * 300, 464 + r() * 94, r() * 360, path('M0 0 C2 -6 10 -5 11 0 C9 5 3 5 0 0Z', fade([[0, tint(roseColor, 0.5)], [1, roseColor]], [1, 0, 0, 0])));
    [[228, 82, 6], [190, 56, 4], [140, 482, 7], [176, 522, 5], [290, 488, 6], [68, 470, 4]].forEach(([x, y, k]) => (s += glint(x, y, k, spark)));
    return s + motes(r, 34, 0, 456, 300, 100, [spark, roseColor], 1.3);
  },

  heartChain: ([gold, pink, white], { dark }) => {
    const r = random(199);
    let s = glow(256, 44, 90, gold, 0.4) + glow(150, 520, 150, pink, 0.3);
    const metal = fade([[0, '#FFF6C2'], [0.45, gold], [1, shade(gold, 0.4)]], [0, 0, 1, 1]);
    const gem = (x, y, k, color, turn) => {
      const facet = (d, fill, opacity) => path(d, fill, `opacity="${opacity}"`);
      const p = (px, py) => `${n(px * k)} ${n(py * k)}`;
      return at(x, y, turn,
        path(heartPath(k * 1.22), metal, `stroke="${shade(gold, 0.35)}" stroke-width="0.7"`) + path(heartPath(k * 0.94), fade([[0, tint(color, 0.45)], [0.55, color], [1, shade(color, 0.35)]], [0, 0, 1, 1])) +
        facet(`M${p(-0.45, -0.18)} L${p(0, 0.02)} L${p(-0.55, 0.2)}Z`, '#FFFFFF', 0.28) + facet(`M${p(0, 0.02)} L${p(0.55, 0.2)} L${p(0, 0.72)}Z`, shade(color, 0.45), 0.5) + facet(`M${p(0, 0.02)} L${p(0.45, -0.18)} L${p(0.55, 0.2)}Z`, '#FFFFFF', 0.16) + facet(`M${p(-0.55, 0.2)} L${p(0, 0.02)} L${p(0, 0.72)}Z`, color, 0.6) +
        line(`M${p(-0.55, 0.2)} L${p(0, 0.02)} L${p(0.55, 0.2)} M${p(-0.45, -0.18)} L${p(0, 0.02)} L${p(0.45, -0.18)} M${p(0, 0.02)} L${p(0, 0.72)}`, tint(color, 0.6), 0.5, 'opacity="0.7"') +
        ellipse(-k * 0.42, -k * 0.36, k * 0.2, k * 0.11, '#FFFFFF', `opacity="0.9" transform="rotate(-35 ${n(-k * 0.42)} ${n(-k * 0.36)})"`), `filter="${lift(2.5, 0.35)}"`);
    };
    /** A chain of oval links along a curve, hung with gems. */
    const chain = (a, b, c, links, hung) => {
      let out = '';
      for (let i = 0; i <= links; i++) {
        const [x, y] = along(a, b, c, i / links);
        const [nx, ny] = along(a, b, c, Math.min(1, (i + 0.5) / links));
        const turn = (Math.atan2(ny - y, nx - x) * 180) / Math.PI;
        out += at(x, y, turn, i % 2 ? line('M-4 0 H4', shade(gold, 0.35), 3) + line('M-3.5 -0.6 H3.5', '#FFF0B0', 1) : ellipse(0, 0, 6, 3.8, 'none', `stroke="${metal}" stroke-width="2.2"`));
      }
      hung.forEach(([t, k, color]) => {
        const [x, y] = along(a, b, c, t);
        out += line(`M${n(x)} ${n(y)} v${n(k * 0.7)}`, gold, 1.6) + gem(x, y + k * 1.6, k, color, (r() - 0.5) * 22);
      });
      return out;
    };
    s += chain([172, -8], [240, 112], [312, 22], 26, [[0.3, 8, pink], [0.55, 12, gold], [0.8, 8, pink]]);
    s += chain([-12, 462], [146, 556], [312, 456], 46, [[0.07, 8, gold], [0.2, 12, pink], [0.34, 9, gold], [0.5, 19, pink], [0.66, 9, gold], [0.8, 12, pink], [0.93, 8, gold]]);
    s += gem(30, 552, 11, pink, -20) + gem(272, 548, 13, gold, 18) + gem(86, 468, 6, pink, 12) + gem(214, 470, 7, gold, -14) + gem(14, 214, 7, pink, -18) + gem(287, 342, 8, gold, 16);
    [[206, 74, 7], [292, 100, 6], [16, 188, 6], [134, 552, 8], [190, 544, 6], [62, 500, 6], [244, 502, 7], [120, 480, 5], [286, 24, 5]].forEach(([x, y, k], i) => (s += glint(x, y, k, i % 2 ? pink : gold, white)));
    return s + motes(r, 60, 0, 456, 300, 104, [gold, pink, dark ? white : gold], 1.5) + motes(r, 24, 176, 0, 124, 108, [gold, pink], 1.4);
  },

  gala: ([red, deep, stem, silver], { dark }) => {
    const r = random(211);
    let s = path('M232 -10 L150 620 L320 620 L268 -10Z', fade([[0, dark ? '#FFF2D6' : '#FFFFFF', dark ? 0.16 : 0.8], [1, '#FFFFFF', 0]]), `filter="${blur(5)}"`);
    // A velvet drape, gathered to the corner.
    const velvet = fade([[0, shade(deep, 0.35)], [0.3, red], [0.55, shade(deep, 0.15)], [0.78, tint(red, 0.18)], [1, shade(deep, 0.35)]], [0, 0, 1, 0]);
    let drape = path('M178 -10 C214 18 252 26 268 62 C276 82 292 92 312 96 V-10Z', shade(deep, 0.25));
    [['M190 -10 C214 14 250 30 268 62 C262 34 236 6 224 -10Z'], ['M224 -10 C244 14 264 32 272 66 C280 40 268 8 258 -10Z'], ['M258 -10 C268 14 280 46 290 82 C296 52 296 14 290 -10Z'], ['M290 -10 C296 26 300 62 312 92 V-10Z']].forEach(([d]) => (drape += path(d, velvet)));
    s += group(drape, `filter="${lift(5, 0.4)}"`);
    const gilt = '#D9B45A';
    s += line('M244 24 C256 48 272 62 300 66', gilt, 3) + line('M244 24 C256 48 272 62 300 66', '#FFF0B8', 1, 'stroke-dasharray="2 2"') + circle(270, 58, 5, ball(gilt)) + path('M266 61 L261 82 L279 82 L274 61Z', fade([[0, gilt], [1, shade(gilt, 0.35)]])) + line('M264 68 v13 M268 66 v16 M272 66 v16 M276 68 v13', shade(gilt, 0.4), 0.6);
    s += ellipse(214, 556, 120, 22, '#000000', `opacity="${dark ? 0.5 : 0.14}" filter="${blur(8)}"`);
    s += group(satin(522, 16, 40, 90, 9, silver), `filter="${lift(3, 0.3)}"`);
    s += line('M240 512 C236 536 222 550 196 572', shade(stem, 0.2), 5) + line('M238 514 C234 534 222 548 198 569', tint(stem, 0.35), 1.2) + line('M233 532 l-8 -3 M222 547 l2 8 M210 559 l-8 -3', shade(stem, 0.2), 2);
    s += blade(228, 540, 34, 196, tint(stem, 0.35), shade(stem, 0.15), true) + blade(232, 532, 32, -8, tint(stem, 0.3), shade(stem, 0.2), true);
    s += rose(244, 500, 31, red);
    const petal = (x, y, k, turn) => at(x, y, turn, path(`M0 0 C${n(k * 0.2)} ${n(-k * 0.75)} ${n(k)} ${n(-k * 0.7)} ${n(k * 1.1)} 0 C${n(k)} ${n(k * 0.6)} ${n(k * 0.3)} ${n(k * 0.5)} 0 0Z`, fade([[0, tint(red, 0.3)], [0.6, red], [1, shade(red, 0.4)]])), `filter="${lift(2, 0.3)}"`);
    [[34, 506, 17, 30], [66, 540, 13, 140], [112, 512, 11, 250], [152, 548, 15, 80], [288, 540, 14, 200], [96, 472, 9, 320], [180, 486, 8, 20], [262, 72, 9, 110], [14, 208, 10, 40], [286, 336, 9, 300], [204, 34, 8, 200]].forEach(([x, y, k, turn]) => (s += petal(x, y, k, turn)));
    [[212, 66, 8], [188, 14, 5], [92, 500, 7], [178, 514, 6], [28, 550, 6], [288, 478, 7], [130, 466, 4], [16, 376, 4]].forEach(([x, y, k]) => (s += glint(x, y, k, silver)));
    return s + motes(r, 50, 168, 100, 90, 60, [silver], 0.9) + motes(r, 40, 0, 456, 300, 100, [silver, red], 1.3);
  },
};

export function draw(name, colors, env) {
  defs = '';
  const body = MOTIFS[name](colors, env);
  return `<defs>${defs}</defs>${body}`;
}
