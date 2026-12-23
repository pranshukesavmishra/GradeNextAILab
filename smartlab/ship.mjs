/* ship.mjs — the fast ship check for one Grades 6–8 lab (docs/FAST_BUILD_PLAN.md §4).

   One command, three passes side by side, contact sheets to look at:
     1. NUMBERS  every problem: set its params, run, read `measure`, and compare it with the
                 bold answer in its `working` (within predict.tol, default 5 %). A problem whose
                 working has no bold number is listed for a human look.
     2. CONTROLS audit.mjs <id> (DOM click-through) and live.mjs <id> --presets (every control in every set-up and preset moves the
                 model), studentchk.mjs (every tab, every prediction), plus a mount of every set-up and preset with no page error and no
                 NaN / undefined / Infinity on the readouts or the equation.
     3. EYES     sheet-<id>-<k>.png (6 tiles a page): every set-up and every preset at 1500 px, and every set-up at
                 390 px, after each has run — open it and look at every tile as the founder would.

   node ship.mjs <labId> [--no-live]      exits 0 only when passes 1 and 2 are clean */
import fs from 'fs'; import { spawn } from 'child_process'; import { launch, preview, open } from './harness.mjs';
const args = process.argv.slice(2), id = args.find(a => !a.startsWith('-')), noLive = args.includes('--no-live');
if (!id) { console.log('usage: node ship.mjs <labId> [--no-live]'); process.exit(2); }
const t0 = Date.now(), url = preview(), b = await launch(); let fails = 0; const fail = m => { fails++; console.log('FAIL     ' + m); };
const errs = [], first = await open(b, url, id, 1500, 1050); errs.push(first.errs);
const meta = await first.page.evaluate(i => {
  const def = (window.__REG || []).find(d => d.id === i); if (!def) return null;
  const su = (def.controls || []).flatMap(g => g.items || []).find(it => it.key === 'setup');
  return { name: def.name, setups: su ? su.options.map(o => ({ value: o.value, label: o.label })) : [{ value: null, label: '(single)' }],
           presets: (def.presets || []).map(x => x.name || x.label || ''), problems: (def.problems || []).length };
}, id);
if (!meta) { console.log('no lab called ' + id); await b.close(); process.exit(2); }
console.log(`ship ${id} — ${meta.name}: ${meta.setups.length} set-ups, ${meta.presets.length} presets, ${meta.problems} problems`);

/* ---------- 2. CONTROLS, in processes of their own, while the pictures are taken ---------- */
const sub = a => new Promise(res => { const c = spawn('node', a); let out = ''; c.stdout.on('data', d => out += d); c.stderr.on('data', d => out += d); c.on('close', status => res({ status, out })); });
const auditing = sub(['audit.mjs', id]), student = sub(['studentchk.mjs', id]), living = noLive ? [] : [0, 1].map(k => sub(['live.mjs', id, '--presets', '--shard', k + '/2']));

/* ---------- 1. NUMBERS ---------- */
const nums = s => [...s.replace(/(\d),(\d{3})/g, '$1$2').replace(/−/g, '-').matchAll(/-?\d+(?:\.\d+)?(?:\s*[×x]\s*10\^?(-?\d+))?/g)]
  .map(m => { let v = parseFloat(m[0]); if (m[1]) v *= Math.pow(10, +m[1]); return v; });
const scale = s => /billion/i.test(s) ? 1e9 : /million/i.test(s) ? 1e6 : /thousand/i.test(s) ? 1e3 : 1;
async function problem(page, k) {
  const r = await page.evaluate(async k => {
    const R = window.__R, pr = R.def.problems[k]; await window.__run(pr.params || {}, 1.4);
    let m; try { m = +pr.measure(R.S); } catch (e) { return { err: e.message }; }
    const bold = [...String(pr.working || '').matchAll(/<b>(.*?)<\/b>/g)].map(x => x[1].replace(/<[^>]*>/g, ''));
    return { m, bold, tol: (pr.predict && pr.predict.tol) || 0.05, label: pr.predict ? pr.predict.label + ' (' + (pr.predict.unit || '') + ')' : '?' };
  }, k);
  if (r.err) return fail(`problem ${k}: measure throws — ${r.err}`);
  if (!isFinite(r.m)) return fail(`problem ${k}: measure is ${r.m}`);
  // the answer is the last bold run that holds a number; "a–b" is a range
  const ans = r.bold.map(s => ({ s, v: nums(s).map(v => v * scale(s)) })).filter(x => x.v.length).pop();
  if (!ans) return console.log(`look     problem ${k}: ${r.label} = ${r.m.toPrecision(5)} — no bold number in its working`);
  const lo = Math.min(...ans.v.slice(0, 2)), hi = Math.max(...ans.v.slice(0, 2)), ok =
    (ans.v.length >= 2 && /[–-]|to/.test(ans.s) ? r.m >= lo * (1 - r.tol) - 1e-12 && r.m <= hi * (1 + r.tol) + 1e-12 : false) ||
    ans.v.some(v => Math.abs(r.m - v) <= Math.abs(v) * r.tol + 1e-12);
  if (ok) console.log(`ok       problem ${k}: ${r.label} = ${r.m.toPrecision(5)} ≈ "${ans.s}"`);
  else fail(`problem ${k}: ${r.label} measures ${r.m.toPrecision(5)} but the working says "${ans.s}" (tol ${r.tol})`);
}

