// Renders each pack theme's background drawing to transparent PNGs (assets/themes/), plus a small copy
// for the Looks cards (assets/themes/thumbs/), and writes the require() map the app loads them from
// (src/theme/packArt.ts).
// Usage: node scripts/make-theme-art.mjs   (needs Google Chrome; set CHROME to use another path)
//
// The drawings live in docs/themes/: art.mjs (detailed), art-flat.mjs (flat) and art-final.mjs
// (changed after review). picks.json says which of the first two each theme uses. They are drawn
// on a 300 × 620 phone; the app scales that to cover the screen.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { REVISED } from '../docs/themes/art-final.mjs';
import { drawFlat } from '../docs/themes/art-flat.mjs';
import { draw } from '../docs/themes/art.mjs';
import { PACKS } from '../docs/themes/packs.mjs';
import { loadTs } from './load-ts.mjs';

const WIDTH = 300;
const HEIGHT = 620;
const SCALE = 4;
// The Looks cards show a drawing 156 points wide: 480 pixels covers that at 3x, at a sixth of the
// full drawing's pixels, which a screen of 42 cards would otherwise decode before it can open.
const THUMB_SCALE = 1.6;
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const OUT = new URL('../assets/themes/', import.meta.url);
const THUMBS = new URL('thumbs/', OUT);

const { themeById } = await loadTs(new URL('../src/theme/themes.ts', import.meta.url));
const picks = JSON.parse(readFileSync(new URL('../docs/themes/picks.json', import.meta.url), 'utf8'));

function drawing(pack, theme, scheme) {
  const key = `${pack.id}-${theme.id}`;
  const colors = (scheme === 'dark' && theme.dm) || theme.m;
  const env = { dark: scheme === 'dark', bg: themeById(theme.id)[scheme].background };
  if (REVISED[key]) return REVISED[key](colors, env);
  if (!picks[key]) throw new Error(`${key} has no pick in docs/themes/picks.json`);
  return (picks[key].choice === 'flat' ? drawFlat : draw)(theme.motif, colors, env);
}

/** A headless Chrome, driven over its debugging protocol. */
async function browser() {
  const profile = mkdtempSync(join(tmpdir(), 'theme-art-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank']);
  const port = await new Promise((resolve, reject) => {
    let log = '';
    chrome.on('error', reject);
    chrome.stderr.on('data', (chunk) => {
      log += chunk;
      const found = log.match(/DevTools listening on ws:\/\/[^:]+:(\d+)/);
      if (found) resolve(found[1]);
    });
  });
  let page;
  for (let i = 0; i < 50 && !page; i++) {
    page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
    if (!page) await new Promise((r) => setTimeout(r, 100));
  }
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  const waiting = new Map();
  let id = 0;
  socket.onmessage = ({ data }) => {
    const reply = JSON.parse(data);
    const call = waiting.get(reply.id);
    if (!call) return;
    waiting.delete(reply.id);
    if (reply.error) call.reject(new Error(reply.error.message));
    else call.resolve(reply.result);
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      waiting.set(++id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  return {
    send,
    async close() {
      socket.close();
      const gone = new Promise((r) => chrome.once('exit', r));
      chrome.kill();
      await gone;
      rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}

mkdirSync(THUMBS, { recursive: true });
const { send, close } = await browser();
try {
  await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: SCALE, mobile: false });
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  const { frameTree } = await send('Page.getFrameTree');
  for (const pack of PACKS) {
    for (const theme of pack.themes) {
      for (const scheme of ['light', 'dark']) {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">${drawing(pack, theme, scheme)}</svg>`;
        await send('Page.setDocumentContent', { frameId: frameTree.frame.id, html: `<!DOCTYPE html><style>body{margin:0;overflow:hidden}svg{display:block}</style>${svg}` });
        await send('Runtime.evaluate', { expression: 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))', awaitPromise: true });
        for (const [scale, dir] of [
          [SCALE, OUT],
          [THUMB_SCALE, THUMBS],
        ]) {
          await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: scale, mobile: false });
          await send('Runtime.evaluate', { expression: 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))', awaitPromise: true });
          const { data } = await send('Page.captureScreenshot', { format: 'png' });
          writeFileSync(new URL(`${theme.id}-${scheme}.png`, dir), Buffer.from(data, 'base64'));
        }
      }
    }
  }
} finally {
  await close();
}

const ids = PACKS.flatMap((p) => p.themes.map((t) => t.id));
const source = (id, scheme, dir = '') => `require('../../assets/themes/${dir}${id}-${scheme}.png')`;
writeFileSync(
  new URL('../src/theme/packArt.ts', import.meta.url),
  `// Written by scripts/make-theme-art.mjs; don't edit by hand.
import type { ImageSourcePropType } from 'react-native';

import type { PackThemeId } from './packs';

/** Each pack theme's full-screen background drawing, on a transparent ground. */
export const PACK_ART: Record<PackThemeId, Record<'light' | 'dark', ImageSourcePropType>> = {
${ids.map((id) => `  ${id}: { light: ${source(id, 'light')}, dark: ${source(id, 'dark')} },`).join('\n')}
};

/** The same drawings, small enough for the cards on Settings › Looks. */
export const PACK_THUMB: Record<PackThemeId, Record<'light' | 'dark', ImageSourcePropType>> = {
${ids.map((id) => `  ${id}: { light: ${source(id, 'light', 'thumbs/')}, dark: ${source(id, 'dark', 'thumbs/')} },`).join('\n')}
};
`,
);
console.log(`Wrote ${ids.length * 2} drawings to assets/themes/, and a small copy of each to assets/themes/thumbs/`);
