// The form for choosing themes: each one drawn flat and detailed, with a button to discard it.
// Picks save to the artifact's database (collection `picks`, one document per theme) when the page
// is published with `db`, stay in this browser either way, and can be copied as a plain list.

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const CSS = `
/* Layout: a sticky tally bar over packs of cards; each card is two tappable phones side by side. */
:root{--page:#F5F4F8;--card:#FFFFFF;--ink:#17141F;--mute:#5B566B;--rule:#DCD8E6;--pick:#3D46C9;--on-pick:#FFFFFF;--drop:#B3261E;--on-drop:#FFFFFF;
--body:-apple-system,system-ui,'Segoe UI',sans-serif}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--page:#121118;--card:#1B1924;--ink:#F2F0F8;--mute:#ABA5BD;--rule:#332F41;--pick:#9BA3FF;--on-pick:#12122B;--drop:#FF8A80;--on-drop:#2A0907;color-scheme:dark}}
:root[data-theme="dark"]{--page:#121118;--card:#1B1924;--ink:#F2F0F8;--mute:#ABA5BD;--rule:#332F41;--pick:#9BA3FF;--on-pick:#12122B;--drop:#FF8A80;--on-drop:#2A0907;color-scheme:dark}
*{box-sizing:border-box}
html{scroll-padding-top:110px}
body{margin:0;background:var(--page);color:var(--ink);font:15px/1.5 var(--body)}
main{max-width:1040px;margin:0 auto;padding:20px 16px 60px}
h1{font-size:28px;margin:0 0 4px}
h2{font-size:21px;margin:0}
h3{font-size:15px;margin:0;display:flex;flex-wrap:wrap;gap:8px;align-items:baseline}
p{margin:2px 0;color:var(--mute)}
button,input,textarea{font:inherit;color:inherit}
button{cursor:pointer;background:var(--card);border:1px solid var(--rule);border-radius:99px;padding:5px 13px;font-size:13px}
button:focus-visible,input:focus-visible,textarea:focus-visible,a:focus-visible{outline:3px solid var(--pick);outline-offset:2px}
.bar{position:sticky;top:0;z-index:2;background:var(--page);border-bottom:1px solid var(--rule);padding:10px 0;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}
#count{font-weight:700;font-variant-numeric:tabular-nums}
#split{font-size:13px;color:var(--mute);font-variant-numeric:tabular-nums}
.seg{display:flex;gap:4px}
.seg button[aria-pressed="true"]{background:var(--ink);color:var(--page);border-color:var(--ink)}
label{font-size:13px;display:flex;gap:6px;align-items:center}
#copy{background:var(--pick);color:var(--on-pick);border-color:var(--pick);font-weight:600}
#status{font-size:12.5px;color:var(--mute);flex:1 1 180px}
nav{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 0}
nav a{font-size:13px;color:var(--ink);border:1px solid var(--rule);background:var(--card);border-radius:99px;padding:4px 11px;text-decoration:none}
section{padding-top:30px}
.head{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:end;justify-content:space-between}
.all{display:flex;flex-wrap:wrap;gap:6px}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-top:12px}
@media (max-width:760px){.grid{grid-template-columns:minmax(0,1fr)}}
article{background:var(--card);border:1px solid var(--rule);border-radius:18px;padding:12px;content-visibility:auto;contain-intrinsic-size:auto 620px}
article[hidden]{display:none}
.state{font-size:12px;font-weight:700;color:var(--pick)}
article[data-choice="discard"] .state{color:var(--drop)}
.tag{font-style:normal;font-size:11px;font-weight:600;border:1px solid var(--drop);color:var(--drop);border-radius:99px;padding:0 7px}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:8px}
.opt{display:flex;flex-direction:column;gap:6px;align-items:center}
.shot{display:block;width:100%;padding:4px;border:3px solid transparent;border-radius:30px;background:none}
.shot svg{display:block;width:100%;height:auto;border-radius:22px}
body[data-shown="light"] svg.dark,body[data-shown="dark"] svg.light{display:none}
.shot .label{display:block;margin-top:6px;font-weight:700;font-size:13px;border:1px solid var(--rule);border-radius:99px;padding:4px 0}
.shot[aria-pressed="true"]{border-color:var(--pick)}
.shot[aria-pressed="true"] .label{background:var(--pick);border-color:var(--pick);color:var(--on-pick)}
article[data-choice="discard"] .shot svg{opacity:.28;filter:grayscale(1)}
.zoom{border:0;background:none;color:var(--mute);text-decoration:underline;padding:0;font-size:12px}
.foot{display:flex;gap:8px;margin-top:8px}
.discard[aria-pressed="true"]{background:var(--drop);border-color:var(--drop);color:var(--on-drop);font-weight:700}
.foot input{flex:1;min-width:0;background:none;border:1px solid var(--rule);border-radius:99px;padding:5px 12px;font-size:13px}
textarea{width:100%;height:220px;margin-top:24px;background:var(--card);border:1px solid var(--rule);border-radius:12px;padding:12px;font-size:13px}
dialog{border:0;padding:0;background:none;width:min(390px,92vw,44vh);border-radius:36px;overflow:hidden}
dialog svg{display:block;width:100%;height:auto}
dialog::backdrop{background:rgba(0,0,0,.72)}
`;

