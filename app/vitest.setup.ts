import { beforeEach } from "vitest";

// Long model runs never let go of the worker, and the runner then takes it for dead ("Timeout calling onTaskUpdate").
// One breath before each test lets it report.
beforeEach(() => new Promise<void>((r) => setTimeout(r, 0)));
