import type { MsLab } from "../msLabs";

/** Grade 7 Unit B labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_7B: MsLab[] = [
  {
    id: "g7b-change-detective", grade: 7, unit: "B", topics: ["B1", "B2"], subject: "chemistry",
    name: "The Change Detective — Physical Change, Chemical Change and the Evidence",
    setups: [
      { value: "physical", label: "Same stuff?", teaches: ["B1.1"] },
      { value: "chemical", label: "New stuff", teaches: ["B1.2", "B2.5"] },
      { value: "signs", label: "Signs", teaches: ["B2.1"] },
      { value: "confusing", label: "Look-alikes", teaches: ["B1.3", "B2.4", "B1.1"] },
      { value: "properties", label: "Before and after", teaches: ["B1.4", "B2.2"] },
      { value: "reversible", label: "Can it go back?", teaches: ["B1.5"] },
      { value: "unknown", label: "Crack the case", teaches: ["B2.3", "B2.5", "B2.4"] },
    ],
  },
  {
    id: "g7b-mass-balance", grade: 7, unit: "B", topics: ["B3"], subject: "chemistry",
    name: "The Conservation of Mass Balance — Where Did the Grams Go?",
    setups: [
      { value: "closed", label: "Seal it", teaches: ["B3.1", "B3.2"] },
      { value: "open", label: "Burn it", teaches: ["B3.2"] },
      { value: "atoms", label: "Count atoms", teaches: ["B3.3"] },
      { value: "why", label: "Break the law", teaches: ["B3.4"] },
      { value: "apply", label: "Balance the book", teaches: ["B3.5"] },
    ],
  },
  {
    id: "g7b-heating-curves", grade: 7, unit: "B", topics: ["B4"], subject: "chemistry",
    name: "Heating Curves and Particle Forces — Where Is the Energy Going?",
    setups: [
      { value: "motion", label: "Be the heater", teaches: ["B4.1"] },
      { value: "forces", label: "Pull one off", teaches: ["B4.2"] },
      { value: "read", label: "Drive the curve", teaches: ["B4.3"] },
      { value: "plateau", label: "The stuck thermometer", teaches: ["B4.4"] },
      { value: "predict", label: "Draw it first", teaches: ["B4.5"] },
    ],
  },
  {
    id: "g7b-materials-refinery", grade: 7, unit: "B", topics: ["B5"], subject: "chemistry",
    name: "The Materials Refinery — What Was This Before?",
    setups: [
      { value: "plastics", label: "Oil to bottle", teaches: ["B5.1"] },
      { value: "metals", label: "Rock to zip", teaches: ["B5.2"] },
      { value: "medicines", label: "Thread and pill", teaches: ["B5.3"] },
      { value: "costbenefit", label: "Wrap it?", teaches: ["B5.4"] },
      { value: "compare", label: "Which bag?", teaches: ["B5.5"] },
    ],
  },
  {
    id: "g7b-pack-design", grade: 7, unit: "B", topics: ["B6"], subject: "chemistry",
    name: "Hand Warmer and Cold Pack Design — Make One for a Real Person",
    setups: [
      { value: "criteria", label: "Who is it for?", teaches: ["B6.1"] },
      { value: "process", label: "Pick a change", teaches: ["B6.2"] },
      { value: "data", label: "Pop and log", teaches: ["B6.3"] },
      { value: "modify", label: "Fix one thing", teaches: ["B6.4"] },
      { value: "report", label: "Hand it over", teaches: ["B6.5"] },
    ],
  },
];
