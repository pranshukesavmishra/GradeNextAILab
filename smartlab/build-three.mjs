/* Bundles three.js (the version app/ pins) into one classic script, three.bundle.js, exposing
   window.THREE. Run after `npm ci` in app/ and only when the three version changes:
     node build-three.mjs */
import { createRequire } from 'module'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), app = path.join(here, '../app');
const esbuild = createRequire(path.join(app, 'package.json'))('esbuild');
await esbuild.build({
  stdin: { contents: `
    import * as T from 'three';
    import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
    import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
    window.THREE = Object.assign({}, T, { RoundedBoxGeometry, mergeGeometries, mergeVertices });`, resolveDir: app, loader: 'js' },
  bundle: true, minify: true, format: 'iife', target: 'es2020', legalComments: 'inline', outfile: path.join(here, 'three.bundle.js')
});
console.log('three.bundle.js written');
