import type { MsLab } from "../msLabs";

/** Grade 7 Unit E labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_7E: MsLab[] = [
  {
    id: "g7e-rock-cycle", grade: 7, unit: "E", topics: ["E1"], subject: "earth",
    name: "The Rock Cycle Machine",
    setups: [
      { value: "igneous", label: "One melt, two homes", teaches: ["E1.1"] },
      { value: "sedimentary", label: "Pour, bury, glue", teaches: ["E1.2"] },
      { value: "metamorphic", label: "Push from the side", teaches: ["E1.3"] },
      { value: "identify", label: "Nine stones, one clue", teaches: ["E1.4"] },
      { value: "energy", label: "One crystal, two engines", teaches: ["E1.5"] },
    ],
  },
  {
    id: "g7e-stream-table", grade: 7, unit: "E", topics: ["E2"], subject: "earth",
    name: "The Stream Table",
    setups: [
      { value: "physical", label: "Two boulders, one winter", teaches: ["E2.1"] },
      { value: "chemical", label: "Where did the rock go?", teaches: ["E2.2"] },
      { value: "agents", label: "River, wind, ice: one race", teaches: ["E2.3"] },
      { value: "deposit", label: "Carve a river, cut a delta", teaches: ["E2.4"] },
      { value: "soil", label: "Dig on both sides of the fence", teaches: ["E2.5"] },
    ],
  },
  {
    id: "g7e-fast-slow", grade: 7, unit: "E", topics: ["E3"], subject: "earth",
    name: "Fast and Slow Earth",
    setups: [
      { value: "fast", label: "Aim a rock from space", teaches: ["E3.1"] },
      { value: "slow", label: "Lift the sea floor", teaches: ["E3.2"] },
      { value: "layers", label: "Copy a cliff", teaches: ["E3.3"] },
      { value: "combine", label: "One shower, two worlds", teaches: ["E3.4"] },
      { value: "scale", label: "Six holes in Michigan", teaches: ["E3.5"] },
    ],
  },
  {
    id: "g7e-evidence", grade: 7, unit: "E", topics: ["E4"], subject: "earth",
    name: "The Evidence for Moving Plates",
    setups: [
      { value: "coasts", label: "Cut a continent out", teaches: ["E4.1"] },
      { value: "fossils", label: "Let 10,000 animals loose", teaches: ["E4.2"] },
      { value: "seafloor", label: "Open an ocean by hand", teaches: ["E4.3"] },
      { value: "data", label: "Bolt a receiver to rock", teaches: ["E4.4"] },
      { value: "history", label: "Take the young floor away", teaches: ["E4.5"] },
    ],
  },
  {
    id: "g7e-boundaries", grade: 7, unit: "E", topics: ["E5"], subject: "earth",
    name: "Plate Boundaries",
    setups: [
      { value: "divergent", label: "Pull a continent in two", teaches: ["E5.1"] },
      { value: "convergent", label: "Push two plates together", teaches: ["E5.2"] },
      { value: "transform", label: "Wind up a fault", teaches: ["E5.3"] },
      { value: "hazards", label: "Cut the glass Earth", teaches: ["E5.4"] },
      { value: "map", label: "One push, all round the edge", teaches: ["E5.5"] },
    ],
  },
  {
    id: "g7e-resources", grade: 7, unit: "E", topics: ["E6"], subject: "earth",
    name: "Where Resources Are",
    setups: [
      { value: "minerals", label: "Crack a hot mountain", teaches: ["E6.1"] },
      { value: "energy", label: "Shape a trap for oil", teaches: ["E6.2"] },
      { value: "groundwater", label: "Pump a valley, then rest", teaches: ["E6.3"] },
      { value: "renewable", label: "Five stores, five taps", teaches: ["E6.4"] },
      { value: "explain", label: "Five holes in a strange land", teaches: ["E6.5"] },
    ],
  },
];
