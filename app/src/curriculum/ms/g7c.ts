import type { MsLab } from "../msLabs";

/** Grade 7 Unit C labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_7C: MsLab[] = [
  {
    id: "g7c-photosynthesis", grade: 7, unit: "C", topics: ["C1", "C2"], subject: "biology",
    name: "The Photosynthesis Chamber",
    setups: [
      { value: "room", label: "Sealed room", teaches: ["C1.1", "C1.2"] },
      { value: "spot", label: "Light spot", teaches: ["C1.3"] },
      { value: "atoms", label: "Atom builder", teaches: ["C1.4"] },
      { value: "leaf", label: "Inside a leaf", teaches: ["C1.5", "C1.1", "C1.2"] },
      { value: "willow", label: "The willow", teaches: ["C2.1", "C2.2", "C2.3"] },
      { value: "fair", label: "Fair test", teaches: ["C2.4", "C2.5"] },
    ],
  },
];
