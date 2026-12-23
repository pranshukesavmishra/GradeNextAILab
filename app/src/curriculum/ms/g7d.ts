import type { MsLab } from "../msLabs";

/** Grade 7 Unit D labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_7D: MsLab[] = [
  {
    id: "g7d-populations", grade: 7, unit: "D", topics: ["D1"], subject: "biology",
    name: "Populations and Limits",
    setups: [
      { value: "limits", label: "Half a lake turned green", teaches: ["D1.1"] },
      { value: "capacity", label: "Start with 2, start with 200", teaches: ["D1.2"] },
      { value: "data", label: "Forty years of elk", teaches: ["D1.3"] },
      { value: "scarcity", label: "The island that was eaten", teaches: ["D1.4"] },
      { value: "competition", label: "Two kinds, one food", teaches: ["D1.5"] },
    ],
  },
  {
    id: "g7d-food-webs", grade: 7, unit: "D", topics: ["D2"], subject: "biology",
    name: "Food Webs and Energy Flow",
    setups: [
      { value: "roles", label: "It looks like a flower", teaches: ["D2.1"] },
      { value: "web", label: "Who holds up the forest?", teaches: ["D2.2"] },
      { value: "levels", label: "What level is your dinner?", teaches: ["D2.3"] },
      { value: "ten", label: "Where 100 units go", teaches: ["D2.4"] },
      { value: "pyramid", label: "How 4 grams feed 21", teaches: ["D2.5"] },
    ],
  },
  {
    id: "g7d-cycles", grade: 7, unit: "D", topics: ["D3"], subject: "biology",
    name: "Decomposers and Nutrient Cycles",
    setups: [
      { value: "cycling", label: "Corked since 1972", teaches: ["D3.1"] },
      { value: "decomposers", label: "Who eats a dead leaf?", teaches: ["D3.2"] },
      { value: "carbon", label: "Where did the ground go?", teaches: ["D3.3"] },
      { value: "nitrogen", label: "Can a tree eat a fish?", teaches: ["D3.4"] },
      { value: "together", label: "Eight people, one sealed world", teaches: ["D3.5"] },
    ],
  },
];
