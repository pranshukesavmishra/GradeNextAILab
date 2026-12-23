import type { MsLab } from "../msLabs";

/** Grade 8 Unit F labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_8F: MsLab[] = [
  {
    id: "g8f-mutations", grade: 8, unit: "F", topics: ["F1"], subject: "biology",
    name: "The Mutation Lab",
    setups: [
      { value: "change", label: "Change one letter", teaches: ["F1.1"] },
      { value: "outcomes", label: "Good, bad or neither?", teaches: ["F1.2"] },
      { value: "source", label: "Before the need, or because of it?", teaches: ["F1.4"] },
      { value: "neutral", label: "Why most changes do nothing", teaches: ["F1.3"] },
      { value: "trace", label: "Trace a trait to its letter", teaches: ["F1.5"] },
    ],
  },
  {
    id: "g8f-fossils", grade: 8, unit: "F", topics: ["F2"], subject: "biology",
    name: "The Fossil Record",
    setups: [
      { value: "formation", label: "How a fossil forms", teaches: ["F2.1"] },
      { value: "order", label: "Dig a cliff, layer by layer", teaches: ["F2.2"] },
      { value: "transitional", label: "Three fins and a wrist", teaches: ["F2.3"] },
      { value: "timescale", label: "A walk through deep time", teaches: ["F2.4"] },
      { value: "analyze", label: "The museum's drawers", teaches: ["F2.5"] },
    ],
  },
];
