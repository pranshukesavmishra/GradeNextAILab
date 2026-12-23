import type { MsLab } from "../msLabs";

/** Grade 8 Unit D labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_8D: MsLab[] = [
  {
    id: "g8d-waves", grade: 8, unit: "D", topics: ["D1"], subject: "physics",
    name: "Waves on a Rope, a Spring and a Tank",
    setups: [
      { value: "properties", label: "Measure a wave", teaches: ["D1.1"] },
      { value: "speed", label: "Race two waves", teaches: ["D1.2"] },
      { value: "energy", label: "Light lamps with waves", teaches: ["D1.3"] },
      { value: "types", label: "Which way does it move?", teaches: ["D1.4"] },
      { value: "data", label: "Read the sea floor", teaches: ["D1.5"] },
    ],
  },
  {
    id: "g8d-light-matter", grade: 8, unit: "D", topics: ["D2"], subject: "physics",
    name: "Light Meets Matter",
    setups: [
      { value: "outcomes", label: "Where does the light go?", teaches: ["D2.1"] },
      { value: "model", label: "Dive: who took the red?", teaches: ["D2.2"] },
      { value: "colour", label: "Change the light, change the colour", teaches: ["D2.3"] },
      { value: "refraction", label: "Aim at the fish", teaches: ["D2.4"] },
      { value: "evidence", label: "Look under the painting", teaches: ["D2.5"] },
    ],
  },
  {
    id: "g8d-em-spectrum", grade: 8, unit: "D", topics: ["D3"], subject: "physics",
    name: "The Electromagnetic Spectrum",
    setups: [
      { value: "visible", label: "What can’t you see?", teaches: ["D3.1"] },
      { value: "order", label: "The well of sizes", teaches: ["D3.2"] },
      { value: "uses", label: "Which wave for the job?", teaches: ["D3.3"] },
      { value: "speed", label: "Race from the Moon", teaches: ["D3.4"] },
      { value: "energy", label: "Write with light", teaches: ["D3.5"] },
    ],
  },
  {
    id: "g8d-sound", grade: 8, unit: "D", topics: ["D4"], subject: "physics",
    name: "The Sound Lab",
    setups: [
      { value: "medium", label: "Take the air away", teaches: ["D4.1"] },
      { value: "pitchloud", label: "A note in fire", teaches: ["D4.2"] },
      { value: "speed", label: "One blow, heard twice?", teaches: ["D4.3"] },
      { value: "ear", label: "Walk inside an ear", teaches: ["D4.4"] },
      { value: "echo", label: "See with an echo", teaches: ["D4.5"] },
    ],
  },
  {
    id: "g8d-signals", grade: 8, unit: "D", topics: ["D5"], subject: "physics",
    name: "Analog and Digital Signals",
    setups: [
      { value: "encode", label: "A wave as numbers", teaches: ["D5.1"] },
      { value: "reliable", label: "A copy of a copy", teaches: ["D5.2"] },
      { value: "noise", label: "A message that mends itself", teaches: ["D5.3"] },
      { value: "compare", label: "Which radio to buy?", teaches: ["D5.4"] },
      { value: "device", label: "A photo from the Moon", teaches: ["D5.5"] },
    ],
  },
];
