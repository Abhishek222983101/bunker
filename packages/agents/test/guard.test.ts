import { describe, expect, it } from "vitest";
import { Recorder, freshState, onLevel, runStep, STEP_IDS } from "../src/guard/index.ts";

const fresh = () => new Recorder(freshState(), undefined as never, false);
const counter = () => { const n: Record<string, number> = {}; const mk = (id: string, out: object = {}) => async () => { n[id] = (n[id] ?? 0) + 1; return { detail: id, ...out }; }; return { n, mk }; };

describe("guard level reactions (P8.2)", () => {
  it("lists every step id of the drill contract", () => {
    expect(STEP_IDS).toEqual(["level", "rotate", "tighten", "exit", "lockdown", "ens", "alert", "owner-cancel", "regrow"]);
    expect(freshState().drill).toBe(true);
  });
  it("L1 rotates only; L2 adds the caps; L3 adds exit, lockdown, ENS and the alert", async () => {
    const { n, mk } = counter();
    const r = { rotate: mk("rotate"), tighten: mk("tighten"), exit: mk("exit"), lockdown: mk("lockdown"), ens: mk("ens"), alert: mk("alert") };
    const a = fresh(); await onLevel(1, r, a);
    expect(Object.keys(n)).toEqual(["rotate"]);
    await onLevel(2, r, a);
    expect(Object.keys(n).sort()).toEqual(["rotate", "tighten"]);
    await onLevel(3, r, a);
    expect(a.state.steps.filter((s) => s.status === "done").map((s) => s.id).sort()).toEqual(["alert", "ens", "exit", "lockdown", "rotate", "tighten"]);
  });
  it("each step is idempotent within a run: a second L3 does nothing again", async () => {
    const { n, mk } = counter();
    const r = { rotate: mk("rotate"), tighten: mk("tighten"), exit: mk("exit"), lockdown: mk("lockdown"), ens: mk("ens"), alert: mk("alert") };
    const a = fresh(); await onLevel(3, r, a); await onLevel(3, r, a);
    expect(Object.values(n).every((c) => c === 1)).toBe(true);
  });
  it("a failing step is marked failed and does not stop the others; needs_owner is kept; the alert still rings", async () => {
    const { n, mk } = counter();
    const a = fresh();
    await onLevel(3, { rotate: mk("rotate"), tighten: mk("tighten"), exit: mk("exit", { status: "needs_owner" }), lockdown: async () => { throw new Error("stale"); }, ens: mk("ens"), alert: mk("alert") }, a);
    const st = Object.fromEntries(a.state.steps.map((s) => [s.id, s.status]));
    expect(st).toMatchObject({ exit: "needs_owner", lockdown: "failed", ens: "done", alert: "done" });
    expect(a.step("lockdown").detail).toBe("stale");
    expect(n.alert).toBe(1);
  });
  it("runStep records proofs and never throws", async () => {
    const a = fresh();
    await runStep(a, "ens", async () => ({ detail: "ok", proofs: [{ label: "tx", url: "https://x" }] }));
    expect(a.step("ens")).toMatchObject({ status: "done", proofs: [{ label: "tx", url: "https://x" }] });
  });
});
