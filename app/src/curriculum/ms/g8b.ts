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
  {
    id: "g8b-energy-goes", grade: 8, unit: "B", topics: ["B3", "B4"], subject: "physics",
    name: "Where the Energy Goes — Collisions and Conservation",
    setups: [
      { value: "converted", label: "They hit, and stopped", teaches: ["B3.1"] },
      { value: "elastic", label: "Bouncy against squashy", teaches: ["B3.2", "B3.5"] },
      { value: "crash", label: "A car meets a wall", teaches: ["B3.3"] },
      { value: "safety", label: "What a helmet does", teaches: ["B3.4"] },
      { value: "conserved", label: "Can falling warm water?", teaches: ["B4.1"] },
      { value: "bounce", label: "How high is the next bounce?", teaches: ["B4.4"] },
      { value: "multistep", label: "A chain of machines", teaches: ["B4.2"] },
      { value: "dissipation", label: "Still here, but no use", teaches: ["B4.3"] },
      { value: "claim", label: "“It runs for ever”", teaches: ["B4.5"] },
    ],
  },
  {
    id: "g8b-trebuchet", grade: 8, unit: "B", topics: ["B5"], subject: "engineering",
    name: "The Trebuchet Studio — Model, Test, Improve",
    setups: [
      { value: "model", label: "Same machine, same throw?", teaches: ["B5.1"] },
      { value: "round1", label: "Round one: where does the axle go?", teaches: ["B5.2"] },
      { value: "modify", label: "It fell short. What next?", teaches: ["B5.3"] },
      { value: "tradeoff", label: "Which machine do I trust?", teaches: ["B5.4"] },
      { value: "round2", label: "Round two: the map of designs", teaches: ["B5.5"] },
    ],
  },
];
