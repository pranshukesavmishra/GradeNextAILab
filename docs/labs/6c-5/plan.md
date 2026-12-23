# 6C-5 builder's plan (from design.md, corrected by report.md)

One object travels through the lab: the student's cold box, on a shelf of four, with a letter and a paper tag.

| Tab (value) | Question asked | Release | Prediction options (function) |
|---|---|---|---|
| A coat for the ice (`materials`) | After 1½ hours at 43 °C, which ice is bigger? | pull the bar of the hot room | bare / coat / no real difference, 8 in 100 (`materials.race`) |
| Which bottles go bad? (`define`) | Which of your six will be spoiled? | pull the cover down | coldest / hottest / both ends / none (`define.tray`) |
| Cut, stack, shut the lid (`build`) | As many packs as fit: which wall keeps cold longest? | bar of the hot room | 2 / 4 / 6 / 8 cm / no difference (`predict.wall`) |
| Twelve hours on the road (`test`) | What will have spoiled a bottle by evening? | pull the strap | frost / warmth / one of each / nothing (`predict.first`) |
| Two boxes, three roads (`compare`) | Which box keeps its bottles safe further? | lift the gate | first / second / both arrive / neither (`predict.compare`) |
| One repair only (`redesign`) | Which repair adds the most hours to this box? | bar of the hot room | seams / wall / packs / white cover / about the same (`predict.repair`) |

Changes taken from the report: box 32 × 32 × 32 cm with a thick plug lid, hollow always 17 cm high; pass −20 °C for 24 h with cool water;
metal coat answer "no real difference"; rest 0 to 30 min, default 5, on blanket, wood, metal plate or tub; loose seam 2 mm, taped 0.2 mm;
thermal scale −5 to 95 °C on the road; default road box 5 cm, 6 packs; hours with water packs are 20 to 30 % too long (say so in the notes);
walls of foam, wool, card, solid plastic or panel only; small basket (8 cm) as a real choice.

Words: "vaccine" (one constant), "rested", "heat sticker", "loose", "taped". No U-value, no W. Nothing on who should be vaccinated. No cooker anywhere.

Order: box and shelf → `build` → `test` → `redesign` → `materials` → `define` → `compare`.
