/* sitechk.mjs — the built site, not the harness page: opens every lab from app/dist, one page after
   another in 6 tabs, and checks that it loads only its own files, mounts, and draws without an error.
   Run after `npm run build` in app/:  node sitechk.mjs */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { launch } from './harness.mjs'; import { catalogue } from './catalogue.mjs';
const root = path.resolve('../app/dist'), MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; r.end(); return; } r.setHeader('Content-Type', MIME[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
await new Promise(ok => srv.listen(0, ok)); const base = 'http://localhost:' + srv.address().port + '/smartlab/index.html', b = await launch(true), list = catalogue('.'), bad = []; let i = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (i < list.length) {
    const d = list[i++], p = await b.newPage({ viewport: { width: 1200, height: 800 } }), errs = [], got = new Set();
    p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { const u = new URL(r.url()); if (u.host.startsWith('localhost')) { if (r.status() >= 400) errs.push(r.status() + ' ' + u.pathname); if (u.pathname.endsWith('.js')) got.add(path.basename(u.pathname)); } });
    await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await p.goto(base + '#' + d.id, { waitUntil: 'domcontentloaded', timeout: 240000 }); const ok = await p.waitForFunction(id => window.__R && window.__R.def && window.__R.def.id === id && window.__R.stage && window.__R.stage.w > 1, d.id, { timeout: 120000 }).then(() => true, () => false);
    await p.waitForTimeout(400); if (!ok) errs.push('did not open'); { const extra = /* art files fetch their own map data (data-*.js) */  [...got].filter(f => f !== 'lab-core.js' && !/^data-.*\.js$/.test(f) && !d.lazy.includes(f)), miss = d.lazy.filter(f => !got.has(f)); if (extra.length || miss.length) errs.push('extra ' + extra + ' missing ' + miss); }
    if (errs.length) bad.push(d.id + ': ' + [...new Set(errs)].join(' | ')); await p.close();
  }
}));
// and moving from lab to lab inside one page
const p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.route(/fonts\./, r => r.abort()); await p.goto(base + '#' + list[0].id);
for (const d of list.filter((_, k) => k % 6 === 0)) { await p.evaluate(id => { location.hash = id; }, d.id); if (!await p.waitForFunction(id => window.__R && window.__R.def && window.__R.def.id === id, d.id, { timeout: 60000 }).then(() => true, () => false)) errs.push('no move to ' + d.id); }
if (errs.length) bad.push('moving between labs: ' + errs.join(' | '));
await b.close(); srv.close(); bad.forEach(x => console.log('FAIL', x)); console.log(bad.length ? 'SITE FAIL' : 'SITE OK — ' + list.length + ' labs open from the built site'); process.exit(bad.length ? 1 : 0);
