import type { MsLab } from "../msLabs";

/** Grade 8 Unit A labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_8A: MsLab[] = [
  {
    id: "g8a-motion-track", grade: 8, unit: "A", topics: ["A1", "A2"], subject: "physics",
    name: "The Motion Track",
    setups: [
      { value: "rover", label: "Two roads on Mars: distance and displacement", teaches: ["A1.1", "A1.2"] },
      { value: "ribbon", label: "A lift that draws its own graph", teaches: ["A1.3"] },
      { value: "frames", label: "One ball, two paths: the moving train", teaches: ["A1.4"] },
      { value: "pass", label: "Race your own average over a mountain", teaches: ["A1.5"] },
      { value: "area", label: "Build a journey out of blocks", teaches: ["A2.2", "A2.5"] },
      { value: "drop", label: "Fall 132 metres, with or without air", teaches: ["A2.1", "A2.3"] },
      { value: "brake", label: "Can you stop inside your own headlights?", teaches: ["A2.4"] },
    ],
  },
];
