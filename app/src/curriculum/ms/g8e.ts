import type { MsLab } from "../msLabs";

/** Grade 8 Unit E labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_8E: MsLab[] = [
  {
    id: "g8e-orrery", grade: 8, unit: "E", topics: ["E1"], subject: "earth",
    name: "The Earth–Moon–Sun Orrery",
    setups: [
      { value: "cycle", label: "A month of Moons", teaches: ["E1.1"] },
      { value: "phases", label: "Make a phase", teaches: ["E1.2"] },
      { value: "eclipses", label: "Stand under an eclipse", teaches: ["E1.3"] },
      { value: "notmonthly", label: "Why not every month?", teaches: ["E1.4"] },
      { value: "tides", label: "Why does the sea rise and fall?", teaches: ["E1.5"] },
    ],
  },
  {
    id: "g8e-seasons", grade: 8, unit: "E", topics: ["E2"], subject: "earth",
    name: "Seasons",
    setups: [
      { value: "tilt", label: "Two suspects: lean or distance?", teaches: ["E2.1"] },
      { value: "angle", label: "One square metre of Sun", teaches: ["E2.2"] },
      { value: "hemispheres", label: "Two pins, one Earth", teaches: ["E2.3"] },
      { value: "solstice", label: "Trace the Sun on a dome", teaches: ["E2.4"] },
      { value: "model", label: "Build the seasons", teaches: ["E2.5"] },
    ],
  },
];
