  function drawStage(S, g) { const R = window.__R; if (R && R.wtHeld) S.wtWas = true; camAt(S); DRAW[S.p.setup](S, g); }
  function onDrag(S, e) { void S; void e; }