// Extra layout when there is only one drawing per theme: smaller cards, more to a row.
const ONE_CSS = `
.grid{grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
.pair{grid-template-columns:minmax(0,1fr)}
article{display:flex;flex-direction:column;contain-intrinsic-size:auto 680px}
.foot{margin-top:auto;padding-top:8px}
.nod{font-size:12.5px;margin:6px 0 0}
`;

const script = (styles) => `
const KEY = 'theme-picks';
const STYLES = ${JSON.stringify(styles)};
const ONE = STYLES.length === 1;
const WORDS = Object.fromEntries([...STYLES.map((s) => [s, ONE ? 'Add' : 'Add ' + s]), ['discard', 'Discard']]);
const cards = [...document.querySelectorAll('article')];
const byKey = new Map(cards.map((card) => [card.dataset.key, card]));
const $ = (id) => document.getElementById(id);
const picks = {};
const touched = new Set();
const busy = new Set();
const again = new Set();
const failed = new Set();
let store = null;

try { Object.assign(picks, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(picks)); } catch (e) {} };
const say = (text) => { $('status').textContent = text; };

function paint(card) {
  const pick = picks[card.dataset.key] || {};
  const choice = WORDS[pick.choice] ? pick.choice : '';
  card.dataset.choice = choice;
  card.querySelector('.state').textContent = choice === 'discard' ? 'Discarded' : choice ? (ONE ? 'Adding' : 'Adding ' + choice) : '';
  card.querySelectorAll('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === choice)));
  const note = card.querySelector('input');
  if (document.activeElement !== note) note.value = pick.note || '';
}
function tally() {
  const n = Object.fromEntries(Object.keys(WORDS).map((k) => [k, 0]));
  cards.forEach((card) => { if (n[card.dataset.choice] !== undefined) n[card.dataset.choice]++; });
  $('count').textContent = Object.values(n).reduce((a, b) => a + b, 0) + ' of ' + cards.length + ' decided';
  $('split').textContent = [...STYLES.map((s) => n[s] + ' ' + (ONE ? 'added' : s)), n.discard + ' discarded'].join(' · ');
}

async function save(key) {
  if (!store) return;
  if (busy.has(key)) { again.add(key); return; }
  busy.add(key);
  say('Saving…');
  try {
    do {
      again.delete(key);
      const card = byKey.get(key);
      const pick = picks[key] || {};
      await store.doc(key).set({ pack: card.dataset.pack, theme: card.dataset.theme, choice: pick.choice || '', note: pick.note || '', at: new Date().toISOString() });
    } while (again.has(key));
    failed.delete(key);
  } catch (e) {
    failed.add(key);
  }
  busy.delete(key);
  if (!busy.size) say(failed.size ? 'Some picks did not save. Use Copy my picks and paste the list to Claude.' : 'Saved. Tell Claude “done” when you are.');
}

function change(key, patch) {
  picks[key] = Object.assign({}, picks[key], patch);
  touched.add(key);
  keep();
  paint(byKey.get(key));
  tally();
  save(key);
}

function listing() {
  const groups = Object.fromEntries([...Object.keys(WORDS), ''].map((k) => [k, []]));
  const notes = [];
  cards.forEach((card) => {
    const name = card.dataset.theme + ' (' + card.dataset.pack + ')';
    groups[card.dataset.choice || ''].push(name);
    const note = (picks[card.dataset.key] || {}).note;
    if (note) notes.push(name + ': ' + note);
  });
  const line = (title, list) => title + ' (' + list.length + '): ' + (list.join(', ') || 'none');
  return ['My theme picks', ...Object.keys(WORDS).map((k) => line(WORDS[k], groups[k])), line('Undecided', groups['']), notes.length ? 'Notes:\\n' + notes.join('\\n') : ''].filter(Boolean).join('\\n');
}

function show(mode) {
  document.body.dataset.shown = mode;
  $('light').setAttribute('aria-pressed', String(mode === 'light'));
  $('dark').setAttribute('aria-pressed', String(mode === 'dark'));
}

cards.forEach((card) => {
  const key = card.dataset.key;
  card.querySelectorAll('[data-pick]').forEach((b) => {
    b.onclick = () => change(key, { choice: card.dataset.choice === b.dataset.pick ? '' : b.dataset.pick });
  });
  card.querySelectorAll('.zoom').forEach((b) => {
    b.onclick = () => {
      const art = b.parentElement.querySelector('svg.' + document.body.dataset.shown);
      $('big').replaceChildren(art.cloneNode(true));
      $('big').showModal();
    };
  });
  const note = card.querySelector('input');
  note.onchange = () => change(key, { note: note.value.trim() });
});
document.querySelectorAll('[data-all]').forEach((b) => {
  b.onclick = () => b.closest('section').querySelectorAll('article').forEach((card) => change(card.dataset.key, { choice: b.dataset.all }));
});
$('big').onclick = () => $('big').close();
$('light').onclick = () => show('light');
$('dark').onclick = () => show('dark');
$('todo').onchange = () => cards.forEach((card) => { card.hidden = $('todo').checked && Boolean(card.dataset.choice); });
$('copy').onclick = () => {
  const text = listing();
  const byHand = () => { $('out').hidden = false; $('out').value = text; $('out').focus(); $('out').select(); say('Copy the list at the bottom and paste it to Claude.'); };
  try { navigator.clipboard.writeText(text).then(() => say('Copied. Paste it to Claude.'), byHand); } catch (e) { byHand(); }
};

show('light');
cards.forEach(paint);
tally();

(async () => {
  const local = 'Picks stay in this browser. Use Copy my picks to send them.';
  const db = window.claude ? await window.claude.use('db') : null;
  if (!db) { say(local); return; }
  const collection = db.collection('picks');
  const slow = setTimeout(() => say('Still loading your saved picks…'), 10000);
  try {
    const snap = await collection.get();
    const saved = new Set();
    snap.docs.forEach((doc) => {
      saved.add(doc.id);
      if (!byKey.has(doc.id) || touched.has(doc.id)) return;
      const data = doc.data();
      picks[doc.id] = { choice: data.choice, note: data.note };
    });
    keep();
    cards.forEach(paint);
    tally();
    store = collection;
    say('Picks save as you go.');
    // Anything chosen before the saved picks arrived, or only ever kept in this browser.
    byKey.forEach((card, key) => { if (touched.has(key) || (!snap.metadata.fromCache && picks[key] && !saved.has(key))) save(key); });
  } catch (e) {
    say(local);
  }
  clearTimeout(slow);
})();
`;

