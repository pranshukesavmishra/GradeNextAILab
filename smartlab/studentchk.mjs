/* studentchk.mjs — works a lab the way a student does, which no other check did until a critic did it by hand:
     TABS     click every experiment tab: the deck must hold that experiment's own controls, and no other's, and the
              guided step and the problem shown must belong to it until the student has begun one;
     OPENS    a lab with predictions opens on its first tab;
     PREDICT  answer, run to the result, for every option: the bar keeps the words the student chose, the
              answer is one of the options offered; then move every control: never someone else's words.
     PROBLEM  commit every problem from every tab, with a slider pushed to its end: the apparatus must give
              the same answer as on the problem's own conditions, never a dash and never an error.
     WALK     press Next through the guided steps: a step that asks first holds still until answered.
     DECK/OFF click every choice and every idea under "Try this", the camera left where it is: the deck shows the controls that
              belong to the choice, and no gold ring opens outside the stage (at 1300 px; the tabs also at 390 and 1280);
     RING     pull every gold ring before and after a run.
     AFRESH   move everything, then Reset: the question is open again, over a stage that does not answer it already.
     WORDS    every word painted or written is read: never NaN, Infinity or undefined.
   node studentchk.mjs [labId] [--shard 0/3]      exits 0 only when clean */
import { launch, preview, ready, printed } from './harness.mjs';
const only = process.argv[2] && !process.argv[2].startsWith('-') ? process.argv[2] : null, sh = process.argv.indexOf('--shard'), [sk, sn] = sh > 0 ? process.argv[sh + 1].split('/').map(Number) : [0, 1], url = preview(), b = await launch(true); let walked = 0, pulled = 0, chose = 0, bad = 0, sums = 0, preds = 0;
const page = await b.newPage({ viewport: { width: 1300, height: 900 } }), errs = []; page.on('pageerror', e => errs.push(e.message));
/* every word the page paints is read: a student must never meet NaN or undefined, least of all as a tab opens */
await page.addInitScript(() => { window.__ILL = new Set(); const P = CanvasRenderingContext2D.prototype; ['fillText', 'strokeText'].forEach(n => { const f = P[n]; P[n] = function (t) { if (/\bNaN\b|\bundefined\b|^\W*null\W*$|\bInfinity\b|\[object/.test(String(t))) window.__ILL.add(String(t).slice(0, 80)); return f.apply(this, arguments); }; }); });
await page.goto(url); await page.waitForFunction(() => window.__R && window.__R.def); await ready(page, true);
const ids = await page.evaluate(o => (window.__REG || []).filter(d => (!o || d.id === o) && ((d.controls || []).some(g => g.items.some(i => i.key === 'setup')) || (d.problems || []).length)).map(d => d.id), only).then(a => a.filter((x, i) => i % sn === sk));
for (const id of ids) {
  await page.evaluate(i => { const n = document.querySelector('.navbtn[data-sim="' + i + '"]'); if (n) n.click(); }, id);
  await page.waitForFunction(i => window.__R.def && window.__R.def.id === i && window.__R.S, id, { timeout: 60000 });
  const r = await page.evaluate(async () => {
    const out = [], wait = ms => new Promise(q => setTimeout(q, ms)), R = window.__R, def = R.def, frame = () => new Promise(q => requestAnimationFrame(() => q())), items = [].concat(...def.controls.map(g => (g.items || []).map(i => ({ i, g })))), su = (items.find(x => x.i.key === 'setup') || { i: { options: [] } }).i;
    const tabs = () => [...document.querySelectorAll('.xtabs button')], bar = () => R.nodes.ask, text = () => (bar().textContent || '');
    if (def.predict && Object.keys(def.predict).length && String(def.params.setup) !== String(su.options[0].value)) out.push('OPENS    on "' + def.params.setup + '", not on its first tab "' + su.options[0].value + '"');
    let asked = 0; const ill = window.__ILL, read = where => { const dom = [R.nodes.readouts, R.nodes.eq, bar()].filter(Boolean).map(n => n.textContent.match(/.{0,30}(\bNaN|\bundefined|Infinity\b|\[object).{0,20}/)).filter(Boolean).map(m => m[0]); [...ill, ...dom].forEach(t => out.push('WORDS    ' + where + ' shows "' + t + '"')); ill.clear(); }; ill.clear();
    for (let k = 0; k < Math.max(1, tabs().length); k++) { if (tabs().length) { tabs()[(k + 1) % tabs().length].click(); await frame(); ill.clear(); tabs()[k].click(); } R.playing = false; await wait(90); await frame(); read((tabs().length ? 'tab ' + (k + 1) : 'the lab') + ', before its first step,'); }
    if (tabs().length) for (let k = 0; k < su.options.length; k++) {
      tabs()[k].click(); await frame();
      const S = R.S, P = S.p.setup, want = items.filter(x => x.i.key !== 'setup' && !(x.g.when && !x.g.when(S)) && !(x.i.when && !x.i.when(S))).map(x => x.i.key).sort().join(), got = [...document.querySelectorAll('.ctl')].map(c => c.dataset.key).filter(q => q && q !== 'setup').sort().join();
      if (String(P) !== String(su.options[k].value)) out.push('TABS     tab ' + (k + 1) + ' did not open its experiment');
      { let cur = def.params.setup; const own = (def.walkthrough || []).map(st => (cur = st.params && st.params.setup != null ? st.params.setup : cur)), po = (def.problems || []).map(q => q.params && q.params.setup != null ? q.params.setup : def.params.setup);      // nothing begun yet: the panels follow the tab
        if (R.nodes.wt && own.some(v => String(v) === String(P)) && String(own[R.wtIndex]) !== String(P)) out.push('TABS     tab ' + (k + 1) + ' shows a guided step of another experiment');
        if (R.nodes.prob && po.some(v => String(v) === String(P)) && String(po[R.probIndex]) !== String(P)) out.push('TABS     tab ' + (k + 1) + ' shows a problem of another experiment');
        if (R.nodes.prob && po.length && !po.some(v => String(v) === String(P)) && R.nodes.prob.querySelector('.prob-q')) out.push('TABS     tab ' + (k + 1) + ' has no problem, yet shows one of another experiment'); }
      if (want !== got) out.push('TABS     "' + P + '" shows the controls [' + got + '], should be [' + want + ']');
      if (!R.ask || !R.ask.P) continue;
      if (R.nodes.prob && !R.probBegun && R.ask.state === 'ask' && R.nodes.prob.dataset.wait !== '1') out.push('PREDICT  "' + P + '" asks, but the problem beside it could tell');
      const labels = () => { const o = R.ask.P.options; return (typeof o === 'function' ? o(R.S) : o).map(q => q.label); };
      for (let m = 0; m < labels().length; m++) {
        tabs()[(k + 1) % su.options.length].click(); await frame(); tabs()[k].click(); await frame();
        const said = labels()[m], btn = [...bar().querySelectorAll('.ask-opt')][m]; if (!btn) { out.push('PREDICT  "' + P + '" did not ask'); break; }
        btn.click(); R.playing = false; asked++;
        if (!text().includes(said)) out.push('PREDICT  "' + P + '" did not keep the words "' + said + '"');
        let n = 0; for (; n < 2400 && !R.ask.P.done(R.S); n++) { def.step(R.S, 0.05); R.S.t += 0.05; }
        if (m === 0) {
          const ans = typeof R.ask.P.answer === 'function' ? R.ask.P.answer(R.S) : R.ask.P.answer, o = typeof R.ask.P.options === 'function' ? R.ask.P.options(R.S) : R.ask.P.options;
          if (n >= 2400) { if (!R.ask.P.now) out.push('PREDICT  "' + P + '" shows no result in two minutes at the default settings'); }   // `now` = it waits for the student to act
          else if (!o.some(q => q.v === ans)) out.push('PREDICT  "' + P + '" answers "' + ans + '", which is not an option');
        }
        await frame(); await frame(); if (/undefined|NaN|\bnull\b/.test(text())) out.push('PREDICT  "' + P + '" says ' + text().slice(0, 90));
        /* move one control after answering: the student's words, or a new question; never other words */
        const c = [...document.querySelectorAll('.ctl')].filter(q => q.dataset.key !== 'setup'), t = c[m % Math.max(1, c.length)]; if (!t) continue;
        const rg = t.querySelector('input[type=range]'), bs = [...t.querySelectorAll('.seg button')];
        for (const hi of [true, false]) {
          if (rg) { rg.value = hi ? rg.max : rg.min; rg.dispatchEvent(new Event('input', { bubbles: true })); } else if (bs.length) bs[hi ? bs.length - 1 : 0].click();
          await frame(); await frame();
          if (R.ask.state !== 'ask' && R.ask.state !== 'again' && R.ask.P && !text().includes(said)) out.push('PREDICT  "' + P + '" after moving ' + t.dataset.key + ' the bar no longer says "' + said + '": ' + text().slice(0, 90));
        }
      }
    }
    /* every choice on the deck and every idea under "Try this", taken by a click as a student does, with the camera left where it is:
       the deck shows the controls that belong to the choice, and no ring opens outside the stage */
    let chose = 0; { const cv = () => document.querySelector('.stage canvas'), wantNow = () => items.filter(x => x.i.key !== 'setup' && !(x.g.when && !x.g.when(R.S)) && !(x.i.when && !x.i.when(R.S))).map(x => x.i.key).sort().join(), gotNow = () => [...document.querySelectorAll('.ctl')].map(c => c.dataset.key).filter(q => q && q !== 'setup').sort().join();
      for (let k = 0; k < Math.max(1, tabs().length); k++) {
        const home = async () => { if (tabs().length) { tabs()[(k + 1) % tabs().length].click(); await frame(); tabs()[k].click(); await frame(); } Object.assign(R.S.p, def.params, tabs().length ? { setup: su.options[k].value } : {}); R.S.t = 0; if (def.setup) def.setup(R.S); await wait(90); await frame(); await frame(); };
        const out0 = () => (R.handles || []).filter(h => h.x < 2 || h.y < 2 || h.x > cv().clientWidth - 2 || h.y > cv().clientHeight - 2).map(h => h.id);
        const still = async () => { let a = '', same = 0; for (let n = 0; n < 240 && same < 4 && out0().length; n++) { await frame(); const c = JSON.stringify((R.handles || []).map(h => [Math.round(h.x), Math.round(h.y)])); same = c === a ? same + 1 : 0; a = c; } return out0(); };      // a camera that glides is given time to arrive
        await home(); const was = await still(), list = () => [...document.querySelectorAll('.ctl')].filter(c => c.dataset.key !== 'setup').flatMap(c => [...c.querySelectorAll('.seg button')].map(b => ({ b, name: c.dataset.key + ' = ' + b.textContent.trim() }))).concat([...document.querySelectorAll('.preset')].filter(b => !b.hidden).map(b => ({ b, name: 'Try this: ' + b.textContent.trim() })));
        if (was.length) out.push('OFF      ' + (tabs().length ? 'tab ' + (k + 1) : 'the lab') + ' opens with a ring outside the stage: ' + was.join(', '));
        for (const name of list().map(q => q.name)) { await home(); const it = list().find(q => q.name === name); if (!it) continue; it.b.click(); chose++; R.playing = false; await wait(90); for (let n = 0; n < 3; n++) await frame();
          const w = wantNow(), g = gotNow(), off = (await still()).filter(h => !was.includes(h)); if (w !== g) out.push('DECK     ' + (tabs().length ? 'tab ' + (k + 1) + ', ' : '') + '"' + name + '" leaves the controls [' + g + '], should be [' + w + ']');
          read((tabs().length ? 'tab ' + (k + 1) + ', ' : '') + '"' + name + '"');
          if (off.length) out.push('OFF      ' + (tabs().length ? 'tab ' + (k + 1) + ', ' : '') + '"' + name + '" puts a ring outside the stage: ' + off.join(', ')); }
      } }
    /* every ring on the stage, taken hold of before a run, after one, and while paused: nothing may break in the student's hand */
    let pulled = 0; if (def.onDrag) { const boom = [], hear = e => boom.push(e.message); window.addEventListener('error', hear);
      for (let k = 0; k < Math.max(1, tabs().length); k++) for (const ran of [false, true]) {
        if (tabs().length) { tabs()[(k + 1) % tabs().length].click(); await frame(); tabs()[k].click(); await frame(); }
        Object.assign(R.S.p, def.params, tabs().length ? { setup: su.options[k].value } : {}); R.S.t = 0; if (def.setup) def.setup(R.S); await frame();      // the lab's own settings, not what the checks above left
        const o = bar() && bar().querySelector('.ask-opt'); if (o) o.click(); R.playing = false; if (ran && def.step) for (let n = 0; n < 560; n++) { def.step(R.S, 0.05); R.S.t += 0.05; } await frame(); await frame();
        for (const h of (R.handles || []).slice()) { pulled++; boom.length = 0; const go = (dx, dy, phase) => { try { def.onDrag(R.S, { id: h.id, x: h.x + dx, y: h.y + dy, dx, dy, phase }); } catch (e) { boom.push(e.message); } };
          go(0, 0, 'start'); await frame(); for (const [x, y] of [[25, -20], [-40, 30]]) { go(x, y, 'move'); await frame(); } for (let n = 0; n < 6 && def.step; n++) { try { def.step(R.S, 0.05); } catch (e) { boom.push(e.message); } R.S.t += 0.05; } await frame(); go(0, 0, 'end'); await frame(); await frame();
          if (boom.length) out.push('RING     ' + (tabs().length ? 'tab ' + (k + 1) : 'the stage') + ', ring "' + h.id + '" ' + (ran ? 'after a run' : 'before a run') + ': ' + boom[0].slice(0, 110)); }
      }
      window.removeEventListener('error', hear); }
    /* Reset, after the hand has moved everything: the question is open again, and what stands on the stage does not answer it already */
    if (tabs().length && def.step) for (let k = 0; k < tabs().length; k++) for (const hi of [true, false]) {
      tabs()[(k + 1) % tabs().length].click(); await frame(); tabs()[k].click(); await frame(); Object.assign(R.S.p, def.params, { setup: su.options[k].value }); R.S.t = 0; if (def.setup) def.setup(R.S); await frame(); if (!R.ask || !R.ask.P) continue;
      const o = bar().querySelector('.ask-opt'), reset = [...document.querySelectorAll('.transport button, .tbtn, button')].find(q => /^↺ Reset$/.test(q.textContent.trim())); if (!o || !reset) continue; R.playing = false;
      const late = () => { const P = R.ask.P; if (R.ask.state !== 'ask') return 'does not ask again'; if (!P || !P.done) return ''; if (P.done(R.S)) return 'asks again over a result that already answers it'; return ''; };
      reset.click(); await frame(); if (late()) { if (hi) out.push('AFRESH   tab ' + (k + 1) + ' ' + late() + ', even with nothing moved'); continue; }
      const keys = [...document.querySelectorAll('.ctl')].filter(c => c.querySelector('input[type=range]')).map(c => c.dataset.key);
      for (const key of [...keys, ...(def.onDrag ? (R.handles || []).map(h => '\u0000' + h.id) : [])]) {
        const q = bar().querySelector('.ask-opt'); if (q) q.click(); R.playing = false; await frame();
        if (key[0] === '\u0000') { const h = (R.handles || []).find(x => x.id === key.slice(1)); if (!h) continue; const go = (dx, dy, phase) => { try { def.onDrag(R.S, { id: h.id, x: h.x + dx, y: h.y + dy, dx, dy, phase }); } catch (e) {} }; go(0, 0, 'start'); go(hi ? 60 : -60, hi ? -45 : 45, 'move'); await frame(); go(hi ? 60 : -60, hi ? -45 : 45, 'end'); }
        else { const c = document.querySelector('.ctl[data-key="' + key + '"] input[type=range]'); if (!c) continue; c.value = hi ? c.max : c.min; c.dispatchEvent(new Event('input', { bubbles: true })); }
        for (let n = 0; n < 40; n++) { def.step(R.S, 0.05); R.S.t += 0.05; } await frame(); reset.click(); await frame(); const w = late();
        if (w) { out.push('AFRESH   tab ' + (k + 1) + ', after ' + (key[0] === '\u0000' ? 'ring "' + key.slice(1) + '"' : key) + ' is moved, Reset ' + w); tabs()[(k + 1) % tabs().length].click(); await frame(); tabs()[k].click(); await frame(); Object.assign(R.S.p, def.params, { setup: su.options[k].value }); R.S.t = 0; if (def.setup) def.setup(R.S); await frame(); }
      }
    }
    /* the problems, from wherever the student happens to be */
    const box = R.nodes.prob, ps = def.problems || [], marks = []; let sums = 0;
    if (box && ps.length) {
      const nav = k => { const go = [...box.querySelectorAll('button')].find(q => q.textContent === 'Go to the problems'); if (go) go.click(); [...box.querySelectorAll('.wt-nav button')][k].click(); }, commit = () => { box.querySelector('.prob-num').value = '1'; [...box.querySelectorAll('.prob-input button')].find(b => b.textContent === 'Commit').click(); const u = box.querySelectorAll('.prob-cell u')[1]; return u ? u.textContent.trim() : 'nothing at all'; };
      const push = () => { const rg = [...document.querySelectorAll('.ctl input[type=range]')][0]; if (rg) { rg.value = rg.max; rg.dispatchEvent(new Event('input', { bubbles: true })); } };
      const fresh = k => { nav(ps.length > 1 && R.probIndex === ps.length - 1 && k ? 0 : 1); for (let n = 0; n < 40 && R.probIndex !== k; n++) nav(R.probIndex < k ? 1 : 0); };      // away and back: problem k, on its own conditions
      for (let k = 0; k < ps.length; k++) {
        fresh(k); const at = R.probIndex, want = commit(); sums++; { const q = ps[at]; marks.push({ at, m: R.probTruth, label: q.predict.label, tol: q.predict.tol || 0.05, bold: [...String(q.working || '').matchAll(/<b>(.*?)<\/b>/g)].map(x => x[1].replace(/<[^>]*>/g, '')) }); }
        if (/^(—|nothing|NaN)/.test(want)) out.push('PROBLEM  ' + (at + 1) + ' gives "' + want + '" on its own conditions');
        for (let t = 0; t < Math.max(1, tabs().length); t++) { fresh(k); if (tabs().length) tabs()[t].click(); push(); const got = commit(); sums++; if (got !== want) out.push('PROBLEM  ' + (at + 1) + ' gives "' + got + '" from ' + (tabs().length ? 'tab ' + (t + 1) : 'a moved slider') + ', but "' + want + '" on its own conditions'); }
        if (!(k % 3)) await frame();
      }
    }
    read('a problem or a pulled ring');
    /* the guided steps: one that asks first waits, and runs when the student reveals the answer or presses Play */
    const wt = R.nodes.wt, W = def.walkthrough || []; let steps = 0;
    if (wt && W.length && def.step) for (let k = 0; k < W.length; k++) {
      wt.querySelectorAll('.wt-nav button')[1].click(); const st = W[R.wtIndex]; if (!st.ask || !st.params) continue; steps++;
      await frame(); await frame(); if (!st.live && (R.playing || R.S.t > 0)) out.push('WALK     "' + st.title + '" runs before the student has answered');
      const b = [...wt.querySelectorAll('button')].find(q => q.textContent === 'Reveal answer'); if (!b) { out.push('WALK     "' + st.title + '" has no way to see the answer'); continue; }
      const shut = () => ['idea', 'notes'].every(n => { const q = n === 'idea' ? (R.nodes.idea || {}).body : R.nodes.notes; return !q || q.dataset.wait === '1'; });
      if (!shut()) out.push('WALK     "' + st.title + '" asks, but the idea beside it tells');
      if (tabs().length > 1 && k === 0) { const o = tabs().find(t => t.getAttribute('aria-pressed') !== 'true'); o.click(); await frame(); await frame(); if (wt.querySelector('.wt-held')) out.push('WALK     a tab was opened, yet the step still says it is waiting'); wt.querySelectorAll('.wt-nav button')[0].click(); wt.querySelectorAll('.wt-nav button')[1].click(); await frame(); [...wt.querySelectorAll('button')].find(q => q.textContent === 'Reveal answer').click(); if (!R.playing || shut()) out.push('WALK     "' + st.title + '" does not open after Reveal'); continue; }
      if (st.live && !R.playing) out.push('WALK     "' + st.title + '" is live but stands still');   // Play would pause a step that is already running
      if (st.live || k % 2) b.click(); else R.nodes.playBtn.click(); if (!R.playing) out.push('WALK     "' + st.title + '" does not run when asked to'); if (wt.querySelector('.wt-held')) out.push('WALK     "' + st.title + '" still says it is waiting');
    }
    return { marks, chose, out: [...new Set(out)], asked, sums, steps, pulled };
  });
  r.marks.forEach(q => { const w = printed(q.bold, q.m, q.tol), any = q.bold.some(v => { return [v, v.replace(/[bm]illion|thousand/gi, '')].some(x => { const u = printed([x], q.m, q.tol); return u.ans && u.ok; }) || q.m === 0 && /zero/i.test(v); }); if (!w.ok && !any) r.out.push('PROBLEM  ' + (q.at + 1) + ' (' + q.label + ') marks its own printed answer "' + w.ans.s + '" wrong: from a clean start the lab gives ' + (+q.m).toPrecision(5)); });
  /* the same tabs on a phone and on a small laptop: every gold ring that is offered can be reached */
  for (const [w, h] of [[390, 844], [1280, 720]]) {
    await page.setViewportSize({ width: w, height: h }); const lost = await page.evaluate(async () => {
      const R = window.__R, frame = () => new Promise(q => requestAnimationFrame(() => q())), tabs = [...document.querySelectorAll('.xtabs button')], cv = () => document.querySelector('.stage canvas'), L = []; if (!R.def.onDrag || !cv()) return L;
      const out = () => (R.handles || []).filter(h => h.x < 6 || h.y < 6 || h.x > cv().clientWidth - 6 || h.y > cv().clientHeight - 6).map(h => h.id);
      for (let k = 0; k < Math.max(1, tabs.length); k++) { if (tabs.length) { document.querySelectorAll('.xtabs button')[(k + 1) % tabs.length].click(); await frame(); document.querySelectorAll('.xtabs button')[k].click(); } R.playing = false; await frame(); await frame();
        let a = '', same = 0; for (let n = 0; n < 240 && same < 4 && out().length; n++) { await frame(); const c = JSON.stringify((R.handles || []).map(h => [Math.round(h.x), Math.round(h.y)])); same = c === a ? same + 1 : 0; a = c; } const o = out(); if (o.length) L.push((tabs.length ? 'tab ' + (k + 1) : 'the lab') + ' opens with a ring outside the stage: ' + o.join(', ')); }
      return L; });
    lost.forEach(t => r.out.push('OFF      at ' + w + ' px, ' + t));
  }
  await page.setViewportSize({ width: 1300, height: 900 });
  preds += r.asked; sums += r.sums; walked += r.steps; pulled += r.pulled; chose += r.chose; r.out.forEach(x => { bad++; console.log(x.slice(0, 9) + id + ' · ' + x.slice(9)); });
}
errs.forEach(e => { bad++; console.log('ERROR    ' + e); });
console.log(bad ? `\n${bad} problem(s) in ${ids.length} labs` : `STUDENT OK — ${ids.length} labs, every tab, ${preds} predictions made and kept, ${sums} problem answers marked, ${walked} guided steps waited, ${pulled} rings pulled, ${chose} choices taken`);
await b.close(); process.exit(bad ? 1 : 0);
