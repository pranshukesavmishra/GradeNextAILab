/* art.mjs scene.js out.png [W H cols] : scene.js calls show(name, build, opts, t) */
import fs from 'fs'; import { launch } from '/home/user/GradeNextAILab/smartlab/harness.mjs';
const [,, f, out, W = 640, H = 480, cols = 2] = process.argv, D = '/home/user/GradeNextAILab/smartlab/';
const b = await launch(), page = await b.newPage({ viewport: { width: W * cols, height: 1200 } }); page.on('pageerror', e => console.log('ERR', e.message, (e.stack || '').split('\n')[1])); page.on('console', m => { if (m.type() !== 'debug') console.log(m.text().slice(0, 600)); });
await page.goto('about:blank'); for (const s of ['three.bundle.js', 'lab-core.js', 'kit-ms.js', 'gl3.js', 'a3-g7d.js']) await page.addScriptTag({ content: fs.readFileSync(D + s, 'utf8') });
const code = fs.readFileSync(f, 'utf8'), n = (code.match(/\bshow\(/g) || []).length;
await page.evaluate(async ([code, W, H, cols, n]) => {
  const L = window.InsightLab, G = window.GL3; document.body.innerHTML = `<canvas id="d" width="${W * cols}" height="${H * Math.ceil(n / cols)}" style="display:block"></canvas>`; const ctx = document.getElementById('d').getContext('2d'); let k = 0;
  const show = (name, build, o, t) => { const S = { p: {}, ta: t || 1, cam: L.Camera({ fov: .8 }) }, g = { ctx, w: W, h: H, labels: true, theme: { text: '#fff' }, quality: 1, handle() {} }, x = k % cols * W, y = Math.floor(k / cols) * H; k++; const t0 = performance.now(), sc = G.scene(S, name, build, o); const t1 = performance.now(); ctx.save(); ctx.translate(x, y); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); G.draw(g, S, sc, { bg: (o && o.bg) || '#8FA6B4' }); ctx.fillStyle = '#fff'; ctx.font = '13px sans-serif'; ctx.fillText(name + ' · build ' + Math.round(t1 - t0) + ' ms', 10, H - 10); ctx.restore(); };
  new Function('show', 'A', code)(show, window.A3_7D);
}, [code, +W, +H, +cols, n]);
await (await page.$('#d')).screenshot({ path: out }); await b.close();
