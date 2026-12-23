import type { MsLab } from "../msLabs";

/** Grade 7 Unit A labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_7A: MsLab[] = [
  {
    id: "g7a-particle-detective", grade: 7, unit: "A", topics: ["A1"], subject: "chemistry",
    name: "The Particle Detective — Evidence That Matter Is Made of Particles",
    setups: [
      { value: "review", label: "The wandering gas", teaches: ["A1.1"] },
      { value: "sharper", label: "The missing millilitres", teaches: ["A1.2"] },
      { value: "evidence", label: "Is it alive?", teaches: ["A1.3"] },
      { value: "atoms", label: "What is in the bubbles?", teaches: ["A1.4"] },
      { value: "scale", label: "One drop, one layer", teaches: ["A1.5"] },
      { value: "cut", label: "Cut it to an atom", teaches: ["A1.5"] },
    ],
  },
];
