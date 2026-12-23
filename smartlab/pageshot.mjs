/* pageshot.mjs — the whole page as a student sees it: node pageshot.mjs <labId>[/setup] <out.png> [width] [height] [full] */
import { launch, preview } from './harness.mjs';
const [,, id, out, w = '1440', h = '900', full] = process.argv, url = preview(), b = await launch(true), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
p.on('pageerror', e => console.log('PAGEERROR', e.message));
await p.goto(url + '?grade=6#' + id); await p.waitForTimeout(3500); await p.screenshot({ path: out, fullPage: !!full }); await b.close();