/** `packs` carry their themes with a `phones[style]` for each of `styles`, each `{ light, dark }` SVG. */
export function pickerPage(packs, fonts, { title = 'Theme picks', styles = ['flat', 'detailed'] } = {}) {
  const one = styles.length === 1;
  const named = (style) => style[0].toUpperCase() + style.slice(1);
  const total = packs.reduce((sum, p) => sum + p.themes.length, 0);
  const option = (t, style, label) => `<div class="opt">
<button class="shot" data-pick="${style}" aria-pressed="false" aria-label="Add ${esc(t.name)}, ${style}">${t.phones[style].light}${t.phones[style].dark}<span class="label">${label}</span></button>
<button class="zoom" aria-label="Enlarge ${esc(t.name)}, ${style}">Enlarge</button>
</div>`;
  const card = (p, t) => `<article data-key="${p.id}-${t.id}" data-pack="${esc(p.name)}" data-theme="${esc(t.name)}">
<h3>${esc(t.name)}${t.close ? ' <em class="tag">close to source</em>' : ''} <span class="state"></span></h3>
<p>${esc(t.tagline)}</p>
<div class="pair">
${styles.map((style) => option(t, style, one ? 'Add' : named(style))).join('\n')}
</div>${one ? `\n<p class="nod">${esc(t.nod)}</p>` : ''}
<div class="foot"><button class="discard" data-pick="discard" aria-pressed="false">Discard</button><input id="note-${p.id}-${t.id}" type="text" placeholder="Note (optional)" aria-label="Note about ${esc(t.name)}" maxlength="500"></div>
</article>`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="claude:search" content="A form for choosing themes for the Nomwheel food-picking app. Each theme is shown as ${one ? 'a phone mock-up' : 'a flat and a detailed phone mock-up'}, in light or dark. You ${one ? 'add' : 'pick one version of'} or discard each theme, add notes, and copy the result as a list.">
<style>
${fonts}
${CSS}${one ? ONE_CSS : ''}</style>
</head>
<body data-shown="light">
<main>
<h1>${esc(title)}</h1>
<p>${one ? `${total} themes. Tap Add under a phone to keep it, or discard it.` : `For each of the ${total} themes, tap the version you want to add, or discard it.`} Tap again to undo.</p>${one ? '\n<p>The notes under each phone are for you only. Publisher and hero names stay out of the app and its store listing. “Close to source” marks the ones that point hardest at one hero.</p>' : ''}
<div class="bar">
<span id="count"></span>
<span id="split"></span>
<span class="seg" role="group" aria-label="Show previews in"><button id="light" aria-pressed="true">Light</button><button id="dark" aria-pressed="false">Dark</button></span>
<label><input type="checkbox" id="todo"> Only undecided</label>
<button id="copy">Copy my picks</button>
<span id="status" role="status"></span>
</div>
<nav>${packs.map((p) => `<a href="#${p.id}">${esc(p.name)}</a>`).join('')}</nav>
${packs.map((p) => `<section id="${p.id}">
<div class="head">
<div><h2>${esc(p.name)}</h2><p>Inspired by ${esc(p.inspiredBy)}</p></div>
<div class="all">${styles.map((style) => `<button data-all="${style}">${one ? 'Add all' : `All ${style}`}</button>`).join('')}<button data-all="discard">Discard pack</button></div>
</div>
<div class="grid">
${p.themes.map((t) => card(p, t)).join('\n')}
</div>
</section>`).join('\n')}
<textarea id="out" readonly hidden aria-label="Your picks as a list"></textarea>
</main>
<dialog id="big"></dialog>
<script>${script(styles)}</script>
</body>
</html>
`;
}
