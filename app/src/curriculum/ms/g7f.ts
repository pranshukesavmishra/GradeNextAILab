import type { MsLab } from "../msLabs";

/** Grade 7 Unit F labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_7F: MsLab[] = [
  {
    id: "g7f-hazards", grade: 7, unit: "F", topics: ["F1"], subject: "engineering",
    name: "Hazards and Their Reach",
    setups: [
      { value: "geologic", label: "Earthquake and landslide", teaches: ["F1.1"] },
      { value: "weather", label: "Storm, fire and flood", teaches: ["F1.2"] },
      { value: "tsunami", label: "Tsunami: lift the sea floor", teaches: ["F1.3"] },
      { value: "california", label: "California: what reaches your town?", teaches: ["F1.4"] },
      { value: "reach", label: "How far, how long?", teaches: ["F1.5"] },
    ],
  },
  {
    id: "g7f-forecast", grade: 7, unit: "F", topics: ["F2"], subject: "engineering",
    name: "Forecasting and Early Warning",
    setups: [
      { value: "history", label: "The past: where and how often?", teaches: ["F2.1"] },
      { value: "probability", label: "A thousand futures", teaches: ["F2.2"] },
      { value: "maps", label: "Grow a hazard map", teaches: ["F2.3"] },
      { value: "warning", label: "Race a warning", teaches: ["F2.4"] },
      { value: "inform", label: "How high a wall?", teaches: ["F2.5"] },
    ],
  },
  {
    id: "g7f-shake-table", grade: 7, unit: "F", topics: ["F3", "F4", "F5"], subject: "engineering",
    name: "The Shake-Table Engineering Studio",
    setups: [
      { value: "problem", label: "What does “safe” mean?", teaches: ["F3.1", "F3.2", "F3.3", "F3.5"] },
      { value: "beat", label: "The beat of a building", teaches: ["F5.1"] },
      { value: "candidates", label: "Three ways to protect it", teaches: ["F3.4", "F4.1", "F4.3"] },
      { value: "recommend", label: "Choose, and be tested", teaches: ["F4.2", "F4.5"] },
      { value: "rounds", label: "One change at a time", teaches: ["F5.2", "F5.3", "F5.4"] },
      { value: "optimize", label: "Twenty-five at once", teaches: ["F4.4", "F5.5"] },
    ],
  },
];
