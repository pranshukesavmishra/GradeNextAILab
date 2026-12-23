/* glshot.mjs — look at one lab fast: a stage picture of each set-up (or chosen ones).
   node glshot.mjs <labId> [--setup a,b] [--p '{"key":value}'] [--t seconds] [--w 1500] [--out dir] [--orbit]
   Every picture is taken after the lab has been stepped `t` seconds, so it does not depend on the
   machine's speed. --orbit adds four more camera angles of the first set-up asked for. */
import path from 'path'; import { launch, preview } from './harness.mjs';
const A = process.argv.slice(2), id = A[0], opt = (k, d) => { const i = A.indexOf('--' + k); return i < 0 ? d : A[i + 1]; }, W = +opt('w', 1500), out = opt('out', '.'), P = JSON.parse(opt('p', '{}')), t = +opt('t', 3), url = preview(), b = await launch();
try {
  const p = await b.newPage({ viewport: { width: W, height: 1050 } }); let bad = 0;
  p.on('pageerror', e => { bad++; console.log('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(1, 4).join('\n')); }); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) { bad++; console.log('CONSOLE ' + m.text().slice(0, 500)); } });
  await p.goto(url + '?grade=6#' + id); await p.waitForFunction(i => window.__R && window.__R.def && window.__R.def.id === i, id, { timeout: 20000 });
  const all = await p.evaluate(() => { const s = (window.__R.def.controls || []).flatMap(g => g.items).find(i => i.key === 'setup'); return s ? s.options.map(o => o.value) : [null]; });
  if (A.includes('--list')) { console.log(all.map(x => x || 'all').join(' ')); await b.close(); process.exit(0); }
  const list = (opt('setup', '') || all.join()).split(',');
  const shot = async (su, name, cam) => {
    const ms = await p.evaluate(async ([su, P, t, cam]) => { const R = window.__R, d = R.def, S = R.S; R.playing = false; if (window.__FX) window.__FX.pin = 1; Object.keys(S.p).forEach(k => delete S.p[k]); Object.assign(S.p, d.params, su && su !== 'all' ? { setup: su } : {}, P); S.t = 0; S.cam = null; S.camFor = null; if (d.setup) d.setup(S); for (let k = 0; k < t / 0.05; k++) { if (d.step) d.step(S, 0.05); S.t += 0.05; } const fr = () => new Promise(r => requestAnimationFrame(r)); await fr(); if (cam && S.cam) { S.cam.theta += cam[0]; S.cam.phi += cam[1]; S.cam.dist *= cam[2] || 1; } const a = performance.now(); for (let i = 0; i < 6; i++) await fr(); await new Promise(r => setTimeout(r, 150)); scrollTo(0, Math.max(0, document.querySelector('.stage').getBoundingClientRect().top + scrollY - 70)); return Math.round((performance.now() - a) / 6); }, [su, P, t, cam]);
    const f = path.join(out, 'gl-' + id + '-' + name + '.png'); await (await p.$('.stage')).screenshot({ path: f }); console.log(f + '  ' + ms + ' ms/frame (software rendering)');
  };
  for (const su of list) await shot(su, (su || 'all') + (W < 500 ? '-phone' : ''));
  if (A.includes('--orbit')) for (const [k, c] of [['left', [-0.9, 0.1]], ['right', [0.9, 0.1]], ['top', [0, 0.7]], ['close', [0.25, -0.1, 0.6]]]) await shot(list[0], list[0] + '-' + k, c);
  process.exitCode = bad ? 1 : 0;
} finally { await b.close(); }
