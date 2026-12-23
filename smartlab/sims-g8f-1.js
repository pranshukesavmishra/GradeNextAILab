/* ============================================================
   GRADE 8 · UNIT F · LAB 1 — The Mutation Lab (F1.1–F1.5)

   One letter → one chain → one blood sample → a whole genome → a plate of bacteria → a family.
     change     walk along the haemoglobin gene, edit a letter, and stand in the builder while it reads the result
   Drawing: window.A3_8F (a3-g8f.js) on GL3. Design sheets: docs/labs/8f-sheets.md; notes: docs/labs/8f.md.
   ============================================================ */
(function () {
  'use strict';
  const L = window.InsightLab, Camera = L.Camera, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const kit = () => window.KITMS;

  /* Lab 8F-1 "The Mutation Lab" — model only, no drawing, no DOM.
   * Deterministic: no Date, no Math.random, no Float32Array.
   * Every published number used here is listed with its source in sources-1.md.
   * window.InsightLab.models.g8fMut
   */
  (function (root) {
    'use strict';

    // ---------------------------------------------------------------- part 1
    // Human beta-globin coding sequence, RefSeq NM_000518.5 positions 51..494
    // (fetched 2026-12-23 from NCBI E-utilities, and from Ensembl ENST00000335295
    // CDS, which is letter-for-letter the same). 444 letters = 147 codons + stop.
    var CDS =
      'ATGGTGCATCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAAC' +
      'GTGGATGAAGTTGGTGGTGAGGCCCTGGGCAGGCTGCTGGTGGTCTACCCTTGGACCCAG' +
      'AGGTTCTTTGAGTCCTTTGGGGATCTGTCCACTCCTGATGCTGTTATGGGCAACCCTAAG' +
      'GTGAAGGCTCATGGCAAGAAAGTGCTCGGTGCCTTTAGTGATGGCCTGGCTCACCTGGAC' +
      'AACCTCAAGGGCACCTTTGCCACACTGAGTGAGCTGCACTGTGACAAGCTGCACGTGGAT' +
      'CCTGAGAACTTCAGGCTCCTGGGCAACGTGCTGGTCTGTGTGCTGGCCCATCACTTTGGC' +
      'AAAGAATTCACCCCACCAGTGCAGGCTGCCTATCAGAAAGTGGTGGCTGGTGTGGCTAAT' +
      'GCCCTGGCCCACAAGTATCACTAA';

    // 3' untranslated region of the same transcript (positions 495..628).
    // Needed when a mutation destroys the stop codon and the chain runs on.
    var UTR3 =
      'GCTCGCTTTCTTGCTGTCCAATTTCTATTAAAGGTTCCTTTGTTCCCTAAGTCCAACTAC' +
      'TAAACTGGGGGATATTATGAAGGGCCTTGAGCATCTGGATTCTGCCTAATAAAAAACATT' +
      'TATTTTCATTGCAA';

    // The standard genetic code, written in TCAG order (NCBI translation table 1).
    var BASES = 'TCAG';
    var CODE_STR =
      'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';
    var CODE = {};
    (function () {
      var k = 0, i, j, m;
      for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) for (m = 0; m < 4; m++)
        CODE[BASES[i] + BASES[j] + BASES[m]] = CODE_STR[k++];
    })();

    // one-letter, three-letter, full name, and one simple property.
    // Groups follow the usual textbook grouping (Nelson & Cox, Lehninger
    // Principles of Biochemistry, ch. 3): nonpolar "avoids water", polar
    // uncharged "likes water", basic "positive", acidic "negative".
    // "water" column: Kyte & Doolittle (1982) hydropathy, J Mol Biol 157:105.
    var AA_RAW = [
      ['A', 'Ala', 'alanine', 'avoids water', 1.8, 1],
      ['R', 'Arg', 'arginine', 'positive', -4.5, 7],
      ['N', 'Asn', 'asparagine', 'likes water', -3.5, 4],
      ['D', 'Asp', 'aspartic acid', 'negative', -3.5, 4],
      ['C', 'Cys', 'cysteine', 'likes water', 2.5, 2],
      ['Q', 'Gln', 'glutamine', 'likes water', -3.5, 5],
      ['E', 'Glu', 'glutamic acid', 'negative', -3.5, 5],
      ['G', 'Gly', 'glycine', 'avoids water', -0.4, 0],
      ['H', 'His', 'histidine', 'positive', -3.2, 6],
      ['I', 'Ile', 'isoleucine', 'avoids water', 4.5, 4],
      ['L', 'Leu', 'leucine', 'avoids water', 3.8, 4],
      ['K', 'Lys', 'lysine', 'positive', -3.9, 5],
      ['M', 'Met', 'methionine', 'avoids water', 1.9, 4],
      ['F', 'Phe', 'phenylalanine', 'avoids water', 2.8, 7],
      ['P', 'Pro', 'proline', 'avoids water', -1.6, 3],
      ['S', 'Ser', 'serine', 'likes water', -0.8, 2],
      ['T', 'Thr', 'threonine', 'likes water', -0.7, 3],
      ['W', 'Trp', 'tryptophan', 'avoids water', -0.9, 10],
      ['Y', 'Tyr', 'tyrosine', 'likes water', -1.3, 8],
      ['V', 'Val', 'valine', 'avoids water', 4.2, 3],
      ['*', 'Ter', 'stop', 'stop', 0, 0]
    ];
    var AA = {};
    (function () {
      for (var i = 0; i < AA_RAW.length; i++) {
        var r = AA_RAW[i];
        AA[r[0]] = {
          one: r[0], three: r[1], full: r[2], property: r[3],
          water: r[4],        // Kyte-Doolittle hydropathy, + = avoids water
          sideAtoms: r[5],    // heavy atoms in the side chain (counted from 2HHB)
          charge: r[3] === 'positive' ? 1 : (r[3] === 'negative' ? -1 : 0)
        };
      }
    })();

    // Per-residue facts of the real beta chain, measured here from the
    // deoxyhaemoglobin crystal structure 2HHB (Fermi, Perutz, Shaanan &
    // Fourme 1984, J Mol Biol 175:159), chain B, residues 1..146 in the
    // legacy numbering (= bead 2..147 counted from the start Met).
    //   nb   = number of other CB atoms within 1.0 nm (how buried it is)
    //   hemA = distance to the nearest haem atom, in 0.1 A steps (capped 250)
    //   ifcA = distance to the nearest atom of another chain, same units
    var NB = ('14 8 16 10 7 10 19 16 12 19 17 13 10 17 15 11 10 15 9 11 11 12 19 24 22 18 17 25 22 17 21 24 17 12 15 11 9 19 16 12 14 15 7 5 15 13 10 16 8 9 11 9 12 20 13 12 16 7 12 18 14 12 15 20 13 10 15 20 12 12 18 11 9 15 15 8 11 17 10 10 17 13 14 18 23 14 9 15 20 15 14 20 18 11 8 9 9 17 16 15 12 18 21 16 15 22 22 16 20 22 16 14 20 22 14 11 15 13 9 5 11 17 12 6 11 18 14 11 19 20 11 16 20 17 13 19 21 19 16 19 27 19 15 17 13 5').split(' ');
    var HEMA = ('136 171 148 205 218 211 177 175 195 175 132 160 181 155 90 164 172 126 136 103 122 135 103 94 114 117 83 52 95 98 40 53 99 112 76 88 70 41 62 71 37 36 83 68 52 118 148 100 154 155 156 175 154 112 136 161 114 105 77 96 107 80 32 80 76 37 37 58 66 38 40 69 83 78 93 118 118 113 150 122 94 115 118 87 42 98 76 39 80 96 38 22 89 108 80 35 76 39 64 70 67 36 36 64 66 38 65 92 92 65 103 130 123 112 156 174 162 159 207 234 209 148 199 200 191 162 151 158 137 108 116 115 84 73 94 90 43 67 89 90 35 91 116 131 77 157').split(' ');
    var IFCA = ('96 80 100 110 146 121 68 132 152 117 113 152 150 98 137 170 140 143 150 151 133 104 106 112 83 62 74 90 59 28 66 78 38 30 33 36 29 56 43 29 60 72 44 92 104 89 100 70 89 79 44 67 89 74 38 84 109 139 145 104 111 150 148 139 153 180 149 132 183 188 124 179 204 188 155 203 169 142 137 146 142 93 152 177 142 136 133 109 86 91 88 56 52 66 68 61 34 41 25 40 34 49 77 64 36 78 56 35 45 67 39 38 56 67 35 27 57 58 34 41 67 29 36 36 41 63 28 35 59 71 27 60 90 71 73 104 128 100 88 120 95 68 82 82 39 25').split(' ');

    function num(a) { var o = [], i; for (i = 0; i < a.length; i++) o.push(+a[i]); return o; }
    NB = num(NB); HEMA = num(HEMA); IFCA = num(IFCA);

    // ---------------------------------------------------------------- helpers
    function transcribe(dna) { return dna.replace(/T/g, 'U'); }

    // Translate DNA from the first letter. Stops at the first stop codon.
    // readOn: keep going past the end of `seq` into `tail` (used when the stop
    // codon is destroyed, so the ribosome runs into the 3' untranslated region).
    function translate(seq, tail) {
      var s = tail ? seq + tail : seq, out = '', i, c, aa;
      for (i = 0; i + 3 <= s.length; i += 3) {
        c = s.substr(i, 3);
        aa = CODE[c];
        if (aa === undefined) break;      // an N or a short last codon
        if (aa === '*') return { protein: out, stop: true, stopAt: i / 3 + 1, ranOff: false };
        out += aa;
      }
      return { protein: out, stop: false, stopAt: 0, ranOff: true };
    }

    var PROTEIN = translate(CDS).protein;     // 147 beads, M...H
    var MATURE = PROTEIN.slice(1);            // 146, the chain after the start bead is clipped

    // ---------------------------------------------------------------- part 2
    var CLASS_WORDS = {
      silent: 'the same chain',
      missense: 'one bead changed',
      nonsense: 'the chain stops early',
      frameshift: 'every bead after that point changes',
      startLost: 'no chain at all (the start is gone)',
      stopLost: 'a longer chain (the stop is gone)',
      inFrame: 'one bead fewer (or more) and the rest in step'
    };
    // the answer to the stage's prediction, in the teacher's four-or-five options
    var PREDICT_OPTION = {
      silent: 'same', missense: 'oneBead', nonsense: 'stopsEarly',
      frameshift: 'allAfter', startLost: 'noChain', stopLost: 'longer',
      inFrame: 'oneBead'
    };

    /* mutate(seq, {kind:'sub'|'ins'|'del', pos, base, n})
     *   pos  1-based letter of the coding sequence (1..444; ins may use 445)
     *   base the new letter for 'sub', or the letter put in for 'ins'
     *   n    how many letters to take out for 'del' (default 1); for 'ins',
     *        `base` may be more than one letter.
     * Returns the DNA, the working copy (mRNA), the chain, the class, the first
     * bead that differs, and the length of the chain in beads.            */
    function mutate(seq, spec) {
      seq = seq || CDS;
      var kind = spec.kind, pos = spec.pos | 0, base = spec.base || '', n = spec.n || 1;
      var dna, i;
      if (kind === 'sub') {
        if (pos < 1 || pos > seq.length) throw new Error('pos out of range');
        if (!/^[ACGT]$/.test(base)) throw new Error('base must be A, C, G or T');
        dna = seq.slice(0, pos - 1) + base + seq.slice(pos);
      } else if (kind === 'del') {
        if (pos < 1 || pos > seq.length) throw new Error('pos out of range');
        n = Math.max(1, Math.min(n, seq.length - pos + 1));
        dna = seq.slice(0, pos - 1) + seq.slice(pos - 1 + n);
      } else if (kind === 'ins') {
        if (pos < 1 || pos > seq.length + 1) throw new Error('pos out of range');
        if (!/^[ACGT]+$/.test(base)) throw new Error('base must be A, C, G or T');
        dna = seq.slice(0, pos - 1) + base + seq.slice(pos - 1);
      } else throw new Error('kind must be sub, ins or del');

      var shift = dna.length - seq.length;
      var oldT = translate(seq, UTR3), newT = translate(dna, UTR3);
      var was = oldT.protein, now = newT.protein;

      // where the two chains first differ (bead number counted from the start Met)
      var first = null;
      for (i = 0; i < Math.max(was.length, now.length); i++) {
        if (was[i] !== now[i]) {
          first = {
            bead: i + 1, legacyCodon: i,        // books number the mature chain, Met = 0
            from: was[i] || null, to: now[i] || null
          };
          break;
        }
      }

      var cls, beadShift = shift / 3;         // whole beads gained (+) or lost (-)
      if (dna.slice(0, 3) !== 'ATG') cls = 'startLost';
      else if (shift % 3 !== 0) cls = 'frameshift';
      else if (!newT.stop || now.length > was.length + Math.max(0, beadShift)) cls = 'stopLost';
      else if (now === was) cls = 'silent';
      else if (kind !== 'sub') cls = (now.length === was.length + beadShift) ? 'inFrame' : 'nonsense';
      else if (now.length < was.length) cls = 'nonsense';
      else cls = 'missense';

      return {
        kind: kind, pos: pos, base: base, n: kind === 'del' ? n : base.length,
        dna: dna, mrna: transcribe(dna), protein: now,
        cls: cls, says: CLASS_WORDS[cls], option: PREDICT_OPTION[cls],
        firstChange: first, length: now.length, wasLength: was.length,
        codon: Math.ceil(pos / 3), stillStops: newT.stop
      };
    }

    /* survey() — every single-letter swap of the gene, 3 per letter.
     * Fast: it only re-reads the codon that changed, except where the frame
     * can run on (start and stop codons), which are handled by mutate(). */
    function survey(seq) {
      seq = seq || CDS;
      var L = seq.length, counts = { silent: 0, missense: 0, nonsense: 0, startLost: 0, stopLost: 0 },
        byPos = [], i, b, out = [], total = 0;
      var prot = translate(seq).protein, nCod = prot.length + 1;
      for (i = 1; i <= L; i++) {
        var ci = Math.ceil(i / 3), off = (i - 1) % 3, c0 = seq.substr((ci - 1) * 3, 3), r = [0, 0, 0, 0, 0];
        for (b = 0; b < 4; b++) {
          var nb2 = BASES[b];
          if (nb2 === seq[i - 1]) continue;
          total++;
          var c1 = c0.slice(0, off) + nb2 + c0.slice(off + 1), a0 = CODE[c0], a1 = CODE[c1], cls;
          if (ci === 1) cls = (c1 === 'ATG') ? 'silent' : 'startLost';
          else if (ci === nCod) cls = (a1 === '*') ? 'silent' : 'stopLost';
          else if (a1 === a0) cls = 'silent';
          else if (a1 === '*') cls = 'nonsense';
          else cls = 'missense';
          counts[cls]++;
          r[['silent', 'missense', 'nonsense', 'startLost', 'stopLost'].indexOf(cls)]++;
          out.push({ pos: i, base: nb2, cls: cls, codon: ci, from: a0, to: a1 });
        }
        byPos.push(r);
      }
      var shares = {}, k;
      for (k in counts) if (counts.hasOwnProperty(k)) shares[k] = counts[k] / total;
      return { total: total, counts: counts, shares: shares, byPos: byPos, all: out };
    }

    // ---------------------------------------------------------------- part 3
    // Real, named human HBB variants with a documented effect.
    // legacy = the codon number the books use (mature chain, start Met = 0).
    // clinvar = ClinVar variation accession (fetched 2026-12-23);
    // src = the key published source, spelled out in sources-1.md.
    var VARIANTS = [
      { name: 'Hb S (sickle)', hgvs: 'NM_000518.5(HBB):c.20A>T', legacy: 6, change: 'GAG>GTG',
        aa: 'Glu>Val', cls: 'missense', rs: 'rs334', clinvar: 'VCV000015333', hbvar: 226,
        oxygenCarried: 1.0, oxygenCarriedEstimate: false,
        verdict: 'carries oxygen as usual - and sticks to its neighbours once it has let go of it',
        otherEffect: { name: 'sticks when deoxygenated', says: 'Hb S binds and releases oxygen like the usual protein; what is different is that deoxygenated molecules stick end to end into stiff fibres that bend the cell.', src: 'HbVar ID 226 (function and stability: normal); Henry et al. 2020, PNAS 117:15018' },
        effect: 'carrier (one copy) healthy and strongly protected from severe falciparum malaria; two copies = sickle cell disease',
        evidence: 'documented', src: 'Ingram 1957; Williams 2005; Taylor 2012; ClinVar' },
      { name: 'Hb C', hgvs: 'NM_000518.5(HBB):c.19G>A', legacy: 6, change: 'GAG>AAG',
        aa: 'Glu>Lys', cls: 'missense', rs: 'rs33930165', clinvar: 'VCV000015126',
        oxygenCarried: 1.0, oxygenCarriedEstimate: false,
        verdict: 'carries oxygen as usual; the cell stiffens and target cells appear',
        otherEffect: { name: 'the cell stiffens', says: 'Two copies give a mild haemolytic anaemia with target cells; the oxygen the protein carries is not the problem.', src: 'ClinVar VCV000015126' },
        effect: 'two copies: mild haemolytic anaemia with target cells; also protects against severe malaria (OR 0.27 homozygous)',
        evidence: 'documented', src: 'Taylor 2012; ClinVar' },
      { name: 'Hb E', hgvs: 'NM_000518.5(HBB):c.79G>A', legacy: 26, change: 'GAG>AAG',
        aa: 'Glu>Lys', cls: 'missense', rs: 'rs33950507', clinvar: 'VCV000015161',
        oxygenCarried: 1.0, oxygenCarriedEstimate: false,
        verdict: 'carries oxygen as usual; less of it is made',
        otherEffect: { name: 'the message is cut badly', says: 'The same letter also makes the cell cut the working copy in the wrong place, so less beta chain is made - a thalassaemia on top of a bead change.', src: 'ClinVar VCV000015161' },
        effect: 'mild: the new letter also makes the cell cut the message badly, so less beta chain is made (thalassaemia-like); common in South-East Asia',
        evidence: 'documented', src: 'ClinVar; Taylor 2012' },
      { name: 'Hb G-Makassar', hgvs: 'NM_000518.5(HBB):c.20A>C', legacy: 6, change: 'GAG>GCG',
        aa: 'Glu>Ala', cls: 'missense', clinvar: 'VCV000015175',
        oxygenCarried: 1.0, oxygenCarriedEstimate: false,
        verdict: 'no known harm',
        otherEffect: null,
        effect: 'no known harm: 38 carriers in Malaysia had normal blood counts; the same codon as Hb S, a different letter',
        evidence: 'documented', src: 'Sangkitporn 2002; Esa 2023; ClinVar (Likely benign)' },
      { name: 'codon 39 nonsense', hgvs: 'NM_000518.5(HBB):c.118C>T', legacy: 39, change: 'CAG>TAG',
        aa: 'Gln>stop', cls: 'nonsense', clinvar: 'VCV000015402',
        effect: 'no beta chain from that copy (beta-zero thalassaemia); two copies = transfusion-dependent anaemia; the commonest beta-zero change around the Mediterranean',
        evidence: 'documented', src: 'ClinVar; Thein 2013' },
      { name: 'codon 6 -A (frameshift)', hgvs: 'NM_000518.5(HBB):c.20del', legacy: 6, change: '-A',
        aa: 'Glu>Val then frameshift', cls: 'frameshift', clinvar: 'VCV000015418',
        effect: 'beta-zero thalassaemia; the chain ends after 18 beads',
        evidence: 'documented', src: 'ClinVar (p.Glu7ValfsTer28)' },
      { name: 'codon 8/9 +G (frameshift)', hgvs: 'NM_000518.5(HBB):c.27dup', legacy: 8, change: '+G',
        aa: 'frameshift', cls: 'frameshift', clinvar: 'VCV000036308',
        effect: 'beta-zero thalassaemia; common in South Asia',
        evidence: 'documented', src: 'ClinVar' },
      { name: 'start codon ATG>GTG', hgvs: 'NM_000518.5(HBB):c.1A>G', legacy: 0, change: 'ATG>GTG',
        aa: 'start lost', cls: 'startLost', clinvar: 'VCV000439140',
        effect: 'the builder never starts here: beta-zero thalassaemia',
        evidence: 'documented', src: 'ClinVar' },
      { name: 'Hb Kansas', hgvs: 'NM_000518.5(HBB):c.308A>C', legacy: 102, change: 'AAC>ACC',
        aa: 'Asn>Thr', cls: 'missense', clinvar: 'VCV000015235',
        oxygenCarried: 0.8, oxygenCarriedEstimate: true,
        verdict: 'holds oxygen loosely, so blood looks blue-tinged',
        otherEffect: { name: 'lets oxygen go too easily', says: 'Carriers look blue-tinged (cyanosis) but are well. The documented fact is the low oxygen affinity; the 80% on the gauge is an ESTIMATE of what that means for oxygen carried.', src: 'ClinVar VCV000015235 (Benign); HbVar' },
        effect: 'holds oxygen loosely: carriers look blue-tinged (cyanosis) but are not ill — a change that is neither harmful nor helpful at rest',
        evidence: 'documented', src: 'ClinVar (Benign); HbVar' },
      { name: 'Hb Koln', hgvs: 'NM_000518.5(HBB):c.295G>A', legacy: 98, change: 'GTG>ATG',
        aa: 'Val>Met', cls: 'missense', clinvar: 'VCV000015241',
        oxygenCarried: 0.7, oxygenCarriedEstimate: true,
        verdict: 'the chain falls apart, so there is less haemoglobin',
        otherEffect: { name: 'unstable chain', says: 'The chain comes apart inside the cell (Heinz bodies) and the cell is destroyed early; one copy is enough. The 70% on the gauge is an ESTIMATE; the instability is documented.', src: 'ClinVar VCV000015241; HbVar' },
        effect: 'unstable chain: one copy is enough to cause a mild haemolytic anaemia (Heinz bodies)',
        evidence: 'documented', src: 'ClinVar; HbVar' },
      { name: 'Hb D-Punjab', hgvs: 'NM_000518.5(HBB):c.364G>C', legacy: 121, change: 'GAA>CAA',
        aa: 'Glu>Gln', cls: 'missense', clinvar: 'VCV000015152',
        oxygenCarried: 1.0, oxygenCarriedEstimate: false,
        verdict: 'no harm on its own',
        otherEffect: { name: 'only with Hb S', says: 'Harmless by itself; with Hb S in the other copy it gives a sickling disease.', src: 'ClinVar VCV000015152' },
        effect: 'harmless on its own; with Hb S it gives a sickling disease',
        evidence: 'documented', src: 'ClinVar; HbVar' },
      { name: 'Hb O-Arab', hgvs: 'NM_000518.5(HBB):c.364G>A', legacy: 121, change: 'GAA>AAA',
        aa: 'Glu>Lys', cls: 'missense', clinvar: 'VCV000015292',
        oxygenCarried: 1.0, oxygenCarriedEstimate: false,
        verdict: 'mild on its own',
        otherEffect: { name: 'only with Hb S', says: 'Mild by itself; with Hb S in the other copy it gives a severe sickling disease.', src: 'ClinVar VCV000015292' },
        effect: 'mild on its own; with Hb S it gives a severe sickling disease',
        evidence: 'documented', src: 'ClinVar; HbVar' },
      { name: 'His 2 silent (CAT>CAC)', hgvs: 'NM_000518.5(HBB):c.9T>C', legacy: 2, change: 'CAT>CAC',
        aa: 'His>His', cls: 'silent', clinvar: 'VCV000193106',
        effect: 'no change to the chain at all; carried by healthy people',
        evidence: 'documented', src: 'ClinVar (Benign)' },
      { name: 'Hb Camperdown (silent-looking)', hgvs: 'NM_000518.5(HBB):c.29C>G', legacy: 9, change: 'TCT>TGT',
        aa: 'Ser>Cys', cls: 'missense', clinvar: 'VCV000015316',
        oxygenCarried: 1.0, oxygenCarriedEstimate: false, verdict: 'no known harm', otherEffect: null,
        effect: 'no known harm (ClinVar benign/likely benign)', evidence: 'documented', src: 'ClinVar' },
      { name: 'beta 21 Asp>Tyr', hgvs: 'NM_000518.5(HBB):c.64G>T', legacy: 21, change: 'GAT>TAT',
        aa: 'Asp>Tyr', cls: 'missense', clinvar: 'VCV000015399',
        oxygenCarried: 1.0, oxygenCarriedEstimate: false, verdict: 'no known harm', otherEffect: null,
        effect: 'no known harm (ClinVar likely benign)', evidence: 'documented', src: 'ClinVar' },
      { name: 'beta 79 Asp>Tyr (Hb G-Accra)', hgvs: 'NM_000518.5(HBB):c.238G>T', legacy: 79, change: 'GAT>TAT',
        aa: 'Asp>Tyr', cls: 'missense', clinvar: 'VCV000015371',
        oxygenCarried: 1.0, oxygenCarriedEstimate: false, verdict: 'no known harm', otherEffect: null,
        effect: 'no known harm (ClinVar likely benign)', evidence: 'documented', src: 'ClinVar' },
      { name: 'beta 120 Lys>Asn (Hb Hikari-like)', hgvs: 'NM_000518.5(HBB):c.363A>C', legacy: 120, change: 'AAA>AAC',
        aa: 'Lys>Asn', cls: 'missense', clinvar: 'VCV000015329',
        oxygenCarried: 1.0, oxygenCarriedEstimate: false, verdict: 'no known harm', otherEffect: null,
        effect: 'no known harm (ClinVar benign/likely benign)', evidence: 'documented', src: 'ClinVar' },
      { name: 'beta 143 His>Tyr (Hb Little Rock region)', hgvs: 'NM_000518.5(HBB):c.430C>T', legacy: 143, change: 'CAC>TAC',
        aa: 'His>Tyr', cls: 'missense', clinvar: 'VCV000015565',
        oxygenCarried: 1.0, oxygenCarriedEstimate: false, verdict: 'no known harm', otherEffect: null,
        effect: 'no known harm (ClinVar likely benign)', evidence: 'documented', src: 'ClinVar' },
      { name: 'beta 146 His>Pro (Hb York)', hgvs: 'NM_000518.5(HBB):c.440A>C', legacy: 146, change: 'CAC>CCC',
        aa: 'His>Pro', cls: 'missense', clinvar: 'VCV000015395',
        oxygenCarried: 0.8, oxygenCarriedEstimate: true,
        verdict: 'holds oxygen too tightly, so the body makes extra red cells',
        otherEffect: { name: 'will not let oxygen go', says: 'It holds oxygen too tightly to hand over in the tissues, so the body makes too many red cells. The 80% on the gauge is an ESTIMATE; the high affinity is documented.', src: 'ClinVar VCV000015395 (Pathogenic); HbVar' },
        effect: 'holds oxygen too tightly: too many red cells are made',
        evidence: 'documented', src: 'ClinVar (Pathogenic); HbVar' },
      { name: 'codon 17 nonsense', hgvs: 'NM_000518.5(HBB):c.52A>T', legacy: 17, change: 'AAG>TAG',
        aa: 'Lys>stop', cls: 'nonsense', clinvar: 'VCV000015401',
        effect: 'beta-zero thalassaemia; common in China and South-East Asia',
        evidence: 'documented', src: 'ClinVar (expert panel)' },
      { name: 'codon 41/42 -TTCT', hgvs: 'NM_000518.5(HBB):c.126_129del', legacy: 41, change: '-TTCT',
        aa: 'frameshift', cls: 'frameshift', clinvar: 'VCV000015417',
        effect: 'beta-zero thalassaemia; the commonest beta change in China',
        evidence: 'documented', src: 'ClinVar' }
    ];

    // A benchmark drawn from ClinVar (fetched 2026-12-23): every HBB missense
    // single-letter change whose germline classification is clear. B = benign or
    // likely benign, P = pathogenic or likely pathogenic. Used to measure how
    // often the rule below guesses right; it is NOT used to make the guess.
    var BENCH = ('233A>T:B 9T>G:B 16C>G:B 373C>A:B 349C>T:B 430C>T:B 262A>C:B 64G>T:B 238G>T:B ' +
      '314G>C:B 363A>C:B 29C>G:B 9T>A:B 308A>C:B 397A>C:B 130G>C:B 420T>A:B 169G>C:B 23A>G:B 20A>C:B ' +
      '83C>G:P 327C>A:P 127T>A:P 290T>G:P 82G>A:P 92G>T:P 294C>A:P 160G>A:P 327C>G:P 323G>A:P ' +
      '279C>G:P 93G>C:P 107A>G:P 91A>G:P 279C>A:P 294C>G:P 190C>A:P 436T>A:P 249G>C:P 81G>C:P ' +
      '98T>A:P 92G>A:P 205C>T:P 292C>A:P 80A>G:P 137T>G:P 422C>T:P 383A>G:P 202G>A:P 347C>A:P ' +
      '344T>C:P 277C>A:P 263C>T:P 86T>G:P 320T>G:P 343C>A:P 182T>A:P 383A>C:P 191A>G:P 298G>T:P ' +
      '440A>C:P 298G>C:P 293A>T:P 83C>A:P 268A>C:P 320T>A:P 431A>C:P 86T>A:P 320T>C:P 332T>C:P ' +
      '20A>T:P 19G>A:P 79G>A:P 295G>A:P 364G>C:P 364G>A:P 328G>A:P 304G>C:P 431A>G:P 70G>T:P ' +
      '92G>C:P 59A>G:P 82G>T:P').split(' ');

    /* ESTIMATE. For a change nobody has reported, this rule guesses how much
     * of the protein's job survives. It is not a measurement. The rule uses
     * only facts measured from 2HHB (how buried the bead is, whether it touches
     * the haem, whether it touches another chain) and the two amino acids'
     * size and water-liking. Scored against the ClinVar benchmark above in
     * test-1.mjs; the hit rate is reported there and in sources-1.md.      */
    function ruleMissense(bead, to) {
      var i = bead - 1;                       // bead 1 = start Met (not in 2HHB)
      var from = PROTEIN[i];
      if (!from) throw new Error('bead out of range');
      if (from === to) return { works: 1, why: 'the same bead', estimate: true, basis: 'rule' };
      var r = i - 1;                          // index into the 2HHB arrays
      if (r < 0) return { works: 0, why: 'the start bead: no chain is made', estimate: true, basis: 'rule' };
      var nb = NB[r], hem = HEMA[r] / 10, ifc = IFCA[r] / 10;
      var a = AA[from], b = AA[to];
      var dSize = Math.abs(a.sideAtoms - b.sideAtoms);
      var dWater = Math.abs(a.water - b.water);
      var dChg = Math.abs(a.charge - b.charge);
      var loss = 0, why = [];
      if (hem < 4.5) { loss += 0.55 + 0.04 * dSize + 0.03 * dWater; why.push('touches the iron-holding ring'); }
      else if (hem < 7) { loss += 0.18 + 0.02 * dSize; why.push('close to the iron-holding ring'); }
      if (nb >= 18) {                         // packed inside
        loss += 0.05 * dSize + 0.05 * dWater + 0.25 * dChg;
        why.push('packed inside the fold');
      } else if (nb >= 13) {
        loss += 0.025 * dSize + 0.02 * dWater + 0.1 * dChg;
        why.push('half buried');
      } else { why.push('faces the water on the outside'); }
      if (ifc < 4.5) { loss += 0.18 + 0.03 * dSize; why.push('touches another chain'); }
      if (to === 'P') { loss += (nb >= 13 ? 0.7 : 0.35); why.push('proline breaks the spiral'); }
      if (from === 'G' && nb >= 18) { loss += 0.3; why.push('only the smallest bead fits here'); }
      if (from === 'C' || to === 'C') { loss += 0.05; }
      // every swap is some chemistry: even on the outside the rule never says
      // "exactly as before", because a surface change can still do something
      // this picture cannot see (Hb S is the standing example)
      loss += 0.012 * dSize + 0.006 * dWater;
      var works = Math.max(0, Math.min(0.97, 1 - loss));
      return {
        works: Math.round(works * 100) / 100,
        verdict: works > 0.8 ? 'probably makes no difference to the oxygen it carries'
          : works > 0.45 ? 'probably weakens it' : 'probably wrecks it',
        why: why.join('; '),
        buried: nb, haemDistance: hem, interfaceDistance: ifc,
        estimate: true, basis: 'rule',
        caution: 'this rule only sees the folded shape; it cannot see stickiness, ' +
          'cutting of the message, or how long the chain lasts'
      };
    }

    /* Which real variant is "this bead changed to that letter"?
     * Built once from VARIANTS, by actually mutating the gene.             */
    var VAR_BY_BEAD = (function () {
      var idx = {}, i, m;
      for (i = 0; i < VARIANTS.length; i++) {
        var v = VARIANTS[i];
        m = /:c\.(\d+)([ACGT])>([ACGT])$/.exec(v.hgvs);
        if (!m) continue;
        var mu = mutate(CDS, { kind: 'sub', pos: +m[1], base: m[3] });
        if (mu.cls !== 'missense') continue;
        v.bead = mu.firstChange.bead; v.from = mu.firstChange.from; v.to = mu.firstChange.to;
        idx[v.bead + ':' + v.to] = v;
      }
      return idx;
    })();

    /* estimateMissense(bead, to) — what one changed bead does.
     * A real, named human variant is answered from the literature
     * (basis 'documented'); anything nobody has reported falls back to the
     * rule above (basis 'rule', estimate true). Two numbers come back, because
     * the oxygen gauge is not the whole story: `works` is the oxygen the
     * protein still carries, and `otherEffect` is what the gauge cannot see. */
    function estimateMissense(bead, to) {
      var v = VAR_BY_BEAD[bead + ':' + to];
      if (!v) return ruleMissense(bead, to);
      return {
        works: v.oxygenCarried,
        verdict: v.verdict,
        why: v.effect,
        otherEffect: v.otherEffect || null,
        variant: v.name, hgvs: v.hgvs, legacyCodon: v.legacy,
        basis: 'documented', estimate: false, source: v.src,
        buried: NB[bead - 2], haemDistance: HEMA[bead - 2] / 10, interfaceDistance: IFCA[bead - 2] / 10
      };
    }

    // Look up a real variant by its HGVS name, by c. position+base, or by name.
    function variant(q) {
      var i;
      for (i = 0; i < VARIANTS.length; i++) {
        var v = VARIANTS[i];
        if (v.hgvs === q || v.name === q || v.hgvs.indexOf(':c.' + q) >= 0) return v;
      }
      return null;
    }

    /* What a change does to the person: a documented answer where one exists,
     * otherwise a clearly marked estimate. */
    function consequence(spec) {
      var m = mutate(CDS, spec), q, v, i;
      if (spec.kind === 'sub') q = spec.pos + CDS[spec.pos - 1] + '>' + spec.base;
      else if (spec.kind === 'del') q = spec.pos + (spec.n > 1 ? '_' + (spec.pos + spec.n - 1) : '') + 'del';
      else q = spec.pos + 'ins' + spec.base;
      v = variant(q);
      if (v) return { known: true, variant: v, mutation: m, says: v.effect, source: v.src };
      var est;
      if (m.cls === 'silent') est = { works: 1, why: 'the chain is letter-for-letter the same', estimate: true };
      else if (m.cls === 'missense') est = estimateMissense(m.firstChange.bead, m.firstChange.to);
      else if (m.cls === 'nonsense' || m.cls === 'frameshift') est = {
        works: 0, estimate: true,
        why: 'the chain ends after ' + m.length + ' of 147 beads; a short chain is destroyed, so this copy makes no haemoglobin'
      };
      else if (m.cls === 'startLost') est = { works: 0, why: 'the builder never starts: this copy makes no haemoglobin', estimate: true };
      else est = { works: 0.3, why: 'the chain runs on to ' + m.length + ' beads and is unstable', estimate: true };
      return { known: false, variant: null, mutation: m, says: est.verdict || '', estimate: est, source: 'ESTIMATE — rule stated in sources-1.md' };
    }

    // The class shares of this gene's 1,332 single-letter swaps, worked out once
    // at load (used by part 5 as the stand-in for any coding letter).
    var M_SURVEY_SHARES = (function () { return survey(CDS).shares; })();

    // ---------------------------------------------------- seeded randomness
    // mulberry32: same seed, same stream, on every machine, for ever.
    function rng(seed) {
      var a = (typeof seed === 'string') ? hash(seed) : (seed | 0) >>> 0;
      a = (a + 0x6D2B79F5) >>> 0;
      return function () {
        a = (a + 0x6D2B79F5) >>> 0;
        var t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    function hash(s) {
      var h = 2166136261, i;
      for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
      return h >>> 0;
    }
    function gauss(r) {                       // Box-Muller, no Date, no Math.random
      var u = 1 - r(), v = r();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    function poisson(r, mean) {               // exact for small means, normal above 30
      if (mean <= 0) return 0;
      if (mean > 30) return Math.max(0, Math.round(mean + Math.sqrt(mean) * gauss(r)));
      var L = Math.exp(-mean), k = 0, p = 1;
      do { k++; p *= r(); } while (p > L);
      return k - 1;
    }

    // ---------------------------------------------------------------- part 4
    // Red cells with Hb S: what fraction of them is sickled.
    // Read off Fig. 11 of Henry, Cellmer, Dunkelberger, Metaferia, Hofrichter,
    // Li, Ostrowski, Ghirlando, Louis, Moussa, Schechter, Eaton (2020) PNAS
    // 117:15018, by digitising the published curves (10 torr = 10 mmHg).
    //  equilibrium = how many cells would hold fibres if there were all the time
    //                in the world; invivo = after a 1 s (fast) or 4 s (slow)
    //                fall of the oxygen pressure, which is what a cell really has.
    var PO2_GRID = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50];
    var SICKLE = {
      AA: {                                   // two usual copies: no Hb S at all
        equilibrium: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        fast: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        slow: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
      },
      AS: {                                   // one copy: 38% Hb S, 58% Hb A, 4% A2
        equilibrium: [0.985, 0.985, 0.984, 0.977, 0.965, 0.937, 0.840, 0.669, 0.410, 0.203, 0.080],
        fast: [0.010, 0.008, 0.004, 0.003, 0.001, 0, 0, 0, 0, 0, 0],
        slow: [0.027, 0.020, 0.011, 0.009, 0.002, 0, 0, 0, 0, 0, 0]
      },
      SS: {                                   // two copies: 88% Hb S
        equilibrium: [1.000, 1.000, 1.000, 1.000, 0.998, 0.991, 0.977, 0.955, 0.930, 0.870, 0.797],
        fast: [0.384, 0.339, 0.277, 0.218, 0.181, 0.160, 0.140, 0.125, 0.102, 0.083, 0.066],
        slow: [0.677, 0.629, 0.548, 0.440, 0.339, 0.245, 0.183, 0.152, 0.133, 0.116, 0.094]
      }
    };
    var GENOTYPE_SHOWN = { AA: 'A + A', AS: 'A + T', SS: 'T + T', AC: 'A + C (G-Makassar)', CC: 'C + C (G-Makassar)' };

    // fraction of red cells sickled at an oxygen pressure, in mmHg
    function sickled(pO2, genotype, mode) {
      var g = SICKLE[genotype === 'CC' || genotype === 'AC' ? 'AA' : genotype];
      if (!g) throw new Error('genotype must be AA, AS, SS (or AC/CC)');
      var row = g[mode || 'slow'];
      if (!row) throw new Error('mode must be equilibrium, fast or slow');
      if (pO2 <= 0) return row[0];
      if (pO2 >= 50) return row[row.length - 1];
      var i = Math.floor(pO2 / 5), f = (pO2 - 5 * i) / 5;
      return row[i] + f * (row[i + 1] - row[i]);
    }
    // Oxygen on the haemoglobin, Hill equation with the paper's own constants
    // (p50 = 28.5 torr, n = 2.6; Henry et al. 2020, same paper).
    function oxygenSaturation(pO2) {
      var x = Math.pow(Math.max(pO2, 0) / 28.5, 2.6);
      return x / (1 + x);
    }
    // The delay: measured sickling times of single cells at zero oxygen,
    // Zarkowsky & Hochmuth 1975, J Clin Invest 56:1023 (room temperature).
    var DELAY = {
      SS_seconds: 2.0, AS_seconds: 70,
      capillaryTransit_seconds: [0.2, 1.5],   // animal muscle, quoted by Henry 2020
      says: 'a trait cell needs about 35 times longer to bend than a disease cell, ' +
        'and both are usually out of the narrow vessel before it happens'
    };
    // Malaria. Published risk of severe falciparum malaria for a carrier (HbAS).
    var MALARIA = {
      severe_OR: 0.09, severe_CI: [0.06, 0.12], severe_src: 'Taylor, Parobek & Fairhurst 2012, Lancet Infect Dis 12:457 (meta-analysis of case-control studies)',
      severe_OR_multicentre: 0.14, severe_CI_multicentre: [0.12, 0.16], multicentre_src: 'MalariaGEN 2014, Nat Genet 46:1197 (11,890 cases)',
      cohort: { mild: 0.50, admitted: 0.75, severe: 0.90 },
      cohort_src: 'Williams et al. 2005, J Infect Dis 192:178 (two Kenyan cohorts): 50% protected against mild malaria, 75% against admission, almost 90% against severe or complicated malaria',
      uncomplicated_IRR: 0.69, uncomplicated_CI: [0.61, 0.79],
      HbC_homozygous_OR: 0.27, HbC_heterozygous_OR: 0.83
    };
    function malariaProtection(genotype, outcome) {
      if (genotype !== 'AS') return { protection: 0, note: 'only the carrier (A + T) is protected', estimate: false };
      var p = MALARIA.cohort[outcome || 'severe'];
      if (p === undefined) throw new Error('outcome must be mild, admitted or severe');
      return {
        protection: p, oddsRatio: outcome === 'severe' ? MALARIA.severe_OR : null,
        note: Math.round(p * 100) + '% fewer episodes than a child with two usual copies',
        source: MALARIA.cohort_src, estimate: false
      };
    }
    /* Why the sickle letter stays in the population: the carrier is fittest.
     * q* = s_AA / (s_AA + s_SS) is the textbook equilibrium of a balanced
     * polymorphism (Haldane 1949; Allison 1954 applied it to Hb S). */
    function alleleEquilibrium(sAA, sSS) {
      var q = sAA / (sAA + sSS);
      return {
        q: q, p: 1 - q,
        carriers: 2 * q * (1 - q), disease: q * q,
        fitness: { AA: 1 - sAA, AS: 1, SS: 1 - sSS },
        observed: { YRI: 0.139, AFR_1000G: 0.0998, note: '1000 Genomes phase 3 frequency of the rs334 sickle allele' },
        estimate: true, why: 'the selection coefficients are chosen within published ranges; the equilibrium itself is exact'
      };
    }

    /* Malaria in the two bloods. Documented anchors:
     *  - growth is the same in A+A, A+T and T+T cells at high oxygen (18%),
     *    and parasites are destroyed in A+T and T+T cells at 1-5% oxygen
     *    (Friedman 1978, PNAS 75:1994, as set out by Taylor, Cerami &
     *    Fairhurst 2013, PLoS Pathog 9:e1003327);
     *  - infected A+T cells sickle more readily than uninfected ones
     *    (Roth et al. 1978, quoted in the same review);
     *  - the ring-to-ring cycle of P. falciparum is 48 h.
     * ESTIMATE: the number of new parasites per cycle (8) and the exact shape
     * of the oxygen effect. The suppression is taken to be the share of cells
     * that hold fibres at equilibrium — the parasite sits in the cell for
     * hours, so the slow (equilibrium) curve is the right one, not the
     * one-second curve that decides whether a cell jams a vessel.          */
    var PARASITE = {
      perCycle: 8, cycleHours: 48, estimate: true,
      // How much less parasite a carrier ends up with. This is NOT compounded
      // from a per-cycle kill: the in-vitro literature does not support that
      // (Archer et al. 2018, PNAS 115:7350, find growth ARREST in A+T cells at
      // low oxygen; Orjih 2005, Acta Trop 94:25, finds growth in A+T cells at
      // 3% oxygen much like growth at 15-18%). The size of the effect is taken
      // from the field instead, where it was actually measured in people:
      densityRatioAtWorkingMuscle: 10,         // A+A : A+T, infected cells
      densityRatioRange: [7, 11],
      densityRatio_src: 'Williams et al. 2005, J Infect Dis 192:178 (about 90% ' +
        'protection against severe malaria = about 10x); Taylor et al. 2012, Lancet ' +
        'Infect Dis 12:457 (OR 0.09 = 11x); MalariaGEN 2014, Nat Genet 46:1197 (OR 0.14 = 7x)',
      cap_why: 'the ratio is capped at the top of that published range however long the run, ' +
        'because protection is against severe disease and does not grow without limit'
    };
    function sickledEquilibriumWide(pO2, genotype) {   // extended past 50 mmHg
      if (genotype === 'AA' || genotype === 'AC' || genotype === 'CC') return 0;
      if (pO2 <= 50) return sickled(pO2, genotype, 'equilibrium');
      var end = genotype === 'SS' ? 100 : 70, at50 = sickled(50, genotype, 'equilibrium');
      if (pO2 >= end) return 0;
      return at50 * (end - pO2) / (end - 50);          // ESTIMATE: linear run-out
    }
    function oxygenPercentToMmHg(pct) { return pct * 7.6; }   // of one atmosphere
    /* parasiteGrowth(o): o.genotype, o.oxygenPercent (or o.pO2), o.cycles
     * (48 h each), o.startPer1000 infected cells per 1,000 at the start.  */
    var WORKING_MUSCLE_MMHG = oxygenPercentToMmHg(2);   // the stage's lowest notch
    /* How much of the sickling effect is felt at this oxygen, 0 to 1: the share
     * of cells that would hold fibres, scaled against the same share at the
     * oxygen of a working muscle. Gradual, not a switch. */
    function sicklingPressure(pO2, g) {
      var full = sickledEquilibriumWide(WORKING_MUSCLE_MMHG, g);
      if (!full) return 0;
      return Math.max(0, Math.min(1, sickledEquilibriumWide(pO2, g) / full));
    }
    function parasiteGrowth(o) {
      o = o || {};
      var pO2 = o.pO2 === undefined ? oxygenPercentToMmHg(o.oxygenPercent === undefined ? 13 : o.oxygenPercent) : o.pO2;
      var g = o.genotype || 'AA', cycles = o.cycles === undefined ? 2 : o.cycles;
      var start = o.startPer1000 === undefined ? 1 : o.startPer1000;
      var cap = PARASITE.densityRatioRange[1];
      // the ratio this oxygen is worth, between 1 (no effect) and the published
      // figure for the oxygen of a working muscle; never more than the cap
      var pressure = sicklingPressure(pO2, g);
      var full = Math.min(PARASITE.densityRatioAtWorkingMuscle, cap);
      var ratio = 1 + (full - 1) * pressure;
      // The published figure is the outcome of a four-day run (two cycles), so
      // the gap opens over those two cycles and then holds. It is a ratio, not
      // a kill rate: nothing is compounded past it however long the run.
      var OPENS_OVER = 2, i, track = [], free = start, n = start, ratioNow = 1;
      for (i = 1; i <= cycles; i++) {
        free = Math.min(start * Math.pow(PARASITE.perCycle, i), 1000);
        ratioNow = Math.pow(ratio, Math.min(i, OPENS_OVER) / OPENS_OVER);
        n = free / ratioNow;            // a ratio, not a kill: the gap holds
        track.push(n);
      }
      track.unshift(start);
      var per = cycles > 0 ? Math.pow(n / start, 1 / cycles) : PARASITE.perCycle;
      return {
        genotype: g, pO2: pO2, oxygenPercent: pO2 / 7.6,
        perCycle: per, ratioToUsualBlood: ratio, cappedAt: cap,
        sicklingPressure: pressure,
        infectedPer1000: n, inUsualBlood: free, track: track,
        hours: cycles * PARASITE.cycleHours,
        estimate: true, source: PARASITE.densityRatio_src,
        says: ratio < 1.2 ? 'the parasite grows as it would in any blood'
          : (ratio < 4 ? 'the parasite grows, but more slowly'
            : 'far fewer parasites: infected cells bend at this oxygen and are cleared'),
        note: g === 'SS'
          ? 'A person with two sickle copies is NOT protected in life: they fall ill badly with malaria ' +
            '(Uyoga et al. 2022, Lancet Child Adolesc Health 6:606). This is a cell-level number only.'
          : null
      };
    }

    // ---------------------------------------------------------------- part 5
    var GENOME = {
      bases: 3055000000, src_bases: 'Nurk et al. 2022, Science 376:44 (T2T-CHM13, 3.055 Gbp)',
      codingExonShare: 0.012, src_coding: 'ENCODE Project Consortium 2012, Nature 489:57 ("protein coding exons (1.2%)")',
      constrainedShare: 0.082, src_constrained: 'Rands, Meader, Ponting & Lunter 2014, PLoS Genet 10:e1004525 (8.2%, 7.1-9.2%)',
      genes: 19116, src_genes: 'Piovesan et al. 2019, BMC Res Notes 12:315, Table 1 (19,116 known nuclear protein-coding genes)',
      perBasePerGeneration: 1.2e-8, src_rate: 'Kong et al. 2012, Nature 488:471 (fathers aged 29.7 on average)',
      /* 70.3 is the COHORT AVERAGE: 108,778 high-quality DNMs in 1,548 trios,
       * "resulting in an average of 70.3 DNMs per proband", at an average
       * parental age at conception of 30.1 years. It is NOT what the fitted
       * lines below give for this lab's default parents - see deNovoMean(). */
      deNovoMean: 70.3,
      src_deNovo: 'Jonsson et al. 2017, Nature 549:519 (1,548 Icelandic trios, 108,778 DNMs): ' +
        '"resulting in an average of 70.3 DNMs per proband"',
      cohortParentAge: 30.1,
      src_cohortParentAge: 'Jonsson et al. 2017, Methods: "the average parental age at conception for ' +
        'both parents, resulting in an estimate of g-hat = 30.1"',
      fatherPerYear: 1.51, motherPerYear: 0.37,
      fatherOffset: 6.05, motherOffset: 3.61,
      src_lines: 'Jonsson et al. 2017, Methods (Supplementary Table 6, consensus set): ' +
        'mu_f,g = 6.05 + 1.51 x a_f and mu_m,g = 3.61 + 0.37 x a_m',
      /* The two published numbers do not meet: the lines sum to 66.3 at 30.1/30.1
       * and 65.3 at a father of 30 and a mother of 28, against the cohort average
       * of 70.3. The lines are fitted to the phased consensus subset; 70.3 counts
       * every high-quality DNM. The lab draws from the LINES, so the number a
       * student sees is 65 at the default parents, not 70. */
      deNovoLinesAtCohortAge: 66.25,
      deNovoLinesAtLabDefault: 65.32,
      /* the average protein-spelling (coding) part of one human gene */
      codingLettersPerGene: 1352,
      src_codingLettersPerGene: 'Piovesan et al. 2019, BMC Res Notes 12:315, Table 2: ' +
        '25,840,698 bp of non-redundant coding exon over 19,116 genes = 1,352 bp a gene',
      /* The gold band is protein-spelling EXONS, not genes: most of a gene is
       * intron, and 1.2% of the genome is coding exon only. These are the words
       * the stage should use. */
      words: {
        region: 'the protein-spelling part of a gene',
        regionShort: 'protein-spelling DNA',
        landed: 'landed where letters spell a protein',
        pinKey: 'gold: in protein-spelling DNA'
      },
      exonicShareOfDeNovo: 73 / 4933, src_exonic: 'Kong et al. 2012: of 4,933 new mutations, 73 were in exons (2 new stops, 60 amino-acid changes)'
    };
    // Jonsson et al. 2017 fitted lines, added together.
    function deNovoMean(fatherAge, motherAge) {
      if (motherAge === undefined) motherAge = fatherAge - 2;
      return (GENOME.fatherOffset + GENOME.fatherPerYear * fatherAge) +
        (GENOME.motherOffset + GENOME.motherPerYear * motherAge);
    }
    /* newborn(seed, fatherAge, motherAge)
     * Drops one baby's real number of brand-new mutations on the genome at
     * random and says where each one lands and whether it changes a protein.
     * The three places are: inside a protein-coding exon (1.2% of the genome),
     * in a control region that is kept the same by selection but spells no
     * protein (8.2% constrained minus the coding part), or neither. */
    function newborn(seed, fatherAge, motherAge) {
      var r = rng(seed), mean = deNovoMean(fatherAge === undefined ? 30 : fatherAge, motherAge);
      var n = poisson(r, mean), hits = [], i;
      var sh = M_SURVEY_SHARES, coding = GENOME.codingExonShare, control = GENOME.constrainedShare - coding;
      var counts = { coding: 0, control: 0, neither: 0, changesProtein: 0, silent: 0, stops: 0 };
      for (i = 0; i < n; i++) {
        var u = r(), pos = Math.floor(r() * GENOME.bases), region, cls = null, changes = false;
        if (u < coding) {
          region = 'gene-coding'; counts.coding++;
          var v = r();
          if (v < sh.silent) cls = 'silent';
          else if (v < sh.silent + sh.missense) cls = 'missense';
          else if (v < sh.silent + sh.missense + sh.nonsense) cls = 'nonsense';
          else cls = 'startOrStop';
          changes = (cls !== 'silent');
          if (changes) counts.changesProtein++; else counts.silent++;
          if (cls === 'nonsense') counts.stops++;
        } else if (u < coding + control) { region = 'control region'; counts.control++; }
        else { region = 'neither'; counts.neither++; }
        hits.push({ pos: pos, region: region, cls: cls, changesProtein: changes });
      }
      return {
        fatherAge: fatherAge === undefined ? 30 : fatherAge,
        motherAge: motherAge === undefined ? (fatherAge === undefined ? 28 : fatherAge - 2) : motherAge,
        expected: mean, n: n, hits: hits, counts: counts,
        says: n + ' new letters; ' + counts.coding + ' landed where letters spell a protein; ' +
          counts.changesProtein + ' changed a protein'
      };
    }

    // ---------------------------------------------------------------- part 6
    // Mutation happens by chance, before the need.
    // Source, read in full on 23 Dec 2026 (PMC9249129): Hutchison EA, Scheffler A,
    // Militello KT, Reinhardt J, Nedelkovska H & Jamburuthugoda VK 2022,
    // "An Undergraduate Laboratory Exploring Mutational Mechanisms in Escherichia
    // coli Based on the Luria-Delbruck Experiment", J Microbiol Biol Educ
    // 23(1):e00211-21 (doi 10.1128/jmbe.00211-21). Every classroom number below
    // is from its Tables 1 and 2; the means were recomputed from the Table 1
    // colony counts and agree to the last digit printed.
    //
    // THE ONE THING TO KNOW ABOUT THIS TABLE. It gives TWO numbers for the same
    // wild-type cultures and they are not the same measurement:
    //   rate      3.08e-10 per cell per generation  = -ln(p0)/cells, from the 10
    //             zero plates out of 27 (the Poisson / p0 method)
    //   frequency 9.76e-09 mutants per cell at plating = 31.5 colonies / 3.23e9
    // The frequency is 31.7x the rate, because a mutant that arose early has
    // grown into a family by plating time. Under Luria-Delbruck a culture grown
    // G generations ends with frequency = rate x G/2, so these two numbers imply
    // G = 63 generations - nearly three times the 22 the culture really ran
    // (1e3 cells to 3.2e9). They CANNOT both be reproduced by one simulation.
    // The mean's own standard error here is sqrt(3793.3/27) = +/-11.9 colonies,
    // so the gap is about 1.7 standard errors: noisy data, not a contradiction.
    // This lab therefore anchors each function on the published number it exists
    // to show: replicaPlate on the FREQUENCY (it must put the published number of
    // colonies on the plate), luriaDelbruck on the RATE (it must get the rate
    // back out of p0). Both say which anchor they used in what they return.
    var BACTERIA = {
      rate: 3.08e-10,
      rate_src: 'Hutchison et al. 2022, J Microbiol Biol Educ 23(1):e00211-21, Table 2, wild-type ' +
        'E. coli B, individual cultures, "Mutation rate (Poisson equation)" = -ln(p0)/cells plated',
      frequency: 9.76e-9,
      frequency_src: 'same table, "Avg mutation frequency" = mean 31.5 colonies / 3.23e9 cells plated',
      frequencyOverRate: 9.76e-9 / 3.08e-10,          // 31.7 grown mutants per mutational event
      mutSRateFactor: 3.66e-8 / 9.76e-9,  // 3.75 - a FREQUENCY ratio (delta-mutS / wild type), same table
      genomeRate: 1e-3, genomeRate_src: 'Lee, Popodi, Tang & Foster 2012, PNAS 109:E2774 (abstract read: ' +
        '"the mutation rate of a wild-type E. coli strain is ~1 x 10-3 per genome per generation"; ' +
        'the 2.2e-10 per base often quoted with it is that figure divided by the 4.64 Mb genome, not a quoted number)',
      classroom: {
        individual: { mean: 31.5, variance: 3793.3, cellsPlated: 3.23e9, frequency: 9.76e-9, rate: 3.08e-10, cultures: 27, zeroPlates: 10 },
        batch: { mean: 4.6, variance: 60.3, cellsPlated: 2.85e9, frequency: 1.62e-9, rate: 6.47e-10, cultures: 19, zeroPlates: 3 },
        mutSIndividual: { mean: 136.8, variance: 4247.7, cellsPlated: 3.73e9, frequency: 3.66e-8, rate: null, cultures: 16, zeroPlates: 0 },
        mutSBatch: { mean: 177.6, variance: 2254.2, cellsPlated: 3.92e9, frequency: 4.53e-8, rate: null, cultures: 13, zeroPlates: 0 },
        src: 'Hutchison et al. 2022, Tables 1 and 2 (full text read, PMC9249129, 23 Dec 2026)'
      },
      /* THE VELVET. One rule, one number, used by the code and printed by the stage:
       *      a family of s cells prints with chance  1 - (1 - velvetTransfer)^s
       * i.e. each resistant cell in the family is lifted on its own with chance
       * velvetTransfer, and the family shows up if at least one is lifted. The
       * worked example a student should see: a family of TWO prints with chance
       * 1 - 0.7^2 = 0.51, about half the time. (The code used to run
       * 1 - exp(-velvet x s), the Poisson approximation to this, which gives 0.45
       * at s = 2 and 0.33 at velvet = 0.2 - neither of them the printed rule.) */
      velvetTransfer: 0.3, velvet_estimate: true,
      velvetFormula: '1 - (1 - velvetTransfer)^familySize',
      velvetWorkedExample: 'a family of 2 cells: 1 - (1 - 0.3)^2 = 1 - 0.49 = 0.51, about half the time',
      velvet_why: 'ESTIMATE: the velvet lifts only part of each patch. Lederberg & Lederberg 1952 ' +
        '(J Bacteriol 63:399) is scanned-page only on PMC (PMC169282) and is refused from every route ' +
        'tried here, so no transfer figure is quoted from it. 0.3 is the lab design sheet\'s number and ' +
        'is kept because the stage already prints it; the honest range is 10-40%. What IS published about ' +
        'velveteen transfer: it "is not very effective at picking up and transferring small colonies" and ' +
        'smudges after five or six prints from one master (Lederberg\'s own crude estimate of transfer ' +
        'efficiency is cited in the 1952 paper but its value could not be read).',
      /* HOW MANY CELLS A 9 cm PLATE HOLDS. Published anchors:
       *  - a standard bacterial lawn for a plaque assay is 1e8-1e9 cfu a plate,
       *    and ">1e9 cfu per plate" is already called a high plating density
       *    (Sanders ER 2012, J Vis Exp 63:e3064, PMC4846335);
       *  - Hutchison et al. 2022 spread 1 mL of overnight culture, on average
       *    3.23e9 cells, on one plate (so 3e9 cells on a plate is normal practice);
       *  - LB broth saturates near OD600 7, and growth leaves balance at OD600 0.3
       *    = 5e7 cells/mL (Sezonov, Joseleau-Petit & D'Ari 2007, J Bacteriol
       *    189:8746), i.e. about 1.2e9 cells/mL of LB; the ~20 mL of agar under a
       *    9 cm plate therefore holds nutrients for at most ~2e10 cells, and a
       *    surface lawn reaches only part of them.
       * So: a confluent lawn on a 9 cm plate is 1e9-1e10 cells. Anything above
       * 1e10 is a modelling choice and must be said to be one. */
      /* cells the overnight culture was started from. ESTIMATE in origin (the
       * paper's protocol does not give it), but CALIBRATED here: 3.154e6 is ten
       * doublings below the 3.23e9 plated - an ordinary 1-in-1,000 overnight
       * subculture - and it is the value that brings the modelled variance of
       * resistant families (3,226 over 40,000 plates) closest to the published
       * 3,793.3. See replicaPlate. */
      cultureInoculum: 3.154e6,
      cultureInoculum_estimate: true,
      plateDiameterMm: 90, plateUsableRadiusMm: 38,
      plateHoldsCells: 1e10,
      plateHoldsRange: [1e9, 1e10],
      plateHolds_src: 'Sanders ER 2012, J Vis Exp 63:e3064 (1e8-1e9 cfu a lawn; >1e9 cfu per plate is ' +
        'already a high plating density); Hutchison et al. 2022 (3.23e9 cells spread on one plate); ' +
        'Sezonov et al. 2007, J Bacteriol 189:8746 (LB saturates near OD600 7, ~1.2e9 cells/mL, so ~20 mL ' +
        'of agar carries nutrients for at most ~2e10 cells)'
    };

    /* Grow one population from `start` cells to `start * 2^g` cells, letting
     * copying mistakes happen at every division. This IS the Luria-Delbruck
     * process (not a curve fitted to it): a mistake made early is copied into a
     * huge family — a "jackpot" — and one made late gives a family of one.
     * Returns the families and the total number of resistant cells.        */
    function growCulture(r, generations, rate, start) {
      var cells = start || 1, families = [], mutants = 0, g, m, i;
      for (g = 0; g < generations; g++) {
        m = poisson(r, cells * rate);          // this generation's divisions
        for (i = 0; i < m; i++) {
          var size = Math.pow(2, generations - g - 1);
          families.push({ bornAtGeneration: g + 1, cells: size });
          mutants += size;
        }
        cells = cells * 2;
      }
      return { families: families, mutants: mutants, cells: cells, events: families.length };
    }

    /* The per-division rate that makes growCulture end at a given mutant
     * FREQUENCY after `generations` doublings. Luria-Delbruck bookkeeping:
     * a mistake at division g leaves 2^(G-g-1) descendants, so
     *   expected mutants = rate x N x G/2   and   frequency = rate x G/2.
     * For the published plate (9.76e-9 after 22 generations) this returns
     * 8.87e-10, i.e. 2.88 x the published per-division rate of 3.08e-10 — the
     * whole of the gap between the paper's two columns, out in the open.   */
    function rateForFrequency(frequency, generations) {
      return generations > 0 ? frequency / (generations / 2) : 0;
    }

    /* velvetPrints(familySize, velvet, survive) — the ONE velvet rule.
     * Each resistant cell of the family is lifted on its own with chance
     * `velvet` (and survives the drug with chance `survive`); the family shows
     * up on the print if at least one of them makes it:
     *      1 - (1 - velvet x survive)^familySize
     * s = 1 -> 0.30 · s = 2 -> 0.51 · s = 4 -> 0.76 · s = 16 -> 0.995.      */
    function velvetPrints(familySize, velvet, survive) {
      var v = velvet * (survive === undefined ? 1 : survive);
      if (v <= 0 || familySize <= 0) return 0;
      if (v >= 1) return 1;
      return 1 - Math.pow(1 - v, familySize);
    }

    /* replicaPlate(seed, o) — the Lederbergs' experiment, 1952.
     * The master plate is a lawn grown on the plate itself from `cultureCells`
     * cells spread from an overnight culture. Copying mistakes happen while the
     * culture grew AND while the lawn grows, so each resistant cell's family sits
     * as one patch. The velvet lifts part of every patch and prints it on each
     * drug plate, so the SAME patches grow on all the prints: they were there
     * before any drug was.
     *
     * WHAT CHANGED AND WHY (critic round 4). The old version drew the resistant
     * cells straight from the published per-division RATE (3.08e-10). Under
     * Luria-Delbruck that gives a mutant frequency of rate x G/2 = 3.4e-9 after
     * the culture's 22 generations, against the 9.76e-9 the same table measured:
     * at the published plating density the plate grew under one resistant family
     * where the paper counted 31.5 colonies. The rate is per cell per division;
     * the frequency counts the grown families, and the paper gives it as 31.7x
     * the rate. The default here is now anchored on the measured FREQUENCY.
     *
     *   o.cultureCells  cells of the overnight culture that are spread
     *                   (default 3.23e9 — the published plate)
     *   o.inoculum      cells the culture was started from (default 1e3, ESTIMATE)
     *   o.lawnGenerations  doublings on the plate itself (default 2: 3.23e9 cells
     *                   spread grow to 1.29e10, the top of what a 9 cm plate
     *                   holds — see BACTERIA.plateHoldsCells)
     *   o.anchor  'frequency' (default) reproduces the measured mutant frequency
     *             9.76e-9, so the published plate grows the published number of
     *             families; 'rate' runs the published per-division rate instead
     *             and reproduces about a third as many.
     *   o.rate    mutations per cell per generation. With anchor 'frequency' it
     *             is read as a MULTIPLE of BACTERIA.rate, so the stage's existing
     *             call (0 for "none", rate x mutSRateFactor for "four times")
     *             keeps working unchanged.
     *   o.plates  how many drug plates are printed (default 3)
     *   o.velvet  chance the velvet lifts any ONE resistant cell
     *             (default 0.3, an ESTIMATE; see BACTERIA.velvet_why)
     *   o.turn    degrees the velvet block is turned before printing
     *   o.drug    'full' (default), 'weak' (a tenth as deadly) or 'none'
     *   o.maxSpots  safety valve for jackpot plates (default 4000)            */
    function replicaPlate(seed, o) {
      o = o || {};
      var r = rng(seed),
        cultureCells = o.cultureCells || BACTERIA.classroom.individual.cellsPlated,
        /* What the overnight culture was started from. CALIBRATED, not guessed:
         * with the frequency anchor the mean is fixed at 31.5 whatever the
         * inoculum, but the VARIANCE is not, and the paper publishes that too
         * (3,793.3). An inoculum of 3.15e6 - ten doublings to 3.23e9, i.e. an
         * ordinary 1-in-1,000 overnight subculture - gives 3,226 over 40,000
         * plates, the closest any whole number of generations comes (9 gens
         * gives 1,777; 11 gives 5,560). It was 1e3, which gives 152,000. */
        inoculum = o.inoculum || BACTERIA.cultureInoculum,
        lawnGens = o.lawnGenerations === undefined ? 2 : o.lawnGenerations,
        rate = o.rate === undefined ? BACTERIA.rate : o.rate,
        anchor = o.anchor || 'frequency',
        freq = o.frequency === undefined ? BACTERIA.frequency : o.frequency,
        plates = o.plates || 3, velvet = o.velvet === undefined ? BACTERIA.velvetTransfer : o.velvet,
        turn = (o.turn || 0) * Math.PI / 180, drug = o.drug || 'full',
        maxSpots = o.maxSpots === undefined ? 4000 : o.maxSpots,
        gens = Math.max(1, Math.round(Math.log(cultureCells / inoculum) / Math.LN2));
      /* growCulture doubles exactly, so it ends at inoculum x 2^gens. Pull the
       * inoculum to whatever makes that land on cultureCells, or the culture the
       * plate is spread from is not the size the caller asked for (3.23e9 asked
       * for, 4.19e9 grown, 30% more cells and 30% more mutants). */
      inoculum = cultureCells / Math.pow(2, gens);
      // the rate actually used, and how far it is from the published one
      var rateScale = BACTERIA.rate > 0 ? rate / BACTERIA.rate : 0,
        rateUsed = anchor === 'frequency' ? rateForFrequency(freq, gens) * rateScale : rate;
      // 1. the culture: mistakes made while it grew, long before any plate
      var c = growCulture(r, gens, rateUsed, inoculum), master = [], i, p, k, id = 0;
      var grown = Math.pow(2, lawnGens), cells = cultureCells * grown;
      // 2. spread it: each resistant cell lands on its own and grows with the lawn
      var spreadMutants = c.mutants, truncated = spreadMutants > maxSpots;
      for (i = 0; i < Math.min(spreadMutants, maxSpots); i++) {
        var ang0 = r() * 2 * Math.PI, rad0 = BACTERIA.plateUsableRadiusMm * Math.sqrt(r());
        master.push({
          id: id++, x: rad0 * Math.cos(ang0), y: rad0 * Math.sin(ang0),
          resistantCells: grown, bornAtGeneration: 0, bornIn: 'the culture'
        });
      }
      /* 3. more mistakes while the lawn itself grows on the plate. These use the
       * published PER-DIVISION rate, not the frequency anchor: the frequency
       * anchor is a correction for clonal growth inside the overnight culture,
       * which growCulture already models, so carrying it onto the plate would
       * count the same correction twice. */
      var lawn = growCulture(r, lawnGens, rate, cultureCells);
      for (i = 0; i < lawn.families.length && master.length < maxSpots; i++) {
        var ang = r() * 2 * Math.PI, rad = BACTERIA.plateUsableRadiusMm * Math.sqrt(r());
        master.push({
          id: id++, x: rad * Math.cos(ang), y: rad * Math.sin(ang),
          resistantCells: lawn.families[i].cells,
          bornAtGeneration: lawn.families[i].bornAtGeneration, bornIn: 'the lawn'
        });
      }
      if (lawn.families.length + spreadMutants > maxSpots) truncated = true;
      c = { mutants: spreadMutants * grown + lawn.mutants };
      var prints = [], survive = drug === 'weak' ? 0.1 : 1, spots = [], seen = {};
      for (p = 0; p < plates; p++) {
        if (drug === 'none') { prints.push('lawn'); spots.push('lawn'); continue; }
        var grew = [];
        for (k = 0; k < master.length; k++) {
          var f = master[k];
          // at least one resistant cell has to be carried over on the velvet
          var carried = velvetPrints(f.resistantCells, velvet, survive);
          if (r() < carried) {
            grew.push({
              id: f.id, resistantCells: f.resistantCells,
              x: f.x * Math.cos(turn) - f.y * Math.sin(turn),
              y: f.x * Math.sin(turn) + f.y * Math.cos(turn)
            });
            seen[f.id] = 1;
          }
        }
        prints.push(grew); spots.push(grew.length);
      }
      var onAll = 0, distinct = 0, kk;
      if (drug !== 'none' && prints.length) {
        for (k = 0; k < prints[0].length; k++) {
          var id = prints[0][k].id, every = true;
          for (p = 1; p < prints.length; p++) {
            var here = false;
            for (i = 0; i < prints[p].length; i++) if (prints[p][i].id === id) here = true;
            if (!here) every = false;
          }
          if (every) onAll++;
        }
      }
      for (kk in seen) if (seen.hasOwnProperty(kk)) distinct++;
      return {
        master: master, prints: prints, generations: gens,
        resistantFamilies: master.length, resistantCells: c.mutants,
        spotsPerPlate: spots, spotsOnEveryPlate: onAll, differentPlacesSeen: distinct,
        turnedBy: o.turn || 0, cellsOnPlate: cells, mutantFrequency: c.mutants / cells,
        fromTheCulture: master.filter(function (f) { return f.bornIn === 'the culture'; }).length,
        // --- what this run was anchored on, and what a 9 cm plate really holds
        anchor: anchor, cellsSpread: cultureCells,
        rateUsed: rateUsed, publishedRate: BACTERIA.rate,
        rateOverPublished: BACTERIA.rate > 0 ? rateUsed / BACTERIA.rate : 0,
        publishedFrequency: BACTERIA.frequency,
        expectedFamiliesFromTheCulture: freq * rateScale * cultureCells,
        patchCells: grown,
        velvet: velvet, velvetFormula: BACTERIA.velvetFormula,
        velvetChanceForThisPatch: velvetPrints(grown, velvet, survive),
        velvetEstimate: true,
        plateHoldsCells: BACTERIA.plateHoldsCells,
        overPlateCapacity: cells > BACTERIA.plateHoldsCells,
        lawnIsModellingChoice: cells > BACTERIA.plateHoldsCells,
        tooManyToCount: truncated,
        says: 'the resistant patches sit in the same places on every print, because they were there before the drug',
        velvetSays: 'the velvet lifts one resistant cell in ' + Math.round(1 / velvet) +
          ', so a patch of ' + grown + ' cells prints ' + Math.round(velvetPrints(grown, velvet, survive) * 100) +
          ' times in 100 and a patch of 2 only 51 times in 100',
        lawnSays: cells > BACTERIA.plateHoldsCells
          ? 'MODELLING CHOICE: ' + cells.toExponential(2) + ' cells is more than a 9 cm plate really holds ' +
            '(a confluent lawn is 1e9-1e10 cells)'
          : 'the lawn is inside what a 9 cm plate really holds (1e9-1e10 cells)'
      };
    }

    /* Pick a point on the master plate with a toothpick and streak it on a drug
     * plate. It grows only if that point is on a resistant patch — and that part
     * of the plate never met the drug. */
    function pickFromMaster(result, x, y, radiusMm) {
      var rad = radiusMm === undefined ? 3 : radiusMm, i, best = null, bd = 1e9;
      for (i = 0; i < result.master.length; i++) {
        var f = result.master[i], d = Math.sqrt((f.x - x) * (f.x - x) + (f.y - y) * (f.y - y));
        if (d < bd) { bd = d; best = f; }
      }
      var hit = !!best && bd <= rad;
      return {
        grows: hit, family: hit ? best.id : null, distance: bd,
        says: hit ? 'this patch never met the drug, and it already resists it'
          : 'nothing grows: nearly all of the lawn is not resistant'
      };
    }

    /* luriaDelbruck(seed, o) — the fluctuation test.
     *  mode 'chance'  : mutations happen at random during growth (real biology)
     *  mode 'induced' : the drug makes each cell resist with a fixed chance
     * If mutation is by chance, variance >> mean (jackpots). If the drug caused
     * it, the counts are Poisson: variance = mean.                           */
    function luriaDelbruck(seed, o) {
      o = o || {};
      var r = rng(seed), cultures = o.cultures || 20,
        cells = o.cells || BACTERIA.classroom.individual.cellsPlated,
        start = o.start || BACTERIA.cultureInoculum,
        rate = o.rate === undefined ? BACTERIA.rate : o.rate,
        anchor = o.anchor || 'rate',
        freq = o.frequency === undefined ? BACTERIA.frequency : o.frequency,
        mode = o.mode || 'chance', gens = Math.round(Math.log(cells / start) / Math.LN2),
        counts = [], i, c;
      /* This function's job is the RATE: it must get 3.08e-10 back out of the
       * share of cultures with no colony at all (the p0 method), which is how the
       * paper's own rate was found. So it runs the published per-division rate
       * and NOT the frequency anchor that replicaPlate uses - with the frequency
       * anchor the counts come out at the paper's mean (31.5) but p0 then returns
       * 8.9e-10 instead of 3.08e-10. Pass anchor:'frequency' to see that. */
      var rateScale = BACTERIA.rate > 0 ? rate / BACTERIA.rate : 0,
        rateUsed = anchor === 'frequency' ? rateForFrequency(freq, gens) * rateScale : rate;
      // the same expected number of resistant cells either way, so only the
      // SHAPE of the spread can tell the two stories apart
      var expected = rateUsed * cells * gens / 2;
      for (i = 0; i < cultures; i++) {
        if (mode === 'chance') { c = growCulture(r, gens, rateUsed, start); counts.push(c.mutants); }
        else counts.push(poisson(r, expected));
      }
      var n = counts.length, mean = 0, j;
      for (j = 0; j < n; j++) mean += counts[j];
      mean /= n;
      var vr = 0;
      for (j = 0; j < n; j++) vr += (counts[j] - mean) * (counts[j] - mean);
      vr = n > 1 ? vr / (n - 1) : 0;
      var zeros = 0;
      for (j = 0; j < n; j++) if (counts[j] === 0) zeros++;
      var p0 = zeros / n, m = p0 > 0 ? -Math.log(p0) : null;
      return {
        mode: mode, counts: counts, cultures: n, cellsPerCulture: cells,
        generations: gens, expected: expected,
        mean: mean, variance: vr, ratio: mean > 0 ? vr / mean : 0,
        frequency: mean / cells, zeroCultures: zeros,
        rateFromP0: m === null ? null : m / cells,   // the p0 method
        anchor: anchor, rateUsed: rateUsed,
        publishedMean: BACTERIA.classroom.individual.mean,
        publishedVariance: BACTERIA.classroom.individual.variance,
        publishedFrequency: BACTERIA.frequency,
        publishedRate: BACTERIA.rate,
        publishedMeanStdErr: Math.sqrt(BACTERIA.classroom.individual.variance /
          BACTERIA.classroom.individual.cultures),
        rateVsFrequency: 'the rate is per cell per DIVISION; the frequency counts the grown ' +
          'families at plating time, and is 31.7x the rate in the paper\'s own table',
        says: mode === 'chance'
          ? 'a few cultures have jackpots: the spread is far wider than the mean'
          : 'every culture is much alike: spread equals the mean'
      };
    }

    // ---------------------------------------------------------------- part 7
    /* Lactase persistence: MCM6 intron 13, the letter 13,910 before the start
     * of LCT. rs4988235, chr2:135,851,076 on GRCh38 (Ensembl, fetched
     * 2026-12-23). The DNA below is the real human reference sequence
     * chr2:135,851,016-135,851,136 (UCSC hg38 API, fetched the same day).
     * LCT and MCM6 are read from the minus strand, so the famous C>T of the
     * gene strand is G>A on the plus strand printed by the browser.        */
    var LCT = {
      rs: 'rs4988235', chrom: 'chr2', pos38: 135851076, gene: 'MCM6 intron 13',
      upstreamOfLCT: 13910, ancestral: 'C (gene strand) = G (plus strand)',
      persistence: 'T (gene strand) = A (plus strand)',
      plusStrand: 'TCTAAAAATCAAACATTATACAAATGCAACCTAAGGAGGAGAGTTCCTTTGAGGCCAGGGG' +
        'CTACATTATCTTATCTGTATTGCCAGCGCAGAGGCCTACTAGTACATTGTAGGGTCTAAG',
        // 61st letter of plusStrand is the one that varies
      geneStrand: 'CTTAGACCCTACAATGTACTAGTAGGCCTCTGCGCTGGCAATACAGATAAGATAATGTAGC' +
        'CCCTGGCCTCAAAGGAACTCTCCTCCTTAGGTTGCATTTGTATAATGTTTGATTTTTAGA',
      variantIndex: 60,                        // 0-based, in both strings
      found: 'Enattah, Sahi, Savilahti, Terwilliger, Peltonen & Jarvela 2002, ' +
        'Nat Genet 30:233: C/T-13910 fitted every one of 236 people tested; ' +
        'the next best place, G/A-22018, fitted 229 of them.',
      africanAlleles: ['-14010*C', '-13915*G', '-13907*G'],
      african_src: 'Tishkoff et al. 2007, Nat Genet 39:31 (470 Tanzanians, Kenyans and Sudanese)',
      breathTest: { dose_g: 50, riseThreshold_ppm: 20, src: 'standard lactose hydrogen breath test (e.g. Sendino et al. 2020; Ruzsanyi et al. 2016): a rise of 20 ppm over baseline counts as malabsorption' }
    };
    // Allele frequency of the persistence letter, from the 1000 Genomes phase 3
    // and gnomAD genomes entries for rs4988235 (Ensembl, fetched 2026-12-23).
    var LCT_FREQ = [
      { group: 'Britain (GBR)', q: 0.720, src: '1000G phase 3' },
      { group: 'Utah, European ancestry (CEU)', q: 0.737, src: '1000G phase 3' },
      { group: 'Finland (FIN)', q: 0.591, src: '1000G phase 3' },
      { group: 'Spain (IBS)', q: 0.458, src: '1000G phase 3' },
      { group: 'Tuscany, Italy (TSI)', q: 0.089, src: '1000G phase 3' },
      { group: 'Punjab (PJL)', q: 0.260, src: '1000G phase 3' },
      { group: 'South Asia (all)', q: 0.114, src: '1000G phase 3' },
      { group: 'Africa (all 1000G)', q: 0.027, src: '1000G phase 3' },
      { group: 'Gambia (GWD)', q: 0.009, src: '1000G phase 3' },
      { group: 'East Asia (gnomAD)', q: 0.002, src: 'gnomAD genomes' },
      { group: 'Americas (gnomAD)', q: 0.228, src: 'gnomAD genomes' }
    ];
    var LCT_ANCIENT = [
      { when: '-6700', what: 'milk fats in pots across Europe: people were already milking', src: 'Evershed et al. 2022, Nature 608:336 (about 7,000 pot fat residues, 9,000 years)' },
      { when: '-2300', what: 'earliest carrier of the persistence letter in the ancient DNA screened: a Bell Beaker man, central Europe, 2300-2200 BC', src: 'Mathieson et al. 2015, Nature 528:499 (230 ancient Eurasians; individual I0112)' },
      { when: '-1200', what: 'still rare in Bronze Age Europe (Tollense, 3,200 years ago)', src: 'Burger et al. 2020, Curr Biol 30:4307' },
      { when: 'now', what: 'common in northern Europe; the letter has been rising for about 3,000 years, selection coefficient about 0.06', src: 'Burger et al. 2020' }
    ];
    /* Lactase activity against age, as a share of the level in a baby.
     * Persistence is dominant: one T is enough.
     * ESTIMATE: the shape of the fall is a fitted curve, anchored to Sardinian
     * children (Schirru et al. 2007, J Pediatr Gastroenterol Nutr 45:501):
     * among C/C children the breath test is positive in 85% by age 9. */
    function lactaseActivity(genotype, age) {
      var floor = (genotype === 'TT') ? 0.85 : (genotype === 'CT') ? 0.55 : 0.08;
      var fall = 1 / (1 + Math.exp((age - 5.5) / 1.3));
      return { activity: floor + (1 - floor) * fall, estimate: true, genotype: genotype, age: age };
    }
    var TESTABLE_AGE = 10;                     // old enough for the test to mean something
    var DIGEST_THRESHOLD = 0.25;               // ESTIMATE: below this a glass of milk is not digested
    function digestsMilk(genotype, age) {
      return lactaseActivity(genotype, age).activity >= DIGEST_THRESHOLD;
    }
    /* The breath test. Undigested milk sugar reaches the gut bacteria, which
     * make hydrogen; it crosses into the blood and is breathed out. A rise of
     * 20 ppm over the starting level after 50 g of lactose counts as
     * malabsorption (LCT.breathTest). ESTIMATE: the height and shape of the
     * curve; only the threshold, the dose and the timing are from the sources. */
    function breathHydrogen(genotype, age, minutes, who) {
      var act = lactaseActivity(genotype, age).activity;
      var undigested = Math.max(0, 1 - act / DIGEST_THRESHOLD);     // 0 when fully digested
      var peak = 8 + 80 * undigested;                               // ppm above baseline
      var t = minutes === undefined ? 120 : minutes;
      var shape = Math.exp(-Math.pow((t - 120) / 70, 2));           // peaks around 2 hours
      var base = 8;
      /* People differ: two people with the same genotype, dose and timing do not breathe out the
       * same hydrogen. The spread is real and large (gut flora, transit time, how much was drunk);
       * the SIZE of the spread here is an ESTIMATE, a seeded +/-22 % on the rise and +/-25 % on the
       * baseline, so that a class of twelve reads as twelve people and not twelve copies. The
       * threshold, the dose and the timing are the published ones; nothing in the test's verdict
       * depends on the spread, because `positive` is computed before it is applied. */
      var vr = 1, vb = 1;
      if (who !== undefined && who !== null) { var rr = rng('breath:' + who); vr = 0.78 + 0.44 * rr(); vb = 0.75 + 0.50 * rr(); }
      var rise0 = peak * shape;
      return {
        ppm: Math.round((base * vb + rise0 * vr) * 10) / 10,
        spread_estimate: true, person: who === undefined ? null : who,
        baseline: base, rise: Math.round(peak * shape * 10) / 10,
        positive: peak * shape >= LCT.breathTest.riseThreshold_ppm,
        minutes: t, genotype: genotype, age: age, estimate: true
      };
    }

    /* A seeded family of four generations whose letters explain who drinks milk.
     * Founder letters are drawn from a real population frequency (default
     * Finland, where the letter was found). */
    function pedigree(seed, o) {
      o = o || {};
      var r = rng(seed), q = o.q === undefined ? 0.591 : o.q, people = [], id = 0;
      function draw() { return (r() < q) ? 'T' : 'C'; }
      function make(gen, age, a, b, father, mother) {
        var g = [a, b].sort().join('');          // CC, CT or TT
        var p = {
          id: id++, generation: gen, age: age, alleles: a + b, genotype: g === 'TC' ? 'CT' : g,
          father: father === undefined ? null : father, mother: mother === undefined ? null : mother
        };
        p.lactase = Math.round(lactaseActivity(p.genotype, age).activity * 100) / 100;
        p.drinksMilk = digestsMilk(p.genotype, age);
        people.push(p); return p;
      }
      var gg1 = make(1, 86, draw(), draw()), gg2 = make(1, 83, draw(), draw());
      var gh1 = make(1, 84, draw(), draw()), gh2 = make(1, 81, draw(), draw());
      function child(gen, age, f, m) {
        return make(gen, age, f.alleles[Math.floor(r() * 2)], m.alleles[Math.floor(r() * 2)], f.id, m.id);
      }
      var g2a = child(2, 58, gg1, gg2), g2b = child(2, 56, gh1, gh2);
      var g3a = child(3, 31, g2a, g2b), g3b = child(3, 29, g2a, g2b);
      var spouse = make(3, 30, draw(), draw());
      var g4 = [child(4, 7, g3a, spouse), child(4, 4, g3a, spouse), child(4, 11, g3a, spouse)];
      return {
        people: people,
        note: 'one T is enough: persistence is dominant. Children under about 5 digest milk whatever their letters.',
        adultsDrinking: people.filter(function (p) { return p.age >= 18 && p.drinksMilk; }).length,
        adults: people.filter(function (p) { return p.age >= 18; }).length,
        founders: [gg1.id, gg2.id, gh1.id, gh2.id], youngest: g4.map(function (p) { return p.id; }),
        alsoTested: [g3b.id]
      };
    }

    /* tracePanel(seed) — the hunt itself, as it was really done.
     * Twelve people are read at the eight places where this family's DNA
     * differs. Place 0 is the real one (-13910 C>T). Place 1 is its neighbour
     * -22018 G>A (rs182549), which travels with it: in the family it fits
     * perfectly, so two places survive. Among 236 people, Enattah et al. 2002
     * found -13910 fitting all 236 and -22018 fitting 229 — so the second place
     * breaks once enough people are tested (7 misses in 236 = 1 person in 34).
     * The other six places are a teaching construction, not real genotypes:
     * their letters are drawn by the seed and checked not to fit.           */
    function tracePanel(seed, o) {
      o = o || {};
      var fam = pedigree(seed, o), r = rng('trace:' + seed), i, j;
      var people = fam.people.map(function (p) {
        return {
          id: p.id, generation: p.generation, age: p.age, drinksMilk: p.drinksMilk,
          breath_ppm: breathHydrogen(p.genotype, p.age, undefined, p.id).ppm,
          letters: [p.genotype, p.genotype === 'CC' ? 'GG' : (p.genotype === 'CT' ? 'GA' : 'AA')]
        };
      });
      var names = ['-13910 C>T (rs4988235)', '-22018 G>A (rs182549)'];
      // six places that vary but do not fit
      var tries = 0;
      while (names.length < 8 && tries < 500) {
        tries++;
        var col = [], ok = true;
        for (i = 0; i < people.length; i++) {
          var a = r() < 0.5 ? 'A' : 'G', b = r() < 0.5 ? 'A' : 'G';
          col.push([a, b].sort().join(''));
        }
        // a place "fits" if carrying at least one A goes with digesting milk
        // in everyone old enough to test (younger children digest milk anyway:
        // the switch has not finished turning down, Schirru et al. 2007)
        for (i = 0; i < people.length; i++) {
          if (people[i].age < TESTABLE_AGE) continue;
          var has = col[i].indexOf('A') >= 0;
          if (has !== people[i].drinksMilk) { ok = false; break; }
        }
        if (ok) continue;                       // by luck it fits: throw it away
        for (j = 0; j < people.length; j++) people[j].letters.push(col[j]);
        names.push('place ' + (names.length + 1) + ' (made up for the lesson)');
      }
      function fits(place) {
        var k;
        for (k = 0; k < people.length; k++) {
          if (people[k].age < TESTABLE_AGE) continue;
          var carries = place === 0
            ? people[k].letters[0].indexOf('T') >= 0
            : people[k].letters[place].indexOf('A') >= 0;
          if (carries !== people[k].drinksMilk) return false;
        }
        return true;
      }
      var fitting = [];
      for (i = 0; i < names.length; i++) if (fits(i)) fitting.push(i);
      // how many places still fit when more people are tested
      function withPeople(n) {
        // the family of 12 was chosen so that both places fit; every further
        // person has the published 7-in-236 chance of breaking -22018
        var misses = poisson(rng('more:' + seed + ':' + n), Math.max(0, n - people.length) * 7 / 236);
        return { tested: n, fitting: misses > 0 ? 1 : 2, mismatchesAtMinus22018: misses };
      }
      return {
        people: people, places: names, fitting: fitting, fits: fits, withPeople: withPeople,
        says: fitting.length + ' of the 8 places fit everyone in this family; only one of them is the cause',
        source: LCT.found
      };
    }

    // ---------------------------------------------------------------- export
    var M = {
      about: 'Grade 8 Unit F lab 1 — mutation model (HBB NM_000518.5)',
      GENE: {
        symbol: 'HBB', accession: 'NM_000518.5', cdsFrom: 51, cdsTo: 494,
        cds: CDS, utr3: UTR3, letters: CDS.length, codons: CDS.length / 3,
        protein: PROTEIN, mature: MATURE, beads: PROTEIN.length
      },
      CODE: CODE, AA: AA, STRUCT: { nb: NB, haem: HEMA, iface: IFCA, pdb: '2HHB chain B' },
      CLASS_WORDS: CLASS_WORDS,
      VARIANTS: VARIANTS, BENCH: BENCH,
      transcribe: transcribe, translate: translate,
      mutate: mutate, survey: survey,
      variant: variant, estimateMissense: estimateMissense, beadEffect: estimateMissense,
      ruleMissense: ruleMissense, VAR_BY_BEAD: VAR_BY_BEAD, consequence: consequence,
      // 4 — what a change does to a red cell
      PO2_GRID: PO2_GRID, SICKLE: SICKLE, GENOTYPE_SHOWN: GENOTYPE_SHOWN, DELAY: DELAY, MALARIA: MALARIA,
      sickled: sickled, oxygenSaturation: oxygenSaturation,
      malariaProtection: malariaProtection, alleleEquilibrium: alleleEquilibrium,
      PARASITE: PARASITE, parasiteGrowth: parasiteGrowth, oxygenPercentToMmHg: oxygenPercentToMmHg,
      // 5 — why most changes are neutral
      GENOME: GENOME, deNovoMean: deNovoMean, newborn: newborn, surveyShares: M_SURVEY_SHARES,
      // 6 — chance, before the need
      BACTERIA: BACTERIA, replicaPlate: replicaPlate, pickFromMaster: pickFromMaster,
      velvetPrints: velvetPrints, rateForFrequency: rateForFrequency,
      luriaDelbruck: luriaDelbruck, growCulture: growCulture,
      // 7 — lactase persistence
      LCT: LCT, LCT_FREQ: LCT_FREQ, LCT_ANCIENT: LCT_ANCIENT,
      lactaseActivity: lactaseActivity, digestsMilk: digestsMilk, pedigree: pedigree,
      breathHydrogen: breathHydrogen, tracePanel: tracePanel,
      DIGEST_THRESHOLD: DIGEST_THRESHOLD, TESTABLE_AGE: TESTABLE_AGE,
      // seeded randomness, exported so a lab can keep its own stream
      rng: rng, poisson: poisson
    };

    var w = (typeof window !== 'undefined' && window) ? window
      : (root.window = root.window || {});
    w.InsightLab = w.InsightLab || {};
    w.InsightLab.models = w.InsightLab.models || {};
    w.InsightLab.models.g8fMut = M;
    if (typeof module !== 'undefined' && module.exports) module.exports = M;
  })(typeof globalThis !== 'undefined' ? globalThis : this);
  const M8 = L.models.g8fMut, CDS = M8.GENE.cds, REF = M8.GENE.protein, AAX = M8.AA, UTR5 = 'ACATTTGCTTCTGACACAACTGTGTTCACTAGCAACCTCAAACAGACACC';
  const aaOf = c => M8.CODE[c], NAME = {}, SHORT = {}; Object.keys(AAX).forEach(k => { NAME[k] = AAX[k].full; SHORT[k] = AAX[k].three; });
  const MEMO = {};
  /* the edit the stage offers → the letters, the chain, and the kind of difference it makes, in the words the stage uses:
     same · one · after · early · long · lost · short (whole beads out, the rest in step) */
  function edit(p0) {
    /* whatever arrives from a slider, the edit is a real one: a letter of the gene, a letter of DNA, one to three letters out */
    const p = { kind: p0.kind === 'out' || p0.kind === 'in' ? p0.kind : 'swap', base: 'ACGT'.indexOf(p0.base) >= 0 ? p0.base : 'T',
      nOut: clamp(Math.round(+p0.nOut) || 1, 1, 3), pos: clamp(Math.round(+p0.pos) || 1, 1, 444) };
    if (p.kind === 'out') p.pos = Math.min(p.pos, 445 - p.nOut);
    const key = [p.kind, p.pos, p.base, p.nOut].join(); if (MEMO[key]) return MEMO[key];
    const kind = p.kind === 'swap' ? 'sub' : p.kind === 'out' ? 'del' : 'ins', moot = p.kind === 'swap' && CDS[p.pos - 1] === p.base;
    const M = moot ? null : M8.mutate(CDS, { kind, pos: p.pos, base: p.base, n: p.nOut });
    const q = moot ? REF : M.protein, s = (moot ? CDS : M.dna) + M8.GENE.utr3;
    let a = 0; while (a < q.length && q[a] === REF[a]) a++;
    const cls = moot ? 'same' : { silent: 'same', missense: 'one', nonsense: 'early', frameshift: 'after', startLost: 'lost', stopLost: 'long', inFrame: 'short' }[M.cls];
    const back = cls === 'short' ? p.nOut / 3 : 0, diff = i2 => !(q[i2] === REF[i2] && (cls !== 'after' || i2 < a)) && !(back && i2 >= a && q[i2] === REF[i2 + back]);
    const w = []; for (let i = 0; i + 2 < s.length; i += 3) { w.push(s.substr(i, 3)); if (aaOf(s.substr(i, 3)) === '*') break; }
    return (MEMO[key] = { s, pos: p.pos, out: (p.kind === 'swap' ? CDS[p.pos - 1] : p.kind === 'out' ? CDS.substr(p.pos - 1, p.nOut) : '') || '', add: p.kind === 'swap' || p.kind === 'in' ? 1 : 0, i: p.pos - 1, p: q, w, cls, first: a, diff, lost: cls === 'lost', n: cls === 'lost' ? 0 : q.length, moot, M });
  }
  L.models = L.models || {}; L.models['g8f-mutations'] = Object.assign({ edit }, M8);


  const BASES = ['A', 'C', 'G', 'T'], NEW = '#F25CB8', USUAL = '#5FB2EA', GHOST = '#A9C4DA', GMARK = '#FFFFFF';
  const editSay = p => p.kind === 'swap' ? 'letter ' + p.pos + ', ' + CDS[p.pos - 1] + ' swapped for ' + p.base : p.kind === 'out' ? (p.nOut === 1 ? 'letter ' + p.pos + ' (' + CDS[p.pos - 1] + ') taken out' : 'letters ' + p.pos + ' to ' + (p.pos + p.nOut - 1) + ' (' + CDS.substr(p.pos - 1, p.nOut) + ') taken out') : 'an extra ' + p.base + ' put in before letter ' + p.pos;

  /* ============================================================
     STATE
     ============================================================ */
  const RATE = 5.6;                                              // beads a second in a living cell
  function setup(S) {
    const p = S.p; if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.5, phi: 0.14, dist: 6, target: [0, 0, 0.4], fov: 0.72 }); S.camFor = p.setup; S.cam.minDist = 1.5; S.cam.maxDist = 16; }
    /* every set-up's state is made afresh, whichever tab is open, so nothing can be read before it exists */
    S.ta = p.setup === 'source' && p.stack ? 12.6 : 0; S.tt = 0; S.c = 0; S.tf = 0; S.tc = 0; S.stack = 0; S.pins = []; S.tFire = -9; S.lastW = 1;
    S.o2 = 13; S.day = 0; S.bl = [p.tube1, p.tube2].map((t, k) => bloodStart(t, k));
  }
  const COPY = 3;                                                // seconds: the working copy lifts off and slides to its start
  function step(S, dt) {
    const p = S.p; S.ta += dt; S.tt = (S.tt || 0) + dt;
    if (p.setup === 'neutral' && p.target === 'protein' && S.ta > 1.6 && !S.pins.length) {
      const nsh = Math.round(p.shots) || 1;
      if (nsh <= 1) fire(S, p.bead, p.to);
      else for (let i = 0, k = 0; k < nsh && i < nsh * 4; i++) { const b = 2 + Math.floor(hsh(i, p.seed, 71) * 146), c = 'ACDEFGHIKLMNPQRSTVWY'[Math.floor(hsh(i, p.seed, 73) * 20)]; if (c !== REF[b - 1]) { fire(S, b, c); k++; } }
    }
    if (p.setup === 'source') S.stack = clamp(S.stack + ((p.stack && S.ta > 13.0 ? 1 : 0) - S.stack > 0 ? dt * .8 : -dt * 1.6), 0, 1);
    if (p.setup === 'outcomes') { const go = S.ta > 3, back = p.back && S.ta > 9, aim = back ? 13 : p.o2; if (go) S.o2 += clamp(aim - S.o2, -3 * dt, 3 * dt); if (p.test === 'malaria') S.day = Math.min(4, S.day + dt / 3.75); S.bl.forEach(B => bloodStep(B, S.o2, dt, p.test === 'malaria')); }
    if (p.setup === 'change') {
      const E = edit(p), end = Math.max(0, E.n - 1), we = Math.floor((p.pos - 1) / 3); S.tc += dt; if (S.tc < COPY) return;
      if (E.lost) { S.c = Math.min(12, S.c + dt * 2); if (S.c >= 12) S.tf += dt; return; }
      const near = p.speed !== 'slow' && Math.abs(S.c - we + .6) < 1.5, r = near ? .75 : p.speed === 'slow' ? 1 : p.speed === 'x3' ? RATE * 3 : RATE; if (S.c < end) S.c = Math.min(end, S.c + r * dt); else S.tf += dt;
    }
  }

  /* ============================================================
     1 · CHANGE — inside the builder
     ============================================================ */
  const DX = .13, RS = .80, S3 = 3 * DX, ZD = -1.13, HP = .158, ZR = -1.66, BEAD = .084;
  /* wide: the builder stands left and its chain spreads to the right; phone: the builder in the middle, the chain above it */
  const LAY = { wide: { XB: -1.45, RL: 2.9, x0: -.36, x1: 2.72, z0: 1.50, dz: -.19, zf: .92, XN: 2.05, XG: .50, sc: .122 }, slim: { XB: 0, RL: 1.36, x0: -1.24, x1: 1.24, z0: 1.70, dz: .185, zf: 2.16, XN: .62, XG: -.62, sc: .088 } };
  const lay = S => LAY[S._tall ? 'slim' : 'wide'];
  const COMP = { A: 'T', T: 'A', G: 'C', C: 'G' };
  let PATH = null;
  /* the way the chain takes: up the tunnel, then to and fro in rows above the builder */
  function chainPath(tun, Y) {
    const P = []; for (let z = .76; z < 1.52; z += .02) { const t = tun(z / RS); P.push([Y.XB + t[0] * RS, t[1] * RS, z]); } const R = Math.abs(Y.dz) / 2, up = Y.dz > 0 ? 1 : -1; let x = Y.XB, z = Y.z0, dir = 1;
    if (up > 0) P.push([x, .03, 1.58], [x + .02, .02, 1.64], [x + .08, 0, z]); else { for (let a = 0; a <= 1; a += .1) P.push([x + .16 - .16 * Math.cos(a * Math.PI / 2), .03, 1.52 + .14 * Math.sin(a * Math.PI / 2)]); for (x += .16; x < Y.x0 - .16; x += .03) P.push([x, .02, 1.66]); for (let a = 0; a <= 1; a += .1) P.push([x + .16 * a, .01, 1.66 - .16 * a * a]); x += .16; }
    for (let k = 0; k < 9; k++) { const e = dir > 0 ? Y.x1 : Y.x0; for (; dir > 0 ? x < e : x > e; x += dir * .03) P.push([x, 0, z]); for (let a = -Math.PI / 2; a <= Math.PI / 2; a += .2) P.push([e + dir * Math.cos(a) * R, 0, z + up * (R + Math.sin(a) * R)]); z += Y.dz; dir = -dir; x = e; }
    const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); return { P, D };
  }
  const onPath = d => { const { P, D } = PATH; if (d <= 0) return P[0]; let a = 0, b = D.length - 1; if (d >= D[b]) return P[b]; while (b - a > 1) { const m = (a + b) >> 1; D[m] <= d ? a = m : b = m; } const f = (d - D[a]) / (D[b] - D[a]); return [lerp(P[a][0], P[b][0], f), lerp(P[a][1], P[b][1], f), lerp(P[a][2], P[b][2], f)]; };
  /* a chain that cannot fold: a loose tangle, the same one every time for the same edit */
  function tangle(n, seed) { const r = window.A3_8F.rng(seed), P = []; let p = [0, 0, 0], d = [1, 0, 0]; for (let i = 0; i < n; i++) { P.push(p); const l = Math.hypot(...p); d = [0, 1, 2].map(k => d[k] * .72 + (r() - .5) * 1.5 - p[k] * .16 * l); const m = Math.hypot(...d); d = d.map(v => v / m); p = [0, 1, 2].map(k => p[k] + d[k]); } return P; }
  const FOLDS = E => E.cls === 'same' || E.cls === 'one' || E.cls === 'short' || (E.cls === 'long' && E.n < 170 && E.first >= 140);
  function drawChange(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, E = edit(p), nar = S._nar = g.w < K0.NARROW, tall = S._tall = g.h > g.w * .85, Y = lay(S), XB = Y.XB, RL = Y.RL;
    const sc = G.scene(S, 'change' + (tall ? 't' : 'w'), K => {
      const T = K.T; K.fluid('#2E5A78', '#0C1826'); const rb = A.ribosome(K, { step: S3 / RS, at: [XB, 0, 0] }); rb.scale.setScalar(RS); rb.userData.rs = RS; PATH = chainPath(z => rb.tunnel(z), Y); const pl = new T.Plane(new T.Vector3(-1, 0, 0), 0);
      const st = A.strand(K, { dx: DX, cap: 120 }), mk = K.swarm(24, new T.BoxGeometry(1, .012, 1), new T.MeshBasicMaterial({ color: NEW, transparent: true, opacity: .55, toneMapped: false, depthWrite: false }), { cast: false, receive: false, order: 1 });
      const tr = [0, 1, 2, 3].map(() => A.trna(K, { h: .58 })), tb = K.swarm(4, .042, 'gloss', { m: { color: '#FFFFFF', roughness: .3 } });
      const ch = A.chain(K, { cap: 200, r: .040 }), gh = A.chain(K, { cap: 160, r: .040 });   // one bead size for both folds: the comparison is fair only if they are drawn alike
      // the whole gene as an engraved rail, 444 letters end to end
      K.box([RL * 2 + .12, .05, .085], 'iron', { at: [0, -.1, ZR], m: { color: '#2A3442', roughness: .5 }, bevel: .012 }); const eng = K.screen(RL * 2, .075, { at: [0, -.1262, ZR], rot: [Math.PI / 2, 0, 0], px: 2048, lit: false, clear: true }); eng.paint('r', (x, W, H) => { for (let i = 1; i <= 444; i++) { x.fillStyle = A.LET[CDS[i - 1]]; x.fillRect((i - 1) / 444 * W, H * .06, W / 444 * .8, H * .36); } x.fillStyle = '#E8EEF8'; x.textBaseline = 'alphabetic'; x.font = '600 ' + H * .50 + 'px ' + A.SANS; [1, 50, 100, 150, 200, 250, 300, 350, 400, 444].forEach(v => { x.textAlign = v === 1 ? 'left' : v === 444 ? 'right' : 'center'; x.fillText(String(v), (v - .5) / 444 * W, H * .95); }); });
      const pin = K.group(); K.box([.018, .07, .13], 'chrome', { in: pin, at: [0, -.1, ZR], bevel: .004 });
      const haem = [0, 1].map(() => A.haem(K, { r: .085 })), nz = new T.Vector3(0, 0, 1), nv = new T.Vector3(), q = new T.Quaternion(), qy = new T.Quaternion(), v = new T.Vector3(), ax = new T.Vector3(0, 0, 1);
      const F = A.betaFold(), hc = [0, 1, 2].map(k => (A.HEM.B[0][k] - A.HB0[k]) / 38), hn = A.HEM.B[1];
      return s => {
        const p = s.p, E = edit(p), u = sm(.2, 1.6, s.tc), sl = sm(1.5, COPY, s.tc), i = Math.floor(s.c), f = s.c - i, sh = sm(.45, .98, f), cc = i + sh, half = 27; st.begin(); let nm = 0;
        /* DNA: the edited gene, centred on the edit, twisting away on both sides; it opens while it is copied */
        const mid = E.i + (E.add ? .5 : 0), open = sm(0, .5, s.tc) * (1 - sm(1.4, 2.2, s.tc)) * .16; let a = null, b = null; const c0 = Math.round(mid) - half, c1 = c0 + 2 * half;
        for (let k = c0; k <= c1; k++) { const all = k < 0 ? UTR5[50 + k] : E.s[k]; if (!all) { a = b = null; continue; } const x = (k - mid + .5) * DX, d = Math.max(0, Math.abs(x) - 1.55), th = Math.sign(x) * d * 4.6, op = open * Math.exp(-x * x * .6); a = st.put(all, x, ZD + op, HP, th, 1, null, a); b = st.put(COMP[all], x, ZD - op, -HP, th, 1, null, b); if (E.add && k === E.i && !E.moot) mk.at(nm++, x, .06, ZD, [DX * 1.02, 1, HP * 2.5]); }
        if (!E.add) mk.at(nm++, 0, .06, ZD, [.02, 1, HP * 2.7]);
        [...E.out].forEach((c, k) => { if (!E.moot) st.put(c, (k - (E.out.length - 1) / 2) * DX, ZD - .33, -.08, .0, .92, null, null); });
        /* the working copy: lifts off the gene beside the edit, slides to its first letter, then runs through the builder */
        const hd = lerp(mid - .5, 1 + (E.lost ? s.c * 3 : cc * 3), sl), xo = lerp(0, XB, sl), zc = lerp(ZD, .02, u), yc = -.02 - .5 * Math.sin(u * Math.PI); let m = null; if (s.tc > .02) for (let k = Math.round(hd) - half + 6; k <= Math.round(hd) + half + 14; k++) { const c = k < 0 ? UTR5[50 + k] : E.s[k]; if (!c || k < -40) { m = null; continue; } const x = xo + (k - hd) * DX; if (Math.abs(x) > 3.6) { m = null; continue; } m = st.put(c === 'T' ? 'U' : c, x, zc, -.09, 0, 1, null, m); if (E.add && !E.moot && k === E.i) mk.at(nm++, x, .02, zc + .01, [DX * 1.04, 1, .23]); }
        st.position.y = 0; st.done(); mk.done(nm);
        /* the carriers: old one leaving, one holding the chain, new one arriving */
        const live = s.tc >= COPY && !E.lost, tEnd = s.c >= E.n - 1; let nb = 0; for (let k = 0; k < 4; k++) { const j = i - 1 + k, t = tr[k], rel = j - i - sh; t.visible = live && j >= 0 && j < E.n && k < 3 && !(tEnd && s.tf > .4); if (!t.visible) continue; let x = rel * S3, y = .10, z = .012; const inn = j === i + 1 ? 1 - sm(.0, .42, f) : 0, off = j === i - 1 ? sm(-1.0, -1.9, rel) : 0; x += inn * .75 - off * .5; y -= inn * 1.0 + off * 1.0; z += inn * .35 + off * .25; t.position.set(XB + x, y, z); if (j === i + 1) { tb.at(nb, XB + x, y + .03, z + .58 * 1.06 + .02); tb.tint(nb++, E.diff(j) ? NEW : USUAL); } } tb.done(nb);
        /* the chain: along its rows while it grows, then into its fold, or into a tangle that is broken up */
        const n = live ? Math.min(E.n, i + 1) : 0, fo = sm(1.0, 3.6, s.tf), ok = FOLDS(E), brk = ok ? 0 : sm(4.2, 7, s.tf) * .55, spin = s.ta * .35; if (!s.tg || s.tgk !== E) { s.tg = tangle(Math.max(2, E.n), 11 + E.n); s.tgk = E; } qy.setFromAxisAngle(ax, spin);
        const place = (pt, cx, k) => { v.set(pt[0] * k, pt[1] * k, pt[2] * k).applyQuaternion(qy); return [v.x + cx, v.y, v.z + Y.zf]; }, Pn = [], Pg = [], XN = Y.XN, XG = Y.XG, sc2 = Y.sc, bk = E.cls === 'short' ? 1 : 0;
        for (let j = 0; j < n; j++) { const q0 = onPath((cc - j) * BEAD); if (fo > 0) { const jj = Math.max(0, Math.min(145, j - 1 + (bk && j >= E.first ? 1 : 0))), q1 = ok && j <= 146 ? place(j ? F[jj] : [F[0][0] - .6, F[0][1] - .6, F[0][2] - .6], XN, sc2) : place(s.tg[Math.min(j, s.tg.length - 1)], XN, .075); Pn.push([0, 1, 2].map(k => lerp(q0[k], q1[k], fo) + brk * (k === 2 ? -.35 : 0) + brk * (A.hash(j, k, 3) - .5) * .15)); } else Pn.push(q0); }
        ch.set(Pn, j => E.diff(j) ? NEW : USUAL, j => (E.diff(j) && E.cls === 'one' ? lerp(1.45, 2.2, fo) : 1) * (1 - .75 * brk) * lerp(1, ok ? sc2 / .088 : 1, fo));
        s._diffAt = E.cls === 'one' && fo > .55 && Pn[E.first] ? Pn[E.first] : null;   // where the one different bead ended up, for its label
        const ng = p.ghost && live ? (fo > 0 ? 147 : Math.min(147, i + 1)) : 0, gz = .075; for (let j = 0; j < ng; j++) { const q0 = onPath((cc - j) * BEAD); q0.length = 3; const w = [q0[0], q0[1] - .01, q0[2] - gz]; if (fo > 0) { const q1 = place(j ? F[Math.min(145, j - 1)] : [F[0][0] - .6, F[0][1] - .6, F[0][2] - .6], XG, sc2); Pg.push([0, 1, 2].map(k => lerp(w[k], q1[k], fo))); } else if ((cc - j) * BEAD > .86) Pg.push(w); }
        gh.set(Pg, j => E.cls === 'one' && j === E.first ? GMARK : GHOST, j => (E.cls === 'one' && j === E.first ? lerp(1, 2.2, fo) : 1) * lerp(1, sc2 / .088, fo));
        haem.forEach((h, k) => { const on = fo > .6 && (k ? ng > 0 : ok && n > 0); h.visible = on; if (!on) return; v.set(hc[0] * sc2, hc[1] * sc2, hc[2] * sc2).applyQuaternion(qy); h.position.set(v.x + (k ? XG : XN), v.y, v.z + Y.zf); nv.set(...hn); q.setFromUnitVectors(nz, nv); h.quaternion.copy(qy).multiply(q); h.scale.setScalar(sm(.6, 1, fo) * 1.9 * sc2 / .088 + .01); });
        pin.position.x = ((p.pos - .5) / 444 - .5) * 2 * RL; s.hd = hd;
        rb.scale.setScalar(rb.userData.rs * lerp(1, .74, sm(3.0, 5.0, s.tf)));
      };
    }, { radius: 3.2, focus: [0, 0, .5], light: [-.45, -.8, .9], frame: tall ? [[-1.42, -.3, ZR - .30], [1.42, .3, 2.60]] : [[-2.95, -.3, ZR - .22], [2.95, .3, 1.72]], view: { theta: -1.53, phi: .12 } });
    G.draw(g, S, sc, { bg: '#0C1826' }); changeWords(S, g, E, nar);
  }
  function changeWords(S, g, E, nar) {
    const p = S.p, K0 = kit(), G = window.GL3, Y = lay(S), XB = Y.XB, RL = Y.RL; const L2 = [], i = Math.floor(S.c), we = Math.floor((p.pos - 1) / 3), live = S.tc >= COPY, end = S.tf > 0, last = Math.max(0, E.n - 1), px = ((p.pos - .5) / 444 - .5) * 2 * RL;
    if (S.tc < 1.2) L2.push({ at: [0, -.02, ZD + HP], text: E.moot ? 'letter ' + p.pos + ' is already ' + p.base : 'your change', sub: E.moot ? 'nothing is swapped' : editSay(p), side: S._tall ? 'b' : 't', colour: '#FFB6E2' });
    if (E.out && !E.moot && !nar) L2.push({ at: [E.out.length * .065, 0, ZD - .33], text: p.kind === 'swap' ? 'the letter that was there' : p.nOut > 1 ? 'the letters taken out' : 'the letter taken out', side: 'r' });
    L2.push(S._tall ? { at: [XB - 1.02, 0, .55], text: 'the builder', sub: 'cut open', side: 'l', key: 6 }
      : { at: [XB - (nar ? .30 : .62), 0, nar ? -.98 : -.72], text: 'the builder, cut open', sub: 'two parts, the message between them', side: 'b', key: 6 });
    L2.push({ at: [S._tall ? 1.30 : nar ? 1.05 : 2.35, 0, ZD + .1], text: nar ? 'the gene' : 'DNA: the haemoglobin gene', sub: '444 letters, two strands', side: S._tall ? 'r' : 't', key: 5 });
    if (!nar && live && S.c < 24) L2.push({ at: [XB + 2.6, 0, .02], text: 'the working copy', sub: 'read three letters at a time', side: 'b' });
    if (live && !E.lost && !end && S.c > 3) { const last3 = [];
      for (let k = Math.min(i, E.p.length - 1); k >= 0 && last3.length < 3; k--) if (E.p[k]) last3.push(NAME[E.p[k]]);
      L2.push({ at: onPath(1.6 * BEAD), text: 'chain: ' + (i + 1) + ' beads', sub: nar || !last3.length ? null : 'newest first: ' + last3.join(' ← '), side: 't', colour: '#9BD7FF' });
      if (!nar && S.c > 14) L2.push({ at: onPath(S.c * BEAD), text: 'bead 1', sub: 'the first one made', side: 'r', key: 2 }); }
    if (S.tf > 3.2) { const ok = FOLDS(E); L2.push({ at: [Y.XN, 0, Y.zf - Y.sc * 4.7], text: E.cls === 'same' ? 'your chain: no different' : ok ? 'your chain' : 'your chain cannot fold', sub: E.n + ' beads', side: 'b', colour: '#5FB2EA' }); if (p.ghost) L2.push({ at: [Y.XG, 0, Y.zf - Y.sc * 4.7], text: 'the usual chain', sub: '147 beads' + (S._diffAt && !nar ? ' · the white bead is that same place' : ''), side: 'b' });
      if (S._diffAt && !nar) L2.push({ at: [S._diffAt[0], S._diffAt[1], S._diffAt[2] - .06], text: 'bead ' + (E.first + 1) + ' is the different one', sub: null, side: 'b', colour: '#FFB6E2', tells: true });
      if (S._diffAt && nar) L2.push({ at: [S._diffAt[0], S._diffAt[1], S._diffAt[2] + .09], text: 'bead ' + (E.first + 1) + ': the pink one', sub: null, side: S._tall ? 't' : 'r', colour: '#FFB6E2', tells: true }); }
    G.labels(g, S, L2); G.handle(g, S, [px, -.13, ZR + .02], 'pos');
    const read3 = live && !E.lost && Math.abs(i - we) < 2 && !end, w = E.w[we], o = CDS.substr(we * 3, 3), U = x => x.replace(/T/g, 'U');
    const RES = { same: 'The chain is exactly as usual: ' + E.n + ' beads, not one different', one: 'One bead out of 147 is different: number ' + (E.first + 1), short: 'The chain has ' + E.n + ' beads: ' + (147 - E.n === 1 ? 'one is' : 147 - E.n + ' are') + ' missing, the rest are the usual ones', early: 'The chain stops early: ' + E.n + ' beads instead of 147', after: 'Only the first ' + E.first + ' beads are the usual ones: ' + E.n + ' in all', long: 'The builder ran past the end: ' + E.n + ' beads instead of 147', lost: 'With its start word spoiled, the builder never begins: no chain at all' };
    const head = S.tc < .1 ? (E.moot ? 'Letter ' + p.pos + ' is ' + p.base + ' already: pick another letter, or another place' : 'One edit in the haemoglobin gene: ' + editSay(p)) : !live ? 'The cell makes a working copy of the gene, with your change in it' : E.lost ? (end ? RES.lost : 'The copy slides through, but the builder finds no start word') : end ? (S.tf > 3 || E.cls !== 'same' ? RES[E.cls] : 'The last word says stop: the chain lets go') : read3 && !E.moot ? (i < we ? 'Your change is next to be read' : p.kind === 'swap' ? U(o) + ' has become ' + U(w || '') + (E.w[we] && aaOf(w) !== '*' ? ': the builder adds ' + NAME[aaOf(w)] : ': stop') : 'From here the copy reads ' + E.w.slice(we, we + 3).map(U).join(' ')) : 'The builder has joined ' + (i + 1) + ' beads';
    const sp = read3 && p.speed !== 'slow' ? 'slowed down here so you can read the words' : p.speed === 'true' ? 'at the speed of a living cell: 5.6 beads a second' : p.speed === 'x3' ? '3 times faster than a living cell' : 'one bead a second, 6 times slower than life';
    K0.header(g, head, (live && !end && !E.lost ? sp : editSay(p)) + ' · magnified about 10 million times');
  }

  /* ============================================================
     2 · OUTCOMES — two channels under one microscope. 1 unit = the radius of a red cell, 4 µm
     ============================================================ */
  const CH = { X: 22, H: 5.0, N: 34, gaps: [-3.2, 0, 3.2], gw: .92, U: 9 }, TUBES = { AA: 'A + A', AS: 'A + T', SS: 'T + T', CC: 'C + C' };
  /* the share of cells bent out of shape, from measurements of blood held at this oxygen for minutes (Henry 2020);
     at equilibrium almost every T + T cell bends, but in the body a cell is through the narrow vessel before it can */
  /* the measured curves stop at 50 mmHg; above that the cells keep their oxygen, so the share falls away to nothing by the oxygen of the lungs */
  const bentShare = (t, o) => { const P = M8.oxygenPercentToMmHg(o); return M8.sickled(Math.min(P, 50), t, 'slow') * (P <= 50 ? 1 : Math.max(0, 1 - (P - 50) / 40)); };
  const redness = o => M8.oxygenSaturation(M8.oxygenPercentToMmHg(o));
  const hsh = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  /* the flow curve is the same channel run again at each oxygen, not a second rule: one simulation feeds the
     stage, the meter, the headline and the graph, so they cannot disagree. Cached, because it is the same every time. */
  const FLOWC = {};
  function flowAt(t, o) { const key = t + ':' + o.toFixed(2); if (FLOWC[key] != null) return FLOWC[key];
    const B = bloodStart(t, 0); for (let i = 0; i < 46; i++) bloodStep(B, o, .12, false);
    return (FLOWC[key] = Math.min(1, B.flow)); }
  function bloodStart(t, k) {
    const C = []; for (let i = 0; i < CH.N; i++) { const r = ((i * 37 + 11) % CH.N + .5) / CH.N; C.push({ x: -CH.X + (i + .5) / CH.N * 2 * CH.X, z: ((i * 5) % 7 - 3) * 1.32 + (hsh(i, k, 1) - .5) * .5, y: ((i % 3) - 1) * .55, m: 0, r, a: hsh(i, k, 2) * TAU, b: (hsh(i, k, 3) - .5) * 1.3, w: (hsh(i, k, 4) - .5) * 1.2, stuck: 0, para: hsh(i, k, 9) }); }
    return { t, C, id: 1, flow: 1, out: 0, hist: [], inf: null };
  }
  function bloodStep(B, o2, dt, still) {
    const C = B.C, n = C.length, share = bentShare(B.t, o2); let shut = [0, 0, 0];
    C.forEach(c => { const want = c.r < share ? 1 : 0; c.m += (want - c.m) * Math.min(1, dt / (want ? 1.3 : 1.0)); if (c.stuck && c.m < .30) c.stuck = 0; if (c.stuck) shut[c.gap] = 1; }); if (still) return;
    const open = 1 - (shut[0] + shut[1] + shut[2]) / 3; let passed = 0;
    for (let q = 0; q < 2; q++) { const h = dt / 2; C.forEach(c => { let vx = 0, vz = 0; if (!c.stuck) { const near = Math.exp(-Math.pow((c.x + 1.2) / 3.2, 2)), g = CH.gaps.reduce((b, z, i) => Math.abs(z - c.z) + shut[i] * .0 < Math.abs(CH.gaps[b] - c.z) ? i : b, 0); vx = CH.U * (.10 + .90 * open) * (1 + .9 * near); if (shut[g] && c.x < 0 && c.x > -9) vx *= clamp((-1.6 - c.x) / 8, 0, 1) * (open ? .35 : 0) + (c.x < -7 ? .3 * open : 0); if (open === 0) vx *= c.x > 1 ? .25 : clamp((-3 - c.x) / 30, 0, .06); vz = c.x < .9 ? -(c.z - CH.gaps[g]) * 5.0 * near : 0; }
        c.vx = vx; c.vz = vz; });
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = C[i], b = C[j], dx = b.x - a.x; if (dx > 2.1 || dx < -2.1) continue; const dz = b.z - a.z, dy = (b.y - a.y) * .8, d2 = dx * dx + dz * dz + dy * dy; if (d2 > 3.4 || d2 < 1e-6) continue; const d = Math.sqrt(d2), f = (1.85 - d) * 6.5, ux = dx / d, uz = dz / d; if (!a.stuck) { a.vx -= f * ux; a.vz -= f * uz; } if (!b.stuck) { b.vx += f * ux; b.vz += f * uz; } }
      C.forEach(c => { if (c.stuck) return; const x0 = c.x; c.x += clamp(c.vx, -4, 22) * h; c.z = clamp(c.z + c.vz * h, -CH.H + .95, CH.H - .95); if (x0 < -.55 && c.x >= -.55) { let g = 0; CH.gaps.forEach((z, i) => { if (Math.abs(z - c.z) < Math.abs(CH.gaps[g] - c.z)) g = i; }); if (shut[g]) { c.x = -.9; return; } if (c.m > .55) { c.stuck = 1; c.gap = g; c.x = -.25; c.z = CH.gaps[g]; shut[g] = 1; return; } c.z = lerp(c.z, CH.gaps[g], .7); } if (x0 < 0 && c.x >= 0) passed++; if (c.x > CH.X) { c.x -= 2 * CH.X; c.z = (hsh(B.id++, n, 5) - .5) * 7.4; } c.a += c.w * dt * (.3 + open); }); }
    B.out += passed; B.flow += (passed / dt / (CH.U * CH.N / (2 * CH.X)) - B.flow) * Math.min(1, dt / 1.6);
  }
  /* parasites: cells infected in every 1,000, day by day; one round of growth takes 48 hours */
  const infected = (t, o, n0, day) => n0 > 0 ? M8.parasiteGrowth({ oxygenPercent: o, genotype: t, cycles: day / 2, startPer1000: n0 }).infectedPer1000 : 0;
  /* the slide that mixes the gas: per cent of oxygen → place on the panel. The scale opens up at the low end, where the body works */
  const OX = { x0: -23, x1: 3.5, z: -13.6 }, oxAt = o => Math.sqrt(o / 21), oxOf = u => 21 * u * u, NOTCH = [[0, 'none'], [2, 'working muscle'], [5, 'resting tissue'], [13, 'lungs'], [21, 'air']];
  const oxX = (S, o) => { const w = S._nar ? 11.5 : 0; return S._nar ? lerp(-w, w, oxAt(o)) : lerp(OX.x0, OX.x1, oxAt(o)); };
  function drawOutcomes(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, nar = S._nar = g.w < K0.NARROW, mal = p.test === 'malaria', Z = [8.6, -3.4], PZ = -13.2, PZS = nar ? PZ - 5.6 : PZ, X = nar ? 14 : CH.X;
    /* the gas rail, and where its bar sits in the world: the knob and its ring ride the painted bar,
       so both are computed from the panel instead of being set by hand and drifting apart from it */
    const RAILC = PZS - (nar ? 1.5 : 2.6), RAILH = nar ? 7.6 : 11.0, RAILF = nar ? .46 : .4625, KNZ = RAILC + RAILH / 2 - RAILF * RAILH;
    const sc = G.scene(S, 'blood' + nar + p.test + (p.back ? 'B' : '') + p.o2, K => {   // the rail is painted at build, so what it draws belongs in the key
      const T = K.T; K.fluid('#F1E9D8', '#B8A78A'); const cl = [0, 1].map(k => A.cells(K, CH.N, { at: [0, 0, Z[k]] })), q = new T.Quaternion(), e = new T.Euler(), XL = CH.X + 1;
      Z.forEach((z, k) => { [1, -1].forEach(s => { K.box([XL * 2, 3.4, .8], 'glass', { at: [0, 0, z + s * (CH.H + .4)], bevel: .1, order: 4, m: { color: '#BFE0E6', opacity: .55, userData: { rim: .5 } } }); }); K.box([XL * 2, .3, CH.H * 2], 'matt', { at: [0, 2.3, z], bevel: 0, m: { color: '#F7EFDD', roughness: .9 } });
        // the narrow place: glass posts with three gaps
        const ed = [-CH.H, ...CH.gaps.flatMap(v => [v - CH.gw, v + CH.gw]), CH.H]; for (let i = 0; i < ed.length; i += 2) { const h = ed[i + 1] - ed[i]; if (h > .1) K.box([3.0, 3.2, h], 'glass', { at: [1.3, 0, z + (ed[i] + ed[i + 1]) / 2], bevel: Math.min(.5, h * .45), order: 5, m: { color: '#8FC7D4', opacity: .50, userData: { rim: .7 } } }); } });
      /* the sealed chamber: both channels stand in one gas, and the valve on the panel sets what that gas holds */
      const CZ0 = Z[1] - CH.H - 3.2, CZ1 = Z[0] + CH.H + 1.4, FW = XL + 1.4, RX = -(FW - 1.3);
      K.box([FW * 2, 5.4, CZ1 - CZ0], 'glass', { at: [0, -.5, (CZ0 + CZ1) / 2], bevel: .5, order: 3, m: { color: '#CFE6EA', opacity: .10, userData: { rim: .8 } } });
      K.box([FW * 2 + 1.6, 2.4, 1.1], 'aluminium', { at: [0, -1.8, CZ1], bevel: .25, m: { color: '#72808F', roughness: .45 } });
      [-1, 1].forEach(s2 => K.box([1.1, 2.4, CZ1 - CZ0], 'aluminium', { at: [s2 * FW, -1.8, (CZ0 + CZ1) / 2], bevel: .25, m: { color: '#72808F', roughness: .45 } }));
      if (!nar) { K.cyl(.40, CZ1 - CZ0 - 5.8, 'steel', { at: [RX, -.5, (CZ0 + CZ1) / 2 - 1.6], dir: [0, 0, 1], m: { color: '#9EACBC', roughness: .4 } });         // the riser the gas comes up
        for (let k = 0; k < 7; k++) K.cyl(.19, 1.3, 'steel', { at: [RX + .8, -.5, CZ0 + 2.0 + k * (CZ1 - CZ0 - 7.4) / 6], dir: [1, 0, 0], m: { color: '#9EACBC' } });
        K.cyl(.40, 5.2, 'steel', { at: [RX, -.5, CZ0 - 1.6], dir: [0, 0, 1], m: { color: '#9EACBC', roughness: .4 } });                                   // down to the valve, behind the panel
        K.box([2.4, 1.6, 1.5], 'brass', { at: [RX, -.5, CZ0 - 3.9], bevel: .25 });
        K.cyl(.40, 3.6, 'steel', { at: [FW + 1.8, -1.8, CZ1 - 1.6], dir: [1, 0, 0], m: { color: '#9EACBC', roughness: .4 } }); }                                 // and the way out at the far corner
      const ring = K.swarm(CH.N * 2 * 4, new T.TorusGeometry(.40, .125, 8, 20), new T.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), { cast: false }), col = new T.Color(), cc = new T.Color(), cBent = new T.Color('#5E1430'), cA = new T.Color('#D3252B'), cB = new T.Color('#6E1423'), sp = new T.Vector3(), rq = new T.Quaternion();
      // the front panel: the gas slide, the two meters, the two windows into a cell
      const w = nar ? 27 : 60, cx = nar ? 0 : 5.2, pd = nar ? 16.4 : 13.4, pcz = nar ? PZ - 3.4 : PZ - 2.2; K.box([w, 1.2, pd], 'aluminium', { at: [cx, 1.2, pcz], bevel: .3, m: { color: '#4A5563', roughness: .5 } }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.cyl(.38, .3, 'steel', { at: [cx + a * (w / 2 - .9), .6, pcz + b * (pd / 2 - .8)], dir: [0, -1, 0] }));
      const OX2 = p.o2, x0 = oxX({ _nar: nar }, 0), x1 = oxX({ _nar: nar }, 21), L = x1 - x0, sl = K.screen(L + 3, RAILH, { at: [(x0 + x1) / 2, .55, RAILC], rot: [Math.PI / 2, 0, 0], px: 2048, lit: false, clear: true }); sl.paint('ox' + OX2 + nar + (p.back ? 'B' : ''), (x, W, H) => { const u = v => (1.5 + v * L) / (L + 3) * W, gr = x.createLinearGradient(u(0), 0, u(1), 0); gr.addColorStop(0, '#5A1A2C'); gr.addColorStop(.45, '#B5343A'); gr.addColorStop(1, '#F2545B'); const BY = nar ? .40 : .420, BH = nar ? .12 : .085;
        x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.roundRect(u(0), H * BY, u(1) - u(0), H * BH, H * BH / 2); x.fill();
        x.save(); x.beginPath(); x.rect(u(0) - 2, 0, Math.max(2, u(oxAt(OX2)) - u(0) + 2), H); x.clip(); x.fillStyle = gr; x.beginPath(); x.roundRect(u(0), H * BY, u(1) - u(0), H * BH, H * BH / 2); x.fill(); x.restore(); x.fillStyle = '#F4F1E8'; x.textAlign = 'center'; x.textBaseline = 'middle';
        /* every notch word at one readable size; two baselines only because at one they would run together */
        if (p.back) { const a2 = u(oxAt(OX2)), b2 = u(oxAt(13)), yy = H * (nar ? .66 : .580);
          x.strokeStyle = '#7CF0B0'; x.lineWidth = Math.max(2, H * .022); x.beginPath(); x.moveTo(a2, yy); x.lineTo(b2 - H * .05, yy); x.stroke();
          x.fillStyle = '#7CF0B0'; x.beginPath(); x.moveTo(b2, yy); x.lineTo(b2 - H * .07, yy - H * .045); x.lineTo(b2 - H * .07, yy + H * .045); x.closePath(); x.fill();
          x.font = '700 ' + H * (nar ? .205 : .12) + 'px ' + A.SANS; x.textAlign = 'center'; x.fillText('then back', (a2 + b2) / 2, yy - H * (nar ? .12 : .09)); x.fillStyle = '#F4F1E8'; }
        /* wide: the words that name each notch stand ABOVE the rail and the percentages BELOW it, so the
           valve's own ring, which rides the rail, can cover neither. Each word is centred on its own tick. */
        NOTCH.forEach(([o, t], i) => { const X = u(oxAt(o));
          x.fillRect(X - 3, H * (nar ? .34 : .388), 6, H * (nar ? .24 : .150));
          x.font = '700 ' + H * (nar ? .215 : .185) + 'px ' + A.SANS;
          if (o > 0 || nar) x.fillText(o + ' %', X, H * (nar ? .16 : .740));
          if (!nar && t !== 'none') { x.font = '700 ' + H * .210 + 'px ' + A.SANS; x.fillText(t, X, H * (i % 2 ? .070 : .215)); } }); 
        if (nar) { const near = NOTCH.filter(q => q[1] !== 'none').reduce((a2, b2) => Math.abs(oxAt(b2[0]) - oxAt(OX2)) < Math.abs(oxAt(a2[0]) - oxAt(OX2)) ? b2 : a2);
          if (Math.abs(oxAt(near[0]) - oxAt(OX2)) < .085) { x.font = '700 ' + H * .25 + 'px ' + A.SANS; const ux0 = u(oxAt(near[0])); x.fillText(near[1], clamp(ux0 < W / 2 ? ux0 + W * .19 : ux0 - W * .19, W * .19, W * .81), H * .875); } } });
      const knob = K.group(); K.box([1.1, 1.4, 2.9], 'brass', { in: knob, at: [0, -.1, KNZ], bevel: .25 }); K.keep(sl, L, 1, 5);
      const mt = Z.map((z, k) => K.meter((k + 1) + '', { at: nar ? [(k ? 7.6 : -7.6), -.5, -14.3] : [30.2, -.5, z - 3.4], w: nar ? 14.4 : 9.6, h: nar ? 5.6 : 6.6, tilt: nar ? .16 : .06 }));
      const lens = nar ? [] : [0, 1].map(k => A.ropes(K, { at: [13.4 + k * 12.4, .2, PZ + .1], r: 4.0 })), lid = lens.map((l, k) => { const c = K.group({ at: [13.4 + k * 12.4, -1.6, PZ + .1] }); K.cyl(4.05, .5, 'plastic', { in: c, dir: [0, -1, 0], m: { color: '#2B3440' } }); K.box([2.2, .5, .5], 'steel', { in: c, at: [0, -.7, 0] }); return c; }); lens.forEach(l => K.keep(l, 8, 2, 8));
      return s => {
        const o = redness(s.o2), mal = s.p.test === 'malaria', hide = K.veiled && K.veiled(); let nr = 0; col.copy(cB).lerp(cA, o); s.bl.forEach((B, k) => { const c = cl[k]; c.begin(); const inf = mal ? infected(B.t, s.p.o2, s.p.seed, s.day) / 1000 : 0; B.C.forEach((x, i) => { e.set(-Math.PI / 2 + x.b * (1 - x.m) + .25, x.stuck ? 1.45 : x.a, x.b * .5); q.setFromEuler(e); cc.copy(col).lerp(cBent, x.m * .72); c.set([x.x, x.y, x.z], q, x.m, cc, 1.5); if (mal && x.para < inf) { const age = (s.day / 2) % 1; for (let u = 0; u < (age > .75 ? 4 : 1); u++) { sp.set((u % 2 - .5) * (age > .75 ? .5 : 0) + .1, ((u >> 1) - .5) * (age > .75 ? .5 : 0), .42).applyQuaternion(q); if (sp.y > 0) sp.multiplyScalar(-1); ring.at(nr, x.x + sp.x, x.y + sp.y - .15, Z[k] + x.z + sp.z, (.8 + age * .9) * (age > .75 ? .6 : 1), rq.copy(q)); ring.tint(nr++, '#C9A7FF'); } } }); c.done(); }); ring.done(nr);
        knob.position.x = oxX(s, s.o2 > 0 && s.ta < 3 ? s.p.o2 : s.p.o2); mt.forEach((m, k) => { const B = s.bl[k]; mal ? m.show((q => q >= 10 ? q.toFixed(0) : q.toFixed(1))(infected(B.t, s.p.o2, s.p.seed, s.day)), '', '#C9A7FF', null) : m.show(Math.round(Math.min(1, B.flow) * 100), '%', B.flow < .5 ? '#FF8A7A' : '#7CF0B0', null); });
        lens.forEach((l, k) => { const B = s.bl[k], worst = B.C.reduce((a2, c) => Math.max(a2, c.m), 0), mean = B.C.reduce((a2, c) => a2 + c.m, 0) / B.C.length; lid[k].visible = !!hide;
          l.set(clamp(Math.max(worst, mean * 1.6), 0, 1), col, s.ta);
          /* in the malaria test the window shows a cell the parasite is in, if this blood has any */
          if (l.para) l.para(mal && infected(B.t, s.p.o2, s.p.seed, s.day) >= 1, s.ta); });
      };
    }, { radius: 26, focus: [2, 0, 0], light: [-.35, -.9, .8], frame: nar ? [[-15.4, -1, -24.6], [15.4, 1, 15.8]] : [[-25.5, -1, -21.8], [36.0, 1, 17.2]], view: { theta: -1.57, phi: .06 } });
    G.draw(g, S, sc, { bg: '#B8A78A' });
    /* the headline says what has happened, with its number */
    const fl = S.bl.map(b => Math.min(100, Math.round(b.flow * 100))), bent = S.bl.map(b => bentShare(b.t, S.o2)), nm = S.bl.map(b => TUBES[b.t]);
    const jam = fl.map(v => v < 50), inf = mal ? S.bl.map(b => infected(b.t, p.o2, p.seed, S.day)) : null;
    /* every branch has a short narrow form: a headline that wraps to two lines costs the sub-caption,
       and the sub-caption is where the units and the simplifications are stated */
    K0.header(g, mal ? (S.day < .2 ? (nar ? 'Parasites go into both bloods: ' + p.seed + ' in 1,000' : 'Malaria parasites go into both bloods: ' + p.seed + ' infected cells in every 1,000')
        : nar ? 'Day ' + S.day.toFixed(1) + ': ' + inf.map(v => (v >= 10 ? v.toFixed(0) : v.toFixed(1))).join(' and ') + ' in 1,000'
        : 'After ' + S.day.toFixed(1) + ' days: ' + inf.map((v, k) => (v >= 10 ? v.toFixed(0) : v.toFixed(1)) + ' infected in 1,000 in the ' + nm[k] + ' blood').join(', '))
      : p.back && S.ta > 9.4 ? (nar ? 'Oxygen back at ' + S.o2.toFixed(0) + ' %: ' + (bent[0] < .08 ? 'the cells have straightened' : 'the cells are straightening') : 'The oxygen is back at ' + S.o2.toFixed(0) + ' %: ' + (bent[0] < .08 ? 'the cells have let go and straightened' : 'the cells are straightening as the oxygen returns') + ' — ' + fl[0] + ' % and ' + fl[1] + ' % of the flow')
      : S.ta < 3.4 ? (nar ? 'Two bloods, the oxygen still at ' + S.o2.toFixed(0) + ' %' : 'Two bloods under one microscope: ' + nm[0] + ' and ' + nm[1] + ', with the oxygen still at ' + S.o2.toFixed(0) + ' %')
      : jam[0] === jam[1] ? (nar ? 'At ' + S.o2.toFixed(1) + ' %: both ' + (jam[0] ? 'jammed' : 'streaming') + ', ' + fl[0] + ' % and ' + fl[1] + ' %'
        : jam[0] ? 'At ' + S.o2.toFixed(1) + ' % oxygen both bloods have jammed the narrow place: ' + fl[0] + ' % and ' + fl[1] + ' % of the flow left' : 'At ' + S.o2.toFixed(1) + ' % oxygen both bloods still stream through: ' + fl[0] + ' % and ' + fl[1] + ' % of the flow')
      : nar ? 'At ' + S.o2.toFixed(1) + ' %: ' + nm[jam[0] ? 0 : 1] + ' jammed at ' + fl[jam[0] ? 0 : 1] + ' %, ' + nm[jam[0] ? 1 : 0] + ' at ' + fl[jam[0] ? 1 : 0] + ' %'
      : 'At ' + S.o2.toFixed(1) + ' % oxygen the ' + nm[jam[0] ? 0 : 1] + ' blood has jammed (' + fl[jam[0] ? 0 : 1] + ' % of the flow) while the ' + nm[jam[0] ? 1 : 0] + ' blood streams on (' + fl[jam[0] ? 1 : 0] + ' %)',
      nar ? (mal ? 'infected cells in 1,000 · set by children, not a dish' : 'meters read flow, % of start · one cell plugs one of three ways')
      : mal ? 'the ratio is set by what happens to children, not by a dish · meters 1 and 2 count infected cells in 1,000 · four days in fifteen seconds'
      : 'one bent cell plugs one of the three ways through · meters read flow, % of start · bent out of shape: ' + bent.map(v => Math.round(v * 100) + ' %').join(' and ') + ' · one sealed chamber of gas');
    /* the narrow place is named: both the headline and the prediction speak of it, and nothing on the stage said which it was */
    G.labels(g, S, [{ at: [1.3, 0, Z[0] + CH.H + .9], text: 'the narrow place', sub: nar ? null : 'three ways through, each narrower than a cell', side: 't', key: 7 }].concat([0, 1].map(k => ({ at: [(nar ? -11 : -CH.X) + 2, 0, Z[k] + CH.H + .8], text: (k + 1) + ' · ' + TUBES[S.bl[k].t], side: nar ? 'r' : 't' }))).concat(nar ? [] : [0, 1].map(k => ({ at: [13.4 + k * 12.4, -2, PZ + 4.4], text: mal ? 'an infected cell of ' + (k + 1) : 'inside one cell of ' + (k + 1), sub: mal ? (inf[k] >= 10 ? inf[k].toFixed(0) : inf[k].toFixed(1)) + ' in 1,000' : null, side: 't', tells: true })))
      .concat(nar ? [] : [{ at: [-(CH.X + .1), -3.4, Z[1] - CH.H - 7.1], text: 'gas in', side: 'b', key: 2 }]));
    G.handle(g, S, [oxX(S, p.o2), -.9, KNZ], 'o2');
  }

  /* ============================================================
     3 · SOURCE — the Lederbergs' velvet stamp, 1952. 1 unit = 1 cm of bench
     ============================================================ */
  const PL = { r: .0435, gap: .098, z: 0 };            // a 9 cm plate, in metres
  const PLTINT = ['#D83A14', '#E07A10', '#A98A12'];
  const RINGT = ['#FF5F4A', '#59B6FF', '#5FE08A', '#F6C64A'], RINGW = ['red', 'blue', 'green', 'gold'];     // one shade a plate, far enough apart to tell on the jelly
  /* the whole experiment, run by the model: the culture, the lawn, the velvet, every printed plate */
  const TUBE_SAY = v => TUBES[v] + (v === 'CC' ? ' · the Makassar letter' : v === 'SS' ? ' · two sickle letters' : v === 'AS' ? ' · one sickle letter' : ' · the usual letters');
  const PLATED = {};
  function plated(p) { const key = [p.cells, p.rate, p.drug, p.plates, p.turn, p.seed].join();
    return PLATED[key] || (PLATED[key] = M8.replicaPlate('plate:' + p.seed, { cultureCells: p.cells, rate: p.rate === 'none' ? 0 : M8.BACTERIA.rate * (p.rate === 'x10' ? M8.BACTERIA.mutSRateFactor : 1), plates: p.plates, turn: p.turn, drug: p.drug })); }
  const families = p => plated(p).master, seen = (F, p, k) => { const pr = plated(p).prints[k]; return pr === 'lawn' ? [] : (pr || []); };
  const PHASE = [[0, 3, 'grow'], [3, 4.6, 'press'], [4.6, 7.4, 'print'], [7.4, 13, 'night'], [13, 999, 'read']];
  const phaseAt = t => (PHASE.find(q => t >= q[0] && t < q[1]) || PHASE[4])[2];
  function drawSource(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, nar = S._nar = g.w < K0.NARROW, tall = S._tall = g.h > g.w * .85, F = families(p), ph = phaseAt(S.ta), np = p.plates;
    /* wide: one row of plates. Narrow or square: a two-wide grid, so each plate stays big enough to count on. */
    const GR = Math.ceil((np + 1) / 2);
    const X = k => tall ? ((k % 2) - .5) * PL.gap : (k - (np + 1) / 2 + .5) * PL.gap, Y0 = k => tall ? (GR - 1) / 2 * PL.gap - Math.floor(k / 2) * PL.gap : 0, XM = X(0), YM = Y0(0);
    const LBX = tall ? PL.gap * 2.9 : -PL.r * .2, LBY = tall ? (GR - 1) / 2 * PL.gap : PL.r * 3.0;   // the light box stands where the stacked plates are read; it is hidden while they are in their row
    const sc = G.scene(S, 'plate' + np + p.drug + (tall ? 'T' : 'W') + p.cells + (p.stack ? 'S' : '') + (p.tooth ? 'K' : ''), K => {
      const T = K.T; K.lab({ w: tall ? .50 : .74 + np * .10, d: tall ? .30 + np * .10 : .40, top: 'slate', room: .72 });
      K.lamp('#FFF3E0', tall ? 1.3 : 1.7, { at: [tall ? 0 : X(np / 2), -PL.r * .4, .40], range: tall ? .9 : 1.5 });
      // the light box: a plate laid on it is lit from below, so a colony shows as a bright spot through the jelly
      const LB = K.group({ at: [LBX, LBY, 0] }); LB.name = 'lightbox'; K.box([PL.r * 2.9, PL.r * 2.5, .015], 'plastic', { in: LB, at: [0, 0, .0075], m: { color: '#20262E' }, bevel: .002 });
      K.plane(PL.r * 2.6, PL.r * 2.2, new T.MeshBasicMaterial({ color: '#EAF4FF', toneMapped: false }), { in: LB, at: [0, 0, .0152], cast: false }); K.lamp('#DCEBFF', .9, { in: LB, at: [0, 0, .03], range: .26 });
      const master = A.petri(K, { at: [XM, YM, 0], r: PL.r, cap: 900 }), drug = [], TPX = tall ? [PL.gap * 1.5, -(GR - 1) / 2 * PL.gap] : [X(np), PL.r * 2.15];
      const tplate = A.petri(K, { at: [TPX[0], TPX[1], 0], r: PL.r, agar: '#D8C9AE', cap: 60 });
      const tpick = K.group(); K.cyl(.0010, .055, 'wood', { in: tpick, at: [0, 0, .028], m: { color: '#D9C49A' } }); K.cyl(.0022, .004, 'brass', { in: tpick, at: [0, 0, .058] });
      for (let k = 1; k <= np; k++) drug.push(A.petri(K, { r: PL.r, agar: p.drug === 'none' ? '#E9D6A4' : '#D8C9AE', cap: 400 }));
      const vel = A.velvet(K, { r: PL.r * (tall ? .66 : .94), h: tall ? .038 : .052 }), lawn = K.swarm(900, new T.SphereGeometry(1, 10, 6), 'gloss', { m: { color: '#F2EAD2', roughness: .4 } });
      /* rings drawn on the first plate afterwards, where the families that stood up to the drug must have been */
      const mark = K.swarm(400, new T.TorusGeometry(PL.r * .090, PL.r * .017, 6, 22), 'gloss', { cast: false, m: { color: '#5FE0A8', roughness: .35, emissive: '#10604A' } });
      K.box([.012, .012, .07], 'steel', { at: [XM - PL.r - .026, YM, .035], bevel: .002 });                     // the notch post: the plates stay in line
      return s => {
        const p = s.p, t = s.ta, ph = phaseAt(t), F = families(p), lift = ph === 'press' ? lerp(.075, .016, sm(3, 4.3, t)) : ph === 'print' ? (t % .6 < .3 ? .026 : .016) : .075;
        const kp = ph === 'print' ? clamp(Math.floor((t - 4.6) / 2.8 * np) + 1, 1, np) : ph === 'grow' || ph === 'press' ? 0 : np + 1;
        const parked = ph === 'night' || ph === 'read' || ph === 'grow';
        const vk = Math.min(kp, np); if (parked) vel.position.set(tall ? PL.gap * 1.5 : X(np), tall ? (GR - 1) / 2 * PL.gap : PL.r * 2.15, 0); else if (ph === 'press') vel.position.set(XM, YM, lift); else vel.position.set(X(vk), Y0(vk), lift);
        vel.rotation.z = p.turn * Math.PI / 180; vel.visible = !p.stack;
        /* the plates: in their row, or slid onto the light box one over another */
        /* laid one on another the plates are fanned, lifted and made clearer, so three rims and three prints show */
        const FAN = [[0, 0], [0, 0], [0, 0], [0, 0]];   // dead centre: a colony must fall on the colony below, and the eye must see that
        drug.forEach((pl, k) => { const u = sm(0, 1, s.stack * 1.9 - k * .3), f = FAN[k % 4];
          pl.position.set(lerp(X(k + 1), LBX + f[0], u), lerp(Y0(k + 1), LBY + f[1], u), lerp(0, .014 + k * .0026, u));
          pl.rotation.z = 0; pl.clarity(lerp(.93, .24, u)); });
        const lawnK = sm(0, 2.6, t); let n = 0; for (let i = 0; i < 900 && lawnK > 0; i++) { const a = hsh(i, 1, 3) * TAU, d = Math.sqrt(hsh(i, 2, 3)) * PL.r * .93, w = PL.r * (.012 + .045 * lawnK * (.6 + .5 * hsh(i, 3, 3))); lawn.at(n++, XM + Math.cos(a) * d, YM + Math.sin(a) * d, master.z + .0004, [w, w, w * .45]); } lawn.done(n);
        /* once the drug plates have grown, ring the lawn where those families must have stood: the lawn itself never shows them */
        /* the toothpick: one spot of the lawn, taken before any drug, streaked on a fresh drug plate */
        const tt = s.tt || 0, tOn = !!p.tooth, hitF = tOn && F.some(q => Math.hypot(q.x - p.tx, q.y - p.ty) < 3.2), tg = tOn ? sm(8.6, 14, tt) : 0;
        tplate.visible = tOn; tpick.visible = tOn;
        if (tOn) { const ax = XM + clamp(p.tx, -36, 36) / 38 * PL.r * .92, ay = YM + clamp(p.ty, -36, 36) / 38 * PL.r * .92, mv = sm(5.2, 7.2, tt);
          const zU = .078, zD = .014, z2 = tt < 3.2 ? lerp(zU, zD, sm(1.2, 3.0, tt)) : tt < 5.2 ? lerp(zD, zU, sm(3.4, 5.0, tt)) : lerp(zU, zD, sm(7.2, 8.6, tt));
          tpick.position.set(lerp(ax, TPX[0], mv), lerp(ay, TPX[1], mv), z2);
          const L3 = []; for (let i = 0; i < 26 && tg > 0; i++) { const u = i / 25; L3.push([(u - .5) * PL.r * 1.25, Math.sin(u * 9) * PL.r * .22, PL.r * (hitF ? .045 : .004) * tg * (.8 + .4 * hsh(i, 3, 17)), hitF ? '#E8551F' : '#D8C9AE']); }
          tplate.dots(L3); tplate.rings([]); }
        let nm2 = 0; if ((ph === 'read' || ph === 'night') && p.drug !== 'none') F.forEach(q => { if (nm2 >= 400) return; mark.at(nm2++, XM + clamp(q.x, -36, 36) / 38 * PL.r * .92, YM + clamp(q.y, -36, 36) / 38 * PL.r * .92, master.z + .009); });
        mark.done(nm2); master.dots([]);
        LB.visible = !!p.stack || s.stack > .02;
        const stk2 = s.stack > .35;
        drug.forEach((pl, k) => { const on = kp > k + 1 || (ph === 'read') || ph === 'night', grow = on ? sm(0, 1, (t - 7.4 - k * .35) / 3.4) : 0, tint = PLTINT[k % 3],
            L = seen(F, p, k).map(f => [clamp(f.x, -36, 36) / 38 * PL.r * .92, clamp(f.y, -36, 36) / 38 * PL.r * .92, PL.r * .060 * grow * (.94 + .12 * hsh(f.id, k, 31)), tint]).filter(q => q[2] > PL.r * .004);
          const lawn2 = p.drug === 'none' && grow > 0 ? L.concat(Array.from({ length: 380 }, (_, i) => { const a = hsh(i, k, 41) * TAU, d = Math.sqrt(hsh(i, k, 42)) * PL.r * .92; return [Math.cos(a) * d, Math.sin(a) * d, PL.r * .035 * grow, '#F2EAD2']; })) : L;
          /* stacked: every plate's colonies become open rings in that plate's own shade, so one place with a colony
             on all three plates reads as three rings over each other, and a place with one reads as a single ring */
          if (stk2) { pl.dots([]); pl.rings(L.map(q => [q[0], q[1], q[2] * (1 + k * .42), RINGT[k % 4]])); } else { pl.dots(lawn2); pl.rings([]); } });
      };
    }, { radius: p.stack ? .12 : .30, focus: p.stack ? [LBX, LBY, .024] : [0, .02, .02], light: [-.4, -.75, 1], env: .5, refit: true,
      frame: p.stack ? [[LBX - PL.r * 1.12, LBY - PL.r * 1.12, 0], [LBX + PL.r * 1.12, LBY + PL.r * 1.12, .055]]
        : tall ? [[-PL.gap * .5 - PL.r - .014, -(GR - 1) / 2 * PL.gap - PL.r - .020, 0], [PL.gap * 1.5 + PL.r + .014, (GR - 1) / 2 * PL.gap + PL.r + .014, .07]] : [[XM - PL.r - .012, -PL.r - .018, 0], [X(np) + PL.r + .014, PL.r * 3.15 + .012, .090]], view: { theta: -1.52, phi: p.stack ? 1.18 : 1.14 } });
    G.draw(g, S, sc, { bg: '#1A2230' });
    const TPX = tall ? [PL.gap * 1.5, -(GR - 1) / 2 * PL.gap] : [X(np), PL.r * 2.15], spots = seen(F, p, 0).length, stkOn = p.stack && S.stack > .5, hrs = clamp(Math.round((S.ta - 7.4) * 1.5), 0, 20);
    const stk = stkOn, LB2 = [{ at: [XM, YM + PL.r + .002, .013], text: 'the first plate', sub: (ph === 'read' || ph === 'night') && p.drug !== 'none' ? (nar ? null : 'green rings: all the resistant families, there before any drug') : nar ? null : 'never meets the drug', side: 't', key: 9 }];
    if (!stk) for (let k = 1; k <= np; k++) LB2.push({ at: [X(k), Y0(k) + (tall && Math.floor(k / 2) === 0 ? PL.r + .002 : -PL.r - .002), .013], text: (p.drug === 'none' ? 'no drug ' : 'drug ') + k, sub: null, side: tall && Math.floor(k / 2) === 0 ? 't' : 'b', key: 8 - k });
    if (p.tooth && !stk) { const hitF = F.some(q => Math.hypot(q.x - p.tx, q.y - p.ty) < 3.2);
      LB2.push({ at: [TPX[0], TPX[1], .016], text: (S.tt || 0) < 9 ? 'the toothpick plate' : hitF ? 'it grew' : 'nothing grew', sub: (S.tt || 0) < 9 ? 'one spot of the lawn, streaked here — it has never met the drug' : hitF ? 'that spot of the lawn already held a resistant family — before any drug' : 'that spot held no resistant family', side: 't', key: 6 }); }
    if (!stk && !p.tooth) LB2.push({ at: [tall ? PL.gap * 1.5 : X(np), tall ? (GR - 1) / 2 * PL.gap : PL.r * 2.15, tall ? .062 : .092], text: 'the velvet', sub: nar ? null : 'only part of a small family comes with it', side: 't', key: 3, at2: 1 });
    if (stk && !nar) LB2.push({ at: [LBX, LBY + PL.r * .95, .020], text: 'the ' + np + ' plates, one on another', sub: RINGW.slice(0, np).map((w, k) => 'plate ' + (k + 1) + ' ' + w).join(' · ') + ' · rings over rings = the same place on every plate', side: 't' });
    /* the thread: for every family that printed on all of them, a dotted line through the same
       place on each plate, so the matching pattern is seen and not argued for */
    if (!stk && !tall && np > 1 && p.drug !== 'none' && (ph === 'read' || ph === 'night')) {
      const prints = []; for (let k = 0; k < np; k++) prints.push(seen(F, p, k));
      const PT = (k, f) => [X(k) + clamp(f.x, -36, 36) / 38 * PL.r * .92, Y0(k) + clamp(f.y, -36, 36) / 38 * PL.r * .92, .013];
      const ctx = g.ctx; ctx.save(); ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(255,214,110,.55)';
      prints[0].forEach(f => { if (!prints.every(L => L.some(q => q.id === f.id))) return;
        ctx.beginPath(); for (let k = 0; k < np; k++) { const q = G.at(S, PT(k + 1, f)); if (!q) return; k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); } ctx.stroke(); });
      ctx.restore(); }
    G.labels(g, S, LB2);
    if (!p.stack && !p.tooth) { const vk2 = clamp(Math.floor((S.ta - 4.6) / 2.8 * np) + 1, 1, np), home = S.ta < 3 || S.ta > 7.4;
      G.handle(g, S, [home ? (tall ? PL.gap * 1.5 : X(np)) : X(vk2), home ? (tall ? (GR - 1) / 2 * PL.gap : PL.r * 2.15) : Y0(vk2), .072], 'velvet'); }
    if (!p.stack && p.tooth) G.handle(g, S, [XM + clamp(p.tx, -36, 36) / 38 * PL.r * .92, YM + clamp(p.ty, -36, 36) / 38 * PL.r * .92, .062], 'tooth');
    K0.header(g, stkOn && ph === 'read' ? (spots ? (nar ? 'Almost every colony falls on a colony below' : 'The ' + np + ' plates lie one on another: almost every colony falls on a colony of the plate below') : 'The plates lie one on another: not one colony grew on any of them') : ph === 'grow' ? 'Bacteria grow into a lawn on the first plate: about ' + fmtBig(plated(p).cellsOnPlate) + ' cells, none of them yet met any drug' : ph === 'press' ? 'The velvet is pressed on the lawn: it picks up cells from every point of the plate' : ph === 'print' ? 'Printing plate ' + clamp(Math.floor((S.ta - 4.6) / 2.8 * np) + 1, 1, np) + ' of ' + np + ': the same pattern of cells, stamped again' : ph === 'night' ? 'Overnight on the drug: nearly every cell stops' : p.drug === 'none' ? 'With no drug in the jelly every print grows a full lawn' : spots ? (p.turn ? (nar ? 'The colonies turned ' + p.turn + '°, exactly as the velvet did' : 'Each drug plate grew colonies — turned ' + p.turn + '° from the rings, exactly as the velvet was turned') : (q => nar ? q + ' of the ' + spots + ' places have a colony on every plate' : q >= spots * .55 ? 'Each drug plate grew colonies — and ' + q + ' of the ' + spots + ' places have a colony on every plate' : 'Each drug plate grew colonies, but only ' + q + ' of the ' + spots + ' places have one on every plate: the velvet lifts only part of a small family')(plated(p).spotsOnEveryPlate)) : 'No colony grew on any drug plate',
      stkOn && nar ? RINGW.slice(0, np).map((w, k) => (k + 1) + ' ' + w).join(' · ') + ' · rings over rings = the same place' : nar ? ((ph === 'read' || ph === 'night') && p.drug !== 'none' ? 'green rings: the resistant families, there before any drug · the velvet lifts only part of a small one' : 'the velvet lifts only part of a small family · ' + fmtBig(plated(p).cellsOnPlate) + ' cells') : (p.rate === 'none' ? 'no copying mistakes' : p.rate === 'x10' ? 'a strain that makes about four times the usual copying mistakes' : 'the usual rate of copying mistakes') + ' · ' + fmtBig(plated(p).cellsOnPlate) + ' cells · ' + (ph === 'read' || ph === 'night' ? hrs + ' h of growth' : 'plates 9 cm across'));
  }
  const fmtBig = v => v >= 1e12 ? (v / 1e12).toFixed(v < 1e13 ? 1 : 0).replace('.0', '') + ' trillion' : v >= 1e9 ? (v / 1e9).toFixed(v < 1e10 ? 1 : 0).replace('.0', '') + ' billion' : v >= 1e6 ? (v / 1e6).toFixed(v < 1e7 ? 1 : 0).replace('.0', '') + ' million' : String(v);

  /* ============================================================
     4 · NEUTRAL — aim at one bead of the real protein; then at a whole genome. Metres on a bench
     ============================================================ */
  const MOD = { at: [-.20, .02, .285], k: .00104 };   // the protein is the subject: the rail and the gauge are secondary   // the model's middle and metres per unit of the atom data
  /* the genome as a paper ribbon folded six times across a bench: 6 x 1.01833 m = 6.11 m of straight run,
     so every millimetre of ribbon is exactly half a million letters. The folds carry no letters. */
  const GENW = { rows: 6, Lx: 1.01833, dy: .118, y0: .295, z: .012 };            // on a wide stage: six long rows
  const GENN = { rows: 14, Lx: .436429, dy: .056, y0: .364, z: .012 };           // on a phone: fourteen short ones, the same 6.11 m
  const GENL = tall => tall ? GENN : GENW, GEN_TOT = 6.10998;                      // 6.11 m of straight run: 3.055e9 letters / 6,110 mm = 500,000 a millimetre
  const GPOS = (u, g0) => { g0 = g0 || GENW; const s = clamp(+u || 0, 0, 1) * GEN_TOT, r = clamp(Math.floor(s / g0.Lx), 0, g0.rows - 1), f = (s - r * g0.Lx) / g0.Lx;
    return { r, f, x: r % 2 === 0 ? -g0.Lx / 2 + f * g0.Lx : g0.Lx / 2 - f * g0.Lx, y: g0.y0 - r * g0.dy }; };
  const CHSH = [8.0, 7.8, 6.4, 6.1, 5.8, 5.5, 5.1, 4.7, 4.5, 4.3, 4.3, 4.3, 3.7, 3.5, 3.3, 2.9, 2.7, 2.6, 2.1, 2.1, 1.5, 1.6, 5.0];
  const CHNM = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', 'X'];
  const CHAT = u => { const tot = CHSH.reduce((a, b) => a + b, 0); let acc = 0; for (let i = 0; i < CHSH.length; i++) { acc += CHSH[i] / tot; if (u <= acc) return CHNM[i]; } return 'X'; };
  const GOLD_U = .9152;         // a gold mark in the middle of the last row, so a callout hangs clear below the ribbon
  const HIT = w => w > .8 ? '#9AA6B8' : w > .45 ? '#F2B33D' : '#E2453C';
  const beadOf = b => clamp(Math.round(+b) || 7, 2, 147);
  const effectOf = (bead, to) => { const b = beadOf(bead); return !to || to === REF[b - 1] ? { works: 1, basis: 'same', verdict: 'the bead the gene already spells' } : M8.estimateMissense(b, to); };
  const worksOf = (bead, to) => effectOf(bead, to).works;
  /* the shots the student has fired, in the order fired: each is a bead, a new letter and what it did */
  function fire(S, bead, to) { const b = beadOf(bead), w = worksOf(b, to); S.pins.push({ bead: b, to, w }); S.lastW = w; S.tFire = S.ta; }
  const CODING = M8.GENOME.codingExonShare;                                           // the share of the strand that spells protein
  const BABY = {}, baby = p => BABY[p.dad + ':' + p.seed] || (BABY[p.dad + ':' + p.seed] = M8.newborn('baby:' + p.seed + ':' + p.dad, p.dad, p.dad - 2));
  const newN = p => baby(p).n;
  const pins = p => baby(p).hits.map(h => ({ u: h.pos / M8.GENOME.bases, gene: h.region === 'gene-coding', hits: h.changesProtein }));
  function drawNeutral(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, nar = S._nar = g.w < K0.NARROW, tall = S._tall = g.h > g.w * .85, big = p.target === 'genome';
    const sc = big ? genomeScene(S, G, A, nar) : modelScene(S, G, A, nar);
    G.draw(g, S, sc, { bg: big ? '#070B14' : '#121A26' });
    if (big) { const P = pins(p), inG = P.filter(q => q.gene).length, hit = P.filter(q => q.hits).length;
      const gw = GENL(tall), GL = GPOS(GOLD_U, gw);
      G.labels(g, S, [{ at: [tall ? 0 : -gw.Lx / 2 - gw.dy / 2, tall ? gw.y0 + gw.dy * 1.5 : gw.y0, tall ? .120 : .055], text: newN(p) + ' new letters, one pin each', sub: nar ? 'one pin a letter' : 'letters this baby has that neither parent has', side: nar ? 't' : 'l', tells: true },
        { at: [GL.x, GL.y, .016], text: 'the protein-spelling part of one gene', sub: nar ? '1,350 letters' : 'about 1,350 letters: three thousandths of a millimetre here', side: 'b', key: 4 },
        (q => ({ at: [q.x, q.y, .105], text: 'the reader: ' + (p.mark * 3.055).toFixed(2) + ' billion letters', sub: 'chromosome ' + CHAT(p.mark), side: 't', colour: '#F6C64A' }))(GPOS(p.mark, gw))]);
      G.handle(g, S, (q => [q.x, q.y, .066])(GPOS(p.mark, gw)), 'mark');
      K0.header(g, S.ta < 3 ? 'One baby’s own new letters, dropped on the whole genome' : hit ? 'Of ' + newN(p) + ' new letters, ' + inG + ' landed where letters spell a protein and ' + hit + ' changed a protein' : 'Of ' + newN(p) + ' new letters, not one changed a protein',
        nar ? 'gold = the 1.2 % that spells protein, drawn wider · 6.11 m of ribbon' : 'a father of ' + p.dad + ' · 6.11 m of ribbon in ' + GENL(tall).rows + ' rows · half a million letters a millimetre · gold = the 1.2 % that spells protein, drawn wider');
      return; }
    const b = p.bead, aa = REF[b - 1], L2 = [];
    const n = S.pins.length, bad = S.pins.filter(q => q.w <= .45).length, same = S.pins.filter(q => q.w > .8).length;
    const last = n ? effectOf(S.pins[n - 1].bead, S.pins[n - 1].to) : null;
    L2.push({ at: beadAt(b), text: (p.shots <= 1 && p.to && p.to !== aa && S.pins.length ? 'was ' + NAME[aa] + ', now ' + NAME[p.to] : NAME[aa]) + ' · bead ' + b, sub: nar ? null : SITE_SAY(b), side: 'r' });
    /* the honesty flag and the sieve are labels, so they are read at every width instead of printed at four pixels */
    if (last && last.basis !== 'same') L2.push({ at: [.150, -.188, .004], text: last.basis === 'documented' ? 'measured in people' : 'an estimate from the shape', sub: null, side: 'r', key: 5, colour: last.basis === 'documented' ? '#7CF0B0' : '#FFC65C' });
    if (p.shots > 1 && S.pins.length) L2.push({ at: [MOD.at[0], .10, MOD.at[2] + .20], text: 'all ' + S.pins.length + ' landed on a bead', sub: 'in a whole genome only about one letter in a hundred ever does', side: 't', key: 8, tells: true });
    L2.push({ at: [MOD.at[0] - .195, -.190, .006], text: 'the 444 letters of the gene', sub: nar ? null : S.pins.length === 1 ? 'the gold mark is the word you fired at' : 'three letters to a bead', side: 'b', key: 3 });
    G.labels(g, S, L2); G.handle(g, S, beadAt(b), 'bead');
    const selfSwap = n === 1 && p.shots <= 1 && S.pins[0].to === REF[S.pins[0].bead - 1];
    K0.header(g, !n ? 'A model of real haemoglobin, four chains and four iron rings: pick a bead and swap it' : selfSwap ? 'Bead ' + S.pins[0].bead + ' already spells ' + NAME[S.pins[0].to] + (nar ? ': nothing changed' : ', so nothing changed: pick a different bead') : S.ta - S.tFire < 4 && n ? 'Bead ' + S.pins[n - 1].bead + ' swapped for ' + NAME[S.pins[n - 1].to] + ': ' + (last.basis === 'documented' ? 'a change people really carry — it ' + String(last.verdict).split(/\s[—-]\s|;\s/)[0] : 'the protein carries ' + Math.round(S.pins[n - 1].w * 100) + ' % of the oxygen it did') : n === 1 ? 'One shot: ' + (same ? 'little difference' : bad ? 'it wrecked the protein' : 'it weakened the protein') : nar ? n + ' beads at random: ' + bad + ' wrecked the protein' : n + ' beads changed at random: ' + same + ' made little difference, ' + (n - same - bad) + ' weakened it, ' + bad + ' wrecked it',
      p.shots > 1 && S.pins.length ? (nar ? 'these all landed on a bead · in a genome, 1 letter in 100 does' : 'every one of these landed on a bead; in a whole genome only about one letter in a hundred does · the meter reads oxygen carried, % of usual')
      : nar ? 'the meter reads oxygen carried, % of usual'
      : 'the meter reads oxygen carried, % of usual · four chains, 574 beads, each with its iron-holding ring');
  }
  let BEADS = null;
  const beadAt = b => { const F = A3fold(), q = F[clamp(Math.round(+b) || 7, 2, 147) - 2] || F[0]; return [MOD.at[0] + q[0] * MOD.k * 38, MOD.at[1] + q[1] * MOD.k * 38, MOD.at[2] + q[2] * MOD.k * 38]; };
  const A3fold = () => (BEADS = BEADS || window.A3_8F.betaFold());
  function modelScene(S, G, A, nar) {
    return G.scene(S, 'prot' + nar, K => {
      const T = K.T; K.lab({ w: 1.5, d: .8, top: 'slate', room: .35 });
      const tt = K.group({ at: MOD.at }); K.cyl(.105, .010, 'castIron', { at: [MOD.at[0], MOD.at[1], .004], m: { color: '#2A3039' } }); K.cyl(.010, MOD.at[2] - .20, 'chrome', { at: [MOD.at[0], MOD.at[1], .014] });
      const ch = ['A', 'B', 'C', 'D'].map(c => A.chain(K, { in: tt, cap: 150, r: MOD.k * 13 })), hm = ['A', 'B', 'C', 'D'].map(() => A.haem(K, { in: tt, r: MOD.k * 86 }));
      const pinSw = K.swarm(120, new T.ConeGeometry(MOD.k * 11, MOD.k * 66, 10).rotateX(-Math.PI / 2), 'gloss', { in: tt, m: { color: '#FFFFFF', roughness: .3 } });
      const RW = .56, RL2 = K.box([RW + .022, .056, .006], 'iron', { at: [MOD.at[0] + .085, -.190, .003], m: { color: '#2A3442', roughness: .5 }, bevel: .002 });
      const rail2 = K.screen(RW, .050, { at: [MOD.at[0] + .085, -.190, .0065], px: 2048, lit: false, clear: true });
      const mtr = K.meter('', { at: [.150, -.188, 0], w: .125, h: .066 }), nz = new T.Vector3(0, 0, 1), nv = new T.Vector3(), q = new T.Quaternion(), v = new T.Vector3();
      const tq = new T.Quaternion(), ax2 = new T.Vector3(1, 0, 0);
      const HB = A.HB, mid = A.HB0, pt = (c, i) => [(HB[c][i * 3] - mid[0]) * MOD.k, (HB[c][i * 3 + 1] - mid[1]) * MOD.k, (HB[c][i * 3 + 2] - mid[2]) * MOD.k];
      return s => {
        const p = s.p; ['A', 'B', 'C', 'D'].forEach((c, k) => { const n = HB[c].length / 3, P = []; for (let i = 0; i < n; i++) P.push(pt(c, i)); const mine = c === 'B';
          ch[k].set(P, i => { if (!mine) return k === 1 || k === 3 ? '#4C5B70' : '#3E4A5C'; if (p.show === 'out' && NBof(i + 2) >= 16) return '#2F3A49'; const q2 = s.pins.find(x => x.bead === i + 2); return q2 ? HIT(q2.w) : '#7FC4E8'; }, i => mine && s.pins.some(x => x.bead === i + 2) ? 1.5 : 1);
          const h = A.HEM[c]; hm[k].position.set((h[0][0] - mid[0]) * MOD.k, (h[0][1] - mid[1]) * MOD.k, (h[0][2] - mid[2]) * MOD.k); nv.set(...h[1]); q.setFromUnitVectors(nz, nv); hm[k].quaternion.copy(q);
          /* a change that wrecks a bead touching the ring tips the ring out of its pocket and the red goes brown */
          const lastP = s.pins.length ? s.pins[s.pins.length - 1] : null, spoilt = mine && lastP && lastP.w <= .45 && SITEOF(lastP.bead).hem < 4.5;
          if (spoilt) { tq.setFromAxisAngle(ax2, .38); hm[k].quaternion.multiply(tq); }
          hm[k].tone(spoilt ? '#6B4A2A' : k === 1 ? '#D8372C' : '#9E4038'); });
        tt.rotation.z = p.spin ? s.ta * .22 : 0;
        s.pins.forEach((x, i) => { if (i >= 120) return; const a = beadAt(x.bead).map((w, k2) => w - MOD.at[k2]); v.set(a[0], a[1], a[2]).normalize(); q.setFromUnitVectors(nz, v); pinSw.at(i, a[0] + v.x * MOD.k * 40, a[1] + v.y * MOD.k * 40, a[2] + v.z * MOD.k * 40, 1, q); pinSw.tint(i, HIT(x.w)); }); pinSw.done(Math.min(120, s.pins.length));
        rail2.paint('r' + s.pins.length + (s.pins.length ? s.pins[s.pins.length - 1].bead : 0), (x, W, H) => {
          for (let i = 1; i <= 444; i++) { x.fillStyle = A.LET[CDS[i - 1]]; x.fillRect((i - 1) / 444 * W, H * .34, W / 444 * .85, H * .32); }
          s.pins.forEach(q => { const i0 = (q.bead - 1) * 3; x.fillStyle = HIT(q.w); x.fillRect(i0 / 444 * W - 1, H * .10, W / 444 * 3 + 2, H * .18); });
          /* one aimed shot: a gold band through the three letters and a caret above and below, each far wider
             than the word itself, so the place is found at a glance on a phone as well as a desk */
          if (s.pins.length === 1) { const q = s.pins[0], i0 = (q.bead - 1) * 3, u = (i0 + 1.5) / 444 * W;
            const bw = Math.max(26, W / 444 * 3), cw = Math.max(46, W / 444 * 6);
            x.fillStyle = 'rgba(246,198,74,.34)'; x.fillRect(u - bw / 2, 0, bw, H);
            x.fillStyle = '#F6C64A';
            x.beginPath(); x.moveTo(u - cw / 2, H * .02); x.lineTo(u + cw / 2, H * .02); x.lineTo(u, H * .30); x.closePath(); x.fill();
            x.beginPath(); x.moveTo(u - cw / 2, H * .98); x.lineTo(u + cw / 2, H * .98); x.lineTo(u, H * .70); x.closePath(); x.fill(); }
        });
        const w = s.pins.length ? s.pins[s.pins.length - 1].w : 1; mtr.show(Math.round(w * 100), '%', w > .8 ? '#7CF0B0' : w > .45 ? '#FFC65C' : '#FF8A7A', null);
      };
    }, { radius: .7, focus: [MOD.at[0] + .04, 0, MOD.at[2]], frame: [[-.425, -.250, 0], [.230, .095, .510]], view: { theta: -1.5, phi: .24 } });
  }
  /* where a bead sits in the real structure (2HHB), whatever is swapped into it */
  const SITEOF = b => { const i = clamp(b - 2, 0, 145); return { nb: M8.STRUCT.nb[i], hem: M8.STRUCT.haem[i] / 10, ifc: M8.STRUCT.iface[i] / 10 }; };
  const SITE_SAY = b => { const q = SITEOF(b); return q.hem < 4.5 ? 'touches the iron-holding ring' : q.nb >= 18 ? 'packed inside the fold' : q.nb >= 13 ? 'half buried' : 'faces the water on the outside'; };
  const NBof = b => M8.STRUCT.nb[clamp(b - 2, 0, 145)];
  function genomeScene(S, G, A, nar) {
    const g0 = GENL(S._tall);
    return G.scene(S, 'gen' + (S._tall ? 't' : 'w') + S.p.dad + S.p.seed, K => {
      const T = K.T, TOT = GEN_TOT, GAP = .006;
      K.lab({ w: 1.55, d: 1.05, top: 'slate', room: .40 });
      /* the 23 pieces, in their real shares of the genome, laid end to end along the folded ribbon */
      const CH = CHSH, NM = CHNM;
      const tot = CH.reduce((a2, b2) => a2 + b2, 0); let acc = 0;
      const span = CH.map(w => { const q = [acc / tot, (acc + w) / tot]; acc += w; return q; });
      const rowY = r => g0.y0 - r * g0.dy, xAt = (r, fr) => r % 2 === 0 ? -g0.Lx / 2 + fr * g0.Lx : g0.Lx / 2 - fr * g0.Lx;
      const piece = [];                                        // every straight run of one chromosome inside one row
      span.forEach((q, i) => { const s0 = q[0] * TOT, s1 = q[1] * TOT - GAP;
        for (let r = 0; r < g0.rows; r++) { const a2 = Math.max(s0, r * g0.Lx), b2 = Math.min(s1, (r + 1) * g0.Lx); if (b2 - a2 < .004) continue;
          piece.push({ i, r, xa: xAt(r, (a2 - r * g0.Lx) / g0.Lx), xb: xAt(r, (b2 - r * g0.Lx) / g0.Lx) }); } });
      piece.forEach(q => K.box([Math.abs(q.xb - q.xa), .029, .007], 'gloss', { at: [(q.xa + q.xb) / 2, rowY(q.r), g0.z], m: { color: q.i % 2 ? '#869EC0' : '#5E7398', roughness: .40 } }));
      /* the folds: the ribbon turns back on itself at the end of each row, and no letters live on a turn */
      for (let r = 0; r < g0.rows - 1; r++) { const right = r % 2 === 0, cx = right ? g0.Lx / 2 : -g0.Lx / 2, cy = rowY(r) - g0.dy / 2, pts = [];
        for (let k = 0; k <= 22; k++) { const a2 = Math.PI / 2 - Math.PI * k / 22, ang = right ? a2 : Math.PI - a2; pts.push([cx + Math.cos(ang) * g0.dy / 2, cy + Math.sin(ang) * g0.dy / 2, g0.z]); }
        K.tube(pts, .0115, 'matt', { steps: 30, seg: 10, m: { color: '#3C4A62', roughness: .65 } }); }
      /* the gold marks: where protein-spelling stretches lie. Drawn far wider than life — see the header */
      const GN = Math.round(132 / g0.rows) * g0.rows, GW = .0034, GOLD = [];
      for (let k = 0; k < GN; k++) { const sv = (k + .5 + (hsh(k, 5, 23) - .5) * .72) * TOT / GN, r = clamp(Math.floor(sv / g0.Lx), 0, g0.rows - 1); GOLD.push({ r, x: xAt(r, (sv - r * g0.Lx) / g0.Lx) }); }
      const g1 = GPOS(GOLD_U, g0); GOLD.push({ r: g1.r, x: g1.x });
      /* one flat sheet over each row: the gold marks, the chromosome numbers, and how far along the letters are */
      const SW = g0.Lx + .05, SH = Math.min(.094, g0.dy * .80), BN = 3.055;
      for (let r = 0; r < g0.rows; r++) K.screen(SW, SH, { at: [0, rowY(r), g0.z + .0042], px: 2048, lit: false, clear: true })
        .paint('row' + r, (x, W, H) => {
          const U = wx => (wx / SW + .5) * W, gw = GW / SW * W;
          x.fillStyle = '#F6C64A'; GOLD.filter(q => q.r === r).forEach(q => x.fillRect(U(q.x) - gw / 2, H * .355, gw, H * .29));
          x.textAlign = 'center'; x.textBaseline = 'middle';
          const dir = r % 2 === 0 ? 1 : -1, u0 = U(xAt(r, 0));
          x.fillStyle = '#B9CCEA'; x.font = '700 ' + H * (nar ? .44 : .30) + 'px ' + A.SANS; x.textAlign = dir > 0 ? 'left' : 'right';
          x.fillText((r / g0.rows * BN).toFixed(2) + ' bn', clamp(u0 + dir * W * .010, W * .015, W * .985), H * .155); x.textAlign = 'center';
          x.fillStyle = 'rgba(214,230,255,0.34)';                       // which way the letters run along this row
          for (let k = 1; k <= 7; k++) { const cx2 = U(xAt(r, k / 8)), hh = H * .070;
            x.beginPath(); x.moveTo(cx2 - dir * hh * .55, H * .715 - hh); x.lineTo(cx2 + dir * hh * .80, H * .715); x.lineTo(cx2 - dir * hh * .55, H * .715 + hh); x.closePath(); x.fill(); }
          x.fillStyle = '#F2F7FF'; piece.filter(q => q.r === r).forEach(q => { if (Math.abs(U(q.xb) - U(q.xa)) < W * (nar ? .055 : .019)) return;
            x.font = '800 ' + H * (nar ? .46 : .31) + 'px ' + A.SANS; x.fillText(NM[q.i], (U(q.xa) + U(q.xb)) / 2, H * .885); });
        });
      /* the new letters themselves: a pin standing on the ribbon wherever one landed */
      const rdr = K.group(); K.cyl(.0030, .060, 'brass', { in: rdr, at: [0, 0, .030] }); K.cyl(.011, .0045, 'brass', { in: rdr, at: [0, 0, .062] });
      K.box([.0016, g0.dy * .54, .0030], 'brass', { in: rdr, at: [0, 0, .0045], m: { color: '#F6C64A' } });
      const pin = K.swarm(240, new T.CylinderGeometry(.0017, .0017, .070, 6).rotateX(Math.PI / 2).translate(0, 0, .035), 'matt', { m: { color: '#DDE7F8', roughness: .4 } });
      const head = K.swarm(240, new T.SphereGeometry(.0070, 10, 8), new T.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), { cast: false });
      return s => { const L = pins(s.p), k = sm(0, 2.6, s.ta); let n = 0; const R0 = GPOS(s.p.mark, g0); rdr.position.set(R0.x, R0.y, g0.z + .004);
        L.forEach((q, i) => { if (n >= 240 || i / L.length > k * 1.3) return;
          const P = GPOS(q.u, g0), fall = sm(0, 1, (k * 1.3 - i / L.length) * 4), z = g0.z + .004 + lerp(.26, 0, fall), c = q.hits ? '#FF6A52' : q.gene ? '#F6C64A' : '#E6EEFC';
          pin.at(n, P.x, P.y, z); pin.tint(n, c); head.at(n, P.x, P.y, z + .070); head.tint(n, c); n++; });
        pin.done(n); head.done(n); };
    }, { radius: 1.0, focus: [0, 0, .045], env: .42, key: 1.15, keyColour: '#CFE0FF', light: [-.35, -.85, .60],
      frame: (m => [[-(g0.Lx / 2 + g0.dy / 2 + m), -(g0.y0 + .042), 0], [g0.Lx / 2 + g0.dy / 2 + m, g0.y0 + .042, .090]])(S._tall ? .034 : .018), view: { theta: -1.52, phi: S._tall ? .76 : .70 } });
  }

  /* ============================================================
     5 · TRACE — twelve people, twelve strands, one column that keeps step. Metres on a bench
     ============================================================ */
  /* the hunt itself, from the model: twelve people, eight places, the breath test */
  let TPC = null; const TP = () => TPC || (TPC = M8.tracePanel('fam:1'));          // one family, the same twelve people every time
  const FAM = { n: 12, get sites() { return TP().places.length; } }, SHORT_PLACE = (n, k, show) => { const m = String(n || '').match(/^(-?\d+)/); return show && m ? m[1] : 'place ' + (k + 1); };
  const carries = (i, k) => { const P = TP().people[clamp(Math.round(+i) || 0, 0, TP().people.length - 1)], L = P.letters[clamp(Math.round(+k) || 0, 0, P.letters.length - 1)] || ''; return (+k === 0 ? L.indexOf('T') : L.indexOf('A')) >= 0; };
  const AGEOF = (i, p) => TP().people[i].age, TESTABLE = 10;          // under ten the switch has not finished turning down, so the test says nothing
  /* hydrogen in the breath three hours after the drink: above 20 ppm means the milk sugar was not digested */
  const breath = (i, p) => p.drink === 'water' ? 8 : TP().people[i].breath_ppm;
  const digests = (i, p) => p.drink === 'water' ? true : TP().people[i].drinksMilk;
  /* a place fits when carrying its letter and digesting the milk sugar go together in everyone old enough to test */
  function fits(k, n, p) { if (p.drink === 'water') return false;
    if (n > FAM.n) return TP().withPeople(n).fitting > (k === 0 ? 0 : 1) ? k <= 1 : k === 0;
    for (let i = 0; i < Math.min(n, FAM.n); i++) { if (AGEOF(i, p) < TESTABLE) continue; if (carries(i, k) !== digests(i, p)) return false; }
    return true; }
  const fitting = (n, p) => { let c = 0; for (let k = 0; k < TP().places.length; k++) if (fits(k, n, p)) c++; return c; };
  const PLACE = (k, show) => { const L = TP().places, i = clamp(Math.round(+k) || 0, 0, L.length - 1); return SHORT_PLACE(L[i], i, show !== false); };
  /* the same place in words a student can hold */
  const PLACE_SAY = (k, show) => { const n = PLACE(k, show); return /^-/.test(n) ? (+n.slice(1)).toLocaleString('en') + ' letters before the gene' : n; };
  const NLET_W = 25, COLS_W = [1, 4, 7, 10, 13, 16, 19, 22], NLET_N = 25, COLS_N = [1, 4, 7, 10, 13, 16, 19, 22];   // the letters shown of each strand, and which of them are the places that differ
  function drawTrace(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, nar = S._nar = g.w < K0.NARROW, tall = S._tall = g.h > g.w * .85, X0 = .22, NLET = nar ? NLET_N : NLET_W, COLS = nar ? COLS_N : COLS_W;
    /* On a tall stage a 25-letter strand a person is three pixels a letter, so the eight places that differ
       are drawn as eight cells instead: the column that keeps step becomes the picture, which is the point. */
    const T0 = TP(), NP = T0.places.length, GRID = tall, RL = GRID ? .30 : .60, CW = tall ? .50 : .46;
    const Y = i => (FAM.n / 2 - i - .5) * .0455;
    const colX = j => GRID ? X0 - RL / 2 + (j + .5) * RL / NP : X0 - RL / 2 + (COLS[j] + .5) * RL / NLET;
    S._traceCol = colX; S._traceNP = NP;                         // the drag reads the same geometry the stage draws
    const sc = G.scene(S, 'trace' + nar + (tall ? 'T' : 'W'), K => {
      const T = K.T; K.lab({ w: 1.25, d: .72, top: 'slate', room: .45 });
      const rib = [], card = [], CX = X0 - RL / 2 - .022 - CW / 2;
      for (let i = 0; i < FAM.n; i++) { const y = Y(i);
        rib.push(GRID ? K.screen(RL, .041, { at: [X0, y, .004], px: 1400, lit: false, clear: true })
          : A.ribbon(K, { at: [X0, y, .004], len: RL, n: NLET, w: .030 }));
        card.push(K.screen(CW, .041, { at: [CX, y, .0024], px: tall ? 1500 : 1200, lit: false, clear: true }));
      }
      const chd = K.screen(CW, tall ? .046 : .040, { at: [CX, Y(0) + (tall ? .047 : .041), .0024], px: 1200, lit: false, clear: true });
      chd.paint('h' + nar + tall, (x, W2, H) => { x.textBaseline = 'middle'; x.fillStyle = '#8FA0B8'; x.font = '700 ' + H * .54 + 'px ' + A.SANS;
        x.textAlign = 'left'; x.fillText('age', W2 * .045, H * .5);
        x.textAlign = 'center'; x.fillStyle = '#8FD6FF'; x.fillText('letter', W2 * .36, H * .5);
        x.textAlign = 'right'; x.fillStyle = '#8FA0B8'; x.font = '700 ' + H * .46 + 'px ' + A.SANS; x.fillText('breath, ppm', W2 * .80, H * .5);
        x.textAlign = 'right'; x.fillText('step?', W2 * .985, H * .5); });
      // the brass frame the student slides along the columns, standing clear of the strands
      const fr = K.group(); const yT = Y(0) + .030, yB = Y(FAM.n - 1) - .030;
      [yT, yB].forEach(q => { K.box([.030, .009, .009], 'brass', { in: fr, at: [0, q, .0045] }); K.cyl(.0055, .013, 'chrome', { in: fr, at: [0, q, .009] }); });
      [-1, 1].forEach(q => K.rod([q * .0135, yB, .012], [q * .0135, yT, .012], .0019, 'brass', { in: fr }));
      K.rod([X0 - RL / 2 - .02, yT + .013, .004], [X0 + RL / 2 + .02, yT + .013, .004], .0028, 'chrome'); K.rod([X0 - RL / 2 - .02, yB - .013, .004], [X0 + RL / 2 + .02, yB - .013, .004], .0028, 'chrome');
      const mark = K.screen(RL, .052, { at: [X0, yT + .030, .022], rot: [1.34, 0, 0], px: 2048, lit: false, clear: true });   // a standing header, so the place names are not foreshortened
      return s => {
        const p = s.p, n = Math.min(FAM.n, p.people), held = K.veiled && K.veiled(), shown = s.ta > 7, T1 = TP();
        for (let i = 0; i < FAM.n; i++) { const on = i < n;
          if (GRID) rib[i].paint([on, p.site, held, shown].join(), (x, W2, H) => { x.clearRect(0, 0, W2, H); x.textBaseline = 'middle'; x.textAlign = 'center';
            const cw = W2 / NP, dig = T1.people[i].drinksMilk;
            /* one cell a place: filled where this person carries the letter that place is about, empty where
               they do not. Eight cells across a phone leave no room for a pair, so the cell carries the one
               letter that answers the question, and the card beside it spells the pair out for the place
               the frame is on. The pattern down a column is the picture. */
            for (let c = 0; c < NP; c++) { const L2 = T1.people[i].letters[c] || '', want = c === 0 ? 'T' : 'A', has = L2.indexOf(want) >= 0;
              const lit = c === p.site && !held && shown;
              x.fillStyle = !on ? '#141A22' : lit ? (dig ? '#1B5C40' : '#5A1A24') : has ? '#28445E' : '#171F2A';
              x.beginPath(); x.roundRect(c * cw + 1.5, 1.5, cw - 3, H - 3, 5); x.fill();
              if (lit) { x.strokeStyle = dig ? '#2FD27A' : '#FF6A52'; x.lineWidth = 3; x.beginPath(); x.roundRect(c * cw + 2.5, 2.5, cw - 5, H - 5, 5); x.stroke(); }
              x.fillStyle = !on ? '#39424F' : lit ? '#F2F7FF' : has ? '#9FE0FF' : '#5E6B7E'; x.font = '700 ' + H * .64 + 'px ' + A.MONO;
              x.fillText(!L2 ? '\u2014' : has ? want : L2[0], c * cw + cw / 2, H * .54); } });
          else rib[i].paint([on, p.site, held, shown].join(), j => { const c = COLS.indexOf(j); if (c < 0 || c >= T1.places.length) return ['ACGT'[Math.floor(hsh(i * 31 + j, 7, 91) * 4)], null, on ? '#5A6478' : '#3A4454'];
            const L2 = T1.people[i].letters[c], has = c === 0 ? L2.indexOf('T') >= 0 : L2.indexOf('A') >= 0;
            if (!on) return [L2[0], null, '#3A4454'];
            const lit = c === p.site && !held && shown, dig = T1.people[i].drinksMilk; return [L2[0], lit ? (dig ? '#2FD27A' : '#FF6A52') : '#2A3342', lit ? '#071018' : null, lit && has !== dig ? '#FFE98A' : null]; });
          /* one card a person: how old they are, the letter they carry at this place, what their breath read,
             and whether those two keep step. The person who breaks the pattern is the one in red. */
          const v = breath(i, p), ok = i < n, per = T1.people[i], young = per.age < TESTABLE;
          const li = clamp(p.site, 0, T1.places.length - 1), pair = per.letters[li] || '', has = li === 0 ? pair.indexOf('T') >= 0 : pair.indexOf('A') >= 0;
          const dig = per.drinksMilk, step = has === dig, say = !ok ? '' : young ? 'no test' : !shown || held ? '' : step ? '\u2713' : '\u2717';
          card[i].paint([ok, shown, held, p.site, p.drink, v.toFixed(0)].join(), (x, W2, H) => { x.clearRect(0, 0, W2, H); x.textBaseline = 'middle';
            x.fillStyle = !ok ? '#141A22' : (shown && !held && !young && !step) ? '#2A1016' : '#131C26'; x.beginPath(); x.roundRect(0, 0, W2, H, 7); x.fill();
            if (ok && shown && !held && !young && !step) { x.strokeStyle = '#FF6A52'; x.lineWidth = 3; x.beginPath(); x.roundRect(1.5, 1.5, W2 - 3, H - 3, 7); x.stroke(); }
            x.textAlign = 'left'; x.fillStyle = ok ? '#AFC0DC' : '#39424F'; x.font = '700 ' + H * .62 + 'px ' + A.SANS;
            x.fillText(String(per.age), W2 * .045, H * .52);
            x.textAlign = 'center'; x.fillStyle = !ok ? '#39424F' : young ? '#6E7B90' : has ? '#8FD6FF' : '#7B879B'; x.font = '700 ' + H * .74 + 'px ' + A.MONO;
            x.fillText(ok ? (pair[0] === pair[1] ? pair[0] : pair) : '\u2014', W2 * .36, H * .52);
            /* the breath reading and the verdict stand in columns of their own, so a tick beside 78 ppm
               cannot be read as "passed the breath test": it says the letter and the breath keep step */
            x.textAlign = 'right'; x.fillStyle = !ok ? '#39424F' : young ? '#6E7B90' : shown && !held ? (v > 20 ? '#FF9A6A' : '#7CF0B0') : '#5E6B7E'; x.font = '700 ' + H * .72 + 'px ' + A.MONO;
            x.fillText(!ok ? '' : held ? '?' : shown ? v.toFixed(0) : '\u00b7\u00b7\u00b7', W2 * .78, H * .52);
            if (say) { x.textAlign = 'right'; x.fillStyle = young ? '#8FA0B8' : step ? '#2FD27A' : '#FF6A52'; x.font = '700 ' + H * (young ? .44 : .76) + 'px ' + A.SANS; x.fillText(say, W2 * .985, H * .52); }
          }); }
        fr.position.x = colX(p.site);
        /* only the place the frame is on and the places that still fit are named; the rest are ticks,
           so nothing on this row is printed smaller than the meters */
        /* names on two lines, odd places under even ones: neighbouring columns are too close to stand side by side */
        mark.paint('m' + p.site + n + held + shown, (x, W2, H) => {
          (GRID ? T1.places.map((_, j) => j) : COLS.slice(0, T1.places.length)).forEach((c, j) => { const u = GRID ? (j + .5) / NP * W2 : (c + .5) / NLET * W2, ok = !held && shown && fits(j, p.people, p), me = j === p.site;
            x.textAlign = 'center'; x.textBaseline = 'middle';
            if (me || (ok && !s._nar)) { x.fillStyle = me ? '#F6C64A' : '#7CF0B0'; x.font = '700 ' + H * .50 + 'px ' + A.SANS; x.fillText(SHORT_PLACE(T1.places[j], j, shown && !held), u, H * (s._nar ? .52 : j % 2 ? .74 : .28)); }
            else { x.fillStyle = ok ? '#7CF0B0' : '#8A97AC'; x.fillRect(u - 2, H * .30, 4, H * .42); } }); });
      };
    }, { radius: .8, focus: [X0 - RL / 2 - CW * .25, 0, .01], frame: [[X0 - RL / 2 - .030 - CW, Y(FAM.n - 1) - .048, 0], [X0 + RL / 2 + (GRID ? .038 : .015), Y(0) + .068, .022]], view: { theta: -1.57, phi: tall ? 1.44 : 1.28 } });
    G.draw(g, S, sc, { bg: '#111822' });
    G.handle(g, S, [colX(p.site), Y(FAM.n - 1) - .030, .014], 'site');
    const nf = fitting(p.people, p), ok = fits(p.site, p.people, p), shown = S.ta > 7;
    G.labels(g, S, [{ at: [colX(p.site), Y(FAM.n - 1) - .034, .012], text: nar ? 'reading here' : 'the place you are reading', side: 'b', key: 7 },
]
);
    const WHERE = (q => /^place /.test(q) ? 'At ' + q : 'At the place ' + q)(PLACE_SAY(p.site));
    const brk = (() => { let c = 0; for (let i = 0; i < Math.min(p.people, FAM.n); i++) { if (AGEOF(i, p) < TESTABLE) continue; if (carries(i, p.site) !== digests(i, p)) c++; } return c; })();
    K0.header(g, !shown ? Math.min(p.people, FAM.n) + ' of the family drink the milk sugar; their breath is measured three hours later' : p.drink === 'water' ? (nar ? 'With water nobody’s breath rises' : 'With water nobody’s breath rises, so no place can be told from any other') : ok ? WHERE + ', the letters keep step with every breath meter' + (p.people > FAM.n ? ', in all ' + p.people + ' people tested' : '') : WHERE + ', the letters do not keep step: ' + (brk === 1 ? 'one person breaks it' : brk + ' people break it'),
      (nar ? 'hydrogen, ppm · ' + Math.min(p.people, FAM.n) + ' of ' + p.people + ' drawn · ' + (shown ? nf + ' of ' + FAM.sites + ' places fit' : 'still counting') : 'the meters read hydrogen in the breath, ppm · ' + (p.people > FAM.n ? 'the family of ' + FAM.n + ' is drawn; ' + p.people + ' people were tested' : Math.min(p.people, FAM.n) + ' of the family tested') + ' · ' + (shown ? nf + ' of ' + FAM.sites + ' places still fit' : 'the meters are still counting')) + (p.drink === 'water' ? ' · a check: water, not milk sugar' : ''));
  }

  /* ============================================================
     HANDS
     ============================================================ */
  function drawStage(S, g) { ({ change: drawChange, outcomes: drawOutcomes, source: drawSource, neutral: drawNeutral, trace: drawTrace })[S.p.setup](S, g); }
  function along(S, a, b, e) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }
  function onDrag(S, e) {
    const p = S.p;
    /* the toothpick: the gold ring is the point of it, dragged anywhere on the first plate */
    if (p.setup === 'source' && e.id === 'tooth') { const G = window.GL3, np2 = p.plates, tl = !!S._tall;
      const XM2 = tl ? -.5 * PL.gap : (0 - (np2 + 1) / 2 + .5) * PL.gap, YM2 = tl ? (Math.ceil((np2 + 1) / 2) - 1) / 2 * PL.gap : 0;
      let bx = p.tx, by = p.ty, d = 1e9;
      for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { const X2 = i * 4, Y2 = j * 4; if (Math.hypot(X2, Y2) > 34) continue;
        const q = G.at(S, [XM2 + X2 / 38 * PL.r * .92, YM2 + Y2 / 38 * PL.r * .92, .012]); if (!q.ok) continue;
        const r2 = (q.x - e.x) * (q.x - e.x) + (q.y - e.y) * (q.y - e.y); if (r2 < d) { d = r2; bx = X2; by = Y2; } }
      if (bx !== p.tx || by !== p.ty) { p.tx = bx; p.ty = by; S.tt = 0; } }        // a new spot is a new toothpick, not a new lawn
    /* the gold ring sits on the velvet block: dragging round it turns the block, and the print turns with it */
    if (p.setup === 'source' && e.id === 'velvet') { const G = window.GL3, tl = !!S._tall;
      const c = G.at(S, tl ? [PL.gap * 1.5, (Math.ceil((p.plates + 1) / 2) - 1) / 2 * PL.gap, .072] : [(p.plates - 1) / 2 * PL.gap, PL.r * 2.15, .072]);
      if (c.ok) { const a = Math.atan2(e.y - c.y, e.x - c.x) * 180 / Math.PI;
        if (S._turn0 == null) S._turn0 = a - p.turn;
        const v = ((Math.round((a - S._turn0) / 15) * 15) % 360 + 360) % 360; if (v !== p.turn) { p.turn = v; setup(S); } } }
    if (p.setup !== 'source' || e.id !== 'velvet') S._turn0 = null;
    /* the frame is dragged along the very columns the stage drew, read from the geometry the draw stored:
       this used to carry its own copy of the layout, which had drifted away from it */
    if (p.setup === 'trace' && e.id === 'site') { const cx = S._traceCol, np = (S._traceNP || 8) - 1; if (!cx) return;
      const v = Math.round(along(S, [cx(0), .26, .014], [cx(np), .26, .014], e) * np); if (v !== p.site) { p.site = clamp(v, 0, np); setup(S); } }
    if (p.setup === 'neutral' && e.id === 'mark') { const G = window.GL3, g0 = GENL(S._tall); let best = p.mark, d = 1e9;
      for (let i = 0; i <= 400; i++) { const u = i / 400, P = GPOS(u, g0), q = G.at(S, [P.x, P.y, g0.z + .03]); if (!q.ok) continue;
        const r2 = (q.x - e.x) * (q.x - e.x) + (q.y - e.y) * (q.y - e.y); if (r2 < d) { d = r2; best = u; } }
      p.mark = Math.round(best * 400) / 400; }                       // the reader slides without restarting the run
    if (p.setup === 'neutral' && e.id === 'bead') { const G = window.GL3; let b = p.bead, d = 1e9; for (let i = 2; i <= 147; i++) { const q = G.at(S, beadAt(i)); if (!q.ok) continue; const r2 = (q.x - e.x) * (q.x - e.x) + (q.y - e.y) * (q.y - e.y); if (r2 < d) { d = r2; b = i; } } if (b !== p.bead) { p.bead = b; setup(S); } } if (p.setup === 'outcomes' && e.id === 'o2') { const a = oxX(S, 0), b = oxX(S, 21), pz = S._nar ? -18.8 : -13.2; p.o2 = Math.round(oxOf(along(S, [a, -.9, pz], [b, -.9, pz], e)) * 2) / 2; }
    if (p.setup === 'change' && e.id === 'pos') { const RL = lay(S).RL, v = clamp(Math.round(along(S, [-RL, -.13, ZR + .02], [RL, -.13, ZR + .02], e) * 444 + .5), 1, 444); if (v !== p.pos) { p.pos = p.kind === 'out' ? Math.min(v, 445 - p.nOut) : v; setup(S); } }
  }


  const DEF = { setup: 'change', kind: 'swap', pos: 20, base: 'T', nOut: 1, speed: 'true', ghost: true, tube1: 'SS', tube2: 'AS', o2: 2, back: false, test: 'flow', seed: 5, cells: 3.23e9, rate: 'usual', drug: 'full', plates: 3, turn: 0, stack: false, tooth: false, tx: 8, ty: -12, target: 'protein', bead: 7, to: 'V', shots: 1, show: 'all', spin: false, dad: 30, mark: .35, site: 2, people: 12, drink: 'milk' }, preset = o => Object.assign({}, DEF, o), is = v => S => S.p.setup === v;
  /* ============================================================
     THE PAGE — predict first, plain words, readouts, graphs, problems, steps, quiz
     ============================================================ */
  const pct = v => Math.round(v * 100) + ' %';
  /* while the question above the stage is open, nothing on the page may answer it: readouts marked `later`
     wait, and so do both graphs (the engine already holds the idea, the notes and the worked problem) */
  const asking = S => { const R = window.__R; return !!(R && R.S === S && R.ask && R.ask.P && (R.ask.state === 'ask' || R.ask.state === 'run')); };
  const hush = (S, list) => asking(S) ? list.map(q => q.later ? { label: q.label, value: '—', hint: 'after your prediction' } : q) : list;
  function waitPlot(g, why) { const c = g.ctx, th = g.theme; c.clearRect(0, 0, g.w, g.h); c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = th['text-3'] || '#8E9CC0'; c.font = '500 12px "IBM Plex Sans",sans-serif'; c.fillText(why || 'You will see this once you have made your prediction.', g.w / 2, g.h / 2); c.restore(); }
  /* the effect in plain words, for a sentence a 13-year-old reads once */
  const OTHER_SAY = n => ({ 'sticks when deoxygenated': 'make the protein stick together once it has let go of its oxygen, which bends the cell',
    'the cell stiffens': 'stiffen the cell', 'the message is cut badly': 'make the cell cut the working copy in the wrong place',
    'lets oxygen go too easily': 'let oxygen go too easily', 'unstable chain': 'make the chain come apart inside the cell',
    'only with Hb S': 'show itself only beside a sickle letter in the other copy' })[n] || n;
  const PREDICT = {
    change: {
      ask: S => { const p = S.p; return 'You will ' + (p.kind === 'swap' ? 'swap letter ' + p.pos + ', ' + CDS[p.pos - 1] + ', for ' + p.base : p.kind === 'out' ? (p.nOut === 1 ? 'take out letter ' + p.pos : 'take out letters ' + p.pos + ' to ' + (p.pos + p.nOut - 1)) : 'put an extra ' + p.base + ' in before letter ' + p.pos) + '. The usual chain has 147 beads. What will the builder make?'; },
      about: S => [S.p.kind, S.p.pos, S.p.base, S.p.nOut].join(),
      options: S => { const E = edit(S.p), stop = S.p.pos > 441; return stop ? [{ v: 'same', label: 'The same chain' }, { v: 'long', label: 'A longer chain' }, { v: 'early', label: 'A shorter chain' }]
        : [{ v: 'same', label: 'The same chain' }, { v: 'one', label: 'One bead changed' }, { v: 'after', label: 'Every bead after that point' }, { v: 'early', label: 'The chain stops early' }].concat(S.p.pos <= 3 ? [{ v: 'lost', label: 'No chain at all' }] : []); },
      answer: S => { const c = edit(S.p).cls; return c === 'short' ? 'one' : c; },
      /* the answer can be read as soon as the builder has gone far enough past the change to show what it did:
         a chain that stops, stops; one that runs on shows its one different bead. No student waits 36 seconds. */
      done: S => { const E = edit(S.p); if (E.lost) return S.tf > 1; if (S.tf > 2.6) return true;
        const we = Math.floor((S.p.pos - 1) / 3), k = E.cls === 'same' ? we + 9 : Math.min(E.n - 1, (E.first || 0) + 24);
        return S.c >= k && S.tc > COPY + 1; },
      why: S => { const E = edit(S.p), p = S.p;
        return E.cls === 'same' ? 'Several three-letter words name the same bead, so this swap changes nothing in the chain. About a quarter of all one-letter swaps are like this.'
          : E.cls === 'one' ? 'Three letters name one bead, so a swap inside one word changes at most that one bead: number ' + (E.first + 1) + ', ' + NAME[REF[E.first]] + ' for ' + NAME[E.p[E.first]] + '.'
          : E.cls === 'short' ? 'Three letters out is one whole word out: the chain loses one bead and every other word stays in step.'
          : E.cls === 'after' ? 'The builder reads in threes from the start. One letter missing or added shifts every word after it, so the chain goes wrong from bead ' + (E.first + 1) + ' and runs into a stop word after ' + E.n + '.'
          : E.cls === 'early' ? 'The swap turned a bead’s word into a stop word, so the builder lets go after ' + E.n + ' of 147 beads.'
          : E.cls === 'long' ? 'The stop word is gone, so the builder reads on past the end of the message: ' + E.n + ' beads.'
          : 'The start word ATG is how the builder knows where to begin. Without it, nothing is built here at all.'; } },
    outcomes: {
      ask: S => S.p.test === 'malaria' ? 'Blood 1 is ' + TUBES[S.p.tube1] + ' and blood 2 is ' + TUBES[S.p.tube2] + '. Malaria parasites are added, and the oxygen is held at ' + S.p.o2 + ' %. After four days, which blood will hold fewer parasites?'
        : 'Blood 1 is ' + TUBES[S.p.tube1] + ' and blood 2 is ' + TUBES[S.p.tube2] + '. The oxygen will fall to ' + S.p.o2 + ' %. Where will the cells jam in the narrow place?',
      about: S => [S.p.test, S.p.tube1, S.p.tube2, S.p.o2].join(),
      options: S => S.p.test === 'malaria' ? [{ v: '1', label: 'Blood 1' }, { v: '2', label: 'Blood 2' }, { v: 'same', label: 'About the same' }]
        : [{ v: '1', label: 'Only in 1' }, { v: '2', label: 'Only in 2' }, { v: 'both', label: 'In both' }, { v: 'none', label: 'In neither' }],
      answer: S => { const p = S.p; if (p.test === 'malaria') { const a = infected(p.tube1, p.o2, p.seed, 4), b = infected(p.tube2, p.o2, p.seed, 4); return Math.abs(a - b) < .2 * Math.max(a, b, 1) ? 'same' : a < b ? '1' : '2'; }
        /* the verdict is read off the same meters the headline reads: jammed means under half the flow it started with.
           It was a separate bent-cell rule, which disagreed with the headline at the bottom of the oxygen range. */
        const j = (S.bl || []).map(b => Math.min(100, Math.round(b.flow * 100)) < 50); return j[0] && j[1] ? 'both' : j[0] ? '1' : j[1] ? '2' : 'none'; },
      done: S => S.p.test === 'malaria' ? S.day >= 3.98 : S.ta > 13,
      why: S => { const p = S.p; if (p.test === 'malaria') { const a = infected(p.tube1, p.o2, p.seed, 4), b = infected(p.tube2, p.o2, p.seed, 4); return (a >= 10 ? a.toFixed(0) : a.toFixed(1)) + ' infected cells in a thousand, against ' + (b >= 10 ? b.toFixed(0) : b.toFixed(1)) + '. A parasite grows badly inside a cell that carries the T version at low oxygen. Try 13 % oxygen and watch that guard weaken.'; }
        return 'Jammed means the meter fell below half the flow it started with. Only the T version sticks into stiff ropes, and only once it has let go of its oxygen. One bent cell plugs one of the three ways through and holds back the cells behind it, so a few bent cells cost far more than their share. Try C + C against T + T at 2 %.'; } },
    source: {
      ask: S => 'About ' + fmtBig(plated(S.p).cellsOnPlate) + ' cells grow into the lawn on the first plate, with ' + (S.p.rate === 'none' ? 'no copying mistakes' : S.p.rate === 'x10' ? 'about four times the usual copying mistakes' : 'the usual copying mistakes') + '. ' + S.p.plates + ' plates ' + (S.p.drug === 'none' ? 'without' : 'with') + ' the drug will be printed from it. Where will colonies grow?',
      about: S => [S.p.cells, S.p.rate, S.p.drug, S.p.plates].join(),
      options: [{ v: 'same', label: 'In the same places on all of them' }, { v: 'diff', label: 'In different places on each' }, { v: 'all', label: 'All over every plate' }, { v: 'none', label: 'Nowhere' }],
      answer: S => { const p = S.p; if (p.drug === 'none') return 'all'; const F = families(p), R = plated(p), m = seen(F, p, 0).length;
        if (!F.length || !m) return 'none'; return p.plates > 1 && R.spotsOnEveryPlate < m * .55 ? 'diff' : 'same'; },
      done: S => S.ta > 13.4,
      why: S => { const p = S.p, F = families(p), m = seen(F, p, 0).length;
        return p.drug === 'none' ? 'With no drug in the jelly every cell the velvet carried grows, so each print is a full lawn. The drug is what makes the few resistant cells stand out. Try it again with the drug.'
          : !m ? 'With no copying mistakes there is no resistant cell to find, however much drug is used. Choosing cannot use a version that does not exist. Try the usual rate of mistakes.'
          : (q => q.spotsOnEveryPlate >= m * .55
            ? q.spotsOnEveryPlate + ' of the ' + m + ' places on plate 1 have a colony on every plate. They match because those cells were already in the lawn, before any drug was on the bench. Try the toothpick on a spot that never met the drug.'
            : 'Only ' + q.spotsOnEveryPlate + ' of the ' + m + ' places match on every plate. The velvet lifts only part of a small family, so it reaches some plates and misses others; the places that do match, match exactly. Try a smaller lawn, where families are fewer and bigger.')(plated(p)); } },
    neutral: {
      ask: S => S.p.target === 'genome' ? 'This baby has about ' + newN(S.p) + ' letters that neither parent has. How many of them land where letters spell a protein?'
        : S.p.shots > 1 ? S.p.shots + ' beads of the real fold, picked at random, each swapped for a random other bead. In how many of them will the protein still carry its oxygen?'
        : 'Bead ' + S.p.bead + ' is ' + NAME[REF[S.p.bead - 1]] + ', and it ' + SITE_SAY(S.p.bead) + '. You will swap it for ' + NAME[S.p.to] + '. How much oxygen will the protein carry then?',
      about: S => [S.p.target, S.p.bead, S.p.to, S.p.dad, S.p.shots].join(),
      options: S => S.p.target === 'genome' ? [{ v: 'few', label: 'None to three' }, { v: 'ten', label: 'About ten' }, { v: 'half', label: 'About half' }, { v: 'most', label: 'Nearly all' }]
        : S.p.shots > 1 ? [{ v: 'nearly', label: 'nearly all of them' }, { v: 'quarter', label: 'about a quarter' }, { v: 'hardly', label: 'hardly any' }]
        : [{ v: 'same', label: 'About as much as before' }, { v: 'less', label: 'Clearly less' }, { v: 'none', label: 'Almost none' }],
      answer: S => { if (S.p.target === 'genome') { const g2 = pins(S.p).filter(q => q.gene).length; return g2 <= 3 ? 'few' : g2 <= 15 ? 'ten' : g2 <= newN(S.p) * .7 ? 'half' : 'most'; }
        if (S.p.shots > 1) { const ok = S.pins.filter(q => q.w > .8).length / Math.max(1, S.pins.length); return ok > .6 ? 'nearly' : ok > .12 ? 'quarter' : 'hardly'; }
        const w = worksOf(S.p.bead, S.p.to); return w > .8 ? 'same' : w > .45 ? 'less' : 'none'; },
      done: S => S.p.target === 'genome' ? S.ta > 4 : S.pins.length >= (S.p.shots > 1 ? S.p.shots : 1) && S.ta - S.tFire > 1.2,
      why: S => { if (S.p.shots > 1 && S.p.target === 'protein') { const n2 = S.pins.length, ok = S.pins.filter(q => q.w > .8).length;
          return ok + ' of ' + n2 + ' still carried their oxygen. Every one of these shots already landed on a bead inside the gene, and in a whole genome only about one letter in a hundred does. Try the whole genome next and see where the rest of them land.'; }
        if (S.p.target === 'genome') { const P = pins(S.p), g2 = P.filter(q => q.gene).length; return g2 + ' of ' + P.length + ' fell where letters spell a protein. Only about one letter in a hundred spells a protein, so nearly every new letter lands in the long stretches between genes and in the introns inside them. Try an older father and watch how many more letters there are.'; }
        if (S.p.to === REF[S.p.bead - 1]) return 'That is the bead the gene already spells, so nothing changed. Pick a different bead.';
        const e = effectOf(S.p.bead, S.p.to);
        if (e.basis === 'documented') return 'People carry this change: it ' + e.verdict + '.' + (e.otherEffect ? ' The gauge reads oxygen only — what this change really does is ' + OTHER_SAY(e.otherEffect.name) + '.' : '') + (S.p.bead === 7 ? '' : ' Try bead 7, where a protein that still works bends the cell.');
        return (S.p.bead === 7 ? 'Bead 7 carries its oxygen as usual, and yet tab 2 showed what this same letter does to a red cell at low oxygen. ' : '') + 'This bead ' + e.why + ', so the model estimates ' + pct(e.works) + ' of the usual oxygen — an estimate, not a measurement.' + (S.p.bead === 7 ? '' : ' A bead that faces the water takes almost anything; one that touches the iron does not. Try one of each.'); } },
    trace: {
      ask: S => 'You have tested ' + (S.p.people > FAM.n ? S.p.people : Math.min(S.p.people, FAM.n)) + ' people. At 8 places along this stretch of DNA their letters differ. In how many of those places do the letters keep step with the breath test in every single person?',
      about: S => [S.p.people, S.p.drink].join(),
      options: [{ v: '0', label: 'None' }, { v: '1', label: 'One' }, { v: '2', label: 'Two' }, { v: '3+', label: 'Three or more' }],
      answer: S => { const n = fitting(S.p.people, S.p); return n === 0 ? '0' : n === 1 ? '1' : n === 2 ? '2' : '3+'; },
      done: S => S.ta > 8.5,
      why: S => { const n = fitting(S.p.people, S.p), p = S.p;
        return p.drink === 'water' ? 'With water nobody’s hydrogen rises, so no place can be told from any other. That is what a check is for. Try the milk sugar again.'
          : p.people <= 2 ? n + ' places fit two people. With so few, places fit by luck. Try twelve people and watch most of them fall out.'
          : p.people <= FAM.n ? n + ' places still fit. Each extra person can knock places out, never add one — but a family shares long stretches of DNA, so more than one place survives. Try 236 people from many families.'
          : 'One place is left: −13,910. It is not inside the lactase gene at all: it lies 13,910 letters in front of it, in a switch that decides whether the gene keeps working after childhood.'; } }
  };
  const PLAIN = {
    change: 'The builder reads the working copy three letters at a time, and each three-letter word names one bead. Swap a letter and at most one bead changes. Take one letter out, or put one in, and every word after it is read in the wrong place.',
    outcomes: 'Haemoglobin made from the T version sticks to itself once it has let go of its oxygen. The less oxygen, the more cells stiffen into hooks, and the more they jam. One copy of the letter bends cells only at very low oxygen — and makes the blood a poor home for the malaria parasite.',
    source: 'A copying mistake happens by chance while the cells divide, and the family of that one cell grows with the lawn. The drug does not make resistant cells: it only kills the rest, so the few that were already there show up.',
    neutral: 'Whether a change matters depends on where it lands. Most of the strand does not spell a protein at all; of the changes that do, a quarter name the same bead; and of the beads, those that face the water can be swapped with little effect.',
    trace: 'A letter that causes a trait must go with that trait in every person tested. Each extra person knocks out places that fit by luck, until one place is left.'
  };
  const EQ = S => ({ change: 'letters ÷ 3 = beads &nbsp;·&nbsp; a shift of 1 or 2 letters re-reads every word after it',
    outcomes: 'cells bent = 1 ⁄ (1 + (oxygen ⁄ P<sub>½</sub>)<sup>n</sup>) &nbsp;·&nbsp; flow ∝ gaps still open',
    source: 'resistant families ≈ mutant frequency × cells &nbsp;·&nbsp; a family of <i>s</i> cells prints with chance 1 − (1 − 0.3)<sup>s</sup>',
    neutral: 'oxygen carried ≈ 1 − (how buried + touches the iron + change in size and charge)',
    trace: 'a place fits when, for every person, (carries the letter) = (digests the milk sugar)' })[S.p.setup];
  const EQN = { change: 'The gene in the cell also holds two gaps of about 1,600 letters, which the cell cuts out before the builder reads it. We join the 444 letters that spell the chain. The copy uses U where DNA has T.',
    outcomes: 'The share of bent cells is read from published measurements of blood held at each oxygen for minutes (Henry and others, 2020), which reach to 50 mmHg — about 6 % oxygen; above that the lab lets the share fall away to nothing, as the cells keep their oxygen. Left standing for hours almost every T + T cell bends; in the body a cell is through the narrow vessel in about a second, long before it can. One narrow place stands for millions of small vessels.',
    source: 'The published experiment spread 3.23 billion cells and counted 31.5 resistant colonies — a mutant frequency of about 10 in a billion. That is not the rate of copying mistakes, 3 in ten billion each time a cell divides: a mistake made early has grown into a whole family by the time the plate is spread, so the plate shows about thirty times the rate. This lab puts the measured frequency on the plate. A confluent lawn on a 9 cm plate holds about 1–10 billion cells; the published plate, grown two doublings to 13 billion, sits at the top of that range. Each resistant cell has about a 3-in-10 chance of being lifted on the velvet and the patch shows if even one is, so a patch of two prints 1 − 0.7² = 51 % of the time, a patch of four 76 %, a patch of sixteen 99.5 %. That is why a plate can miss a small colony. The 3-in-10 is this lab’s estimate, not a measurement: the 1952 paper gives no lifting fraction.',
    neutral: 'The effect of swapping one bead is an <b>estimate</b> from the real structure (how buried the bead is, how far it is from the iron-holding ring and from the other chains) and from the two beads’ size and water-liking. Real human versions are used where they are known.',
    trace: 'The twelve people are built to match the published pattern, not a real family’s records. Eight places stand for all the letters that vary along this stretch.' };
  function readouts(S) { return hush(S, readouts0(S)); }
  function readouts0(S) {
    const p = S.p;
    if (p.setup === 'change') { const E = edit(p), i = Math.floor(S.c);
      return [{ label: 'Your edit', value: editSay(p) }, { label: 'The builder’s speed', value: p.speed === 'true' ? '5.6 beads a second' : p.speed === 'x3' ? '17 beads a second' : '1 bead a second' }, { label: 'Beads built so far', value: S.tc < COPY || E.lost ? '0' : Math.min(E.n, i + 1) + ' of ' + E.n },
        { label: 'The usual chain', value: '147 beads' }, { label: 'First bead that differs', value: E.cls === 'same' ? 'none' : 'number ' + (E.first + 1), later: true },
        { label: 'What the builder made', value: E.cls === 'same' ? 'the same chain' : E.cls === 'one' ? 'one bead changed' : E.cls === 'short' ? (147 - E.n === 1 ? 'one bead fewer' : (147 - E.n) + ' beads fewer') + ', the rest in step' : E.cls === 'early' ? 'stopped after ' + E.n : E.cls === 'after' ? 'wrong from bead ' + (E.first + 1) : E.cls === 'long' ? E.n + ' beads: ran past the end' : 'no chain', later: true }]; }
    if (p.setup === 'outcomes') { const B = S.bl;
      return [{ label: 'Oxygen now', value: S.o2.toFixed(1) + ' %' }, { label: 'Blood 1', value: TUBES[B[0].t] }, { label: 'Blood 2', value: TUBES[B[1].t] },
        { label: 'Cells bent, blood 1', value: pct(bentShare(B[0].t, S.o2)), later: true }, { label: 'Cells bent, blood 2', value: pct(bentShare(B[1].t, S.o2)), later: true },
        p.test === 'malaria' ? { label: 'Infected in 1,000, after ' + S.day.toFixed(1) + ' days', value: [0, 1].map(k => { const q = infected(B[k].t, p.o2, p.seed, S.day); return q >= 10 ? q.toFixed(0) : q.toFixed(1); }).join(' and '), later: true }
          : { label: 'Flow', value: Math.round(Math.min(1, B[0].flow) * 100) + ' % and ' + Math.round(Math.min(1, B[1].flow) * 100) + ' %', later: true }]; }
    if (p.setup === 'source') { const m = p.drug === 'none' ? 0 : seen(null, p, 0).length, R = plated(p), grown = phaseAt(S.ta) === 'read' || phaseAt(S.ta) === 'night';
      if (!grown) return [{ label: 'Cells in the lawn by morning', value: fmtBig(plated(p).cellsOnPlate) },
        { label: 'Copying mistakes', value: p.rate === 'none' ? 'none' : p.rate === 'x10' ? '4 × the usual rate' : '3 in 10 billion a division' },
        { label: 'Resistant families in the lawn', value: 'still growing', later: true },
        { label: 'Colonies on plate 1', value: 'still growing', later: true }, { label: 'That is one resistant family in', value: '—', later: true },
        { label: 'Colonies in the same place on every plate', value: '—', later: true }];
      return [{ label: 'Cells in the lawn by morning', value: fmtBig(plated(p).cellsOnPlate) },
        { label: 'Copying mistakes', value: p.rate === 'none' ? 'none' : p.rate === 'x10' ? '4 × the usual rate' : '3 in 10 billion a division' },
        { label: 'Resistant families in the lawn', value: String(R.resistantFamilies), later: true },
        { label: 'Colonies on plate 1', value: p.drug === 'none' ? 'a full lawn, too many to count' : String(m), later: true },
        { label: 'That is one resistant family in', value: p.drug === 'none' ? '—' : m ? fmtBig(Math.round(plated(p).cellsOnPlate / m)) + ' cells' : 'none found', later: true },
        { label: 'Colonies in the same place on every plate', value: p.drug === 'none' ? '—' : p.plates > 1 ? String(R.spotsOnEveryPlate) + ' of ' + m : '—', later: true }]
        .concat(p.tooth ? [{ label: 'The toothpick spot', value: p.tx + ', ' + p.ty + ' on the first plate' },
          { label: 'Did it grow on the drug?', value: (R.master || []).some(q => Math.hypot(q.x - p.tx, q.y - p.ty) < 3.2) ? 'yes' : 'no', later: true }] : []); }
    if (p.setup === 'neutral') { if (p.target === 'genome') { const P = pins(p), gn = P.filter(q => q.gene).length;
        return [{ label: 'New letters in this baby', value: String(newN(p)) }, { label: 'The parents’ ages', value: p.dad + ' and ' + (p.dad - 2) + ' years' }, { label: 'Letters that spell protein', value: 'about 1.2 % of the strand' },
          { label: 'Landed where letters spell a protein', value: gn + ' of ' + P.length, later: true }, { label: 'Changed a protein', value: P.filter(q => q.hits).length + ' of ' + P.length, later: true },
          { label: 'The reader stands at', value: (p.mark * 3.055).toFixed(3) + ' billion letters · chromosome ' + CHAT(p.mark) },
          { label: 'Pins', value: 'white: between genes · gold: in protein-spelling DNA · red: changed a protein' }]; }
      const q = SITEOF(p.bead), n = S.pins.length;
      return [{ label: 'Bead', value: p.bead + ' · ' + NAME[REF[p.bead - 1]] }, { label: 'Where it sits', value: SITE_SAY(p.bead) },
        { label: 'To the iron-holding ring', value: (q.hem / 10).toFixed(2) + ' nanometres' + (q.hem < 4.5 ? ': it touches it' : '') }, { label: 'Oxygen carried after the swap', value: p.to === REF[p.bead - 1] ? 'the same bead' : pct(worksOf(p.bead, p.to)) + (effectOf(p.bead, p.to).basis === 'documented' ? ' · measured' : ' · estimated'), later: true },
        { label: 'What the gauge cannot see', value: (q2 => q2.basis === 'documented' && q2.otherEffect ? q2.otherEffect.name : q2.caution ? 'stickiness, bad cutting of the message, how long the chain lasts' : '—')(effectOf(p.bead, p.to)), later: true },
        { label: 'Shots fired', value: n + (n ? ': ' + S.pins.filter(q => q.w > .8).length + ' changed little, ' + S.pins.filter(q => q.w <= .45).length + ' wrecked it' : ''), later: true }]; }
    const nf = fitting(p.people, p);
    return [{ label: 'People tested', value: String(p.people > FAM.n ? p.people : Math.min(p.people, FAM.n)) }, { label: 'The drink', value: p.drink === 'milk' ? '50 g of milk sugar' : 'water (a check)' },
      { label: 'Place being read', value: PLACE_SAY(p.site) },
      { label: 'Does this place keep step?', value: fits(p.site, p.people, p) ? 'yes, in everyone tested' : 'no', later: true },
      { label: 'Places that still fit', value: nf + ' of 8', later: true }];
  }
  /* ---------------- graphs ---------------- */
  function plot1(S, g) {
    if (asking(S)) return waitPlot(g);
    const p = S.p, K = kit();
    if (p.setup === 'change') { const E = edit(p), n = Math.max(E.n, 147), Kk = K.plotKey(g, [{ c: '#5FB2EA', label: 'as usual', box: 1 }, { c: '#F25CB8', label: 'different', box: 1 }].concat(p.ghost ? [{ c: '#7A8BA6', label: 'the usual chain', box: 1 }] : []));
      const P = g.Plot({ xmin: 0, xmax: n, ymin: 0, ymax: 1.6, pad: { t: Kk.t }, xlabel: 'bead', ylabel: '', yticks: [], xfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { const w = Math.max(1, (P.X(1) - P.X(0)) - .5); for (let i = 0; i < n; i++) { const x = P.X(i); if (i < E.n) { P.ctx.fillStyle = E.diff(i) ? '#F25CB8' : '#5FB2EA'; P.ctx.fillRect(x, P.Y(1.02), w, P.Y(.06) - P.Y(1.02)); } if (p.ghost && i < 147) { P.ctx.fillStyle = '#7A8BA6'; P.ctx.fillRect(x, P.Y(1.52), w, P.Y(1.16) - P.Y(1.52)); } } });
      P.tag(1, .62, 'your chain: ' + E.n + ' beads', '#0B111B', 'left', 0); if (p.ghost) P.tag(1, 1.12, 'the usual chain: 147', '#9FB0C8', 'left', 0); Kk.draw(P); return; }
    if (p.setup === 'outcomes') {
      if (p.test === 'malaria') { const Kk = K.plotKey(g, [{ c: '#7CC7FF', label: '1 · ' + TUBES[S.bl[0].t] }, { c: '#FFC56B', label: '2 · ' + TUBES[S.bl[1].t] }], '48 hours for each round of growth');
        const ym = Math.max(30, infected(S.bl[0].t, p.o2, p.seed, 4), infected(S.bl[1].t, p.o2, p.seed, 4)) * 1.2, P = g.Plot({ xmin: 0, xmax: 4, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'days', ylabel: 'infected cells in 1,000', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
        P.clip(() => [0, 1].forEach(k => { const pts = []; for (let d = 0; d <= S.day + 1e-9; d += .1) pts.push([d, infected(S.bl[k].t, p.o2, p.seed, d)]); if (pts.length > 1) P.line(pts, k ? '#FFC56B' : '#7CC7FF', 2.4); })); Kk.draw(P); return; }
      const Kk = K.plotKey(g, [{ c: '#7CC7FF', label: '1 · ' + TUBES[S.bl[0].t] }, { c: '#FFC56B', label: '2 · ' + TUBES[S.bl[1].t] }], 'the same channel run again at each oxygen, so the line steps');
      const P = g.Plot({ xmin: 0, xmax: 21, ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'oxygen, %', ylabel: 'flow, % of start', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { [0, 1].forEach(k => { const pts = []; for (let j = 14; j >= 0; j--) { const o = j * 1.5; pts.push([o, 100 * flowAt(S.bl[k].t, o)]); } P.line(pts, k ? '#FFC56B' : '#7CC7FF', 2.4); }); P.vline(S.o2, 'rgba(230,240,250,.45)', [3, 3]); [0, 1].forEach(k => P.dot(S.o2, Math.min(100, S.bl[k].flow * 100), 4, k ? '#FFC56B' : '#7CC7FF', '#0B0F18')); });
      P.tag(S.o2, 96, 'now', '#E6F0FA', S.o2 > 13 ? 'right' : 'left', 0); Kk.draw(P); return; }
    if (p.setup === 'source') { const F = families(p), bars = []; for (let k = 0; k < p.plates; k++) bars.push(seen(F, p, k).length);
      const shAll = Math.min(plated(p).spotsOnEveryPlate, ...bars.concat([99]));
      const Kk = K.plotKey(g, [{ c: '#7CC7FF', label: 'in a place every plate shares', box: 1 }, { c: '#F6C64A', label: 'only on this plate', box: 1 }], 'from one lawn of ' + fmtBig(plated(p).cellsOnPlate) + ' cells');
      const P = g.Plot({ xmin: .4, xmax: p.plates + .6, ymin: 0, ymax: Math.max(4, ...bars) * 1.35, pad: { t: Kk.t }, xlabel: 'printed plate', ylabel: 'colonies', xticks: bars.map((_, i) => i + 1), xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => bars.forEach((v, i) => { const sh = Math.min(shAll, v); P.bar(i + 1, sh, .30, 0, '#7CC7FF'); if (v > sh) P.bar(i + 1, v, .30, sh, '#F6C64A'); P.tag(i + 1, v, String(v) + (i ? '' : ' colonies'), '#EAF1FB', 'center', -8); })); Kk.draw(P); return; }
    if (p.setup === 'neutral') {
      if (p.target === 'genome') { const P2 = pins(p), Kk = K.plotKey(g, [{ c: '#C8D4EA', label: 'fell between genes' }, { c: '#F6C64A', label: 'fell where letters spell a protein' }]);
        const BNx = M8.GENOME.bases / 1e9;
        const P = g.Plot({ xmin: 0, xmax: BNx, ymin: 0, ymax: 1, pad: { t: Kk.t }, xlabel: 'billions of letters along the strand', ylabel: '', yticks: [], xticks: [0, .5, 1, 1.5, 2, 2.5, 3], xfmt: v => v.toFixed(1) }).frame();
        P.clip(() => { P.line([[0, .22], [BNx, .22]], '#3A4A64', 3); P2.forEach(q => P.line([[q.u * BNx, .22], [q.u * BNx, .78]], q.gene ? '#F6C64A' : '#C8D4EA', 1.6)); }); Kk.draw(P); return; }
      const Kk = K.plotKey(g, [{ c: '#9AA6B8', label: 'made little difference', box: 1 }, { c: '#F2B33D', label: 'weakened it', box: 1 }, { c: '#E2453C', label: 'wrecked it', box: 1 }], 'estimated');
      const P = g.Plot({ xmin: 0, xmax: Math.max(6, S.pins.length + 1), ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'shot', ylabel: 'oxygen carried, %', xticks: S.pins.map((_, i) => i + 1), xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => S.pins.forEach((q, i) => { P.bar(i + 1, q.w * 100, .32, 0, HIT(q.w)); P.tag(i + 1, q.w * 100, 'bead ' + q.bead, '#A9B6CC', 'center', -8); })); Kk.draw(P); return; }
    const ppl = Math.min(p.people, FAM.n), Kk = K.plotKey(g, [{ c: '#7CF0B0', label: 'digests the milk sugar', box: 1 }, { c: '#FF9A6A', label: 'does not', box: 1 }, { c: '#F6C64A', label: 'carries the letter at this place', dot: 1 }]);
    const P = g.Plot({ xmin: .4, xmax: FAM.n + .6, ymin: 0, ymax: 72, pad: { t: Kk.t }, xlabel: 'person', ylabel: 'hydrogen in the breath, ppm', xticks: Array.from({ length: FAM.n }, (_, i) => i + 1), xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { for (let i = 0; i < FAM.n; i++) { const v = breath(i, p), on = i < ppl; P.bar(i + 1, on ? Math.min(70, v) : 0, .34, 0, !on ? '#2A3442' : v > 20 ? '#FF9A6A' : '#7CF0B0'); if (on && carries(i, p.site)) P.dot(i + 1, 4, 3.6, '#F6C64A', '#0B0F18'); } P.hline(20, 'rgba(230,240,250,.45)', [4, 4]); });
    P.tag(FAM.n + .5, 23, '20 ppm', '#E6F0FA', 'right', 0); Kk.draw(P);
  }
  let SURV = null;
  function plot2(S, g) {
    if (asking(S)) return waitPlot(g, 'This one too: predict first, then look.');
    const p = S.p, K = kit();
    if (p.setup === 'change') { SURV = SURV || M8.survey(); const C = SURV.counts, tot = SURV.total, rows = [['the same chain', C.silent, '#5FB2EA'], ['one bead changed', C.missense, '#F2B33D'], ['the chain stops early', C.nonsense, '#E2453C'], ['start or stop spoiled', C.startLost + C.stopLost, '#B07CD8']];
      const Kk = K.plotKey(g, [], 'all 1,332 swaps you could make in this gene');
      const P = g.Plot({ xmin: 0, xmax: 100, ymin: -.6, ymax: rows.length - .4, pad: { t: Kk.t, l: 20 }, xlabel: '% of every one-letter swap', ylabel: '', yticks: [], xfmt: v => v.toFixed(0) }).frame();
      P.clip(() => rows.forEach((r, i) => { const v = r[1] / tot * 100, y = rows.length - 1 - i, h = Math.min(24, Math.abs(P.Y(1) - P.Y(0)) * .55), txt = r[0] + ' — ' + r[1] + ' (' + v.toFixed(0) + ' %)';
        P.ctx.fillStyle = r[2]; P.ctx.fillRect(P.X(0), P.Y(y) - h / 2, P.X(v) - P.X(0), h);
        P.ctx.save(); P.ctx.font = '600 11px "IBM Plex Sans",sans-serif'; const wide = P.ctx.measureText(txt).width < P.X(v) - P.X(0) - 12; P.ctx.restore();
        P.tag(wide ? 1.5 : v + 1.5, y, txt, wide ? '#0B111B' : '#C7D4E8', 'left', 4); })); Kk.draw(P); return; }
    if (p.setup === 'outcomes') { const Kk = K.plotKey(g, ['SS', 'AS', 'AA'].map((t, i) => ({ c: ['#FF8A7A', '#FFC56B', '#7CC7FF'][i], label: TUBES[t] })), 'measured after minutes at each oxygen');
      const P = g.Plot({ xmin: 0, xmax: 21, ymin: 0, ymax: 100, pad: { t: Kk.t }, xlabel: 'oxygen, %', ylabel: 'cells bent out of shape, %', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { ['SS', 'AS', 'AA'].forEach((t, i) => { const pts = []; for (let j = 63; j >= 0; j--) { const o = j / 3; pts.push([o, bentShare(t, o) * 100]); } P.line(pts, ['#FF8A7A', '#FFC56B', '#7CC7FF'][i], 2.4); }); P.vline(S.o2, 'rgba(230,240,250,.45)', [3, 3]); });
      P.tag(S.o2, 94, 'now', '#E6F0FA', S.o2 > 13 ? 'right' : 'left', 0); Kk.draw(P); return; }
    if (p.setup === 'source') { const SW = [2.5e8, 8.1e8, 1.6e9, 3.23e9], SWL = ['1 billion', '3 billion', '6 billion', '13 billion'], RUNS = 40;
      const pts = SW.map((c, i) => { let t = 0; for (let k = 0; k < RUNS; k++) t += seen(null, Object.assign({}, p, { cells: c, seed: k + 1 }), 0).length; return [i, t / RUNS]; });
      const mine = SW.reduce((b, c, i) => Math.abs(c - p.cells) < Math.abs(SW[b] - p.cells) ? i : b, 0), my = seen(null, p, 0).length;
      const top = Math.max(6, my, ...pts.map(q => q[1])) * 1.25;
      const Kk = K.plotKey(g, [{ c: '#7CC7FF', label: 'average of ' + RUNS + ' runs', dot: 1 }, { c: '#F6C64A', label: 'your run', dot: 1 }], 'every lawn here fits on a real 9 cm plate');
      const P = g.Plot({ xmin: -.25, xmax: 3.25, ymin: 0, ymax: top, pad: { t: Kk.t }, xlabel: 'cells in the lawn', ylabel: 'colonies on plate 1', xticks: [0, 1, 2, 3], xfmt: v => SWL[Math.round(v)] || '', yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(pts, '#7CC7FF', 2.2); pts.forEach(q => P.dot(q[0], q[1], 4, '#7CC7FF', '#0B0F18')); P.dot(mine, my, 5.5, '#F6C64A', '#0B0F18'); }); P.tag(mine, my, String(my), '#F6C64A', mine > 1.5 ? 'right' : 'left', 7); Kk.draw(P); return; }
    if (p.setup === 'neutral') { const w = []; for (let b = 2; b <= 147; b++) w.push([b, worksOf(b, p.to) * 100]);
      const Kk = K.plotKey(g, [{ c: '#7CC7FF', label: 'swapped for ' + NAME[p.to] }], 'an estimate from the real structure');
      const P = g.Plot({ xmin: 2, xmax: 147, ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'bead', ylabel: 'oxygen carried, %', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(w, '#7CC7FF', 1.8); if (p.target === 'protein') { P.vline(p.bead, 'rgba(246,198,74,.5)', [3, 3]); P.dot(p.bead, worksOf(p.bead, p.to) * 100, 4.5, '#F6C64A', '#0B0F18'); } }); if (p.target === 'protein') P.tag(p.bead, 98, 'your bead', '#F6C64A', p.bead > 80 ? 'right' : 'left', 0); Kk.draw(P); return; }
    const steps = [2, 6, 12, 236].map(n => [n, fitting(n, p)]), Kk = K.plotKey(g, [{ c: '#7CC7FF', label: 'places that still fit', dot: 1 }], 'each extra person can only knock places out');
    const P = g.Plot({ xmin: 0, xmax: 248, ymin: 0, ymax: 8.6, pad: { t: Kk.t }, xlabel: 'people tested', ylabel: 'places that fit', xticks: [2, 50, 100, 150, 200, 236], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { P.line(steps, '#7CC7FF', 2.2); steps.forEach(q => P.dot(q[0], q[1], 4, '#7CC7FF', '#0B0F18')); P.vline(p.people, 'rgba(246,198,74,.5)', [3, 3]); }); P.tag(p.people, 8.2, 'your test', '#F6C64A', p.people > 150 ? 'right' : 'left', 0); Kk.draw(P);
  }
  /* ---------------- problems, steps, quiz ---------------- */
  const PROBLEMS = [
    { source: 'NGSS MS-LS3-1 · reading the apparatus', params: preset({ pos: 118, base: 'T' }),
      q: 'Swap letter 118 for T and run the builder. The counter shows the chain stopped early. About what fraction of the usual 147 beads was built? Give it as a percentage.',
      predict: { label: 'Of the usual chain', unit: '%', tol: .04 }, measure: S => edit(S.p).n / 147 * 100,
      working: '39 beads were built of the usual 147. 39 ÷ 147 = 0.265, so about <b>27 %</b> — rather more than a quarter.' },
    { source: 'CAST pattern · reading in threes', params: preset({ kind: 'out', pos: 20, nOut: 1 }),
      q: 'Take out letter 20 and run the builder, then take out letters 19 to 21 instead. How many more beads does the second chain have than the first?',
      predict: { label: 'More beads', unit: 'beads', tol: .02 }, measure: S => edit(Object.assign({}, S.p, { kind: 'out', pos: 19, nOut: 3 })).n - edit(Object.assign({}, S.p, { kind: 'out', pos: 20, nOut: 1 })).n,
      working: 'One letter out shifts every word after it and the chain ends at 18 beads. Three letters out take one whole word, and the rest stay in step: 146 beads. 146 − 18 = <b>128 beads</b>.' },
    { source: 'CAST pattern · a share of the whole', params: preset({ setup: 'neutral', target: 'genome', dad: 30 }),
      q: 'About 1.2 % of the 3,055 million letters of a genome spell proteins. How many of its letters spell a protein?',
      predict: { label: 'Letters that spell protein', unit: 'letters', tol: .05 }, measure: () => M8.GENOME.bases * CODING,
      working: '1.2 % of 3,055 million = 0.012 × 3,055 = <b>37 million</b> letters. The other 3,018 million spell no protein at all.' },
    { source: 'CAST pattern · rates and big numbers', params: preset({ setup: 'source', cells: 3.23e9 }),
      q: 'The lawn on the first plate holds about 13 billion cells by morning. Count the colonies on the first drug plate: one resistant family grew from how many cells? Answer in billions.',
      predict: { label: 'One family in', unit: 'billion cells', tol: .25 }, measure: S => { const m = Math.max(1, seen(null, S.p, 0).length); return plated(S.p).cellsOnPlate / m / 1e9; },
      working: 'The plate shows 8 colonies, and the lawn holds about 13 billion cells. 12.9 ÷ 8 = about <b>1.6</b> billion cells for each resistant family on the plate. Rare — yet a smear of bacteria holds so many cells that rare still means several.' },
    { source: 'NGSS MS-LS3-1 · reading two meters', params: preset({ setup: 'outcomes', test: 'malaria', tube1: 'AA', tube2: 'AS', o2: 3, seed: 5 }),
      q: 'Run the malaria test to four days at 3 % oxygen, with 5 infected cells in every 1,000 at the start. Read the counter for the A + A blood: how many cells in every 1,000 are infected after four days?',
      predict: { label: 'Infected in 1,000', unit: 'cells', tol: .08 }, measure: S => infected('AA', S.p.o2, S.p.seed, 4),
      working: 'Each parasite makes about 8 new ones every two days, so 5 becomes 5 × 8 × 8 = 320: the counter reads about <b>320</b> in every 1,000. Beside it, the A + T blood holds about one — the parasite cannot grow in cells that bend.' },
    { source: 'Grade 6 inheritance · one copy is enough', params: preset({ setup: 'trace', people: 12 }),
      q: 'One T at −13,910 is enough to digest milk as an adult. Two parents are each C + T, and both digest milk. Out of four children, how many would be expected not to digest it?',
      predict: { label: 'Children in four', unit: 'children', tol: .01 }, measure: () => 1,
      working: 'The pairs a child can get are C+C, C+T, T+C and T+T. Only C + C cannot digest milk: <b>1</b> child in 4.' }
  ];
  const STEPS = [
    { title: 'One letter, one bead', ask: 'Swap letter 20 from A to T and start the builder. The chain is 147 beads long. How many of those beads do you think will be different?', reveal: 'Exactly one: bead 7. Three letters name one bead, so a swap inside one word can change that word and no other. This one letter is the sickle-cell change, carried by millions of people.', params: preset({ pos: 20, base: 'T' }) },
    { title: 'Why three is kinder than one', ask: 'Now take out letter 20. Then instead take out letters 19, 20 and 21. Which loses more of the chain?', reveal: 'One letter out. The builder reads in threes, so one missing letter shifts every word after it: the chain goes wrong from bead 7 and stops at 18. Three letters out is one whole word out — 146 beads, and every other bead in its usual place.', params: preset({ kind: 'out', pos: 20, nOut: 1 }) },
    { title: 'The same letter, a different result', ask: 'Blood 1 is T + T and blood 2 is C + C — the same letter of the same gene, changed two different ways. At 2 % oxygen, the oxygen of a working muscle, which will jam?', reveal: 'Only T + T. The C version (first found in Makassar) changes bead 7 to a different bead, and does no known harm. Harmful, helpful or neither is not a property of “a mutation”: it depends on which change, how many copies, and where you live.', params: preset({ setup: 'outcomes', tube1: 'SS', tube2: 'CC', o2: 2 }) },
    { title: 'Where a change lands', ask: 'Fire five shots at beads on the outside of the protein, then five at beads beside the iron. What do you expect the oxygen meter to do?', reveal: 'Beads that face the water can be swapped for almost anything with little effect. Beads that touch the iron-holding ring, or are packed inside the fold, wreck it. It is hard to break haemoglobin unless you know where to aim.', params: preset({ setup: 'neutral', bead: 64, to: 'P' }) },
    { title: 'Sixty-five letters of your own', ask: 'This baby carries about 65 letters that neither parent has. Where do you think most of them land?', reveal: 'Between genes and in the introns inside them. Only about one letter in a hundred spells a protein, so nearly every new letter lands where it changes nothing we can measure. You carry about as many of your own.', params: preset({ setup: 'neutral', target: 'genome', dad: 30 }) },
    { title: 'Pick from a plate that never met the drug', ask: 'Turn on the toothpick, drag it to a spot of the lawn where a ring was drawn, and watch the fresh drug plate. Then drag it anywhere else.', reveal: 'The spot with a ring grows; the spot without one does not. Those cells were already resistant before any drug touched them — the drug only showed which ones they were.', params: preset({ setup: 'source', tooth: true, tx: 14, ty: -11 }) },
    { title: 'Before the need, or because of it?', ask: 'Set copying mistakes to none and print the plates again. What does the drug have to work with?', reveal: 'Nothing. Choosing can only use versions that already exist, and every version began as a copying mistake. With the usual rate the colonies land on the same places on every plate — because those cells were already resistant, in a lawn that never met the drug.', params: preset({ setup: 'source', rate: 'none' }) },
    { title: 'Where does a milk letter sit?', ask: 'Before you slide the frame: where do you expect the milk letter to be — inside the part that spells lactase, or outside it?', reveal: 'Outside, 13,910 letters in front of the gene, in a switch. Everyone’s lactase recipe is the same; in most of the world’s adults the switch turns it down after childhood, and in some people it stays on. Being able to drink milk as an adult is the newer version.', params: preset({ setup: 'trace', site: 5, people: 236 }) }
  ];
  const QUIZ = [
    { q: 'A swap of one letter usually changes how much of the protein chain?', options: ['one bead, or none at all', 'every bead', 'half the beads', 'the chain always stops'], answer: 0, why: 'Three letters name one bead, so a swap inside one word changes that word and no other — and a quarter of the time the new word names the same bead. The exception is a swap that makes a stop word: 34 of the 1,332 do, and those end the chain early.' },
    { q: 'Taking one letter out of the middle of a gene usually does more harm than taking three out, because', options: ['every word after it is read in the wrong place', 'one letter weighs more', 'three letters are easier to repair', 'the builder works backwards'], answer: 0, why: 'The builder reads in threes from the start. Three out keeps the frame; one out shifts it.' },
    { q: 'Most new letters in a baby make no difference that we can measure, mainly because', options: ['most of the strand does not spell a protein', 'the body repairs them all', 'they happen only in old people', 'they are always in the same gene'], answer: 0, why: 'About 1.2 % of the genome spells protein; and of the changes that do land in a gene, about a quarter name the same bead.' },
    { q: 'In the velvet-stamp experiment, colonies grow in the same places on every drug plate. This shows that', options: ['the resistant cells were there before the drug', 'the drug made the cells resistant', 'the velvet carries the drug', 'resistance spreads from plate to plate'], answer: 0, why: 'If the drug caused the change, each plate would make its own colonies in its own places.' },
    { q: 'The letter that lets an adult digest milk sits', options: ['outside the lactase gene, in a switch', 'inside the lactase gene', 'in a different chromosome entirely', 'nowhere: it is not genetic'], answer: 0, why: 'It is 13,910 letters in front of the gene. The recipe is the same in everyone; the switch is what differs.' },
    { q: 'One copy of the sickle letter is common in places where malaria is common because', options: ['it protects strongly against severe malaria', 'it makes people immune to everything', 'mosquitoes avoid those people', 'it was bred deliberately'], answer: 0, why: 'A carrier’s blood is a poor home for the parasite. Two copies, though, cause sickle cell disease: the same letter, a different outcome.' }
  ];
  const NOTES = '<p><b>One letter.</b> The haemoglobin beta gene is 444 letters long and spells 147 beads. Of the 1,332 different one-letter swaps you could make, 325 (24 %) leave the chain exactly as it was, 957 change one bead, 34 stop the chain early, and 16 spoil the start or the stop.</p>' +
    '<p><b>Not good, not bad — it depends.</b> Letter 20 changed to T gives haemoglobin S: two copies cause sickle cell disease, while one copy protects strongly against severe malaria. The same letter changed to C gives a version first found in Makassar with no known harm. A change is harmful, helpful or neither only in a place and a body — never on its own.</p>' +
    '<p><b>Chance, not need.</b> Esther and Joshua Lederberg showed in 1952 that resistant bacteria are already in a lawn that has never met the drug: printed plates grow colonies in the same places every time. The drug does not make resistance; it uncovers it.</p>' +
    '<p><b>Living with it.</b> Sickle cell disease is serious and is treated with medicines, transfusions and, since 2023, gene treatments. The lab shows blood and cells, never a verdict on a person.</p>' +
    '<p><b>Simplified here.</b> The gene in the cell also holds two gaps that the cell cuts out before the builder reads it. The effect of a bead swap that nobody has reported is an estimate from the real structure, marked as such. The family in the last experiment is built to match the published pattern; it is nobody’s private data.</p>';
  /* ============================================================
     REGISTRATION
     ============================================================ */
  L.register({
    id: 'g8f-mutations', grade: 8, unit: '8F', topics: ['F1'], subject: 'biology', name: 'The Mutation Lab', chapter: 'Evolution and Sustaining Biodiversity', exams: ['NGSS MS-LS3-1', 'CAST'], weight: 'Unit anchor', is3D: true, bloom: false, autoplay: true,
    lede: 'Change one letter of a real gene and stand inside the machine that reads it.',
    params: preset({}), presets: [
      { name: 'Letter 20: A to T', params: preset({}) },
      { name: 'Letter 9: T to C', params: preset({ pos: 9, base: 'C' }) },
      { name: 'Letter 118: C to T', params: preset({ pos: 118, base: 'T' }) },
      { name: 'Take out letter 20', params: preset({ kind: 'out', pos: 20, nOut: 1 }) },
      { name: 'Take out letters 19 to 21', params: preset({ kind: 'out', pos: 19, nOut: 3 }) },
      { name: 'Put a letter in at 100', params: preset({ kind: 'in', pos: 100, base: 'G' }) },
      { name: 'Spoil the start word', params: preset({ pos: 1, base: 'G' }) },
      { name: 'Two sickle letters, in a working muscle', params: preset({ setup: 'outcomes', tube1: 'SS', tube2: 'AS', o2: 2 }) },
      { name: 'The same two bloods in the lungs', params: preset({ setup: 'outcomes', tube1: 'SS', tube2: 'AS', o2: 13 }) },
      { name: 'The same letter, changed two ways', params: preset({ setup: 'outcomes', tube1: 'SS', tube2: 'CC', o2: 2 }) },
      { name: 'Four days with malaria parasites', params: preset({ setup: 'outcomes', test: 'malaria', tube1: 'AA', tube2: 'AS', o2: 3, seed: 5 }) },
      { name: 'Malaria in the lungs’ oxygen', params: preset({ setup: 'outcomes', test: 'malaria', tube1: 'AA', tube2: 'AS', o2: 13, seed: 5 }) },
      { name: 'Print three plates with the drug', params: preset({ setup: 'source' }) },
      { name: 'Turn the velvet a quarter turn', params: preset({ setup: 'source', turn: 90 }) },
      { name: 'A toothpick on a resistant spot', params: preset({ setup: 'source', tooth: true, tx: 14, ty: -11 }) },
      { name: 'A toothpick anywhere else', params: preset({ setup: 'source', tooth: true, tx: -4, ty: 4 }) },
      { name: 'Lay the plates one on another', params: preset({ setup: 'source', stack: true }) },
      { name: 'A strain that never makes a mistake', params: preset({ setup: 'source', rate: 'none' }) },
      { name: 'Print on plates with no drug', params: preset({ setup: 'source', drug: 'none' }) },
      { name: 'A smaller lawn', params: preset({ setup: 'source', cells: 8.1e8 }) },
      { name: 'A bead on the outside', params: preset({ setup: 'neutral', bead: 122, to: 'W' }) },
      { name: 'A bead beside the iron', params: preset({ setup: 'neutral', bead: 64, to: 'P' }) },
      { name: 'A hundred shots at random', params: preset({ setup: 'neutral', shots: 100, seed: 5 }) },
      { name: 'Ten shots at random', params: preset({ setup: 'neutral', shots: 10, seed: 3 }) },
      { name: 'The sickle bead itself', params: preset({ setup: 'neutral', bead: 7, to: 'V' }) },
      { name: 'A baby with a father of 20', params: preset({ setup: 'neutral', target: 'genome', dad: 20 }) },
      { name: 'A baby with a father of 55', params: preset({ setup: 'neutral', target: 'genome', dad: 55 }) },
      { name: 'Two sisters only', params: preset({ setup: 'trace', people: 2 }) },
      { name: 'The whole family', params: preset({ setup: 'trace', people: 12 }) },
      { name: 'Two hundred and thirty-six people', params: preset({ setup: 'trace', people: 236, site: 1 }) },
      { name: 'Water instead of milk sugar', params: preset({ setup: 'trace', drink: 'water' }) }],
    controls: [{ group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: [{ value: 'change', label: 'Change one letter', teaches: ['F1.1'] }, { value: 'outcomes', label: 'Good, bad or neither?', teaches: ['F1.2'] }, { value: 'source', label: 'Before the need, or because of it?', teaches: ['F1.4'] }, { value: 'neutral', label: 'Which bead can you spare?', teaches: ['F1.3'] }, { value: 'trace', label: 'Trace a trait to its letter', teaches: ['F1.5'] }] }] },
      { group: 'The family', when: is('trace'), items: [{ key: 'site', label: 'Place you read', min: 0, max: 7, step: 1, unit: '', fmt: v => 'place ' + (v + 1) + ' of 8', restructure: true }, { key: 'people', type: 'select', label: 'People tested', restructure: true, options: [{ value: 2, label: 'two sisters' }, { value: 6, label: 'six of them' }, { value: 12, label: 'the whole family' }, { value: 236, label: '236 people' }] }, { key: 'drink', type: 'select', label: 'The drink', restructure: true, options: [{ value: 'milk', label: 'milk sugar' }, { value: 'water', label: 'water (a check)' }] }] },
      { group: 'Your shot', when: is('neutral'), items: [{ key: 'target', type: 'select', label: 'Target', restructure: true, rebuild: true, options: [{ value: 'protein', label: 'the protein' }, { value: 'genome', label: 'a newborn’s whole genome' }] }, { key: 'shots', type: 'select', label: 'Shots', restructure: true, when: S => S.p.target === 'protein', options: [{ value: 1, label: 'one, where you aim' }, { value: 10, label: 'ten at random' }, { value: 100, label: 'a hundred at random' }] }, { key: 'bead', label: 'Bead', min: 2, max: 147, step: 1, unit: 'of 147', fmt: v => v.toFixed(0), restructure: true, when: S => S.p.target === 'protein' && S.p.shots <= 1 }, { key: 'to', type: 'select', label: 'New bead', when: S => S.p.target === 'protein' && S.p.shots <= 1, options: 'ACDEFGHIKLMNPQRSTVWY'.split('').map(c => ({ value: c, label: NAME[c] })) }, { key: 'show', type: 'select', label: 'Show', display: true, when: S => S.p.target === 'protein', options: [{ value: 'all', label: 'every bead' }, { value: 'out', label: 'only the outside' }] }, { key: 'spin', type: 'toggle', label: 'Turn the model', display: true, when: S => S.p.target === 'protein' }, { key: 'dad', label: 'Father’s age', min: 18, max: 60, step: 1, unit: 'years', when: S => S.p.target === 'genome', restructure: true }, { key: 'mark', label: 'The reader', min: 0, max: 1, step: .0025, unit: '', when: S => S.p.target === 'genome', restructure: true, fmt: v => (v * 3.055).toFixed(2) + ' bn · chr ' + CHAT(v) }] },
      { group: 'The blood', when: is('outcomes'), items: [
        { key: 'tube1', type: 'select', label: 'Channel 1', restructure: true, options: ['SS', 'AS', 'AA', 'CC'].map(v => ({ value: v, label: TUBE_SAY(v) })) },
        { key: 'tube2', type: 'select', label: 'Channel 2', restructure: true, options: ['AS', 'SS', 'AA', 'CC'].map(v => ({ value: v, label: TUBE_SAY(v) })) },
        { key: 'back', type: 'toggle', label: 'Put the oxygen back after' },
        { key: 'o2', label: 'Oxygen it will fall to', min: 0, max: 21, step: .5, unit: '%', restructure: true, fmt: v => v.toFixed(1) + (v <= 0 ? ' · none at all' : v <= 2.5 ? ' · a working muscle' : v <= 5.5 ? ' · resting tissue' : v <= 14 ? ' · the lungs' : ' · the air') },
        { key: 'test', type: 'select', label: 'The test', restructure: true, options: [{ value: 'flow', label: 'flow through the narrow place' }, { value: 'malaria', label: 'four days with malaria parasites' }] },
        { key: 'seed', label: 'Parasites at the start', min: 0, max: 10, step: 1, unit: 'in 1,000 cells', restructure: true, when: S => S.p.test === 'malaria' }] },
      { group: 'The plates', when: is('source'), items: [{ key: 'cells', type: 'select', label: 'Size of the lawn', restructure: true, options: [{ value: 8.1e8, label: '3 billion cells' }, { value: 1.6e9, label: '6 billion cells' }, { value: 3.23e9, label: '13 billion cells · the published plate' }] }, { key: 'rate', type: 'select', label: 'Copying mistakes', restructure: true, options: [{ value: 'none', label: 'none' }, { value: 'usual', label: 'the usual rate' }, { value: 'x10', label: 'four times the usual' }] }, { key: 'drug', type: 'select', label: 'In the printed plates', restructure: true, options: [{ value: 'full', label: 'the drug' }, { value: 'none', label: 'no drug' }] }, { key: 'plates', label: 'Plates printed', min: 1, max: 4, step: 1, unit: '', restructure: true, fmt: v => v.toFixed(0) }, { key: 'turn', label: 'Velvet turned', min: 0, max: 90, step: 15, unit: '°' }, { key: 'stack', type: 'toggle', label: 'Lay the plates one on another' }, { key: 'tooth', type: 'toggle', label: 'Take a toothpick to one spot', restructure: true }] },
      { group: 'Your change', when: is('change'), items: [{ key: 'pos', label: 'Letter', min: 1, max: 444, step: 1, unit: 'of 444', restructure: true }, { key: 'kind', type: 'select', label: 'Edit', restructure: true, options: [{ value: 'swap', label: 'swap it' }, { value: 'out', label: 'take out' }, { value: 'in', label: 'put one in' }] }, { key: 'base', type: 'select', label: 'New letter', restructure: true, when: S => S.p.kind !== 'out', options: BASES.map(b => ({ value: b, label: b })) }, { key: 'nOut', label: 'How many out', min: 1, max: 3, step: 1, unit: 'letters', restructure: true, when: S => S.p.kind === 'out' }] },
      { group: 'The builder', when: is('change'), items: [{ key: 'speed', type: 'select', label: 'Speed', options: [{ value: 'true', label: 'as in life' }, { value: 'x3', label: '3 times faster' }, { value: 'slow', label: 'one bead a second' }] }, { key: 'ghost', type: 'toggle', label: 'Usual chain beside it' }] }],
    setup, step, drawStage, onDrag, onPointer, predict: PREDICT, plain: S => PLAIN[S.p.setup], equation: EQ, eqNote: S => EQN[S.p.setup],
    stageHint: S => ({ change: 'Gold ring: slide along the gene', outcomes: 'Gold ring: the oxygen valve', source: S.p.stack ? 'The three plates, one on another · drag to turn' : S.p.tooth ? 'Gold ring: the toothpick · drag it to any spot of the lawn' : 'Gold ring: the velvet block', neutral: S.p.target === 'protein' ? (S.p.shots > 1 ? 'Gold ring: read any bead' : 'Gold ring: pick a bead') : 'Gold ring: the reader', trace: 'Gold ring: slide the frame along the places' })[S.p.setup] + (S.p.setup === 'source' && (S.p.tooth || S.p.stack) ? '' : ' · drag to turn'),
    plots: [{ title: S => ({ change: 'The chain, bead by bead', outcomes: S.p.test === 'malaria' ? 'Parasites day by day' : 'Flow through the narrow place', source: 'Colonies on each plate', neutral: S.p.target === 'protein' ? 'Your shots' : 'Where the new letters fell', trace: 'Breath test, person by person' })[S.p.setup], draw: plot1 },
      { title: S => ({ change: 'Every one of the 1,332 one-letter swaps', outcomes: 'Cells bent out of shape, against oxygen', source: 'How many colonies, against cells grown', neutral: 'Every bead of the chain, in order', trace: 'Which places still fit, as more people are tested' })[S.p.setup], draw: plot2 }],
    readouts, problems: PROBLEMS, walkthrough: STEPS, quiz: QUIZ, notes: NOTES
  });
})();
