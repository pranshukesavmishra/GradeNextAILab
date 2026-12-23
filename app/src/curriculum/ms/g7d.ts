import type { MsLab } from "../msLabs";

/** Grade 7 Unit D labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_7D: MsLab[] = [
  {
    id: "g7d-populations", grade: 7, unit: "D", topics: ["D1"], subject: "biology",
    name: "Populations and Limits",
    setups: [
      { value: "limits", label: "One lake, cut in two", teaches: ["D1.1"] },
      { value: "capacity", label: "Start with 2, start with 200", teaches: ["D1.2"] },
      { value: "data", label: "Forty years of elk", teaches: ["D1.3"] },
      { value: "scarcity", label: "Reindeer on an island", teaches: ["D1.4"] },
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
      { value: "carbon", label: "The farm behind the levee", teaches: ["D3.3"] },
      { value: "nitrogen", label: "Can a tree eat a fish?", teaches: ["D3.4"] },
      { value: "together", label: "Eight people, one sealed world", teaches: ["D3.5"] },
    ],
  },
  {
    id: "g7d-interactions", grade: 7, unit: "D", topics: ["D4"], subject: "biology",
    name: "Interactions Among Organisms",
    setups: [
      { value: "compete", label: "The crowded rock", teaches: ["D4.1"] },
      { value: "symbiosis", label: "Three guests on a pine", teaches: ["D4.2"] },
      { value: "pattern", label: "A thorn tree and a coral", teaches: ["D4.3"] },
      { value: "shift", label: "The tree that sheltered a cactus", teaches: ["D4.4"] },
      { value: "populations", label: "Is it the lynx?", teaches: ["D4.5"] },
    ],
  },
  {
    id: "g7d-disruption", grade: 7, unit: "D", topics: ["D5"], subject: "biology",
    name: "Disruption and Succession",
    setups: [
      { value: "physical", label: "A fire under giants", teaches: ["D5.1"] },
      { value: "biological", label: "The stowaway", teaches: ["D5.2"] },
      { value: "argue", label: "Why are the foxes vanishing?", teaches: ["D5.3"] },
      { value: "succession", label: "An island is born", teaches: ["D5.4"] },
      { value: "timescales", label: "One stone, many dates", teaches: ["D5.5"] },
    ],
  },
  {
    id: "g7d-biodiversity", grade: 7, unit: "D", topics: ["D6"], subject: "biology",
    name: "Biodiversity and Ecosystem Services",
    setups: [
      { value: "services", label: "If nature sent a bill", teaches: ["D6.1"] },
      { value: "threats", label: "Two ways to cut a canyon", teaches: ["D6.2"] },
      { value: "solutions", label: "Fifty-five foxes", teaches: ["D6.3"] },
      { value: "evaluate", label: "Lions and ten lanes", teaches: ["D6.4"] },
      { value: "real", label: "Rice in summer, birds in winter", teaches: ["D6.5"] },
    ],
  },
];
