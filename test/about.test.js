// about.html explains the mixer's colour rules and runs a copy of them. This fails if the copy drifts from index.html.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const index = read('index.html'), about = read('about.html');
const part = (src, from, to) => { const i = src.indexOf(from); assert.ok(i >= 0, 'missing: ' + from); return src.slice(i, src.indexOf(to, i) + to.length); };
for (const [from, to] of [['const PRESETS = {', '\n  };\n'], ['const rgbOf', '\n  function popPair'], ['function popPair', '\n  }\n'], ['const smallOn', '\n']])
  assert.equal(part(about, from, to), part(index, from, to), `about.html and index.html differ at "${from}"`);
// numbers quoted in the text
assert.match(index, /3 \* Math\.sqrt\(n \|\| 0\)/); assert.match(index, /labDist\(c, u\)\)\), 3\) \+ 1e-4/);
console.log('ok - about page uses the real colour rules');
