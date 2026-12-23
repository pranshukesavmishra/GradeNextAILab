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
];
