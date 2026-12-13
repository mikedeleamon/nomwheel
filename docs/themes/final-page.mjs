// The review page for the picked themes: each changed drawing before and after, then the whole set.

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const CSS = `
/* Layout: changes as before and after pairs, then each pack as a row of small phones. */
:root{--page:#F5F4F8;--card:#FFFFFF;--ink:#17141F;--mute:#5B566B;--rule:#DCD8E6;--mark:#3D46C9;--open:#A35A00;
--body:-apple-system,system-ui,'Segoe UI',sans-serif}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--page:#121118;--card:#1B1924;--ink:#F2F0F8;--mute:#ABA5BD;--rule:#332F41;--mark:#9BA3FF;--open:#FFB454;color-scheme:dark}}
:root[data-theme="dark"]{--page:#121118;--card:#1B1924;--ink:#F2F0F8;--mute:#ABA5BD;--rule:#332F41;--mark:#9BA3FF;--open:#FFB454;color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:var(--page);color:var(--ink);font:15px/1.5 var(--body)}
main{max-width:1040px;margin:0 auto;padding:20px 16px 60px}
h1{font-size:28px;margin:0 0 4px}
h2{font-size:21px;margin:30px 0 4px}
h3{font-size:14px;margin:0}
p{margin:2px 0;color:var(--mute)}
button{font:inherit;color:inherit;cursor:pointer}
button:focus-visible{outline:3px solid var(--mark);outline-offset:2px}
.seg{display:flex;gap:4px;margin-top:10px}
.seg button{background:var(--card);border:1px solid var(--rule);border-radius:99px;padding:5px 14px;font-size:13px}
.seg button[aria-pressed="true"]{background:var(--ink);color:var(--page);border-color:var(--ink)}
.changes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-top:12px}
@media (max-width:760px){.changes{grid-template-columns:minmax(0,1fr)}}
.set{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px;margin-top:10px}
article{background:var(--card);border:1px solid var(--rule);border-radius:18px;padding:10px;content-visibility:auto;contain-intrinsic-size:auto 480px}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:8px}
figure{margin:0}
figcaption{font-size:12px;font-weight:700;text-align:center;margin-top:4px;color:var(--mute)}
figcaption.new{color:var(--mark)}
.shot{display:block;width:100%;padding:0;border:0;background:none;border-radius:22px;overflow:hidden;cursor:zoom-in}
svg{display:block;width:100%;height:auto}
body[data-shown="light"] svg.dark,body[data-shown="dark"] svg.light{display:none}
.kind{font-size:12px;color:var(--mute)}
.kind.new{color:var(--mark);font-weight:700}
.kind.open{color:var(--open);font-weight:700}
dialog{border:0;padding:0;background:none;width:min(390px,92vw,44vh);border-radius:36px;overflow:hidden}
dialog::backdrop{background:rgba(0,0,0,.72)}
`;

const SCRIPT = `
const show = (mode) => {
  document.body.dataset.shown = mode;
  for (const id of ['light', 'dark']) document.getElementById(id).setAttribute('aria-pressed', String(id === mode));
};
const big = document.getElementById('big');
document.querySelectorAll('.shot').forEach((shot) => {
  shot.onclick = () => {
    big.replaceChildren(shot.querySelector('svg.' + document.body.dataset.shown).cloneNode(true));
    big.showModal();
  };
});
big.onclick = () => big.close();
document.getElementById('light').onclick = () => show('light');
document.getElementById('dark').onclick = () => show('dark');
show('light');
`;

const shot = (name, phones) => `<button class="shot" aria-label="Enlarge ${esc(name)}">${phones.light}${phones.dark}</button>`;

/**
 * `changes` are `{ name, pack, note, before, after }`; `packs` are `{ name, themes }` with themes
 * `{ name, tiles: [{ kind, tone, phones }] }`. Phones are `{ light, dark }` SVG, each drawn for one place.
 */
export function finalPage(changes, packs, fonts) {
  const count = packs.reduce((sum, p) => sum + p.themes.filter((t) => t.tiles.length === 1).length, 0);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Picked theme set</title>
<meta name="claude:search" content="Review page for the chosen Nomwheel app themes. It shows each drawing that was changed, before and after, then every picked theme as a phone mock-up in light or dark.">
<style>
${fonts}
${CSS}</style>
</head>
<body data-shown="light">
<main>
<h1>Picked theme set</h1>
<p>${count} themes picked. ${changes.length} drawings changed to follow your notes. Tap a phone to enlarge it.</p>
<div class="seg" role="group" aria-label="Show previews in"><button id="light" aria-pressed="true">Light</button><button id="dark" aria-pressed="false">Dark</button></div>
<h2>Your changes</h2>
<div class="changes">
${changes.map((c) => `<article>
<h3>${esc(c.name)} <span class="kind">${esc(c.pack)}</span></h3>
<p>You asked: ${esc(c.note)}</p>
<div class="pair">
<figure>${shot(`${c.name} before`, c.before)}<figcaption>Before</figcaption></figure>
<figure>${shot(`${c.name} after`, c.after)}<figcaption class="new">After</figcaption></figure>
</div>
</article>`).join('\n')}
</div>
${packs.map((p) => `<h2>${esc(p.name)}</h2>
<div class="set">
${p.themes.flatMap((t) => t.tiles.map((tile) => `<article>
<h3>${esc(t.name)}</h3>
<div class="kind ${tile.tone}">${esc(tile.kind)}</div>
${shot(t.name, tile.phones)}
</article>`)).join('\n')}
</div>`).join('\n')}
</main>
<dialog id="big"></dialog>
<script>${SCRIPT}</script>
</body>
</html>
`;
}
