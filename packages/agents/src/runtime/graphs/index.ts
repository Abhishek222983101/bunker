import { watchSpec } from "../../watch/graph.ts";
import { registerAgent, registeredAgents } from "../runs.ts";
import { cfoObserverSpec } from "./cfo-observer.ts";
import { deskSpec } from "./desk.ts";
import { guardSpec } from "./guard.ts";

export { watchSpec, deskSpec, guardSpec, cfoObserverSpec };
export * from "./guard.ts";
/** Registers the four default graphs. A graph already registered (lane C's CFO) is kept. */
export function registerDefaultGraphs() {
  const have = new Set(registeredAgents());
  for (const s of [watchSpec, deskSpec, guardSpec, cfoObserverSpec]) if (!have.has(s.agent)) registerAgent(s);
}
