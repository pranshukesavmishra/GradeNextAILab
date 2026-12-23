import type { MsLab } from "../msLabs";

/** Grade 8 Unit C labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_8C: MsLab[] = [
  {
    id: "g8c-electric-force", grade: 8, unit: "C", topics: ["C1", "C2"], subject: "physics",
    name: "The Electric Force Bench",
    setups: [
      { value: "contact", label: "The push that stays behind: contact forces", teaches: ["C1.1"] },
      { value: "noncontact", label: "A moon the size of a pea: a force across a gap", teaches: ["C1.2"] },
      { value: "sort", label: "The gap test: touch or no touch?", teaches: ["C1.3"] },
      { value: "attract", label: "Three sealed balls: attract and repel", teaches: ["C1.4"] },
      { value: "field", label: "Inside the invisible: the field", teaches: ["C1.5"] },
      { value: "charge", label: "Rub a rod: where does charge come from?", teaches: ["C2.1"] },
      { value: "questions", label: "Slice the cloud: ask data a fair question", teaches: ["C2.2"] },
      { value: "distance", label: "Coulomb’s twisting wire: force and distance", teaches: ["C2.3"] },
      { value: "magnitude", label: "Make a ball float: force and charge", teaches: ["C2.4"] },
      { value: "lightning", label: "Ride the bolt: lightning", teaches: ["C2.5"] },
    ],
  },
  {
    id: "g8c-magnets", grade: 8, unit: "C", topics: ["C3"], subject: "physics",
    name: "Magnets and Electromagnets",
    setups: [
      { value: "poles", label: "Hunt for a single pole: saw a magnet", teaches: ["C3.1"] },
      { value: "materials", label: "The crowd inside a nail: what is magnetic?", teaches: ["C3.2"] },
      { value: "current", label: "Bend the wire: current makes a field", teaches: ["C3.3"] },
      { value: "build", label: "Wind an electromagnet, then lift a car", teaches: ["C3.4"] },
      { value: "earth", label: "The magnet you stand on: Earth’s field", teaches: ["C3.5"] },
    ],
  },
  {
    id: "g8c-gravity-fields", grade: 8, unit: "C", topics: ["C4", "C5"], subject: "physics",
    name: "Gravity and Fields",
    setups: [
      { value: "attractive", label: "A cloud of rubble: does gravity pull or push?", teaches: ["C4.1"] },
      { value: "massdistance", label: "A tower taller than the Earth", teaches: ["C4.2"] },
      { value: "unnoticed", label: "The night Cavendish weighed a whisper", teaches: ["C4.3"] },
      { value: "massweight", label: "The honest shop, on five worlds", teaches: ["C4.4"] },
      { value: "apply", label: "The thing in the middle: black holes", teaches: ["C4.5"] },
      { value: "field", label: "Fall through the Earth", teaches: ["C5.1"] },
      { value: "map", label: "Find it without seeing it: map a field", teaches: ["C5.2"] },
      { value: "evidence", label: "The haunted compass: mend the test", teaches: ["C5.3"] },
      { value: "energy", label: "Past Jupiter: energy in a field", teaches: ["C5.4"] },
      { value: "unify", label: "Switch off a field", teaches: ["C5.5"] },
    ],
  },
];
