import type { MsLab } from "../msLabs";

/** Grade 8 Unit F, labs 4 to 6 (docs/BATCH_PLAN.md): kept apart from g8f.ts so two lanes can work at once. */
export const LABS_8F4: MsLab[] = [
  {
    id: "g8f-selection", grade: 8, unit: "F", topics: ["F4"], subject: "biology",
    name: "Natural Selection",
    setups: [
      { value: "vsh", label: "What does it take for a kind to change?", teaches: ["F4.1"] },
      { value: "case", label: "The drought of 1977: who is left?", teaches: ["F4.2"] },
      { value: "differential", label: "Be the bird: hunt moths on an oak", teaches: ["F4.3"] },
      { value: "populations", label: "Did the birds grow bigger beaks?", teaches: ["F4.4"] },
      { value: "explain", label: "Four islands, one graph: prove the cause", teaches: ["F4.5"] },
    ],
  },
];
