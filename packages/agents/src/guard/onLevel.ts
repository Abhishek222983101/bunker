// P8.2: what the guard does when the threat level rises. Steps are injected (`Runners`) so the same orchestration serves the laptop CLI,
// the web routes and the tests. L1 rotate; L2 tighten the CFO caps; L3: fire the committed exit, lock the fleet down, set ENS to
// evacuating (these three run together), then ring the owner. Each step is idempotent within a run and records its own proof.
import { Recorder, runStep, type StepOut } from "./drill-state.ts";

export type Runners = {
  rotate: () => Promise<StepOut>;
  tighten: () => Promise<StepOut>;
  exit: () => Promise<StepOut>;
  lockdown: () => Promise<StepOut>;
  ens: () => Promise<StepOut>;
  alert: () => Promise<StepOut>;
};

export async function onLevel(level: number, r: Partial<Runners>, rec: Recorder, o: { force?: boolean } = {}): Promise<void> {
  const run = (id: keyof Runners) => (r[id] ? runStep(rec, id, r[id]!, o) : Promise.resolve(undefined));
  if (level >= 1) await run("rotate");
  if (level >= 2) await run("tighten");
  if (level >= 3) {
    await Promise.all([run("exit"), run("lockdown"), run("ens")]);
    await run("alert");
  }
}
