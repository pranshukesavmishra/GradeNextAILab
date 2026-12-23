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
];