/* ---------- pictures: each after 2.2 s of the lab's own time, whatever the machine's speed ---------- */
const tiles = [];
async function snap(page, at, label, how) {
  const r = await page.evaluate(async how => {
    const def = window.__R.def; await window.__run(Object.assign({}, how.preset != null ? def.presets[how.preset].params : {}, how.setup != null ? { setup: how.setup } : {}), 2.2);
    // the page's sync is what a student's click would have done
    await window.__frame(); await new Promise(r => setTimeout(r, 120)); await window.__frame();
    const txt = [...document.querySelectorAll('.readouts, .eq')].map(e => e.textContent).join(' '), el = document.querySelector('.stagepanel') || document.querySelector('.stage');
    const bar = document.querySelector('.topbar'); if (bar) bar.style.position = 'static';       // a sticky bar would lie over the headline
    const rc = el.getBoundingClientRect();
    return { bad: (txt.match(/NaN|undefined|Infinity/) || [])[0] || null, clip: { x: rc.x + scrollX, y: rc.y + scrollY, width: rc.width, height: rc.height }, over: document.documentElement.scrollWidth > innerWidth + 1 };
  }, how);
  if (r.bad) fail(`${label}: "${r.bad}" on the readouts or the equation`);
  if (r.over) fail(`${label}: page scrolls sideways`);
  const png = await page.screenshot({ clip: r.clip, fullPage: true });
  tiles[at] = { label, png: png.toString('base64'), narrow: page.viewportSize().width < 500 };
}
const wideJobs = [], phoneJobs = []; let at = 0;
for (let k = 0; k < meta.problems; k++) wideJobs.push(pg => problem(pg, k));
for (const s of meta.setups) { const i = at++; wideJobs.push(pg => snap(pg, i, 'set-up · ' + s.label, { setup: s.value })); }
for (let k = 0; k < meta.presets.length; k++) { const i = at++; wideJobs.push(pg => snap(pg, i, 'preset · ' + meta.presets[k], { preset: k })); }
for (const s of meta.setups) { const i = at++; phoneJobs.push(pg => snap(pg, i, '390 px · ' + s.label, { setup: s.value })); }
const laptopJobs = []; for (const s of meta.setups) { const i = at++; laptopJobs.push(pg => snap(pg, i, '1280 px, a small laptop (narrow stage) · ' + s.label, { setup: s.value })); }
const work = async (jobs, page) => { while (jobs.length) await jobs.shift()(page); };
const second = await open(b, url, id, 1500, 1050); errs.push(second.errs);
await Promise.all([work(wideJobs, first.page), work(wideJobs, second.page).then(() => second.page.close())]);
await first.page.close(); const ph = await open(b, url, id, 390, 844); errs.push(ph.errs); await work(phoneJobs, ph.page); await ph.page.close();
const lt = await open(b, url, id, 1280, 800); errs.push(lt.errs); await work(laptopJobs, lt.page); await lt.page.close();
[...new Set(errs.flat())].forEach(e => fail('page error: ' + e));

{ const { out, status } = await student; if (status) out.split('\n').filter(l => l.trim()).forEach(l => fail('student: ' + l)); else console.log('ok       student: ' + out.trim()); }
{ const { out } = await auditing, bad = out.split('\n').filter(l => /^(ERROR|DEAD|WIRING|[A-Z]+ +)/.test(l) && !/^CLEAN/.test(l) && l.trim());
  if (/CLEAN/.test(out)) console.log('ok       audit: ' + out.trim().split('\n').pop());
  else { bad.forEach(l => fail('audit: ' + l.trim())); if (!bad.length) fail('audit: ' + out.trim().split('\n').pop()); } }
for (const lv of await Promise.all(living)) {
  lv.out.split('\n').filter(l => /^(DEAD|ERROR|PAGEERROR)/.test(l)).forEach(l => fail('live: ' + l));
  console.log((lv.status === 0 ? 'ok       ' : 'FAIL     ') + 'live: ' + lv.out.trim().split('\n').pop()); if (lv.status !== 0 && !/DEAD|ERROR/.test(lv.out)) fails++;
}

/* ---------- 3. EYES: the contact sheets, six stage tiles (or eight phone tiles) a page ---------- */
const sheet = await b.newPage({ viewport: { width: 1800, height: 1000 } });
const pages = [], wide = tiles.filter(t => !t.narrow), phone = tiles.filter(t => t.narrow);
for (let i = 0; i < wide.length; i += 6) pages.push(wide.slice(i, i + 6));
for (let i = 0; i < phone.length; i += 8) pages.push(phone.slice(i, i + 8));
fs.readdirSync('.').filter(f => f.startsWith('sheet-' + id + '-')).forEach(f => fs.unlinkSync(f));
for (let k = 0; k < pages.length; k++) {
  await sheet.setContent(`<html><body style="margin:0;background:#05080F;color:#E7EDFB;font:15px system-ui;padding:12px">
  <h2 style="margin:4px 0 10px">${meta.name} <span style="color:#98A6C6;font-weight:400">· ${id} · sheet ${k + 1}/${pages.length}</span></h2>
  <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start">${pages[k].map(t =>
    `<figure style="margin:0;width:${t.narrow ? 420 : 880}px"><img style="width:100%;border:1px solid #1A2439" src="data:image/png;base64,${t.png}"><figcaption style="color:#98A6C6;margin-top:3px">${t.label}</figcaption></figure>`).join('')}</div></body></html>`);
  await sheet.waitForTimeout(200);
  await sheet.screenshot({ path: `sheet-${id}-${k + 1}.png`, fullPage: true });
}
await b.close();
console.log(`sheets   sheet-${id}-1..${pages.length}.png — ${tiles.length} tiles: look at every one`);
console.log((fails ? `SHIP-FAIL — ${fails} problem(s)` : 'SHIP-CLEAN — numbers, controls and mounts; now look at the sheets') + ` (${Math.round((Date.now() - t0) / 1000)} s)`);
process.exit(fails ? 1 : 0);
