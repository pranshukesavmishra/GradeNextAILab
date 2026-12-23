/* ============================================================
   A3 · GRADE 7 UNIT E — the rocks, land and instruments of the Earth labs,
   built on GL3 (docs/GL3_GUIDE.md). window.A3_7E.<name> = (K, o) => object

   rock     a hand specimen of real rock: a broken, sawn or water-worn body
            carrying a SOLID texture, so a grain or a layer seen on one side
            runs through to the next. The texture is computed in three
            dimensions from the rock's own grain sizes (centimetres), once,
            on the graphics card, and then costs no more than a photograph
   slab     the same rock as a flat cut face
   thin     a thin section under crossed polarisers: crystals that grow
   Every random number is seeded; nothing touches three until a stage is drawn.
   ============================================================ */
(function () {
  'use strict';
  const A3 = window.A3_7E = window.A3_7E || {}, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
  const fbm = (x, y, o, s) => { let a = 0.5, t = 0, n = 0; for (let k = 0; k < (o || 4); k++) { t += a * noise(x, y, (s || 0) + k); n += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; } return t / n; };
  const ridge = (x, y, o, s) => { let a = 0.5, t = 0, n = 0, w = 1; for (let k = 0; k < (o || 5); k++) { let v = 1 - Math.abs(2 * noise(x, y, (s || 0) + k) - 1); v *= v * w; w = clamp(v * 1.6, 0, 1); t += a * v; n += a; a *= 0.5; x = x * 2.07 + 5.3; y = y * 2.07 + 11.9; } return t / n; };
  const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  Object.assign(A3, { clamp, lerp, hash, noise, fbm, ridge, smooth: sm, mix3 });

  /* ============================================================
     THE ROCKS — vec4 rock(vec3 p): p in centimetres → colour (as the eye reads it, 0…1) and relief
     ============================================================ */
  const COMMON = `
    float h1(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
    vec3 h3(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
    float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y), mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float fb(vec3 p){ return vn(p) * 0.5 + vn(p * 2.03 + 7.1) * 0.26 + vn(p * 4.1 + 3.7) * 0.14 + vn(p * 8.3 + 1.9) * 0.10; }
    /* crystals: nearest and second nearest seed; id names the crystal, c is the way to its seed */
    vec4 vor(vec3 p, out vec3 id, out vec3 c){ vec3 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; id = vec3(0.0); c = vec3(0.0);
      for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 g = vec3(float(x), float(y), float(z)), o = g + 0.12 + 0.76 * h3(i + g + 11.0) - f; float d = dot(o, o); if (d < a) { b = a; a = d; id = i + g; c = o; } else if (d < b) b = d; }
      a = sqrt(a); b = sqrt(b); return vec4(a, b, b - a, 0.0); }
    vec3 turn(vec3 p, vec3 r){ float a = r.x * 6.283, b = r.y * 6.283; p.xy = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xy; p.yz = mat2(cos(b), -sin(b), sin(b), cos(b)) * p.yz; return p; }
    /* a crystal's flat faces glint: one tone over the whole face, a step at the next */
    float glint(vec3 id, vec3 c){ vec3 r = h3(id + 5.0) - 0.5; return 0.90 + 0.20 * step(0.0, dot(c, r)) * h1(id + 2.0) + 0.06 * h1(id); }
    float bed(float z, float s){ return h1(vec3(floor(z), s, 3.0)); }`;
  const ROCKS = {
    /* loose, wet and unsorted within their own size: what is poured from a cup */
    looseSand: `vec3 id, c; vec4 v = vor(p * 13.0, id, c); float k = h1(id); vec3 q = mix(vec3(0.86, 0.74, 0.52), vec3(0.74, 0.60, 0.40), h1(id + 3.0)); q = mix(q, vec3(0.93, 0.92, 0.88), step(0.76, k)); q = mix(q, vec3(0.30, 0.25, 0.22), step(k, 0.06)); q *= mix(0.45, 1.0, smoothstep(0.0, 0.26, v.z)); return vec4(q, 0.2 + 0.7 * smoothstep(0.6, 0.1, v.x));`,
    looseGravel: `vec3 id, c; vec4 v = vor(p * 1.45, id, c); float k = h1(id + 7.0); vec3 A = vec3(0.60, 0.36, 0.28), B = vec3(0.86, 0.83, 0.77), C = vec3(0.46, 0.49, 0.52), D = vec3(0.68, 0.58, 0.43); vec3 q = k < 0.25 ? A : k < 0.5 ? B : k < 0.75 ? C : D; q *= (0.80 + 0.30 * fb(p * 5.0)) * mix(0.16, 1.0, smoothstep(0.0, 0.20, v.z)); return vec4(q, smoothstep(0.62, 0.1, v.x));`,
    looseMud: `float n = fb(p * 1.6), f = vn(p * 30.0); return vec4(vec3(0.42, 0.40, 0.38) * (0.84 + 0.24 * n + 0.08 * f), 0.5 + 0.10 * n);`,
    looseShells: `vec3 id, c; vec4 v = vor(p * 1.7, id, c); vec3 t = turn(c, h3(id + 4.0)); float r = length(t.xy), k = h1(id + 9.0); vec3 q = mix(vec3(0.95, 0.91, 0.83), vec3(0.88, 0.72, 0.62), k) * (0.86 + 0.16 * sin(atan(t.y, t.x + 0.3) * 24.0)); q *= mix(0.30, 1.0, smoothstep(0.0, 0.16, v.z)) * (0.8 + 0.3 * h1(id)); vec3 j, e; vec4 w = vor(p * 11.0, j, e); q = mix(q, vec3(0.90, 0.85, 0.75) * mix(0.6, 1.0, smoothstep(0.0, 0.2, w.z)), step(0.62, h1(id + 2.0))); return vec4(q, 0.2 + 0.7 * smoothstep(0.55, 0.1, v.x));`,
    /* coarse: every crystal several millimetres: grey glassy quartz, pink and white feldspar, black mica */
    granite: `vec3 id, c; vec4 v = vor(p * 2.3 + 0.35 * vn(p * 5.0), id, c); float k = h1(id + 1.0), g = glint(id, c), n = fb(p * 9.0); vec3 q;
      if (k < 0.30) q = vec3(0.50, 0.50, 0.51) * (0.80 + 0.34 * n); else if (k < 0.62) q = vec3(0.82, 0.60, 0.50) * (0.86 + 0.2 * n); else if (k < 0.87) q = vec3(0.90, 0.87, 0.81) * (0.88 + 0.16 * n); else { q = vec3(0.10, 0.09, 0.09) * (0.8 + 0.9 * vn(c * 14.0)); }
      vec3 j, e; vor(p * 6.5 + 9.0, j, e); if (h1(j) > 0.93) q = vec3(0.09, 0.085, 0.08); q *= g * mix(0.72, 1.0, smoothstep(0.0, 0.10, v.z)); return vec4(q, 0.5 + 0.35 * h1(id + 8.0) + 0.1 * n);`,
    /* the same size of crystal, dark minerals: black-green pyroxene between grey laths of feldspar */
    gabbro: `vec3 id, c; vec4 v = vor(p * 2.5, id, c); vec3 t = turn(c, h3(id + 4.0)); float lath = step(0.52, h1(id + 1.0)), n = fb(p * 10.0); vec3 q = lath > 0.5 ? vec3(0.60, 0.61, 0.60) * (0.84 + 0.10 * step(0.5, fract(t.x * 7.0)) + 0.14 * n) : vec3(0.13, 0.15, 0.13) * (0.75 + 0.9 * n);
      vec3 j, e; vec4 w = vor(p * vec3(6.0, 6.0, 2.6) + 4.0, j, e); if (h1(j) > 0.72) q = vec3(0.68, 0.69, 0.67) * (0.8 + 0.3 * n); q *= glint(id, c) * mix(0.66, 1.0, smoothstep(0.0, 0.08, v.z)); return vec4(q, 0.5 + 0.35 * h1(id + 8.0) + 0.1 * n);`,
    /* crystals too small to see; a few gas holes */
    basalt: `float n = fb(p * 3.0), f = vn(p * 60.0), m = vn(p * 28.0); vec3 q = vec3(0.215, 0.215, 0.225) * (0.80 + 0.36 * n + 0.22 * (f - 0.5) + 0.12 * (m - 0.5)); vec3 id, c; vec4 v = vor(p * 2.0, id, c); float r = 0.10 + 0.20 * h1(id) * h1(id), a = step(0.62, h1(id + 3.0)); float hole = a * smoothstep(r, r * 0.7, v.x); q *= 1.0 - 0.72 * hole; q = mix(q, vec3(0.36, 0.28, 0.21), 0.30 * smoothstep(0.55, 0.75, fb(p * 1.1 + 20.0))); return vec4(q, 0.55 + 0.16 * n + 0.10 * f - 0.5 * hole);`,
    /* no crystals at all: black glass that breaks in shells */
    obsidian: `float a = length(p - vec3(3.1, -2.2, 2.6)), b = length(p - vec3(-3.4, -2.8, -1.0)); float w = mix(sin(a * 7.0 + 0.6 * vn(p)), sin(b * 9.0), smoothstep(-0.6, 0.6, p.x + 0.5 * p.z)); float s = fb(vec3(p.xy * 0.7, p.z * 4.0)); vec3 q = vec3(0.045, 0.042, 0.045) + vec3(0.10, 0.045, 0.028) * smoothstep(0.60, 0.72, s); return vec4(q, 0.5 + 0.10 * w);`,
    /* froth: glass full of gas holes */
    pumice: `vec3 id, c, j, e; vec4 v = vor(p * 3.2 * vec3(1.0, 1.0, 1.5), id, c), w = vor(p * 8.5, j, e); float h = smoothstep(0.42, 0.24, v.x) * step(0.25, h1(id)), h2 = smoothstep(0.42, 0.26, w.x); vec3 q = vec3(0.80, 0.77, 0.71) * (0.86 + 0.2 * fb(p * 2.0)); q *= (1.0 - 0.62 * h) * (1.0 - 0.38 * h2); return vec4(q, 0.8 - 0.55 * h - 0.28 * h2);`,
    /* two sizes of crystal: large white feldspars in a fine grey body */
    porphyry: `float n = fb(p * 4.0), f = vn(p * 55.0); vec3 q = vec3(0.36, 0.34, 0.335) * (0.84 + 0.22 * n + 0.22 * (f - 0.5)); vec3 id, c; vec4 v = vor(p * 1.55, id, c); vec3 t = turn(c, h3(id + 4.0)); float k = max(max(abs(t.x) / 0.36, abs(t.y) / 0.17), abs(t.z) / 0.22) + 0.10 * (vn(p * 9.0) - 0.5), in1 = smoothstep(1.0, 0.94, k) * step(0.24, h1(id)); vec3 w = vec3(0.90, 0.88, 0.83) * (0.86 + 0.14 * step(0.5, fract(t.y * 9.0)) + 0.10 * n) * mix(0.9, 1.0, smoothstep(0.8, 0.5, k));
      vec3 j, e; vec4 v2 = vor(p * 3.1 + 5.0, j, e); vec3 u = turn(e, h3(j + 4.0)); float k2 = max(abs(u.x) / 0.30, max(abs(u.y), abs(u.z)) / 0.10); q = mix(q, vec3(0.10, 0.10, 0.10), smoothstep(1.0, 0.9, k2) * step(0.7, h1(j))); q = mix(q, w, in1); return vec4(q, 0.5 + 0.22 * in1 + 0.10 * f);`,
    /* sand grains cemented together, in beds */
    sandstone: `vec3 id, c; vec4 v = vor(p * 17.0, id, c); float z = p.z + 0.10 * sin(p.x * 0.8) + 0.12 * vn(p * 0.8), b = vn(vec3(z * 3.2, 1.5, 2.5)), l = smoothstep(0.35, 0.65, vn(vec3(z * 9.0, 4.0, 9.0))); float k = h1(id); vec3 q = mix(vec3(0.80, 0.66, 0.46), vec3(0.72, 0.48, 0.31), smoothstep(0.35, 0.75, b)) * (0.90 + 0.12 * l); q = mix(q, vec3(0.90, 0.87, 0.80), step(0.80, k) * 0.7); q = mix(q, vec3(0.36, 0.26, 0.20), step(k, 0.05)); q *= (0.86 + 0.26 * h1(id + 6.0)) * mix(0.60, 1.0, smoothstep(0.0, 0.22, v.z)); return vec4(q, 0.45 + 0.35 * smoothstep(0.55, 0.1, v.x) + 0.18 * l);`,
    /* rounded pebbles set in sand: gravel of an old river */
    conglomerate: `vec3 id, c; vec4 v = vor(p * 0.78 + 0.05 * vn(p * 2.0), id, c); float r = 0.40 + 0.16 * h1(id + 2.0), d = length(turn(c, h3(id)) * vec3(0.86, 1.0, 1.28)) - r; vec3 j, e; vec4 s = vor(p * 15.0, j, e); vec3 q = vec3(0.70, 0.57, 0.41) * (0.80 + 0.34 * h1(j)) * mix(0.60, 1.0, smoothstep(0.0, 0.2, s.z)); float hh = 0.30 + 0.12 * smoothstep(0.5, 0.1, s.x);
      vec3 i2, c2; vec4 w = vor(p * 2.1 + 3.0, i2, c2); float d2 = length(c2) - 0.30 - 0.12 * h1(i2); float k = h1(id + 7.0), k2 = h1(i2 + 7.0); vec3 A = vec3(0.56, 0.31, 0.24), B = vec3(0.82, 0.80, 0.75), C = vec3(0.40, 0.42, 0.44), D = vec3(0.62, 0.52, 0.38), E = vec3(0.34, 0.37, 0.33);
      if (d2 < 0.0 && k2 > 0.35) { vec3 m = k2 < 0.5 ? A : k2 < 0.65 ? B : k2 < 0.82 ? C : D; q = m * (0.85 + 0.25 * fb(p * 5.0)) * smoothstep(0.0, -0.05, d2); hh = 0.45 + 0.4 * smoothstep(0.0, -0.25, d2); }
      if (d < 0.0) { vec3 m = k < 0.2 ? A : k < 0.45 ? B : k < 0.65 ? C : k < 0.85 ? D : E; float st = 0.92 + 0.12 * sin(dot(p, h3(id + 3.0)) * 16.0); q = m * (0.82 + 0.28 * fb(p * 4.0)) * st * mix(0.62, 1.0, smoothstep(0.0, -0.05, d)); hh = 0.5 + 0.5 * smoothstep(0.0, -0.34, d); } return vec4(q, hh);`,
    /* mud pressed into thin sheets */
    shale: `float w = p.z + 0.03 * vn(p * 1.2), b = vn(vec3(w * 9.0, 2.0, 7.0)), f = vn(vec3(p.xy * 0.9, w * 30.0)), l = h1(vec3(floor(w * 7.5 + 0.15 * vn(p * 2.0)), 5.0, 2.0)); vec3 q = mix(vec3(0.30, 0.30, 0.31), vec3(0.44, 0.42, 0.40), b) * (0.80 + 0.28 * f + 0.14 * l); float e = fract(w * 7.5 + 0.15 * vn(p * 2.0)); q *= mix(0.55, 1.0, smoothstep(0.0, 0.10, e)); return vec4(q, 0.35 + 0.42 * l + 0.10 * f - 0.25 * smoothstep(0.12, 0.0, e));`,
    /* lime mud packed with shells and rings of sea-lily stem */
    limestone: `float n = fb(p * 2.6), f = vn(p * 34.0); vec3 q = mix(vec3(0.74, 0.71, 0.64), vec3(0.62, 0.59, 0.53), n) * (0.94 + 0.12 * f); float hh = 0.42 + 0.12 * n; vec3 id, c; vec4 v = vor(p * 1.25, id, c); vec3 t = turn(c, h3(id + 4.0)) / 1.25; float k = h1(id + 9.0), r = length(t.xy * vec2(1.0, 1.25)), S = 0.26 + 0.14 * h1(id + 3.0);
      if (k > 0.45) { float dish = abs(t.z - 1.1 * (r * r) + 0.06) - 0.030, m = smoothstep(0.012, 0.0, dish) * smoothstep(S, S - 0.03, r); float rib = 0.82 + 0.18 * sin(atan(t.y, t.x + 0.20) * 26.0); q = mix(q, vec3(0.93, 0.90, 0.83) * rib, m); hh += 0.40 * m; } else if (k < 0.30) { float R = 0.13, h = 0.16 + 0.1 * k, d = max(length(t.xy) - R, abs(t.z) - h), m = smoothstep(0.012, 0.0, d); float ring = 0.80 + 0.20 * step(0.35, fract(t.z * 22.0)); q = mix(q, vec3(0.88, 0.85, 0.79) * ring * mix(0.45, 1.0, smoothstep(0.03, 0.045, length(t.xy))), m); hh += 0.36 * m; }
      vec3 j, e; vec4 w = vor(p * 4.2 + 2.0, j, e); vec3 u = turn(e, h3(j)); float s2 = smoothstep(0.06, 0.03, abs(u.z - 0.9 * dot(u.xy, u.xy))) * smoothstep(0.34, 0.28, length(u.xy)) * step(0.55, h1(j)); q = mix(q, vec3(0.88, 0.85, 0.78), 0.8 * s2); return vec4(q, hh + 0.12 * s2);`,
    /* chalky tests of tiny sea creatures: soft and white */
    chalk: `float n = fb(p * 2.0), f = vn(p * 40.0); return vec4(vec3(0.94, 0.93, 0.89) * (0.93 + 0.08 * n + 0.05 * (f - 0.5)), 0.5 + 0.15 * n + 0.10 * f);`,
    /* squeezed shale: flat sheets, no longer the old beds */
    slate: `float w = p.z, f = vn(vec3(p.xy * 0.7, w * 24.0)), g = vn(p * 50.0), l = h1(vec3(floor(w * 9.0), 5.0, 2.0)), o = smoothstep(0.42, 0.58, vn(vec3(dot(p, vec3(0.80, 0.0, 0.60)) * 1.3, 8.0, 3.0))); vec3 q = mix(vec3(0.27, 0.30, 0.35), vec3(0.33, 0.35, 0.40), o) * (0.86 + 0.20 * f + 0.08 * g); float e = fract(w * 9.0); q *= mix(0.62, 1.0, smoothstep(0.0, 0.09, e)); return vec4(q, 0.40 + 0.30 * l + 0.06 * g);`,
    /* mica plates all lying one way, wrapped round red garnets */
    schist: `vec3 g, d; vec4 v = vor(p * 0.95 + 3.0, g, d); float R = 0.20 + 0.16 * h1(g + 2.0), a = step(0.42, h1(g)), dd = length(d); float push = a * 0.42 * d.z * smoothstep(0.75, R, dd); float w = p.z + push + 0.10 * vn(p * vec3(1.4, 1.4, 2.0)) + 0.05 * sin(p.x * 2.2 + 2.0 * vn(p * 0.7)); vec3 id, c; vec4 m = vor(vec3(p.xy * 5.0, w * 17.0), id, c); float k = h1(id), l = vn(vec3(w * 7.0, 3.0, 1.0)); vec3 q = mix(vec3(0.50, 0.49, 0.46), vec3(0.72, 0.70, 0.65), l); q = mix(q, vec3(0.16, 0.14, 0.13), step(0.78, k)); q *= 0.72 + 0.60 * k * step(k, 0.78); float hh = 0.35 + 0.35 * k;
      if (a > 0.5) { float gr = smoothstep(R, R - 0.03, dd); vec3 f = h3(floor(normalize(d) * 1.7 + 8.0)); q = mix(q, vec3(0.42, 0.075, 0.09) * (0.65 + 0.75 * f.x), gr); hh = mix(hh, 0.95 + 0.05 * f.y, gr); q *= 1.0 - 0.45 * smoothstep(R + 0.07, R, dd) * (1.0 - gr); } return vec4(q, hh);`,
    /* hotter and deeper: minerals gathered into light and dark bands */
    gneiss: `float w = p.z + 0.30 * sin(p.x * 0.9 + 1.4 * vn(p * 0.55)) + 0.42 * (fb(p * 0.8) - 0.5) + 0.12 * sin(p.x * 2.6 + p.y); float b = smoothstep(0.42, 0.56, vn(vec3(w * 2.3, 6.0, 1.0)) * 0.75 + 0.25 * vn(vec3(w * 6.0, 2.0, 8.0))); vec3 id, c; vec4 v = vor(vec3(p.xy * 3.4, w * 6.5), id, c); float k = h1(id), n = fb(p * 9.0); vec3 lt = k < 0.36 ? vec3(0.62, 0.61, 0.60) : k < 0.66 ? vec3(0.86, 0.70, 0.61) : vec3(0.92, 0.89, 0.84), dk = k < 0.72 ? vec3(0.13, 0.125, 0.125) : vec3(0.42, 0.41, 0.40); vec3 q = mix(lt, dk, b) * (0.84 + 0.28 * n) * glint(id, c) * mix(0.74, 1.0, smoothstep(0.0, 0.10, v.z)); return vec4(q, 0.45 + 0.35 * h1(id + 8.0));`,
    /* limestone baked: a mosaic of sugary calcite, its shells gone; grey veins */
    marble: `vec3 id, c; vec4 v = vor(p * 5.5, id, c); float n = fb(p * 0.8 + 3.0), a = abs(fb(p * vec3(0.75, 0.75, 1.1) + 0.6 * n) - 0.47), ve = smoothstep(0.045, 0.0, a), v2 = smoothstep(0.02, 0.0, abs(fb(p * 1.7 + 9.0) - 0.5)); vec3 q = vec3(0.95, 0.94, 0.92) * (0.90 + 0.12 * h1(id)) ; q = mix(q, vec3(0.50, 0.52, 0.56), 0.62 * ve + 0.22 * v2); q *= mix(0.86, 1.0, smoothstep(0.0, 0.10, v.z)) * (0.97 + 0.08 * step(0.0, dot(c, h3(id) - 0.5))); return vec4(q, 0.5 + 0.40 * h1(id + 8.0));`,
    /* sandstone baked: grains locked into one another, so it breaks through them */
    quartzite: `vec3 id, c; vec4 v = vor(p * 9.0, id, c); float n = fb(p * 1.1), b = vn(vec3(p.z * 2.4 + 0.5 * n, 3.0, 4.0)); vec3 q = mix(vec3(0.86, 0.80, 0.76), vec3(0.80, 0.66, 0.60), smoothstep(0.45, 0.75, b)) * (0.88 + 0.16 * h1(id)); q *= mix(0.90, 1.0, smoothstep(0.0, 0.12, v.z)); return vec4(q, 0.5 + 0.22 * h1(id + 8.0) + 0.10 * n);`,
    /* mantle rock: green olivine */
    peridotite: `vec3 id, c; vec4 v = vor(p * 3.6, id, c); float k = h1(id), n = fb(p * 9.0); vec3 q = k < 0.76 ? mix(vec3(0.44, 0.48, 0.27), vec3(0.62, 0.65, 0.42), h1(id + 2.0)) : vec3(0.12, 0.15, 0.11); q *= (0.82 + 0.3 * n) * glint(id, c) * mix(0.7, 1.0, smoothstep(0.0, 0.09, v.z)); return vec4(q, 0.45 + 0.4 * h1(id + 8.0));`,
    /* sulphide ore: brassy yellow in dark rock */
    ore: `vec3 id, c; vec4 v = vor(p * 2.4, id, c); float n = fb(p * 7.0), m = fb(p * 1.2 + 4.0); vec3 q = vec3(0.42, 0.41, 0.40) * (0.8 + 0.4 * n) * (0.85 + 0.3 * h1(id)); float s = smoothstep(0.50, 0.56, m + 0.22 * (h1(id) - 0.5)); q = mix(q, mix(vec3(0.80, 0.68, 0.38), vec3(0.52, 0.42, 0.50), step(0.80, h1(id + 3.0))) * (0.72 + 0.5 * h1(id + 6.0)), s); float qz = smoothstep(0.03, 0.0, abs(fb(p * 0.9 + 12.0) - 0.5)); q = mix(q, vec3(0.90, 0.89, 0.86), qz * (1.0 - s)); return vec4(q, 0.5 + 0.3 * h1(id + 8.0) * s + 0.12 * n);`,
    coal: `float w = p.z + 0.04 * vn(p * 1.5), b = step(0.45, vn(vec3(w * 7.0, 2.0, 5.0))); vec3 id, c; vec4 v = vor(p * vec3(1.6, 1.6, 4.0), id, c); vec3 q = mix(vec3(0.085, 0.085, 0.09), vec3(0.035, 0.035, 0.04), b) * (0.8 + 0.5 * h1(id)); return vec4(q, 0.4 + 0.5 * h1(id + 8.0) * (0.4 + 0.6 * b));`
  };
  const LOOK = { looseSand: { rough: 0.95, bump: 0.06 }, looseGravel: { rough: 0.6, bump: 0.30 }, looseMud: { rough: 0.7, bump: 0.03 }, looseShells: { rough: 0.6, bump: 0.16 },                                                   // the surface: how it takes the light; bump = depth of the relief in cm
    granite: { rough: 0.62, bump: 0.10 }, gabbro: { rough: 0.55, bump: 0.10 }, basalt: { rough: 0.88, bump: 0.09 }, obsidian: { rough: 0.07, bump: 0.10, coat: 1 }, pumice: { rough: 0.95, bump: 0.22 }, porphyry: { rough: 0.78, bump: 0.07 },
    sandstone: { rough: 0.95, bump: 0.05 }, conglomerate: { rough: 0.80, bump: 0.30 }, shale: { rough: 0.85, bump: 0.10 }, limestone: { rough: 0.82, bump: 0.10 }, chalk: { rough: 1, bump: 0.05 },
    slate: { rough: 0.50, bump: 0.07 }, schist: { rough: 0.30, bump: 0.12, metal: 0.18 }, gneiss: { rough: 0.55, bump: 0.08 }, marble: { rough: 0.38, bump: 0.06, coat: 0.25 }, quartzite: { rough: 0.32, bump: 0.05, coat: 0.3 }, peridotite: { rough: 0.40, bump: 0.10 }, ore: { rough: 0.34, bump: 0.10, metal: 0.35 }, coal: { rough: 0.22, bump: 0.12, coat: 0.6 }
  };
  A3.ROCKS = ROCKS; A3.ROCKGLSL = COMMON;

  /* ---------- baking: the renderer is met the first time the body is drawn ---------- */
  function bakeCube(T, R, key, type, planes, round, size, res, off) {
    const rt = new T.WebGLCubeRenderTarget(res, { type: T.UnsignedByteType, format: T.RGBAFormat, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false });
    const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { fc: { value: 0 }, pl: { value: planes }, off: { value: new T.Vector3(off[0], off[1], off[2]) } }, vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `precision highp float; varying vec2 q; uniform int fc; uniform vec4 pl[${planes.length}]; uniform vec3 off; ${COMMON}
        vec4 rock(vec3 p){ ${ROCKS[type]} }
        void main(){ vec3 d = fc == 0 ? vec3(1.0, -q.y, -q.x) : fc == 1 ? vec3(-1.0, -q.y, q.x) : fc == 2 ? vec3(q.x, 1.0, q.y) : fc == 3 ? vec3(q.x, -1.0, -q.y) : fc == 4 ? vec3(q.x, -q.y, 1.0) : vec3(-q.x, -q.y, -1.0); d = normalize(d);
          float s = 0.0, b = ${round.toFixed(1)}; for (int i = 0; i < ${planes.length}; i++) { float c = dot(d, pl[i].xyz); if (c > 0.001) s += exp(b * log(c / pl[i].w)); } float r = exp(-log(max(s, 1e-9)) / b);
          vec4 c = rock(d * r * ${size.toFixed(4)} + off); gl_FragColor = vec4(sqrt(clamp(c.rgb * c.rgb, 0.0, 1.0)), clamp(c.a, 0.0, 1.0)); }` });
    const sc = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; sc.add(q); const cam = new T.Camera(), was = R.getRenderTarget(), tm = R.toneMapping, sh = R.shadowMap.autoUpdate; R.toneMapping = T.NoToneMapping; R.shadowMap.autoUpdate = false;
    for (let f = 0; f < 6; f++) { m.uniforms.fc.value = f; R.setRenderTarget(rt, f); R.render(sc, cam); } R.setRenderTarget(was); R.toneMapping = tm; R.shadowMap.autoUpdate = sh; m.dispose(); q.geometry.dispose(); return rt;
  }
  /* the skin of a baked body: colour and relief from the cube, looked up by direction from its middle */
  function rockMat(T, type, bump, o) {
    const L = LOOK[type], m = new T.MeshPhysicalMaterial(Object.assign({ color: '#FFFFFF', roughness: L.rough, metalness: L.metal || 0, clearcoat: L.coat || 0, clearcoatRoughness: 0.12, envMapIntensity: L.coat === 1 ? 1.0 : 0.85 }, o)), U = m.userData.U = { rk: { value: null }, rkB: { value: bump }, wet: { value: 0 }, hot: { value: 0 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRk = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vRk; uniform samplerCube rk; uniform float rkB, wet, hot;`)
        .replace('#include <map_fragment>', 'vec4 rkC = textureCube(rk, vRk); { vec3 q = pow(rkC.rgb, vec3(1.95)); diffuseColor.rgb *= mix(vec3(dot(q, vec3(0.3, 0.59, 0.11))), q, 0.80 + 0.2 * wet) * (1.0 - 0.42 * wet); }')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * (1.0 - 0.65 * wet);')
        .replace('#include <normal_fragment_maps>', `{ vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition), N = normal, r1 = cross(sY, N), r2 = cross(N, sX); float h0 = rkC.a, hx = textureCube(rk, vRk + dFdx(vRk)).a - h0, hy = textureCube(rk, vRk + dFdy(vRk)).a - h0; float det = dot(sX, r1) * faceDirection; vec3 gd = sign(det) * (hx * r1 + hy * r2) * rkB; normal = normalize(abs(det) * N - gd); }`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1.0, 0.16, 0.02) * hot * hot * (0.55 + 0.9 * rkC.a);');
    };
    m.customProgramCacheKey = () => 'a3-7e-rock'; return m;
  }
  /* the body: a lump cut by random breaks. dim = [x, y, z] half-sizes; round = how sharp the edges are
     (60 = fresh break, 6 = pebble); sawn = [[nx, ny, nz, share]] faces cut flat by a saw */
  function body(T, dim, seed, round, sawn, n) {
    const P = []; for (let i = 0; i < n; i++) { const z = 1 - 2 * (i + 0.5) / n + 0.25 * (hash(i, 1, seed) - 0.5), a = i * 2.39996 + 1.1 * hash(i, 2, seed), s = Math.sqrt(Math.max(0, 1 - z * z)), q = [s * Math.cos(a), s * Math.sin(a), clamp(z, -1, 1)], e = Math.hypot(q[0] * dim[0], q[1] * dim[1], q[2] * dim[2]); const v = new T.Vector3(q[0] / dim[0], q[1] / dim[1], q[2] / dim[2]), l = v.length(); v.multiplyScalar(1 / l); P.push(new T.Vector4(v.x, v.y, v.z, (0.80 + 0.24 * hash(i, 3, seed)) / l)); }
    (sawn || []).forEach(q => { const v = new T.Vector3(q[0], q[1], q[2]).normalize(), e = Math.hypot(v.x * dim[0], v.y * dim[1], v.z * dim[2]); for (let i = P.length - 1; i >= 0; i--) if (P[i].x * v.x + P[i].y * v.y + P[i].z * v.z > 0.80) P.splice(i, 1); P.push(new T.Vector4(v.x, v.y, v.z, e * q[3])); }); return P;
  }
  A3.rock = (K, type, o) => {
    o = Object.assign({ size: 0.045, seed: 1, round: 26, planes: 15, detail: 44, res: 384 }, o); const T = K.T, dm = o.dim || [1, 0.82, 0.70], P = body(T, dm, o.seed, o.round, o.sawn, o.planes), b = o.round, s = o.size, rough = o.rough == null ? 0.036 : o.rough;
    const rad = (x, y, z) => { let t = 0; for (let i = 0; i < P.length; i++) { const c = x * P[i].x + y * P[i].y + z * P[i].z; if (c > 0.001) t += Math.pow(c / P[i].w, b); } return Math.pow(t, -1 / b); };
    const nSaw = (o.sawn || []).length, flat = (x, y, z) => { for (let i = P.length - nSaw; i < P.length; i++) { const c = x * P[i].x + y * P[i].y + z * P[i].z; if (c > 0 && P[i].w / c < rad(x, y, z) * 1.03) return true; } return false; };
    let g = new T.IcosahedronGeometry(1, o.detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = T.mergeVertices(g, 1e-5); const A = g.attributes.position;
    for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i); let r = rad(x, y, z); if (rough && !(nSaw && flat(x, y, z))) { const a = x * 2.6 + z * 1.9 + 9, c = y * 2.6 - z * 1.6 + 4, st = fbm(a * 1.4 + 3, c * 1.4, 3, o.seed + 7) * 5, f = st - Math.floor(st); r *= 1 + rough * (1.5 * (2 * fbm(a, c, 5, o.seed) - 1) + 0.7 * (Math.floor(st) + sm(0.75, 1, f) - 2.5) / 2.5 + 0.35 * (2 * noise(a * 9, c * 9, o.seed + 3) - 1)); } A.setXYZ(i, x * r * s, y * r * s, z * r * s); }
    g.computeVertexNormals(); const L = LOOK[type], cm = s * 100, m = rockMat(T, type, L.bump * 0.01 * (o.bump == null ? 1 : o.bump), o.m), q = K.mesh(g, m, o); let rt = null; q.userData.rock = type; q.rad = rad;
    let zlo = 9; for (let i = 0; i < A.count; i++) zlo = Math.min(zlo, A.getZ(i)); q.low = -zlo;   // how far the middle stands above the ground it rests on
    q.onBeforeRender = R => { if (rt) return; rt = bakeCube(T, R, '', type, P, b, cm, o.res, [o.seed * 3.7, o.seed * 1.9, o.layer || 0]); m.userData.U.rk.value = rt.texture; K.sc.trash.push(rt); };
    q.wet = v => { m.userData.U.wet.value = v; }; q.hot = v => { m.userData.U.hot.value = v; }; return q;
  };

  /* the same rock on a flat w × h face (metres; scale = centimetres of rock across one metre of picture, 100 = life size).
     glsl may replace the painter: body of vec4 rock(vec3 p) with p = (x, z, 0) in centimetres, uniforms u */
  A3.slab = (K, type, w, h, o) => {
    o = Object.assign({ res: 1024, scale: 100, seed: 0 }, o); const T = K.T, L = LOOK[type] || { rough: 0.8, bump: 0.05 }; let rt = null; const g = o.geo || new T.PlaneGeometry(w, h), pw = w >= h ? o.res : Math.round(o.res * w / h), ph = Math.round(pw * h / w);
    const m = new T.MeshPhysicalMaterial(Object.assign({ color: '#FFFFFF', roughness: o.polish ? 0.16 : L.rough, metalness: L.metal || 0, clearcoat: o.polish ? 0.6 : 0, envMapIntensity: 0.8 }, o.m)), q = K.mesh(g, m, o), blank = new T.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1); blank.needsUpdate = true; m.map = blank; K.sc.trash.push(blank);
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 rkC = texture2D(map, vMapUv); { vec3 q = pow(rkC.rgb, vec3(1.95)); diffuseColor.rgb *= mix(vec3(dot(q, vec3(0.3, 0.59, 0.11))), q, 0.84); }').replace('#include <normal_fragment_maps>', `{ vec3 sX = dFdx(-vViewPosition), sY = dFdy(-vViewPosition), N = normal, r1 = cross(sY, N), r2 = cross(N, sX); float hx = texture2D(map, vMapUv + dFdx(vMapUv)).a - rkC.a, hy = texture2D(map, vMapUv + dFdy(vMapUv)).a - rkC.a, det = dot(sX, r1) * faceDirection; normal = normalize(abs(det) * N - sign(det) * (hx * r1 + hy * r2) * ${(L.bump * 0.01 * (o.bump == null ? 1 : o.bump)).toFixed(6)}); }`); }; m.customProgramCacheKey = () => 'a3-7e-slab' + type + (o.bump == null ? 1 : o.bump);
    const U = {}; Object.keys(o.u || {}).forEach(k => { U[k] = { value: o.u[k] }; }); const bake = R => {
      const t = rt || new T.WebGLRenderTarget(pw, ph, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: false }); t.texture.anisotropy = 8;
      const decl = Object.keys(U).map(k => { const v = U[k].value; return 'uniform ' + (Array.isArray(v) ? (v[0].isVector4 ? 'vec4 ' : 'float ') + k + '[' + v.length + ']' : (v.isTexture ? 'sampler2D ' : typeof v === 'number' ? 'float ' : v.isVector4 ? 'vec4 ' : v.isVector3 ? 'vec3 ' : 'vec2 ') + k) + ';'; }).join('\n');
      const bm = new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: U, vertexShader: 'varying vec2 q; void main(){ q = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `precision highp float; varying vec2 q; ${COMMON} ${decl} ${o.fn || ''} vec4 rock(vec3 p){ ${o.glsl || ROCKS[type]} } void main(){ vec4 c = rock(${o.cyl ? `vec3(cos(q.x * 6.28319), sin(q.x * 6.28319), 0.0) * ${(o.cyl * o.scale).toFixed(3)} + vec3(0.0, 0.0, (q.y - 0.5) * ${(h * o.scale).toFixed(4)})` : o.disc ? `vec3((q - 0.5) * ${(w * o.scale).toFixed(4)}, 0.0)` : `vec3((q.x - 0.5) * ${(w * o.scale).toFixed(4)}, ${(o.depth || 0).toFixed(3)}, (q.y - 0.5) * ${(h * o.scale).toFixed(4)})`} + vec3(${(o.seed * 3.7).toFixed(2)}, 0.0, ${(o.layer || 0).toFixed(3)})); gl_FragColor = clamp(c, 0.0, 1.0); }` });
      const sc = new T.Scene(), qm = new T.Mesh(new T.PlaneGeometry(2, 2), bm); qm.frustumCulled = false; sc.add(qm); const was = R.getRenderTarget(), tm = R.toneMapping, sh = R.shadowMap.autoUpdate; R.toneMapping = T.NoToneMapping; R.shadowMap.autoUpdate = false; R.setRenderTarget(t); R.render(sc, new T.Camera()); R.setRenderTarget(was); R.toneMapping = tm; R.shadowMap.autoUpdate = sh; bm.dispose(); qm.geometry.dispose();
      if (!rt) { rt = t; m.map = t.texture; K.sc.trash.push(t); } };
    q.u = U; q.stale = true; q.repaint = () => { q.stale = true; }; q.onBeforeRender = R => { if (q.stale) { q.stale = false; bake(R); } }; return q;
  };

  /* ============================================================
     THE WINDOW — a slice of rock, magnified. A pattern is a set of crystals or grains, each a shape that
     grows outward from its seed; every point belongs to the one that reaches it first and keeps the growth
     distance at which it was reached (Johnson–Mehl). So growing the crystals is one number, R: a point is
     solid once R has passed it, and crystals stop where they meet.
     ============================================================ */
  A3.pattern = (n, W) => {                                          // n × n points across a square W millimetres wide
    const D = new Float32Array(n * n), I = new Uint8Array(n * n * 4), px = W / n; let top = 1e9, since = 0;
    const P = { n, W, D, I, count: 0, dirty: true };
    P.clear = () => { D.fill(1e6); I.fill(0); top = 1e9; since = 0; P.count = 0; P.dirty = true; return P; };
    /* x, y in mm from the middle; R0 = growth distance at birth (minus the radius for a grain already that big);
       ang in turns of π, long = length ÷ width, sq 0 = round … 1 = straight-sided; kind 0…31, h = its own random number */
    P.stamp = (x, y, R0, ang, long, sq, kind, h, cap) => {
      const cx = (x / W + 0.5) * n - 0.5, cy = (y / W + 0.5) * n - 0.5, ic = Math.round(cx), jc = Math.round(cy); if (ic >= 0 && jc >= 0 && ic < n && jc < n && D[jc * n + ic] < R0) return false;
      if (top > 1e8 || since++ > 40 + P.count * 0.25) { let t = -1e9; for (let j = 0; j < n; j += 3) for (let i = 0; i < n; i += 3) { const u = i / n - 0.5, v = j / n - 0.5; if (u * u + v * v < 0.26 && D[j * n + i] > t) t = D[j * n + i]; } top = t; since = 0; }
      const lim = Math.min(cap == null ? 1e6 : cap, top + px * 3 / Math.max(1, 1)) - R0, ax = Math.sqrt(long), by = 1 / ax, reach = Math.min(n * 1.5, Math.max(0, lim) * ax / px + 1.5); if (reach < 0) return false;
      const c = Math.cos(ang * Math.PI), s = Math.sin(ang * Math.PI), j0 = Math.max(0, Math.floor(cy - reach)), j1 = Math.min(n - 1, Math.ceil(cy + reach)), i0 = Math.max(0, Math.floor(cx - reach)), i1 = Math.min(n - 1, Math.ceil(cx + reach)), A = Math.round(((ang % 1) + 1) % 1 * 255), H = Math.round(h * 255); let hit = false;
      for (let j = j0; j <= j1; j++) { const dy = (j - cy) * px; for (let i = i0, q = j * n + i0; i <= i1; i++, q++) { const dx = (i - cx) * px, u = Math.abs(dx * c + dy * s) / ax, v = Math.abs(dy * c - dx * s) / by; const m = u > v ? u : v, d = R0 + (sq > 0 ? sq * Math.max(m, (u + v) * 0.76) + (1 - sq) * Math.sqrt(u * u + v * v) : Math.sqrt(u * u + v * v)); if (d < D[q] && (cap == null || d < cap)) { D[q] = d; const k = q * 4; I[k] = A; I[k + 1] = kind; I[k + 2] = H; I[k + 3] = 255; hit = true; } } }
      if (hit) { P.count++; P.dirty = true; } return hit; };
    /* the growth distance by which a share f of the disc has been reached */
    P.reach = f => { const a = []; for (let j = 0; j < n; j += 3) for (let i = 0; i < n; i += 3) { const u = i / n - 0.5, v = j / n - 0.5; if (u * u + v * v < 0.25) a.push(D[j * n + i]); } a.sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.max(0, Math.round(f * a.length)))]; };
    return P.clear();
  };
  /* kinds: 0 quartz, 1 pink feldspar, 2 white feldspar (twinned), 3 black mica, 4 pyroxene, 5 olivine, 6 calcite, 7 clay flake,
     8 white mica, 9 iron glue, 10 garnet, 11 shell, 12 pebble */
  A3.KIND = { quartz: 0, pink: 1, white: 2, mica: 3, pyroxene: 4, olivine: 5, calcite: 6, clay: 7, muscovite: 8, iron: 9, garnet: 10, shell: 11, pebble: 12 };
  /* the disc itself: P = a pattern; .set({ R, light, turn, hot, gap, glue, fade }) */
  A3.windowMat = (K, P) => {
    const T = K.T, tD = new T.DataTexture(P.D, P.n, P.n, T.RedFormat, T.FloatType), tI = new T.DataTexture(P.I, P.n, P.n, T.RGBAFormat, T.UnsignedByteType); [tD, tI].forEach(t => { t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; K.sc.trash.push(t); });
    const U = { tD: { value: tD }, tI: { value: tI }, N: { value: P.n }, W: { value: P.W }, R: { value: 0 }, light: { value: 1 }, turn: { value: 0 }, hot: { value: 20 }, Rb: { value: 0 }, gap: { value: 0 }, glue: { value: 0 }, fine: { value: 0 }, fz: { value: 0 }, zoom: { value: 1 } };
    const m = new T.ShaderMaterial({ uniforms: U, toneMapped: false, side: T.DoubleSide, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `precision highp float; precision highp sampler2D; varying vec2 q; uniform sampler2D tD, tI; uniform float N, W, R, Rb, light, turn, hot, gap, glue, fine, fz, zoom;
        float h1(vec2 p){ vec3 a = fract(vec3(p.xyx) * 0.1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
        /* what the eye sees between crossed polarisers: a crystal slows one half of the light by G nanometres; the colours that cancel are missing */
        vec3 polar(float G, float th){ float s = sin(2.0 * th); vec3 l = vec3(612.0, 545.0, 462.0), a = sin(3.14159 * G / l), b = sin(3.14159 * G / (l * 1.045)), c = sin(3.14159 * G / (l * 0.955)); vec3 v = (a * a + b * b + c * c) / 3.0; return s * s * v; }
        vec3 day(float k, float h, vec2 x, float g){
          if (k < 0.5) return vec3(0.80, 0.81, 0.82) * (0.92 + 0.10 * h); if (k < 1.5) return vec3(0.90, 0.68, 0.58) * (0.88 + 0.16 * h); if (k < 2.5) return vec3(0.95, 0.93, 0.88) * (0.90 + 0.12 * h); if (k < 3.5) return vec3(0.24, 0.15, 0.09) * (0.7 + 0.8 * h); if (k < 4.5) return vec3(0.30, 0.36, 0.26) * (0.8 + 0.5 * h); if (k < 5.5) return vec3(0.66, 0.72, 0.42) * (0.85 + 0.25 * h);
          if (k < 6.5) return vec3(0.93, 0.92, 0.89) * (0.92 + 0.10 * h); if (k < 7.5) return vec3(0.47, 0.42, 0.37) * (0.72 + 0.5 * h); if (k < 8.5) return vec3(0.86, 0.84, 0.74) * (0.8 + 0.3 * h); if (k < 9.5) return vec3(0.50, 0.21, 0.09); if (k < 10.5) return vec3(0.72, 0.26, 0.26) * (0.85 + 0.2 * h); if (k < 11.5) return vec3(0.90, 0.85, 0.74) * (0.9 + 0.12 * h); return vec3(0.62, 0.52, 0.45) * (0.75 + 0.45 * h); }
        vec3 lit(float k, float h, float a, vec2 x){ float th = a * 3.14159 + turn, G;
          if (k < 0.5) { G = 230.0 + 640.0 * h; th += 0.10 * (vn(x * 1.4 / W * 10.0 + h * 40.0) - 0.5); } else if (k < 1.5) { G = 180.0 + 470.0 * h; } else if (k < 2.5) { float c = cos(a * 3.14159), s = sin(a * 3.14159), v = x.y * c - x.x * s; G = 240.0 + 470.0 * h; th += 0.42 * (step(0.5, fract(v * 34.0 / W + h)) - 0.5) * step(0.25, h); }
          else if (k < 3.5) { return polar(900.0 + 900.0 * h, th) * vec3(0.85, 0.58, 0.30); } else if (k < 4.5) { G = 620.0 + 700.0 * h; } else if (k < 5.5) { G = 700.0 + 900.0 * h; } else if (k < 6.5) { float s = sin(2.0 * th); return vec3(0.96, 0.90, 0.88) * (0.12 + 0.88 * s * s) * mix(vec3(1.0, 0.92, 0.96), vec3(0.92, 1.0, 0.95), h); }
          else if (k < 7.5) { return polar(420.0 + 260.0 * h, th) * vec3(0.95, 0.82, 0.55) * 0.8; } else if (k < 8.5) { G = 700.0 + 700.0 * h; } else if (k < 9.5) return vec3(0.10, 0.03, 0.01); else if (k < 10.5) return vec3(0.012); else if (k < 11.5) { float s = sin(2.0 * th); return vec3(0.95, 0.88, 0.78) * (0.18 + 0.72 * s * s); } else { G = 200.0 + 300.0 * h; return polar(G, th) * (0.5 + 0.6 * vn(x * 60.0 / W)); }
          return polar(G, th); }
        vec3 one(vec2 p){ vec2 t = (floor(p * N) + 0.5) / N, x = (p - 0.5) * W; float d = texture2D(tD, t).r; vec4 i = texture2D(tI, t); float k = floor(i.g * 255.0 + 0.5), e = 1.0 / N; vec3 c;
          float edge = 0.0; { vec4 a = texture2D(tI, t + vec2(e, 0.0)), b = texture2D(tI, t + vec2(0.0, e)); edge = step(0.002, abs(a.b - i.b) + abs(a.r - i.r) + abs(b.b - i.b) + abs(b.r - i.r)); }
          if (d <= R && i.a > 0.0) {                                 // solid
            bool gl = d > Rb && gap > 0.5; if (gl) k = glue; float h = gl ? fract(i.b * 7.0 + 0.3) : i.b;
            vec3 a = day(k, h, x, i.r) * (1.0 - 0.38 * edge) * (0.94 + 0.10 * vn(x * 70.0 / W + h * 30.0)), b = lit(k, h, gl ? i.r + 0.0 : i.r, x) * (1.0 - 0.30 * edge); if (gl) { a = mix(a, vec3(1.0), glue > 8.5 ? 0.0 : 0.35); }
            c = mix(a, b, light);
            float rim = smoothstep(0.02, 0.0, (R - d) / W); if (gap < 0.5) c += rim * light * 0.25 * c; }
          else if (gap > 0.5) c = mix(vec3(0.20, 0.50, 0.78) * (0.92 + 0.10 * vn(x * 30.0 / W)), vec3(0.012, 0.016, 0.024), light);   // water in the gaps, dyed blue
          else { float w = vn(x * 7.0 / W + vec2(0.0, turn)) * 0.5 + 0.5 * vn(x * 19.0 / W); vec3 gls = mix(vec3(0.085, 0.075, 0.07), vec3(0.010, 0.011, 0.014), light); c = gls * (0.7 + 0.6 * w); }
          /* a paste of crystals finer than the window can show */
          if (fine > 0.0 && d > R) { float s1 = h1(floor(p * N * 0.5) + 3.0), s2 = h1(floor(p * N * 0.5) + 71.0); vec3 pd = vec3(0.42, 0.40, 0.40) * (0.75 + 0.5 * s1), pl = polar(160.0 + 520.0 * s1, s2 * 3.14159 + turn) * 0.55; c = mix(c, mix(pd, pl, light), fine); }
          float g = clamp((hot - 480.0) / 720.0, 0.0, 1.0), sol = step(d, R) * step(0.001, i.a) * step(gap, 0.5); vec3 em = vec3(1.0, 0.10 + 0.52 * g * g, 0.015 + 0.16 * g * g * g) * pow(g, 1.35) * (1.0 - 0.78 * sol) * (0.86 + 0.22 * vn(x * 6.0 / W)) * (light > 0.5 ? 0.72 : 1.15); c += em * step(gap, 0.5); return c; }
        void main(){ vec2 p = (q - 0.5) * zoom + 0.5; vec2 dx = dFdx(p), dy = dFdy(p); vec3 c = (one(p + 0.125 * dx + 0.375 * dy) + one(p - 0.375 * dx + 0.125 * dy) + one(p + 0.375 * dx - 0.125 * dy) + one(p - 0.125 * dx - 0.375 * dy)) * 0.25; float r = length(q - 0.5) * 2.0; c *= 1.0 - 0.28 * smoothstep(0.55, 1.0, r); gl_FragColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(light > 0.5 ? 0.86 : 1.0)), 1.0); }` });
    m.U = U; m.sync = () => { if (P.dirty) { P.dirty = false; tD.needsUpdate = tI.needsUpdate = true; } }; return m;
  };
  /* the instrument: a brass-ringed lens on a pillar, its window lit from behind, a printed scale under it.
     o.r = radius of the window; o.name on its plate; .P its pattern; .mat its light; .scale(mm) prints the width */
  A3.scope = (K, o) => {
    o = Object.assign({ r: 0.10, n: 512, mm: 10, h: 0.16, name: '' }, o); const T = K.T, g = K.group(o), r = o.r, head = K.group({ in: g, at: [0, 0, o.h] }); if (o.tilt) head.rotation.x = -o.tilt;
    const P = g.P = A3.pattern(o.n, o.mm), mat = g.mat = A3.windowMat(K, P), face = new T.Mesh(new T.CircleGeometry(r, 96), mat); face.rotation.x = Math.PI / 2; face.position.y = -0.012; face.userData.lit = true; head.add(face); g.face = face;
    K.lathe([[r * 0.985, -0.003], [r * 1.02, -0.007], [r * 1.10, -0.007], [r * 1.135, -0.001], [r * 1.135, 0.020], [r * 1.10, 0.027], [0, 0.027]], 'brass', { in: head, rot: [-Math.PI / 2, 0, 0], at: [0, 0.008, 0], m: { color: '#C9A050', roughness: 0.33 } }).rotation.x = -Math.PI / 2;
    const kn = K.swarm(72, new T.BoxGeometry(0.0020, 0.013, 0.0022), 'brass', { in: head, m: { color: '#A8823C', roughness: 0.4 } }), Q = new T.Quaternion(), ax = new T.Vector3(0, 1, 0); for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; Q.setFromAxisAngle(ax, a); kn.at(i, Math.sin(a) * r * 1.130, 0.0, Math.cos(a) * r * 1.130, 1, Q); } kn.done();
    // a thin meniscus of glass over the window, for the light to catch
    K.lathe([[0, 0.0032 + r * 0.05], [r * 0.4, 0.003 + r * 0.043], [r * 0.75, 0.0022 + r * 0.022], [r * 0.99, 0]], 'glass', { in: head, at: [0, -0.0135, 0], order: 7, m: { opacity: 0.015, roughness: 0.05, envMapIntensity: 0.55, userData: { rim: 0.25 } }, cast: false }).rotation.x = Math.PI / 2;
    if (o.post !== false) { K.cyl(0.0085, o.h - r * 1.1, 'chrome', { in: g, at: [0, 0.012, 0.006] }); K.lathe([[0, 0], [0.052, 0], [0.054, 0.003], [0.050, 0.009], [0.014, 0.014], [0.0125, 0.026], [0, 0.026]], 'castIron', { in: g, at: [0, 0.012, 0] }); K.contact(0.075, { in: g, at: [0, 0.012, 0] }); }
    const pl = K.screen(r * 1.5, r * 0.30, { in: head, at: [0, -0.016, -r * 1.135 - r * 0.19], rot: [Math.PI / 2, 0, 0], px: 768, lit: true }); g.plate = pl;
    g.print = (name, sub) => pl.paint(name + '|' + sub, (x, w, h) => { x.fillStyle = '#10151D'; x.beginPath(); x.roundRect(0, 0, w, h, h * 0.18); x.fill(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFFFFF'; x.font = '700 ' + h * 0.42 + 'px "IBM Plex Sans",sans-serif'; x.fillText(name, w / 2, h * 0.30, w * 0.95); x.fillStyle = '#FFD98A'; x.font = '600 ' + h * 0.36 + 'px "IBM Plex Sans",sans-serif'; x.fillText(sub, w / 2, h * 0.74, w * 0.95); });
    // the scale bar in the glass: ten divisions of the window's true width
    const bar = K.screen(r * 1.1, r * 0.13, { in: head, at: [0, -0.0165 - r * 0.03, -r * 0.80], rot: [Math.PI / 2, 0, 0], px: 512, clear: true, order: 8 }); bar.paint('s' + o.mm, (x, w, h) => { const n = 5, mm = o.mm / 2, L = w * (mm / o.mm) * 2 / 1.1; x.fillStyle = 'rgba(6,9,15,.62)'; x.beginPath(); x.roundRect(w / 2 - L / 2 - 14, 0, L + 28, h, 10); x.fill(); x.strokeStyle = '#FFFFFF'; x.lineWidth = 4; x.beginPath(); x.moveTo(w / 2 - L / 2, h * 0.80); x.lineTo(w / 2 + L / 2, h * 0.80); for (let i = 0; i <= n; i++) { const u = w / 2 - L / 2 + L * i / n; x.moveTo(u, h * 0.80); x.lineTo(u, h * (i % n ? 0.62 : 0.50)); } x.stroke(); x.fillStyle = '#FFFFFF'; x.font = '700 ' + h * 0.44 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText((mm >= 1 ? +mm.toFixed(1) : +mm.toFixed(2)) + ' mm', w / 2, h * 0.32); });
    g.head = head; g.r = r; K.keep(face, r * 2.1, r * 2.1, 0.01); g.sync = u => { const U = mat.U; Object.keys(u).forEach(k => { U[k].value = u[k]; }); mat.sync(); }; if (o.name) g.print(o.name, 'this circle is ' + o.mm + ' mm of rock'); return g;
  };

  /* a printed strip or notice: lines of text on card, or any painter */
  A3.card = (K, w, h, lines, o) => { o = Object.assign({ bg: '#F1EFE6', ink: '#17212E' }, o); K.box([w, 0.004, h], 'plastic', { in: o.in, at: o.at, m: { color: o.bg, roughness: 0.8 }, bevel: 0.001 }); const s = K.screen(w, h, { in: o.in, at: [o.at[0], o.at[1] - 0.0028, o.at[2]], rot: [Math.PI / 2, 0, 0], px: o.px || 1536, lit: false, clear: true }); s.paint('c', typeof lines === 'function' ? lines : (x, W, H) => { x.fillStyle = o.ink; x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach((t, i) => { x.font = '700 ' + H / lines.length * 0.74 + 'px "IBM Plex Sans",sans-serif'; x.fillText(t, W / 2, H * (i + 0.53) / lines.length, W * 0.96); }); }); return s; };
  /* where such a card stands on the screen, so that no label covers it */
  A3.cardRect = (S, w, h, at) => { const G = window.GL3, P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => G.at(S, [at[0] + a * w / 2, at[1], at[2] + b * h / 2])), x = P.map(q => q.x), y = P.map(q => q.y); return { x: Math.min(...x), y: Math.min(...y), w: Math.max(...x) - Math.min(...x), h: Math.max(...y) - Math.min(...y) }; };

  /* ---------- 7E-1 · a block of country cut open to 10 km, at true scale: w metres stand for w ÷ s kilometres ---------- */
  A3.crust10 = (K, o) => {
    const B = window.A3_6D, { w, d, km, s } = o, z0 = km * s, u1 = 0.27, u2 = 0.73;                              // the two shafts stand at u1 and u2, each under a level shelf
    const hf = (u, v) => { const x = u * w / s, y = v * d / s, mid = Math.exp(-Math.pow((u - 0.5) / 0.135, 2)), back = sm(0.10, 0.75, v), r = ridge(x * 0.42 + 3, y * 0.42 + 8, 6, 21), shelf = Math.min(1, sm(0.05, 0.10, Math.abs(u - u1)) , sm(0.05, 0.10, Math.abs(u - u2))), out = sm(0.17, 0.02, u) + sm(0.83, 0.98, u);
      const m = Math.max(mid * (0.75 + 0.25 * back), back * 0.62) * (0.35 + 1.0 * r), front = sm(0.16, 0.34, v); return z0 + s * ((0.05 + 2.5 * m * lerp(shelf, 1, front)) * 1 + 0.18 * out * r * front + 0.03 * fbm(x * 4, y * 4, 3, 4)); };
    const tint = (u, v, z, sl, n) => { const x = u * w / s, y = v * d / s, f = fbm(x * 1.6, y * 1.6, 4, 20), f2 = fbm(x * 9, y * 9, 2, 25), H = (z - z0) / s, k = 0.86 + 0.28 * n; let c = mix3([112, 126, 74], [158, 146, 98], sm(0.35, 0.65, f)); c = mix3(c, [70, 92, 56], sm(0.42, 0.62, f) * sm(1.5, 0.6, H) * (0.4 + 0.5 * f2)); c = mix3(c, [128, 118, 108], sm(0.55, 1.1, sl)); c = mix3(c, [150, 142, 134], sm(0.9, 1.5, H + 0.5 * f)); c = mix3(c, [244, 247, 251], sm(1.55, 2.0, H + 0.6 * (f - 0.5)) * sm(2.4, 1.3, sl)); return [c[0] * k, c[1] * k, c[2] * k]; };
    /* the cut face: bedded rock lying on old granite, a little redder the hotter it is */
    const st = (f, dep, z, n, u, v) => { const X = (u * w + v * d) / s, D = (z0 - z) / s, dd = dep / s, top = 2.6 + 0.9 * (fbm(X * 0.5, 3.1, 4, 50) - 0.5) + 1.1 * Math.exp(-Math.pow((u - 0.5) / 0.16, 2)); let c;
      if (dd < 0.10) c = mix3([92, 74, 50], [126, 104, 72], noise(X * 30, z * 200, 41)); else if (D < top * 0.72 + 0.3 * Math.sin(X * 0.9)) { const q = D * 3.4 + 0.5 * Math.sin(X * 0.8) + 0.7 * fbm(X * 0.9, D * 0.8, 3, 44), k = Math.floor(q), h = hash(k, 5, 45); c = h < 0.34 ? [178, 156, 122] : h < 0.6 ? [142, 134, 124] : h < 0.82 ? [196, 178, 146] : [134, 112, 96]; c = mix3(c, [104, 92, 80], 0.45 * noise(X * 9, D * 46, 46)); if (q - k < 0.07) c = mix3(c, [70, 62, 54], 0.6); }
      else { const g = noise(X * 26, D * 26, 60), g2 = noise(X * 60, D * 60, 61), j = Math.abs(fbm(X * 1.4, D * 1.1, 3, 62) - 0.5); c = mix3([150, 138, 132], [120, 112, 110], g); if (g2 > 0.68) c = mix3(c, [206, 184, 172], 0.6); if (g2 < 0.26) c = mix3(c, [66, 62, 62], 0.6); if (j < 0.008) c = mix3(c, [74, 68, 66], 0.5); }
      c = mix3(c, [186, 96, 60], 0.26 * clamp(D / 10, 0, 1)); const k = 0.90 + 0.20 * n; return [c[0] * k, c[1] * k, c[2] * k]; };
    const L = B.land(K, { w, d, nx: 220, ny: 130, base: 0, h: hf, tint, px: 1000, grain: 10, at: o.at, cut: { s: st, e: st, w: st, n: st } });
    const tr = []; for (let i = 0; i < 900; i++) { const u = hash(i, 1, 5), v = 0.08 + 0.9 * hash(i, 2, 5), z = L.h(u, v), H = (z - z0) / s; if (H > 1.2 || fbm(u * 7, v * 5, 3, 31) < 0.50 || (v < 0.2 && (Math.abs(u - u1) < 0.09 || Math.abs(u - u2) < 0.09))) continue; tr.push([(u - 0.5) * w, (v - 0.5) * d, z - 0.0005, 0.0085, H > 0.5 ? 0 : 1]); } B.trees(K, tr, { at: o.at });
    L.shaft = [(u1 - 0.5) * w, (u2 - 0.5) * w]; L.z0 = z0; L.front = -d / 2; return L;
  };
  /* a batch of melt in the cut face (or a lobe of lava on the ground). .show({ prof, X, glass, dark }): prof = 24 temperatures
     from heart to rim, then 24 more out into the wall rock */
  A3.batch = (K, o) => {
    const T = K.T, g = K.group(o), D = new Float32Array(48 * 4), tx = new T.DataTexture(D, 48, 1, T.RGBAFormat, T.FloatType); tx.minFilter = tx.magFilter = T.NearestFilter; tx.needsUpdate = true; K.sc.trash.push(tx);
    const glow = `vec3 heat(float t){ float g = clamp((t - 470.0) / 730.0, 0.0, 1.0); return vec3(1.0, 0.08 + 0.62 * g * g, 0.01 + 0.30 * g * g * g) * pow(g, 1.25) * 1.75; } float prof(float r){ float x = clamp(r * 24.0 - 0.5, 0.0, 46.9), i = floor(x); return mix(texelFetch(tp, ivec2(int(i), 0), 0).r, texelFetch(tp, ivec2(int(i) + 1, 0), 0).r, x - i); } float hn(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); } float nn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hn(i), hn(i + vec3(1,0,0)), f.x), mix(hn(i + vec3(0,1,0)), hn(i + vec3(1,1,0)), f.x), f.y), mix(mix(hn(i + vec3(0,0,1)), hn(i + vec3(1,0,1)), f.x), mix(hn(i + vec3(0,1,1)), hn(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
    const U = { tp: { value: tx }, X: { value: 0 }, gls: { value: 0 }, dk: { value: 0 }, grain: { value: 60 }, tm: { value: 0 } };
    const m = new T.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.8, envMapIntensity: 0.8 }); m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; uniform sampler2D tp; uniform float X, gls, dk, grain, tm; ' + glow).replace('#include <map_fragment>', `float bn = nn(vO * grain), bm = nn(vO * grain * 0.5 + 9.0); vec3 pc = mix(mix(vec3(0.62, 0.47, 0.41), vec3(0.74, 0.71, 0.66), step(0.55, bn)), vec3(0.12), step(0.82, bm)), dc = mix(vec3(0.11, 0.115, 0.11), vec3(0.33, 0.335, 0.33), step(0.58, bn)); vec3 cc = mix(vec3(0.030, 0.026, 0.028), mix(pc, dc, dk), X); diffuseColor.rgb = cc;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.78, 0.14, gls);').replace('#include <emissivemap_fragment>', 'float rr = length(vec2(vO.x, vO.z)) + 0.05 * (nn(vO * 5.0 + vec3(0.0, 0.0, tm * 0.12)) - 0.5); totalEmissiveRadiance += heat(prof(clamp(rr, 0.0, 0.99))) * (0.80 + 0.40 * nn(vO * 7.0 + vec3(tm * 0.10, 0.0, 0.0)));'); }; m.customProgramCacheKey = () => 'a3-7e-batch';
    const bump = (x, y, z) => 1 + 0.10 * (fbm(x * 2.2 + 5, z * 2.2 + y * 1.6 + 3, 3, o.seed || 1) - 0.5) * 2; const geo = new T.SphereGeometry(1, 72, 40), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const k = bump(P.getX(i), P.getY(i), P.getZ(i)); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k); } geo.computeVertexNormals(); g.ball = K.mesh(geo, m, { in: g });
    /* the wall rock it heats: a red halo on the cut face */
    const hm = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'precision highp float; varying vec2 q; uniform sampler2D tp; uniform float tm; ' + glow + ' void main(){ float r = length(q); if (r > 2.0) discard; float t = texelFetch(tp, ivec2(int(clamp((r - 1.0) * 24.0, 0.0, 23.0)) + 24, 0), 0).r; float w = clamp((t - 180.0) / 620.0, 0.0, 1.0); vec3 c = mix(vec3(0.55, 0.16, 0.05), vec3(1.0, 0.42, 0.10), w); gl_FragColor = vec4(c, w * 0.85 * smoothstep(2.0, 1.75, r)); }' }); g.halo = new T.Mesh(new T.CircleGeometry(2, 64), hm); g.halo.rotation.x = Math.PI / 2; g.halo.renderOrder = 2; g.add(g.halo);
    g.lamp = K.lamp('#FF7A2E', 0, { in: g, at: [0, -0.05, 0.01], range: 0.5 });
    g.show = q => { for (let i = 0; i < 48; i++) D[i * 4] = q.prof[i] == null ? 20 : q.prof[i]; tx.needsUpdate = true; U.X.value = q.X; U.gls.value = q.glass ? 1 : 0; U.dk.value = q.dark ? 1 : 0; U.tm.value = q.t || 0; U.grain.value = q.grain || 60; const h = clamp((q.prof[0] * 0.4 + q.prof[16] * 0.6 - 480) / 700, 0, 1); g.lamp.intensity = 0.012 * h * h; }; return g;
  };
  /* a crucible of melt: the ladle both batches were poured from */
  A3.crucible = (K, o) => { const g = K.group(o); K.lathe([[0, 0], [0.020, 0], [0.024, 0.004], [0.031, 0.045], [0.032, 0.050], [0.0275, 0.050], [0.0215, 0.008], [0, 0.006]], 'castIron', { in: g, m: { color: '#4A4642', metalness: 0.1, roughness: 0.9 } }); const p = K.cyl(0.0265, 0.001, 'glow', { in: g, at: [0, 0, 0.039], cast: false, m: { color: '#FF8A2E' } }); const l = K.lamp('#FF7A2E', 0.01, { in: g, at: [0, 0, 0.075], range: 0.4 }); K.contact(0.045, { in: g }); g.heat = (c, k) => { p.material.color.set(c); l.intensity = 0.01 * k; }; return g; };

  /* a drum of rock or sediment, r across, h tall, standing on z = 0 of its group: its side and both ends carry one solid pattern */
  A3.drum = (K, type, r, h, o) => { o = o || {}; const T = K.T, g = K.group(o), sg = new T.CylinderGeometry(r, r, h, 72, 1, true).rotateX(Math.PI / 2).translate(0, 0, h / 2), c = TAU * r; { const uv = sg.attributes.uv, P = sg.attributes.position; for (let i = 0; i < uv.count; i++) { uv.setX(i, i % 73 / 72); } void P; }
    g.side = A3.slab(K, type, c, h, { in: g, geo: sg, cyl: r, res: 1024, seed: o.seed, layer: o.layer, m: Object.assign({ side: T.FrontSide }, o.m) }); g.top = A3.slab(K, type, 2 * r, 2 * r, { in: g, geo: new T.CircleGeometry(r, 72).translate(0, 0, h), disc: 1, res: 384, seed: o.seed, layer: (o.layer || 0) + h * 50, m: o.m }); g.low = A3.slab(K, type, 2 * r, 2 * r, { in: g, geo: new T.CircleGeometry(r, 72).rotateX(Math.PI), disc: 1, res: 256, seed: o.seed, layer: (o.layer || 0) - h * 50, m: o.m }); g.parts = [g.side, g.top, g.low]; return g; };
})();
