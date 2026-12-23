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

  /*MODEL — written and audited by the unit's scientist; sources in docs/labs/8f.md */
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
        effect: 'carrier (one copy) healthy and strongly protected from severe falciparum malaria; two copies = sickle cell disease',
        evidence: 'documented', src: 'Ingram 1957; Williams 2005; Taylor 2012; ClinVar' },
      { name: 'Hb C', hgvs: 'NM_000518.5(HBB):c.19G>A', legacy: 6, change: 'GAG>AAG',
        aa: 'Glu>Lys', cls: 'missense', rs: 'rs33930165', clinvar: 'VCV000015126',
        effect: 'two copies: mild haemolytic anaemia with target cells; also protects against severe malaria (OR 0.27 homozygous)',
        evidence: 'documented', src: 'Taylor 2012; ClinVar' },
      { name: 'Hb E', hgvs: 'NM_000518.5(HBB):c.79G>A', legacy: 26, change: 'GAG>AAG',
        aa: 'Glu>Lys', cls: 'missense', rs: 'rs33950507', clinvar: 'VCV000015161',
        effect: 'mild: the new letter also makes the cell cut the message badly, so less beta chain is made (thalassaemia-like); common in South-East Asia',
        evidence: 'documented', src: 'ClinVar; Taylor 2012' },
      { name: 'Hb G-Makassar', hgvs: 'NM_000518.5(HBB):c.20A>C', legacy: 6, change: 'GAG>GCG',
        aa: 'Glu>Ala', cls: 'missense', clinvar: 'VCV000015175',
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
        effect: 'holds oxygen loosely: carriers look blue-tinged (cyanosis) but are not ill — a change that is neither harmful nor helpful at rest',
        evidence: 'documented', src: 'ClinVar (Benign); HbVar' },
      { name: 'Hb Koln', hgvs: 'NM_000518.5(HBB):c.295G>A', legacy: 98, change: 'GTG>ATG',
        aa: 'Val>Met', cls: 'missense', clinvar: 'VCV000015241',
        effect: 'unstable chain: one copy is enough to cause a mild haemolytic anaemia (Heinz bodies)',
        evidence: 'documented', src: 'ClinVar; HbVar' },
      { name: 'Hb D-Punjab', hgvs: 'NM_000518.5(HBB):c.364G>C', legacy: 121, change: 'GAA>CAA',
        aa: 'Glu>Gln', cls: 'missense', clinvar: 'VCV000015152',
        effect: 'harmless on its own; with Hb S it gives a sickling disease',
        evidence: 'documented', src: 'ClinVar; HbVar' },
      { name: 'Hb O-Arab', hgvs: 'NM_000518.5(HBB):c.364G>A', legacy: 121, change: 'GAA>AAA',
        aa: 'Glu>Lys', cls: 'missense', clinvar: 'VCV000015292',
        effect: 'mild on its own; with Hb S it gives a severe sickling disease',
        evidence: 'documented', src: 'ClinVar; HbVar' },
      { name: 'His 2 silent (CAT>CAC)', hgvs: 'NM_000518.5(HBB):c.9T>C', legacy: 2, change: 'CAT>CAC',
        aa: 'His>His', cls: 'silent', clinvar: 'VCV000193106',
        effect: 'no change to the chain at all; carried by healthy people',
        evidence: 'documented', src: 'ClinVar (Benign)' },
      { name: 'Hb Camperdown (silent-looking)', hgvs: 'NM_000518.5(HBB):c.29C>G', legacy: 9, change: 'TCT>TGT',
        aa: 'Ser>Cys', cls: 'missense', clinvar: 'VCV000015316',
        effect: 'no known harm (ClinVar benign/likely benign)', evidence: 'documented', src: 'ClinVar' },
      { name: 'beta 21 Asp>Tyr', hgvs: 'NM_000518.5(HBB):c.64G>T', legacy: 21, change: 'GAT>TAT',
        aa: 'Asp>Tyr', cls: 'missense', clinvar: 'VCV000015399',
        effect: 'no known harm (ClinVar likely benign)', evidence: 'documented', src: 'ClinVar' },
      { name: 'beta 79 Asp>Tyr (Hb G-Accra)', hgvs: 'NM_000518.5(HBB):c.238G>T', legacy: 79, change: 'GAT>TAT',
        aa: 'Asp>Tyr', cls: 'missense', clinvar: 'VCV000015371',
        effect: 'no known harm (ClinVar likely benign)', evidence: 'documented', src: 'ClinVar' },
      { name: 'beta 120 Lys>Asn (Hb Hikari-like)', hgvs: 'NM_000518.5(HBB):c.363A>C', legacy: 120, change: 'AAA>AAC',
        aa: 'Lys>Asn', cls: 'missense', clinvar: 'VCV000015329',
        effect: 'no known harm (ClinVar benign/likely benign)', evidence: 'documented', src: 'ClinVar' },
      { name: 'beta 143 His>Tyr (Hb Little Rock region)', hgvs: 'NM_000518.5(HBB):c.430C>T', legacy: 143, change: 'CAC>TAC',
        aa: 'His>Tyr', cls: 'missense', clinvar: 'VCV000015565',
        effect: 'no known harm (ClinVar likely benign)', evidence: 'documented', src: 'ClinVar' },
      { name: 'beta 146 His>Pro (Hb York)', hgvs: 'NM_000518.5(HBB):c.440A>C', legacy: 146, change: 'CAC>CCC',
        aa: 'His>Pro', cls: 'missense', clinvar: 'VCV000015395',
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
    function estimateMissense(bead, to) {
      var i = bead - 1;                       // bead 1 = start Met (not in 2HHB)
      var from = PROTEIN[i];
      if (!from) throw new Error('bead out of range');
      if (from === to) return { works: 1, why: 'the same bead', estimate: true };
      var r = i - 1;                          // index into the 2HHB arrays
      if (r < 0) return { works: 0, why: 'the start bead: no chain is made', estimate: true };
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
      if (ifc < 4.5 && nb >= 11) { loss += 0.12 + 0.03 * dSize; why.push('touches another chain'); }
      if (to === 'P') { loss += (nb >= 13 ? 0.7 : 0.35); why.push('proline breaks the spiral'); }
      if (from === 'G' && nb >= 18) { loss += 0.3; why.push('only the smallest bead fits here'); }
      if (from === 'C' || to === 'C') { loss += 0.05; }
      var works = Math.max(0, 1 - loss);
      return {
        works: Math.round(works * 100) / 100,
        verdict: works > 0.8 ? 'probably makes no difference'
          : works > 0.45 ? 'probably weakens it' : 'probably wrecks it',
        why: why.join('; '),
        buried: nb, haemDistance: hem, interfaceDistance: ifc,
        estimate: true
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
      variant: variant, estimateMissense: estimateMissense, consequence: consequence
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
  function edit(p) {
    const key = [p.kind, p.pos, p.base, p.nOut].join(); if (MEMO[key]) return MEMO[key];
    const kind = p.kind === 'swap' ? 'sub' : p.kind === 'out' ? 'del' : 'ins', moot = p.kind === 'swap' && CDS[p.pos - 1] === p.base;
    const M = moot ? null : M8.mutate(CDS, { kind, pos: p.pos, base: p.base, n: p.nOut });
    const q = moot ? REF : M.protein, s = (moot ? CDS : M.dna) + M8.GENE.utr3;
    let a = 0; while (a < q.length && q[a] === REF[a]) a++;
    const cls = moot ? 'same' : { silent: 'same', missense: 'one', nonsense: 'early', frameshift: 'after', startLost: 'lost', stopLost: 'long', inFrame: 'short' }[M.cls];
    const back = cls === 'short' ? p.nOut / 3 : 0, diff = i2 => !(q[i2] === REF[i2] && (cls !== 'after' || i2 < a)) && !(back && i2 >= a && q[i2] === REF[i2 + back]);
    const w = []; for (let i = 0; i + 2 < s.length; i += 3) { w.push(s.substr(i, 3)); if (aaOf(s.substr(i, 3)) === '*') break; }
    return (MEMO[key] = { s, out: p.kind === 'swap' ? CDS[p.pos - 1] : p.kind === 'out' ? CDS.substr(p.pos - 1, p.nOut) : '', add: p.kind === 'swap' || p.kind === 'in' ? 1 : 0, i: p.pos - 1, p: q, w, cls, first: a, diff, lost: cls === 'lost', n: cls === 'lost' ? 0 : q.length, moot, M });
  }
  L.models = L.models || {}; L.models['g8f-mutations'] = Object.assign({ edit }, M8);


  const BASES = ['A', 'C', 'G', 'T'], NEW = '#F25CB8', USUAL = '#5FB2EA', GHOST = '#A9C4DA';
  const editSay = p => p.kind === 'swap' ? 'letter ' + p.pos + ', ' + CDS[p.pos - 1] + ' swapped for ' + p.base : p.kind === 'out' ? (p.nOut === 1 ? 'letter ' + p.pos + ' (' + CDS[p.pos - 1] + ') taken out' : 'letters ' + p.pos + ' to ' + (p.pos + p.nOut - 1) + ' (' + CDS.substr(p.pos - 1, p.nOut) + ') taken out') : 'an extra ' + p.base + ' put in before letter ' + p.pos;

  /* ============================================================
     STATE
     ============================================================ */
  const RATE = 5.6;                                              // beads a second in a living cell
  function setup(S) {
    const p = S.p; if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.5, phi: 0.14, dist: 6, target: [0, 0, 0.4], fov: 0.72 }); S.camFor = p.setup; S.cam.minDist = 1.5; S.cam.maxDist = 16; }
    S.ta = 0; S.c = 0; S.tf = 0; S.tc = 0; S.stack = 0;
    if (p.setup === 'outcomes') { S.o2 = 13; S.day = 0; S.bl = [p.tube1, p.tube2].map((t, k) => bloodStart(t, k)); }
  }
  const COPY = 3;                                                // seconds: the working copy lifts off and slides to its start
  function step(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'source') S.stack = clamp(S.stack + ((p.stack && S.ta > 23 ? 1 : 0) - S.stack > 0 ? dt * .8 : -dt * 1.6), 0, 1);
    if (p.setup === 'outcomes') { const go = S.ta > 3; if (go) S.o2 += clamp(p.o2 - S.o2, -3 * dt, 3 * dt); if (p.test === 'malaria') S.day = Math.min(4, S.day + dt / 3.75); S.bl.forEach(B => bloodStep(B, S.o2, dt, p.test === 'malaria')); }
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
  const LAY = { wide: { XB: -1.45, RL: 2.9, x0: -.36, x1: 2.72, z0: 1.50, dz: -.19, zf: .92, XN: .50, XG: 2.05, sc: .122 }, slim: { XB: 0, RL: 1.36, x0: -1.24, x1: 1.24, z0: 1.70, dz: .185, zf: 2.16, XN: -.62, XG: .62, sc: .088 } };
  const lay = S => LAY[S._nar ? 'slim' : 'wide'];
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
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, E = edit(p), nar = S._nar = g.w < K0.NARROW, Y = lay(S), XB = Y.XB, RL = Y.RL;
    const sc = G.scene(S, 'change' + nar, K => {
      const T = K.T; K.fluid('#2E5A78', '#0C1826'); const rb = A.ribosome(K, { step: S3 / RS, at: [XB, 0, 0] }); rb.scale.setScalar(RS); PATH = chainPath(z => rb.tunnel(z), Y); const pl = new T.Plane(new T.Vector3(-1, 0, 0), 0);
      const st = A.strand(K, { dx: DX, cap: 120 }), mk = K.swarm(24, new T.BoxGeometry(1, .012, 1), new T.MeshBasicMaterial({ color: NEW, transparent: true, opacity: .55, toneMapped: false, depthWrite: false }), { cast: false, receive: false, order: 1 });
      const tr = [0, 1, 2, 3].map(() => A.trna(K, { h: .58 })), tb = K.swarm(4, .042, 'gloss', { m: { color: '#FFFFFF', roughness: .3 } });
      const ch = A.chain(K, { cap: 200, r: .040 }), gh = A.chain(K, { cap: 160, r: .024 }), rail = A.wordRail(K, { w: S3, h: .16, at: [0, -.16, -.235], plane: pl });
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
        const live = s.tc >= COPY && !E.lost, tEnd = s.c >= E.n - 1; let nb = 0; for (let k = 0; k < 4; k++) { const j = i - 1 + k, t = tr[k], rel = j - i - sh; t.visible = live && j >= 0 && j < E.n && k < 3 && !(tEnd && s.tf > .4); if (!t.visible) continue; let x = rel * S3, y = .10, z = .13; const inn = j === i + 1 ? 1 - sm(.0, .42, f) : 0, off = j === i - 1 ? sm(-1.0, -1.9, rel) : 0; x += inn * .75 - off * .5; y -= inn * 1.0 + off * 1.0; z += inn * .35 + off * .25; t.position.set(XB + x, y, z); if (j === i + 1) { tb.at(nb, XB + x, y + .03, z + .58 * 1.06 + .02); tb.tint(nb++, E.diff(j) ? NEW : USUAL); } } tb.done(nb);
        rail.visible = live; if (live) { rail.words(p.kind + p.pos + p.base + p.nOut, E.p.split('').map((c, k) => [SHORT[c], E.diff(k) ? '#F7A6D8' : '#A9D4F2'])); rail.position.x = XB - cc * S3; pl.constant = XB + S3 * .5 + (s.tf > 0 ? 0 : (f < .42 ? 0 : S3) - sh * S3); }
        /* the chain: along its rows while it grows, then into its fold, or into a tangle that is broken up */
        const n = live ? Math.min(E.n, i + 1) : 0, fo = sm(1.0, 3.6, s.tf), ok = FOLDS(E), brk = ok ? 0 : sm(4.2, 7, s.tf), spin = s.ta * .35; if (!s.tg || s.tgk !== E) { s.tg = tangle(Math.max(2, E.n), 11 + E.n); s.tgk = E; } qy.setFromAxisAngle(ax, spin);
        const place = (pt, cx, k) => { v.set(pt[0] * k, pt[1] * k, pt[2] * k).applyQuaternion(qy); return [v.x + cx, v.y, v.z + Y.zf]; }, Pn = [], Pg = [], XN = Y.XN, XG = Y.XG, sc2 = Y.sc, bk = E.cls === 'short' ? 1 : 0;
        for (let j = 0; j < n; j++) { const q0 = onPath((cc - j) * BEAD); if (fo > 0) { const jj = Math.max(0, Math.min(145, j - 1 + (bk && j >= E.first ? 1 : 0))), q1 = ok && j <= 146 ? place(j ? F[jj] : [F[0][0] - .6, F[0][1] - .6, F[0][2] - .6], XN, sc2) : place(s.tg[Math.min(j, s.tg.length - 1)], XN, .075); Pn.push([0, 1, 2].map(k => lerp(q0[k], q1[k], fo) + brk * (k === 2 ? -.35 : 0) + brk * (A.hash(j, k, 3) - .5) * 1.5)); } else Pn.push(q0); }
        ch.set(Pn, j => E.diff(j) ? NEW : USUAL, j => (E.diff(j) && E.cls === 'one' ? 1.45 : 1) * (1 - .75 * brk) * lerp(1, ok ? sc2 / .088 : 1, fo));
        const ng = p.ghost && live ? (fo > 0 ? 147 : Math.min(147, i + 1)) : 0, gz = .075; for (let j = 0; j < ng; j++) { const q0 = onPath((cc - j) * BEAD); q0.length = 3; const w = [q0[0], q0[1] - .01, q0[2] - gz]; if (fo > 0) { const q1 = place(j ? F[Math.min(145, j - 1)] : [F[0][0] - .6, F[0][1] - .6, F[0][2] - .6], XG, sc2); Pg.push([0, 1, 2].map(k => lerp(w[k], q1[k], fo))); } else if ((cc - j) * BEAD > .86) Pg.push(w); }
        gh.set(Pg, () => GHOST, () => lerp(1, 1.7 * sc2 / .088, fo));
        haem.forEach((h, k) => { const on = fo > .6 && (k ? ng > 0 : ok && n > 0); h.visible = on; if (!on) return; v.set(hc[0] * sc2, hc[1] * sc2, hc[2] * sc2).applyQuaternion(qy); h.position.set(v.x + (k ? XG : XN), v.y, v.z + Y.zf); nv.set(...hn); q.setFromUnitVectors(nz, nv); h.quaternion.copy(qy).multiply(q); h.scale.setScalar(sm(.6, 1, fo) * 1.9 * sc2 / .088 + .01); });
        pin.position.x = ((p.pos - .5) / 444 - .5) * 2 * RL; s.hd = hd;
      };
    }, { radius: 3.2, focus: [0, 0, .5], light: [-.45, -.8, .9], frame: nar ? [[-1.42, -.3, ZR - .05], [1.42, .3, 2.68]] : [[-2.95, -.3, ZR - .05], [2.95, .3, 1.72]], view: { theta: -1.53, phi: .12 } });
    G.draw(g, S, sc, { bg: '#0C1826' }); changeWords(S, g, E, nar);
  }
  function changeWords(S, g, E, nar) {
    const p = S.p, K0 = kit(), G = window.GL3, Y = lay(S), XB = Y.XB, RL = Y.RL; const L2 = [], i = Math.floor(S.c), we = Math.floor((p.pos - 1) / 3), live = S.tc >= COPY, end = S.tf > 0, last = Math.max(0, E.n - 1), px = ((p.pos - .5) / 444 - .5) * 2 * RL;
    if (S.tc < 1.2) L2.push({ at: [0, -.02, ZD + HP], text: E.moot ? 'letter ' + p.pos + ' is already ' + p.base : 'your change', sub: E.moot ? 'nothing is swapped' : editSay(p), side: 't', colour: '#FFB6E2' });
    if (E.out && !E.moot && !nar) L2.push({ at: [E.out.length * .065, 0, ZD - .33], text: p.kind === 'swap' ? 'the usual letter, taken out' : 'taken out', side: 'r' });
    if (!nar) { L2.push({ at: [2.35, 0, ZD + .1], text: 'DNA: the haemoglobin gene', sub: '444 letters, two strands', side: 't' }); L2.push({ at: [XB - .80, 0, .95], text: 'the builder, cut open', sub: 'your cells hold millions', side: 'l' }); if (live && S.c < 24) L2.push({ at: [XB + 2.6, 0, .02], text: 'the working copy', sub: 'read three letters at a time', side: 'b' }); }
    if (live && !E.lost && !end && S.c > 3) L2.push({ at: onPath((S.c) * BEAD), text: 'chain: ' + (i + 1) + ' beads', side: nar ? 'l' : 'b' });
    if (S.tf > 3.2) { const ok = FOLDS(E); if (S.tf < 6.5 || ok) L2.push({ at: [Y.XN, 0, Y.zf - Y.sc * 4.7], text: E.cls === 'same' ? 'your chain: no different' : ok ? 'your chain' : 'your chain cannot fold', sub: E.n + ' beads', side: 'b', colour: '#FFB6E2' }); if (p.ghost) L2.push({ at: [Y.XG, 0, Y.zf - Y.sc * 4.7], text: 'the usual chain', sub: '147 beads', side: 'b' }); }
    G.labels(g, S, L2); G.handle(g, S, [px, -.13, ZR + .02], 'pos');
    const read3 = live && !E.lost && Math.abs(i - we) < 2 && !end, w = E.w[we], o = CDS.substr(we * 3, 3), U = x => x.replace(/T/g, 'U');
    const RES = { same: 'The chain is exactly as usual: ' + E.n + ' beads, not one different', one: 'One bead out of 147 is different: number ' + (E.first + 1), short: 'The chain has ' + E.n + ' beads: ' + (147 - E.n === 1 ? 'one is' : 147 - E.n + ' are') + ' missing, the rest are the usual ones', early: 'The chain stops early: ' + E.n + ' beads instead of 147', after: 'Only the first ' + E.first + ' beads are the usual ones: ' + E.n + ' in all', long: 'The builder ran past the end: ' + E.n + ' beads instead of 147', lost: 'With its start word spoiled, the builder never begins: no chain at all' };
    const head = S.tc < .1 ? (E.moot ? 'Letter ' + p.pos + ' is ' + p.base + ' already: the gene is unchanged' : 'One edit in the haemoglobin gene: ' + editSay(p)) : !live ? 'The cell makes a working copy of the gene, with your change in it' : E.lost ? (end ? RES.lost : 'The copy slides through, but the builder finds no start word') : end ? (S.tf > 3 || E.cls !== 'same' ? RES[E.cls] : 'The last word says stop: the chain lets go') : read3 && !E.moot ? (i < we ? 'Your change is next to be read' : p.kind === 'swap' ? U(o) + ' has become ' + U(w || '') + (E.w[we] && aaOf(w) !== '*' ? ': the builder adds ' + NAME[aaOf(w)] : ': stop') : 'From here the copy reads ' + E.w.slice(we, we + 3).map(U).join(' ')) : 'The builder has joined ' + (i + 1) + ' beads';
    const sp = read3 && p.speed !== 'slow' ? 'slowed down at your change' : p.speed === 'true' ? 'true speed: your cells add about 6 beads a second' : p.speed === 'x3' ? '3 times faster than life' : 'about 6 times slower than life';
    K0.header(g, head, (live && !end && !E.lost ? sp : editSay(p)) + ' · magnified about 10 million times');
  }

  /* ============================================================
     2 · OUTCOMES — two channels under one microscope. 1 unit = the radius of a red cell, 4 µm
     ============================================================ */
  const CH = { X: 22, H: 5.0, N: 52, gaps: [-3.2, 0, 3.2], gw: .92, U: 9 }, TUBES = { AA: 'A + A', AT: 'A + T', TT: 'T + T', CC: 'C + C' };
  const MMHG = 7.13;                                             // mmHg in one per cent of oxygen, in warm wet gas
  /* share of cells bent out of shape when a sample has long been at this much oxygen */
  const bentShare = (t, o) => { const P = o * MMHG; return t === 'TT' ? .97 / (1 + Math.pow(P / 24, 3.2)) : t === 'AT' ? .85 / (1 + Math.pow(P / 7, 2.6)) : 0; };
  const redness = o => { const P = o * MMHG, h = Math.pow(P / 26.6, 2.7); return h / (1 + h); };           // the oxygen haemoglobin carries
  const hsh = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  function bloodStart(t, k) {
    const C = []; for (let i = 0; i < CH.N; i++) { const r = ((i * 37 + 11) % CH.N + .5) / CH.N; C.push({ x: -CH.X + (i + .5) / CH.N * 2 * CH.X, z: ((i * 5) % 7 - 3) * 1.32 + (hsh(i, k, 1) - .5) * .5, y: ((i % 3) - 1) * .55, m: 0, r, a: hsh(i, k, 2) * TAU, b: (hsh(i, k, 3) - .5) * 1.3, w: (hsh(i, k, 4) - .5) * 1.2, stuck: 0, para: hsh(i, k, 9) }); }
    return { t, C, id: 1, flow: 1, out: 0, hist: [], inf: null };
  }
  function bloodStep(B, o2, dt, still) {
    const C = B.C, n = C.length, share = bentShare(B.t, o2); let shut = [0, 0, 0];
    C.forEach(c => { const want = c.r < share ? 1 : 0; c.m += (want - c.m) * Math.min(1, dt / (want ? 1.3 : 1.0)); if (c.stuck && c.m < .35) c.stuck = 0; if (c.stuck) shut[c.gap] = 1; }); if (still) return;
    const open = 1 - (shut[0] + shut[1] + shut[2]) / 3; let passed = 0;
    for (let q = 0; q < 2; q++) { const h = dt / 2; C.forEach(c => { let vx = 0, vz = 0; if (!c.stuck) { const near = Math.exp(-Math.pow((c.x + 1.2) / 3.2, 2)), g = CH.gaps.reduce((b, z, i) => Math.abs(z - c.z) + shut[i] * .0 < Math.abs(CH.gaps[b] - c.z) ? i : b, 0); vx = CH.U * (.10 + .90 * open) * (1 + .9 * near); if (shut[g] && c.x < 0 && c.x > -9) vx *= clamp((-1.6 - c.x) / 8, 0, 1) * (open ? .35 : 0) + (c.x < -7 ? .3 * open : 0); if (open === 0) vx *= c.x > 1 ? .25 : clamp((-3 - c.x) / 30, 0, .06); vz = c.x < .9 ? -(c.z - CH.gaps[g]) * 5.0 * near : 0; }
        c.vx = vx; c.vz = vz; });
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = C[i], b = C[j], dx = b.x - a.x; if (dx > 2.1 || dx < -2.1) continue; const dz = b.z - a.z, dy = (b.y - a.y) * .8, d2 = dx * dx + dz * dz + dy * dy; if (d2 > 3.4 || d2 < 1e-6) continue; const d = Math.sqrt(d2), f = (1.85 - d) * 6.5, ux = dx / d, uz = dz / d; if (!a.stuck) { a.vx -= f * ux; a.vz -= f * uz; } if (!b.stuck) { b.vx += f * ux; b.vz += f * uz; } }
      C.forEach(c => { if (c.stuck) return; const x0 = c.x; c.x += clamp(c.vx, -4, 22) * h; c.z = clamp(c.z + c.vz * h, -CH.H + .95, CH.H - .95); if (x0 < -.55 && c.x >= -.55) { let g = 0; CH.gaps.forEach((z, i) => { if (Math.abs(z - c.z) < Math.abs(CH.gaps[g] - c.z)) g = i; }); if (shut[g]) { c.x = -.9; return; } if (c.m > .6) { c.stuck = 1; c.gap = g; c.x = -.25; c.z = CH.gaps[g]; shut[g] = 1; return; } c.z = lerp(c.z, CH.gaps[g], .7); } if (x0 < 0 && c.x >= 0) passed++; if (c.x > CH.X) { c.x -= 2 * CH.X; c.z = (hsh(B.id++, n, 5) - .5) * 7.4; } c.a += c.w * dt * (.3 + open); }); }
    B.out += passed; B.flow += (passed / dt / (CH.U * CH.N / (2 * CH.X)) - B.flow) * Math.min(1, dt / 1.6);
  }
  /* parasites: cells infected in every 1,000, day by day; one round of growth takes 48 hours */
  const growth = (t, o) => { const base = 7; if (t !== 'AT' && t !== 'TT') return base; const low = 1 / (1 + Math.pow(o / 4.2, 4)); return lerp(base * .9, t === 'TT' ? .8 : 1.15, low); };
  const infected = (t, o, n0, day) => { if (!n0) return 0; const f = Math.pow(growth(t, o), day / 2), K = 600; return K * n0 * f / (K + n0 * (f - 1)); };
  /* the slide that mixes the gas: per cent of oxygen → place on the panel. The scale opens up at the low end, where the body works */
  const OX = { x0: -23, x1: 3.5, z: -13.6 }, oxAt = o => Math.sqrt(o / 21), oxOf = u => 21 * u * u, NOTCH = [[0, 'none'], [2, 'working muscle'], [5, 'resting tissue'], [13, 'lungs'], [21, 'air']];
  const oxX = (S, o) => { const w = S._nar ? 11.5 : 0; return S._nar ? lerp(-w, w, oxAt(o)) : lerp(OX.x0, OX.x1, oxAt(o)); };
  function drawOutcomes(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, nar = S._nar = g.w < K0.NARROW, mal = p.test === 'malaria', Z = [8.6, -3.4], PZ = -13.2;
    const sc = G.scene(S, 'blood' + nar, K => {
      const T = K.T; K.fluid('#F1E9D8', '#B8A78A'); const cl = [0, 1].map(k => A.cells(K, CH.N, { at: [0, 0, Z[k]] })), q = new T.Quaternion(), e = new T.Euler(), XL = CH.X + 1;
      Z.forEach((z, k) => { [1, -1].forEach(s => { K.box([XL * 2, 3.4, .8], 'glass', { at: [0, 0, z + s * (CH.H + .4)], bevel: .1, order: 4, m: { color: '#BFE0E6', opacity: .55, userData: { rim: .5 } } }); }); K.box([XL * 2, .3, CH.H * 2], 'matt', { at: [0, 2.3, z], bevel: 0, m: { color: '#F7EFDD', roughness: .9 } });
        // the narrow place: glass posts with three gaps
        const ed = [-CH.H, ...CH.gaps.flatMap(v => [v - CH.gw, v + CH.gw]), CH.H]; for (let i = 0; i < ed.length; i += 2) { const h = ed[i + 1] - ed[i]; if (h > .1) K.box([3.0, 3.2, h], 'glass', { at: [1.3, 0, z + (ed[i] + ed[i + 1]) / 2], bevel: Math.min(.5, h * .45), order: 5, m: { color: '#8FC7D4', opacity: .50, userData: { rim: .7 } } }); } });
      const ring = K.swarm(CH.N * 2 * 4, new T.TorusGeometry(.26, .085, 8, 18), 'gloss', { m: { color: '#FFFFFF', roughness: .4 } }), col = new T.Color(), cA = new T.Color('#D3252B'), cB = new T.Color('#6E1423'), sp = new T.Vector3(), rq = new T.Quaternion();
      // the front panel: the gas slide, the two meters, the two windows into a cell
      const w = nar ? 27 : 60, cx = nar ? 0 : 5.2; K.box([w, 1.2, 9.0], 'aluminium', { at: [cx, 1.2, PZ], bevel: .3, m: { color: '#4A5563', roughness: .5 } }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.cyl(.38, .3, 'steel', { at: [cx + a * (w / 2 - .9), .6, PZ + b * 3.7], dir: [0, -1, 0] }));
      const x0 = oxX({ _nar: nar }, 0), x1 = oxX({ _nar: nar }, 21), L = x1 - x0, sl = K.screen(L + 3, 6.2, { at: [(x0 + x1) / 2, .55, PZ - .2], rot: [Math.PI / 2, 0, 0], px: 2048, lit: false, clear: true }); sl.paint('ox', (x, W, H) => { const u = v => (1.5 + v * L) / (L + 3) * W, gr = x.createLinearGradient(u(0), 0, u(1), 0); gr.addColorStop(0, '#5A1A2C'); gr.addColorStop(.45, '#B5343A'); gr.addColorStop(1, '#F2545B'); x.fillStyle = gr; x.beginPath(); x.roundRect(u(0), H * .40, u(1) - u(0), H * .12, H * .06); x.fill(); x.fillStyle = '#F4F1E8'; x.textAlign = 'center'; x.textBaseline = 'middle';
        NOTCH.forEach(([o, t], i) => { const X = u(oxAt(o)); x.fillRect(X - 3, H * .34, 6, H * .24); x.font = '700 ' + H * (nar ? .15 : .16) + 'px ' + A.SANS; x.fillText(o + ' %', X, H * .22); x.font = '600 ' + H * (nar ? .115 : .135) + 'px ' + A.SANS; if (!nar || i) x.fillText(t, X, H * (nar && i === 2 ? .84 : .70)); }); x.font = '700 ' + H * .11 + 'px ' + A.SANS; if (!nar) x.fillText('OXYGEN IN THE GAS', W * .5, H * .93); });
      const knob = K.group(); K.box([1.1, 1.4, 2.9], 'brass', { in: knob, at: [0, -.1, PZ + .05], bevel: .25 }); K.keep(sl, L, 1, 5);
      const mt = nar ? [] : Z.map((z, k) => K.meter(mal ? 'INFECTED IN 1,000 CELLS' : 'FLOW, % OF START', { at: [28.8, -.5, z - 3.4], w: 9.6, h: 6.6, tilt: .06 }));
      const lens = nar ? [] : [0, 1].map(k => A.ropes(K, { at: [13.4 + k * 12.4, .2, PZ + .1], r: 4.0 })), lid = lens.map((l, k) => { const c = K.group({ at: [13.4 + k * 12.4, -1.6, PZ + .1] }); K.cyl(4.05, .5, 'plastic', { in: c, dir: [0, -1, 0], m: { color: '#2B3440' } }); K.box([2.2, .5, .5], 'steel', { in: c, at: [0, -.7, 0] }); return c; }); lens.forEach(l => K.keep(l, 8, 2, 8));
      return s => {
        const o = redness(s.o2), mal = s.p.test === 'malaria', hide = K.veiled && K.veiled(); let nr = 0; col.copy(cB).lerp(cA, o); s.bl.forEach((B, k) => { const c = cl[k]; c.begin(); const inf = mal ? infected(B.t, s.p.o2, s.p.seed, s.day) / 1000 : 0; B.C.forEach((x, i) => { e.set(-Math.PI / 2 + x.b * (1 - x.m) + .25, x.stuck ? 1.45 : x.a, x.b * .5); q.setFromEuler(e); c.set([x.x, x.y, x.z], q, x.m, col, 1); if (mal && x.para < inf) { const age = (s.day / 2) % 1; for (let u = 0; u < (age > .75 ? 4 : 1); u++) { sp.set((u % 2 - .5) * (age > .75 ? .5 : 0) + .1, ((u >> 1) - .5) * (age > .75 ? .5 : 0), .42).applyQuaternion(q); if (sp.y > 0) sp.multiplyScalar(-1); ring.at(nr, x.x + sp.x, x.y + sp.y - .15, Z[k] + x.z + sp.z, (.8 + age * .9) * (age > .75 ? .6 : 1), rq.copy(q)); ring.tint(nr++, '#5B2C9A'); } } }); c.done(); }); ring.done(nr);
        knob.position.x = oxX(s, s.o2 > 0 && s.ta < 3 ? s.p.o2 : s.p.o2); mt.forEach((m, k) => { const B = s.bl[k]; mal ? m.show(infected(B.t, s.p.o2, s.p.seed, s.day).toFixed(0), '', '#C9A7FF', 'day ' + s.day.toFixed(1)) : m.show(Math.round(Math.min(1, B.flow) * 100), '%', B.flow < .5 ? '#FF8A7A' : '#7CF0B0', B.flow < .1 ? 'stopped' : B.flow < .5 ? 'jamming' : 'moving'); });
        lens.forEach((l, k) => { const B = s.bl[k], sh = bentShare(B.t, s.o2); lid[k].visible = !!hide; l.set(sm(.12, .5, sh), col, s.ta); });
      };
    }, { radius: 26, focus: [2, 0, 0], light: [-.35, -.9, .8], frame: nar ? [[-13, -1, -17.6], [13, 1, 14.6]] : [[-23.4, -1, -17.4], [34, 1, 14.8]], view: { theta: -1.57, phi: .06 } });
    G.draw(g, S, sc, { bg: '#B8A78A' });
    K0.header(g, 'Two samples of blood at ' + S.o2.toFixed(1) + ' % oxygen', 'flow ' + S.bl.map(b => Math.round(b.flow * 100) + ' %').join(' and '));
    G.labels(g, S, [0, 1].map(k => ({ at: [(nar ? -11 : -CH.X) + 2, 0, Z[k] + CH.H + .8], text: (k + 1) + ' · ' + TUBES[S.bl[k].t], side: nar ? 'r' : 't' })).concat(nar ? [] : [0, 1].map(k => ({ at: [13.4 + k * 12.4, -2, PZ + 4.4], text: 'inside one cell of ' + (k + 1), side: 't', tells: true }))));
    G.handle(g, S, [oxX(S, p.o2), -.9, PZ], 'o2');
  }

  /* ============================================================
     3 · SOURCE — the Lederbergs' velvet stamp, 1952. 1 unit = 1 cm of bench
     ============================================================ */
  const PL = { r: 4.3, gap: 9.8, z: 0 }, MU = 2.4e-8;           // resistant mutants per cell per division (order of the published rate)
  /* the families on the master plate: a Luria–Delbrück draw — a change in an early division makes a big family, a late one a small family */
  function families(p) {
    const N = p.cells, mu = p.rate === 'none' ? 0 : MU * (p.rate === 'x10' ? 10 : 1), out = []; let id = 0;
    for (let g = 1; Math.pow(2, g) <= N; g++) { const cells = Math.pow(2, g - 1), size = N / Math.pow(2, g), exp = cells * mu * 2; let n = 0; const k = Math.exp(-exp); let P = k, u = hsh(g, p.seed, 7); while (u > P && n < 40) { u -= P; n++; P *= exp / n; }
      for (let i = 0; i < n; i++) { const a = hsh(id, p.seed, 11) * TAU, d = Math.sqrt(hsh(id, p.seed, 12)) * PL.r * .86; out.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, size, id: id++ }); } }
    return out;
  }
  /* a family prints when the velvet happens to lift at least one of its cells: a big family always, a family of two only half the time */
  const VEL = .30, seen = (F, p, k) => F.filter(f => hsh(f.id, k, 21) < 1 - Math.pow(1 - VEL, Math.min(40, f.size)));
  const PHASE = [[0, 6, 'grow'], [6, 9, 'press'], [9, 12, 'print'], [12, 24, 'night'], [24, 99, 'read']];
  const phaseAt = t => (PHASE.find(q => t >= q[0] && t < q[1]) || PHASE[4])[2];
  function drawSource(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, nar = S._nar = g.w < K0.NARROW, F = families(p), ph = phaseAt(S.ta), np = p.plates, LBX = -PL.r * .2, LBY = PL.r * 3.2;
    const X = k => (k - (np + 1) / 2 + .5) * PL.gap, XM = X(0);
    const sc = G.scene(S, 'plate' + np + p.drug + nar + p.cells + (p.stack ? 'S' : ''), K => {
      const T = K.T; K.lab({ w: 56, d: 30, top: 'slate', room: .45 });
      // the light box: a plate laid on it is lit from below, so a colony shows as a bright spot through the jelly
      const LB = K.group({ at: [LBX, LBY, 0] }); K.box([PL.r * 2.9, PL.r * 2.5, 1.5], 'plastic', { in: LB, at: [0, 0, .75], m: { color: '#20262E' }, bevel: .2 });
      K.plane(PL.r * 2.6, PL.r * 2.2, new T.MeshBasicMaterial({ color: '#EAF4FF', toneMapped: false }), { in: LB, at: [0, 0, 1.52], cast: false }); K.lamp('#DCEBFF', 70, { in: LB, at: [0, 0, 3.0], range: 24 });
      const master = A.petri(K, { at: [XM, 0, 0], r: PL.r, cap: 900 }), drug = [];
      for (let k = 1; k <= np; k++) drug.push(A.petri(K, { r: PL.r, agar: p.drug === 'none' ? '#E9D6A4' : '#D8C9AE', cap: 400 }));
      const vel = A.velvet(K, { r: PL.r * .94, h: 5.2 }), lawn = K.swarm(900, new T.SphereGeometry(1, 10, 6), 'gloss', { m: { color: '#F2EAD2', roughness: .4 } });
      K.box([1.2, 1.2, 7], 'steel', { at: [XM - PL.r - 2.6, 0, 3.5], bevel: .2 });                     // the notch post: the plates stay in line
      return s => {
        const p = s.p, t = s.ta, ph = phaseAt(t), F = families(p), lift = ph === 'grow' ? 7.5 : ph === 'press' ? lerp(7.5, 1.6, sm(6, 7.6, t)) : ph === 'print' ? (t % 1 < .5 ? 2.6 : 1.6) : 7.5;
        const kp = ph === 'print' ? clamp(Math.floor((t - 9) / 3 * np) + 1, 1, np) : ph === 'grow' || ph === 'press' ? 0 : np + 1;
        vel.position.set(ph === 'press' || ph === 'grow' ? XM : X(Math.min(kp, np)), 0, lift); vel.rotation.z = p.turn * Math.PI / 180; vel.visible = s.stack < .9;
        /* the plates: in their row, or slid onto the light box one over another */
        drug.forEach((pl, k) => { const u = sm(0, 1, s.stack * 1.9 - k * .3); pl.position.set(lerp(X(k + 1), LBX, u), lerp(0, LBY, u), lerp(0, 1.60 + k * .62, u)); pl.rotation.z = u * .005 * (k - 1); });
        const lawnK = sm(0, 5, t); let n = 0; for (let i = 0; i < 900 && lawnK > 0; i++) { const a = hsh(i, 1, 3) * TAU, d = Math.sqrt(hsh(i, 2, 3)) * PL.r * .93, w = .12 + .5 * lawnK * (.6 + .5 * hsh(i, 3, 3)); lawn.at(n++, XM + Math.cos(a) * d, Math.sin(a) * d, master.z + .02, [w, w, w * .4]); } lawn.done(n);
        master.dots([]);
        drug.forEach((pl, k) => { const on = kp > k + 1 || (ph === 'read'), grow = on ? sm(0, 1, (t - 12 - k * .6) / 6) : 0, L = seen(F, p, k).map(f => { const c = Math.cos(p.turn * Math.PI / 180), si = Math.sin(p.turn * Math.PI / 180); return [f.x * c - f.y * si, f.x * si + f.y * c, .30 * grow * (.8 + .4 * hsh(f.id, k, 31)), '#F6EFD8']; }).filter(q => q[2] > .02);
          pl.dots(p.drug === 'none' && grow > 0 ? L.concat(Array.from({ length: 380 }, (_, i) => { const a = hsh(i, k, 41) * TAU, d = Math.sqrt(hsh(i, k, 42)) * PL.r * .92; return [Math.cos(a) * d, Math.sin(a) * d, .30 * grow, '#F2EAD2']; })) : L); });
      };
    }, { radius: p.stack ? 12 : 26, focus: p.stack ? [LBX, LBY, 2] : [0, 2, 2], light: [-.4, -.75, 1], env: .5,
      frame: p.stack ? [[LBX - PL.r * 1.3, LBY - PL.r * 1.15, 0], [LBX + PL.r * 1.3, LBY + PL.r * 1.15, 4.4]] : [[XM - PL.r - 1, -PL.r - 1.5, 0], [X(np) + PL.r + 1, LBY + PL.r + 1, 7]], view: { theta: -1.52, phi: p.stack ? .98 : .76 } });
    G.draw(g, S, sc, { bg: '#1A2230' });
    const spots = seen(F, p, 0).length, stkOn = p.stack && S.stack > .5, hrs = Math.max(0, Math.round((S.ta - 12) * 1.6));
    const stk = stkOn, LB2 = [{ at: [XM, -PL.r - .2, 1.3], text: 'the first plate', sub: 'never meets the drug', side: 'b', key: 9 }];
    if (!stk) for (let k = 1; k <= np; k++) LB2.push({ at: [X(k), -PL.r - .2, 1.3], text: (p.drug === 'none' ? 'no drug ' : 'drug ') + k, sub: k === 1 && !nar ? 'printed from the first plate' : null, side: 'b', key: 8 - k });
    else LB2.push({ at: [LBX, LBY + PL.r * .72, 1.6 + np * .62], text: 'the ' + np + ' plates, one on another', sub: 'lit from below', side: 't' });
    G.labels(g, S, LB2);
    if (!stkOn) G.handle(g, S, [S.ta < 6 ? XM : X(Math.min(np, Math.max(1, Math.floor((S.ta - 9) / 3 * np) + 1))), 0, 7.2], 'velvet');
    K0.header(g, stkOn && ph === 'read' ? (spots ? 'The ' + np + ' plates lie one on another: almost every colony falls on a colony of the plate below' : 'The plates lie one on another: not one colony grew on any of them') : ph === 'grow' ? 'Bacteria grow into a lawn on the first plate: about ' + fmtBig(p.cells) + ' cells, none of them yet met any drug' : ph === 'press' ? 'The velvet is pressed on the lawn: it picks up cells from every point of the plate' : ph === 'print' ? 'Printing plate ' + clamp(Math.floor((S.ta - 9) / 3 * np) + 1, 1, np) + ' of ' + np + ': the same pattern of cells, stamped again' : ph === 'night' ? 'Overnight on the drug: nearly every cell stops' : p.drug === 'none' ? 'With no drug in the jelly every print grows a full lawn' : spots ? 'Each drug plate grew colonies — and they stand at the same places on every plate' : 'No colony grew on any drug plate',
      (p.rate === 'none' ? 'no copying mistakes' : p.rate === 'x10' ? 'a strain that makes ten times the usual copying mistakes' : 'the usual rate of copying mistakes') + ' · ' + fmtBig(p.cells) + ' cells · ' + (ph === 'read' || ph === 'night' ? hrs + ' h of growth' : 'plates 9 cm across'));
  }
  const fmtBig = v => v >= 1e9 ? (v / 1e9).toFixed(v < 1e10 ? 1 : 0).replace('.0', '') + ' billion' : v >= 1e6 ? (v / 1e6).toFixed(v < 1e7 ? 1 : 0).replace('.0', '') + ' million' : String(v);

  /* ============================================================
     HANDS
     ============================================================ */
  function drawStage(S, g) { ({ change: drawChange, outcomes: drawOutcomes, source: drawSource })[S.p.setup](S, g); }
  function along(S, a, b, e) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); }
  function onDrag(S, e) {
    const p = S.p; if (p.setup === 'outcomes' && e.id === 'o2') { const a = oxX(S, 0), b = oxX(S, 21); p.o2 = Math.round(oxOf(along(S, [a, -.9, -13.2], [b, -.9, -13.2], e)) * 2) / 2; }
    if (p.setup === 'change' && e.id === 'pos') { const RL = lay(S).RL, v = clamp(Math.round(along(S, [-RL, -.13, ZR + .02], [RL, -.13, ZR + .02], e) * 444 + .5), 1, 444); if (v !== p.pos) { p.pos = p.kind === 'out' ? Math.min(v, 445 - p.nOut) : v; setup(S); } }
  }

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const DEF = { setup: 'change', kind: 'swap', pos: 20, base: 'T', nOut: 1, speed: 'true', ghost: true, tube1: 'TT', tube2: 'AT', o2: 4, test: 'flow', seed: 5, cells: 1e9, rate: 'usual', drug: 'full', plates: 3, turn: 0, stack: false }, preset = o => Object.assign({}, DEF, o), is = v => S => S.p.setup === v;
  L.register({
    id: 'g8f-mutations', grade: 8, unit: '8F', topics: ['F1'], subject: 'biology', name: 'The Mutation Lab', chapter: 'Evolution and Sustaining Biodiversity', exams: ['NGSS MS-LS3-1', 'CAST'], weight: 'Unit anchor', is3D: true, bloom: false, autoplay: true,
    lede: 'Change one letter of a real gene and stand inside the machine that reads it.',
    params: preset({}), presets: [{ name: 'Letter 20: A to T', params: preset({}) }],
    controls: [{ group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: [{ value: 'change', label: 'Change one letter', teaches: ['F1.1'] }, { value: 'outcomes', label: 'Good, bad or neither?', teaches: ['F1.2'] }, { value: 'source', label: 'Before the need, or because of it?', teaches: ['F1.4'] }] }] },
      { group: 'The plates', when: is('source'), items: [{ key: 'cells', type: 'select', label: 'Cells grown', restructure: true, options: [{ value: 1e6, label: 'a million' }, { value: 1e8, label: 'a hundred million' }, { value: 1e9, label: 'a billion' }] }, { key: 'rate', type: 'select', label: 'Copying mistakes', restructure: true, options: [{ value: 'none', label: 'none (imagined)' }, { value: 'usual', label: 'the usual rate' }, { value: 'x10', label: 'ten times the usual' }] }, { key: 'drug', type: 'select', label: 'In the printed plates', restructure: true, options: [{ value: 'full', label: 'the drug' }, { value: 'none', label: 'no drug' }] }, { key: 'plates', label: 'Plates printed', min: 1, max: 4, step: 1, unit: '', restructure: true }, { key: 'turn', label: 'Velvet turned', min: 0, max: 90, step: 15, unit: '°' }, { key: 'stack', type: 'toggle', label: 'Lay the plates one on another' }] },
      { group: 'Your change', when: is('change'), items: [{ key: 'pos', label: 'Letter', min: 1, max: 444, step: 1, unit: 'of 444', restructure: true }, { key: 'kind', type: 'select', label: 'Edit', restructure: true, options: [{ value: 'swap', label: 'swap it' }, { value: 'out', label: 'take out' }, { value: 'in', label: 'put one in' }] }, { key: 'base', type: 'select', label: 'New letter', restructure: true, when: S => S.p.kind !== 'out', options: BASES.map(b => ({ value: b, label: b })) }, { key: 'nOut', label: 'How many out', min: 1, max: 3, step: 1, unit: 'letters', restructure: true, when: S => S.p.kind === 'out' }] },
      { group: 'The builder', when: is('change'), items: [{ key: 'speed', type: 'select', label: 'Speed', options: [{ value: 'true', label: 'as in life' }, { value: 'x3', label: '3 times faster' }, { value: 'slow', label: 'one bead a second' }] }, { key: 'ghost', type: 'toggle', label: 'Usual chain beside it' }] }],
    setup, step, drawStage, onDrag, plots: [], readouts: () => [], problems: [], walkthrough: [], quiz: [], notes: ''
  });
})();
