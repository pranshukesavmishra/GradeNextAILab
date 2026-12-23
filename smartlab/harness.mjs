/* harness.mjs — what every check shares: a browser that can draw WebGL, a preview page of its own
   (so checks may run side by side), and a way to run a lab to a given time that does not depend on
   how fast the machine is. */
import { chromium } from 'playwright'; import fs from 'fs';
export const GLARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
/* labs ask for a prediction before they run; a check has none to give (pageshot shows the question) */
export const launch = async ask => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: GLARGS }), make = b.newPage.bind(b);
  /* a busy machine opens a page slowly: that is not a fault of the lab, so opening may take two minutes */
  b.newPage = async o => { const p = await make(o); p.setDefaultNavigationTimeout(120000); if (!ask) await p.addInitScript(() => { window.__NO_ASK = true; }); return p; };
  return b;
};
export function preview() {
  const f = '_preview-' + process.pid + '.html';
  fs.writeFileSync(f, '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + fs.readFileSync('index.html', 'utf8') + '</body></html>');
  const gone = () => { try { fs.unlinkSync(f); } catch (e) { /* already gone */ } };
  process.on('exit', gone); ['SIGINT', 'SIGTERM'].forEach(s => process.on(s, () => process.exit(130)));
  return 'file://' + process.cwd() + '/' + f;
}
/* in every page: __run(params, seconds) = a fresh run from t = 0 in fixed 0.05 s steps, then drawn.
   low = the cheap drawing tier, for sweeps that compare pictures rather than show them to anyone */
export async function ready(page, low) {
  await page.evaluate(low => {
    if (low && window.GL3) window.GL3.low(true); if (window.__FX) window.__FX.pin = 1;
    const frame = window.__frame = () => new Promise(r => requestAnimationFrame(() => r()));
    window.__run = async (p, secs) => {
      const R = window.__R, S = R.S, def = R.def; R.playing = false;
      Object.keys(S.p).forEach(k => delete S.p[k]); Object.assign(S.p, def.params, p); S.t = 0; S.cam = null; S.camFor = null;
      if (def.setup) def.setup(S);
      for (let k = 0; k < Math.round(secs / 0.05); k++) { if (def.step) def.step(S, 0.05); S.t += 0.05; }
      await frame(); await frame();
    };
  }, !!low);
}
export async function open(b, url, id, width, height, low) {
  const page = await b.newPage({ viewport: { width, height } }), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && /WebGL|THREE|shader/i.test(m.text())) errs.push(m.text().slice(0, 300)); });
  await page.goto(url + '?grade=6#' + id);
  await page.waitForFunction(i => window.__R && window.__R.def && window.__R.def.id === i, id, { timeout: 120000 }).catch(() => {});
  await ready(page, low); return { page, errs };
}
