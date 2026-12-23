/* release.mjs — make the tree of the live site: everything on the working branch, except the labs in held.json.
     A held lab that students already have keeps its live version (code, list entry, tests); a held lab that is
     new is left out. A lab leaves held.json only when the critic has given it 9 or more on every line.
   In a clean worktree on the live branch:   node <repo>/smartlab/release.mjs <live ref> <working ref>
   It stages a merge and commits nothing: run the whole gate on it, look, then commit and push. */
import { execFileSync } from 'child_process'; import fs from 'fs';
const [live, work] = process.argv.slice(2); if (!live || !work) { console.log('node release.mjs <live ref> <working ref>'); process.exit(2); }
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 }), show = (ref, f) => { try { return execFileSync('git', ['show', ref + ':' + f], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
process.chdir(git('rev-parse', '--show-toplevel').trim()); if (git('status', '--porcelain').trim()) { console.log('the worktree is not clean'); process.exit(2); }
git('checkout', '-q', '--detach', live); git('merge', '-q', '-s', 'ours', '--no-ff', '--no-commit', work); git('read-tree', '-u', '--reset', work);
const held = JSON.parse(fs.readFileSync('smartlab/held.json', 'utf8')), touched = new Set(['smartlab/index.html']); let html = fs.readFileSync('smartlab/index.html', 'utf8');
const entry = (src, id) => { const i = src.indexOf('id: "' + id + '"'); if (i < 0) return null; const a = src.lastIndexOf('\n  {', i) + 1, b = src.indexOf('\n  },\n', i) + 6; return [a, b]; };
const blocks = src => { const out = [], re = /^describe\(/gm; let m; while ((m = re.exec(src))) { const b = src.indexOf('\n});\n', m.index) + 5; out.push({ a: m.index, b, text: src.slice(m.index, b), title: src.slice(m.index, src.indexOf('\n', m.index)) }); } return out; };
/* a type, an interface or a one-line constant that only a held lab's tests used is an error to the compiler: out with it, and with any that only it used */
const tidy = T => { const idle = n => (T.replace(/"[^"\n]*"/g, '""').match(new RegExp('(?<![.\\w])' + n + '\\b(?!:)', 'g')) || []).length < 2;      // a word in quotes, a .W and a W: are not uses
  for (;;) {
    const one = [...T.matchAll(/^type (\w+) = .*;\n/gm), ...T.matchAll(/^interface (\w+) \{\n[\s\S]*?^\}\n/gm)].find(m => idle(m[1])) || [...T.matchAll(/^const .*;\n/gm)].find(m => { const names = [...m[0].matchAll(/(?:^const|,) (\w+) = /g)].map(q => q[1]); return names.length && names.every(idle); });
    if (!one) return T.replace(/\n{3,}/g, '\n\n'); T = T.replace(one[0], () => '');
  } };
for (const [code, h] of Object.entries(held)) {
  const unit = 'g' + code.split('-')[0].toLowerCase(), list = 'app/src/curriculum/ms/' + unit + '.ts', tests = 'app/src/curriculum/ms/' + unit + '.test.ts', was = show(live, 'smartlab/' + h.file), tag = f => '<script src="' + f + '"></script>\n';
  let L = fs.readFileSync(list, 'utf8'); const at = entry(L, h.id), old = show(live, list) || '', from = entry(old, h.id); if (!at && was) throw new Error(code + ': no list entry');      // a lab just begun may not be in the list yet
  if (was && !html.includes(tag(h.file))) throw new Error(code + ': ' + h.file + ' is not in index.html');
  if (was) {
    fs.writeFileSync('smartlab/' + h.file, was); L = L.slice(0, at[0]) + old.slice(...from) + L.slice(at[1]); touched.add('smartlab/' + h.file);
    for (const f of h.also || []) { fs.writeFileSync('smartlab/' + f, show(live, 'smartlab/' + f)); touched.add('smartlab/' + f); if (!html.includes(tag(f))) html = html.replace(tag(h.file), tag(f) + tag(h.file)); }
  } else { if (at) L = L.slice(0, at[0]) + L.slice(at[1]); html = html.replace(tag(h.file), ''); fs.unlinkSync('smartlab/' + h.file); touched.add('smartlab/' + h.file); for (const f of h.also || []) { html = html.replace(tag(f), ''); fs.unlinkSync('smartlab/' + f); touched.add('smartlab/' + f); } }
  fs.writeFileSync(list, L); touched.add(list);
  /* the tests: whatever speaks of a held lab goes, and the live lab's own tests come back */
  let T = fs.readFileSync(tests, 'utf8'); for (const b of blocks(T).reverse()) if (b.title.includes(code)) T = T.slice(0, b.a) + T.slice(b.b);
  if (was) for (const b of blocks(show(live, tests) || '')) if (b.title.includes(code) && !T.includes(b.title)) T = T.trimEnd() + '\n\n' + b.text; 
  if (!blocks(T).length) { fs.writeFileSync(tests, ''); touched.add(tests); }      // nothing of this unit is out yet: its test file goes at the end
  else { T = tidy(T); fs.writeFileSync(tests, T); touched.add(tests); }
  console.log(code + '  ' + h.id + (was ? '  held: the live version stays' : '  held: not on the site yet'));
}
/* every script in smartlab/ is shipped to students: one that no page loads is a draft that strayed in */
const js = fs.readdirSync('smartlab').filter(f => f.endsWith('.js')), code = Object.fromEntries(js.map(f => [f, fs.readFileSync('smartlab/' + f, 'utf8')])), stray = js.filter(f => !html.includes('"' + f + '"') && !js.some(k => k !== f && code[k].includes(f))); if (stray.length) throw new Error('no page loads ' + stray.join(', '));
fs.writeFileSync('smartlab/index.html', html); for (const f of touched) if (f.endsWith('.test.ts') && fs.existsSync(f) && !fs.readFileSync(f, 'utf8').trim()) fs.unlinkSync(f);
git('add', '--', ...touched);
console.log('\nlabs that change on the live site:\n' + git('diff', '--cached', '--stat', live, '--', 'smartlab/sims-*'));
