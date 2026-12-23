import type { MsLab } from "../msLabs";

/** Grade 8 Unit B labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_8B: MsLab[] = [
  {
    id: "g8b-launcher", grade: 8, unit: "B", topics: ["B1", "B2"], subject: "physics",
    name: "The Energy Launcher — Motion and Stored Energy",
    setups: [
      { value: "mass", label: "Same speed, heavier ball", teaches: ["B1.1"] },
      { value: "speed", label: "Same ball, faster and faster", teaches: ["B1.2"] },
      { value: "curve", label: "Land on the chalk line", teaches: ["B1.4"] },
      { value: "why", label: "Why speed counts so much", teaches: ["B1.3"] },
      { value: "crash", label: "Only 5 mph over", teaches: ["B1.5"] },
      { value: "gravity", label: "The drop tower on four worlds", teaches: ["B2.1"] },
      { value: "elastic", label: "The spring catapult", teaches: ["B2.2"] },
      { value: "system", label: "Whose energy is it?", teaches: ["B2.3"] },
      { value: "arrangement", label: "A flat track with a hill", teaches: ["B2.4"] },
      { value: "tradeoff", label: "The bungee sandbag", teaches: ["B2.5"] },
    ],
  },
];
