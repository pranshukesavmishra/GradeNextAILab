import type { MsLab } from "../msLabs";

/** Grade 6 Unit F labs, in lab order (docs/BATCH_PLAN.md). One file per unit so units can be built in parallel. */
export const LABS_6F: MsLab[] = [
  {
    id: "g6f-energy-balance", grade: 6, unit: "F", topics: ["F1", "F3"], subject: "earth",
    name: "Earth’s Energy Balance — Sunlight In, Heat Out",
    setups: [
      { value: "budget", label: "Energy in, energy out", teaches: ["F1.1", "F1.2"] },
      { value: "tyndall", label: "Tyndall’s tube: which gases stop heat?", teaches: ["F3.1", "F1.3"] },
      { value: "jars", label: "The jar demonstration — and Wood’s test", teaches: ["F1.3"] },
      { value: "feedback", label: "Ice, vapour and clouds: feedbacks", teaches: ["F1.4", "F1.5"] },
      { value: "causes", label: "What warmed the world since 1850?", teaches: ["F3.2", "F3.3", "F3.4"] },
      { value: "timescales", label: "Fast changes and slow ones", teaches: ["F3.5"] },
    ],
  },
  {
    id: "g6f-climate-record", grade: 6, unit: "F", topics: ["F2", "F4"], subject: "earth",
    name: "Reading the Climate Record — How We Know",
    setups: [
      { value: "icecore", label: "Ice cores: air from the past", teaches: ["F2.1", "F4.1"] },
      { value: "rings", label: "Tree rings and coral bands", teaches: ["F2.2"] },
      { value: "thermo", label: "Thermometers around the world", teaches: ["F2.3", "F2.4"] },
      { value: "sealevel", label: "The tide gauge", teaches: ["F2.4"] },
      { value: "melt", label: "Which ice raises the sea?", teaches: ["F2.4"] },
      { value: "keeling", label: "The Keeling curve", teaches: ["F2.5"] },
      { value: "cause", label: "What caused it? The balloon test", teaches: ["F4.1", "F4.3"] },
      { value: "graphs", label: "Reading a graph critically", teaches: ["F4.2", "F4.5"] },
      { value: "agree", label: "Six instruments, one question", teaches: ["F2.6", "F4.4"] },
    ],
  },
  {
    id: "g6f-living-systems", grade: 6, unit: "F", topics: ["F5"], subject: "earth",
    name: "Living Systems Under Warming",
    setups: [
      { value: "habitat", label: "A mountain warms: the pika", teaches: ["F5.1"] },
      { value: "resources", label: "Snow, river and trout", teaches: ["F5.2"] },
      { value: "growth", label: "Two growth chambers", teaches: ["F5.3"] },
      { value: "timing", label: "Oak, caterpillar, chick", teaches: ["F5.3"] },
      { value: "ranges", label: "Chasing a moving climate", teaches: ["F5.4"] },
      { value: "lizard", label: "A lizard’s working day", teaches: ["F5.4", "F5.5"] },
      { value: "coral", label: "A reef in a heatwave", teaches: ["F5.5"] },
    ],
  },
  {
    id: "g6f-mitigation", grade: 6, unit: "F", topics: ["F6"], subject: "earth",
    name: "The Mitigation Studio — Choosing What to Do",
    setups: [
      { value: "monitor", label: "When will we know it works?", teaches: ["F6.1"] },
      { value: "mitadapt", label: "A sea wall, or fewer emissions?", teaches: ["F6.2"] },
      { value: "define", label: "Cool a hot street", teaches: ["F6.3"] },
      { value: "compare", label: "Power for an island", teaches: ["F6.4"] },
      { value: "values", label: "Can a test settle it?", teaches: ["F6.5"] },
    ],
  },
];
