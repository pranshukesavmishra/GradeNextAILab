import type { MsLab } from "../msLabs";

/** Grade 8 Unit D labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_8D: MsLab[] = [
  {
    id: "g8d-waves", grade: 8, unit: "D", topics: ["D1"], subject: "physics",
    name: "Waves on a Rope, a Spring and a Tank",
    setups: [
      { value: "properties", label: "Measure a wave", teaches: ["D1.1"] },
      { value: "speed", label: "Race two waves", teaches: ["D1.2"] },
      { value: "energy", label: "Light lamps with waves", teaches: ["D1.3"] },
      { value: "types", label: "Which way does it move?", teaches: ["D1.4"] },
      { value: "data", label: "Read the sea floor", teaches: ["D1.5"] },
    ],
  },
];
