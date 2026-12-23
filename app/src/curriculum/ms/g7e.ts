import type { MsLab } from "../msLabs";

/** Grade 7 Unit E labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_7E: MsLab[] = [
  {
    id: "g7e-rock-cycle", grade: 7, unit: "E", topics: ["E1"], subject: "earth",
    name: "The Rock Cycle Machine",
    setups: [
      { value: "igneous", label: "One melt, two homes", teaches: ["E1.1"] },
      { value: "sedimentary", label: "Pour, bury, glue", teaches: ["E1.2"] },
      { value: "metamorphic", label: "Push from the side", teaches: ["E1.3"] },
      { value: "identify", label: "Nine stones, one clue", teaches: ["E1.4"] },
      { value: "energy", label: "One crystal, two engines", teaches: ["E1.5"] },
    ],
  },
];
