/* catalogue.mjs — what the site needs to load one lab at a time.
   Runs the engine and every lab file in a bare VM, in index.html's order, to see which lab each file
   registers (or extends) and what it is called; then reads which shared files each one uses, by the
   window.<NAME> globals they define. Nobody keeps a list by hand: a new file is picked up by itself. */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
const HEAD = ['id', 'grade', 'unit', 'subject', 'chapter', 'name', 'weight', 'exams'];
export function scriptsOf(html) { return [...html.matchAll(/<script src="([^"]+\.js)"><\/script>/g)].map(m => m[1]); }
export function catalogue(dir) {
  const files = scriptsOf(fs.readFileSync(path.join(dir, 'index.html'), 'utf8')), src = {}, gives = {}, uses = {}, labs = [], owns = {};
  files.forEach(f => { src[f] = fs.readFileSync(path.join(dir, f), 'utf8'); });
  const give = (n, f) => { const g = gives[n] || (gives[n] = []); if (!g.includes(f)) g.push(f); };
  const ctx = { console: { log() {}, warn() {}, error() {} }, performance: { now: () => 0 }, setTimeout() {}, navigator: { userAgent: '' }, location: { search: '', hash: '' }, URLSearchParams };
  ctx.window = ctx; ctx.devicePixelRatio = 1; vm.createContext(ctx);
  for (const f of files) {
    if (f === 'three.bundle.js') { give('THREE', f); continue; }
    // a shared file gives a window.<NAME>, or adds drawings to one that another file began (art-g6b-2.js to G6B)
    const seen = new Map(Object.keys(ctx).filter(k => /^[A-Z]/.test(k)).map(k => [k, Object.keys(Object(ctx[k])).length]));
    const before = (ctx.__REG || []).length;
    if (f === 'lab-core.js') { vm.runInContext(src[f] + '\n;window.InsightLab = InsightLab; { const x = InsightLab.extend; InsightLab.extend = (id, p) => { (window.__EXT || (window.__EXT = [])).push(id); }; }', ctx, { filename: f }); continue; }
    ctx.__EXT = []; vm.runInContext(src[f], ctx, { filename: f });
    Object.keys(ctx).forEach(k => { if (/^[A-Z]/.test(k) && k !== 'InsightLab' && k !== 'URLSearchParams' && seen.get(k) !== Object.keys(Object(ctx[k])).length) give(k, f); });
    (ctx.__REG || []).slice(before).forEach(d => { labs.push(d); owns[d.id] = [f]; });
    ctx.__EXT.forEach(id => { if (owns[id] && !owns[id].includes(f)) owns[id].push(f); });
  }
  const known = new RegExp('\\b(' + Object.keys(gives).join('|') + ')\\b', 'g');
  files.forEach(f => { uses[f] = f === 'three.bundle.js' ? [] : [...new Set(src[f].match(known) || [])].flatMap(n => gives[n]).filter(g => g !== f); });
  return labs.map(d => {
    const need = new Set(), add = f => { if (need.has(f)) return; need.add(f); uses[f].forEach(add); }; owns[d.id].forEach(add);
    const out = {}; HEAD.forEach(k => { if (d[k] != null) out[k] = d[k]; });
    out.lazy = files.filter(f => need.has(f)); return out;
  });
}
/* index.html with every lab script replaced by the catalogue: the page the site ships */
export function lazyPage(dir) {
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), list = JSON.stringify(catalogue(dir)).replace(/</g, '\\u003c');
  return html.replace(/[ \t]*<script src="(?!lab-core\.js)[^"]+\.js"><\/script>\n?/g, '').replace(/<!-- (?:unit|end) [^>]*-->\n?/g, '').replace('InsightLab.boot();', 'InsightLab.catalogue(' + list + ');InsightLab.boot();');
}
