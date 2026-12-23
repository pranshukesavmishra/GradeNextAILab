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
      { value: "rink", label: "How far will one push take it?", teaches: ["A3.1", "A3.4"] },
      { value: "piano", label: "A grand piano on a rope: draw its forces", teaches: ["A3.2", "A3.3"] },
      { value: "cloth", label: "The tablecloth trick, slowed fifty times", teaches: ["A3.1", "A3.5"] },
      { value: "van", label: "The van stops. What stops you?", teaches: ["A3.5"] },
      { value: "pods", label: "Pushing cargo where a scale reads zero", teaches: ["A4.2"] },
      { value: "sleds", label: "A graph made of sleds: plan a fair test", teaches: ["A4.1", "A4.3"] },
      { value: "gap", label: "Race your own prediction", teaches: ["A4.4"] },
      { value: "robot", label: "The robot that reads only your report", teaches: ["A4.5"] },
    ],
  },
  {
    id: "g8a-collisions", grade: 8, unit: "A", topics: ["A5", "A6"], subject: "physics",
    name: "Collisions and the Third Law",
    setups: [
      { value: "throw", label: "What does a rocket push against?", teaches: ["A5.1", "A5.2"] },
      { value: "couple", label: "If the wagon pulls back as hard, how does a train start?", teaches: ["A5.2"] },
      { value: "ram", label: "Heavy meets light: who feels the bigger push?", teaches: ["A5.3"] },
      { value: "crumple", label: "Is a stronger front a safer front?", teaches: ["A6.2", "A5.4"] },
      { value: "build", label: "The workshop: limits, aims and a front of your own", teaches: ["A6.1", "A6.3", "A5.4"] },
      { value: "trial", label: "Three designs, one wall", teaches: ["A5.5", "A6.4"] },
      { value: "promise", label: "Sign for it: the best design and its price", teaches: ["A6.5", "A5.5"] },
    ],
  },
];
