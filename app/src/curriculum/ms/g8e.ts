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
  {
    id: "g8e-orbits", grade: 8, unit: "E", topics: ["E3"], subject: "earth",
    name: "Orbits, from a Cannon to the Galaxy",
    setups: [
      { value: "falling", label: "Newton’s cannon", teaches: ["E3.2"] },
      { value: "station", label: "Fall with the Space Station", teaches: ["E3.2"] },
      { value: "holding", label: "Switch gravity off", teaches: ["E3.1"] },
      { value: "sunmass", label: "Who pulls whom?", teaches: ["E3.3"] },
      { value: "small", label: "Throw a comet", teaches: ["E3.4"] },
      { value: "galaxy", label: "Find yourself in the Milky Way", teaches: ["E3.5"] },
    ],
  },
  {
    id: "g8e-scale", grade: 8, unit: "E", topics: ["E4"], subject: "earth",
    name: "The Scale of the Solar System",
    setups: [
      { value: "rover", label: "Stop the rover!", teaches: ["E4.1"] },
      { value: "au", label: "Say hello to a planet", teaches: ["E4.1"] },
      { value: "data", label: "Measure a planet from here", teaches: ["E4.2"] },
      { value: "impossible", label: "One honest scale", teaches: ["E4.3"] },
      { value: "compare", label: "Stand on eight worlds", teaches: ["E4.4"] },
      { value: "build", label: "Walk to Neptune", teaches: ["E4.5"] },
    ],
  },
];
