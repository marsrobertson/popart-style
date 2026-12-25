// Checks config.json and copies it into index.html, so the page works without an extra request (and as a plain file).
//   npm run config          check and copy
//   node scripts/config.mjs --check   only check, and fail if index.html holds an older copy (npm test runs this)
import fs from 'node:fs';
const at = f => new URL('../' + f, import.meta.url);
const c = JSON.parse(fs.readFileSync(at('config.json'), 'utf8'));
const bad = [];
const need = (ok, msg) => { if (!ok) bad.push(msg); };
const num = v => typeof v === 'number' && Number.isFinite(v);
const unique = (list, what) => need(new Set(list.map(x => x.id)).size === list.length, `${what}: every id must be different`);

unique(c.words, 'words');
need(c.words.some(w => w.on), 'words: switch at least one set on');
for (const w of c.words) need(/^[a-z0-9-]+$/.test(w.id) && w.top && w.small && w.bottom, `words "${w.id}": needs a lower-case id, top, small and bottom`);

const PRODUCTS = ['poster', 'tshirt', 'hoodie', 'mug', 'tote', 'cap'];
unique(c.products, 'products');
for (const p of c.products) {
  need(PRODUCTS.includes(p.id), `products "${p.id}": the page has no drawing for it (it knows ${PRODUCTS.join(', ')})`);
  if (p.id !== 'poster') need(!p.on, `products "${p.id}": checkout can only sell posters so far, so "on" must stay false`);
}
const poster = c.products.find(p => p.id === 'poster');
need(poster && poster.on && poster.sizes && poster.sizes.length, 'products: the poster must be there, on, with sizes');
for (const s of (poster && poster.sizes) || []) {
  need(num(s.w) && num(s.h) && s.label, `poster size "${s.id}": needs label, w and h`);
  for (const cur of ['EUR', 'GBP', 'USD']) need(num(s.prices && s.prices[cur]) && s.prices[cur] >= 1, `poster size "${s.id}": needs a ${cur} price of at least 1`);
}

const D = c.discount;
need(D && num(D.first) && D.first >= 0 && num(D.keep) && D.keep >= 0 && D.keep <= 1 && num(D.max) && D.max >= 0 && D.max <= 50, 'discount: first (percent) 0 or more, keep 0 to 1, max (percent) 0 to 50');

const KINDS = ['flamingo', 'bear', 'octopus', 'rabbit', 'phoenix'], P = c.protest, range = r => Array.isArray(r) && num(r[0]) && num(r[1]) && r[0] > 0 && r[0] <= r[1];
need(/^[^<>&]{1,12}$/.test(P.signText), 'protest.signText: 1 to 12 characters, no < > &');
need(num(P.spacing) && P.spacing >= 0.5, 'protest.spacing: 0.5 or more');
for (const k of ['size', 'signX', 'signY', 'signAngle', 'stick', 'step']) need(num(P.vary[k]) && P.vary[k] >= 0, `protest.vary.${k}: a number, 0 or more`);
need(P.vary.size <= 0.2, 'protest.vary.size: at most 0.2, or the biggest no longer fit the row');
need(range(P.portals.everySeconds) && range(P.portals.size) && P.portals.openSeconds > 0 && P.portals.passSeconds > 0, 'protest.portals: times and sizes must be above 0, ranges as [low, high]');
need(num(P.portals.pullReach) && P.portals.pullReach >= 0 && num(P.portals.pullStrength) && P.portals.pullStrength >= 0 && P.portals.pullStrength <= 3000, 'protest.portals: pullReach 0 or more (pixels), pullStrength 0 to 3000');
need(P.portals.passSeconds >= 0.8, 'protest.portals.passSeconds: at least 0.8, the time one animal needs to get through');
need(P.portals.everySeconds[0] > P.portals.openSeconds * 2 + P.portals.passSeconds, 'protest.portals.everySeconds: must be longer than one portal lasts');
need(P.glove && num(P.glove.size) && P.glove.size >= 24 && P.glove.size <= 120, 'protest.glove.size: 24 to 120 pixels');
need(Object.values(P.animals).some(a => a.on), 'protest.animals: switch at least one on');
for (const [k, a] of Object.entries(P.animals)) {
  need(KINDS.includes(k), `protest.animals "${k}": the page has no drawing for it (it knows ${KINDS.join(', ')})`);
  for (const f of ['pace', 'beat', 'bob', 'tilt']) need(num(a[f]) && a[f] >= 0, `protest.animals.${k}.${f}: a number, 0 or more`);
  need(a.tilt <= 3, `protest.animals.${k}.tilt: at most 3 degrees`);
  need(num(a.sign.x) && num(a.sign.y) && num(a.sign.angle) && num(a.sign.stick) && Math.abs(a.sign.stick) <= 1 && /^#[0-9A-F]{6}$/i.test(a.sign.color), `protest.animals.${k}.sign: needs x, y, angle, stick (-1 to 1) and a #RRGGBB color`);
  if (a.legs) for (const f of ['swing', 'offset', 'stance']) need(num(a.legs[f]), `protest.animals.${k}.legs.${f}: a number`);
}
if (bad.length) { console.error('config.json has problems:\n- ' + bad.join('\n- ')); process.exit(1); }

const { about, ...rest } = c;
const open = '<script type="application/json" id="config">', html = fs.readFileSync(at('index.html'), 'utf8');
const i = html.indexOf(open) + open.length, j = html.indexOf('</script>', i);
if (i < open.length) throw new Error('index.html has no config block');
const next = html.slice(0, i) + '\n' + JSON.stringify(rest).replace(/</g, '\\u003c') + '\n' + html.slice(j);
if (process.argv.includes('--check')) {
  if (next !== html) { console.error('index.html holds an older copy of config.json. Run: npm run config'); process.exit(1); }
  console.log('ok - config.json is valid and index.html is up to date');
} else { fs.writeFileSync(at('index.html'), next); console.log(next === html ? 'config.json is valid, nothing to update' : 'index.html updated from config.json'); }
