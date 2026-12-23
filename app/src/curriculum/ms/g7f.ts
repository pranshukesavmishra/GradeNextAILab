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
];
