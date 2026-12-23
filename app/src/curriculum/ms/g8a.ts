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
  {
    id: "g8a-newton-bench", grade: 8, unit: "A", topics: ["A3", "A4"], subject: "physics",
    name: "Newton’s Laws Bench",
    setups: [
      { value: "rink", label: "A floor that never stops you", teaches: ["A3.1", "A3.4"] },
      { value: "piano", label: "A grand piano on a rope: draw its forces", teaches: ["A3.2", "A3.3"] },
      { value: "cloth", label: "The tablecloth trick, slowed fifty times", teaches: ["A3.1", "A3.5"] },
      { value: "pods", label: "Pushing cargo where nothing has weight", teaches: ["A4.2"] },
      { value: "sleds", label: "A graph made of sleds: plan a fair test", teaches: ["A4.1", "A4.3"] },
      { value: "gap", label: "Race your own prediction", teaches: ["A4.4"] },
      { value: "robot", label: "The robot that reads only your report", teaches: ["A4.5"] },
    ],
  },
];
