// The phone's local policy (ARCH §9.8): a transfer is signable only to an exit this phone created, otherwise it needs a typed confirmation.
import type { CeremonyRequest } from "./payload";
import type { ScheduleView } from "./decode";

export type Verdict =
  | { t: "ok"; exit: 1 | 2 | null }
  | { t: "confirm"; expect: string; prompt: string }
  | { t: "refuse"; title: string; why: string };

const SLACK_MS = 5_000;

/** `sealed` are the phone's own exit addresses (from its seed). */
export function judge(req: CeremonyRequest, view: ScheduleView, sealed: string[], now = Date.now()): Verdict {
  if (now > view.validUntil.getTime()) return { t: "refuse", title: "This request has expired", why: "Its time window has passed. Ask the laptop for a new one." };
  if (req.exp > view.validUntil.getTime() + SLACK_MS) return { t: "refuse", title: "Window mismatch", why: "The request claims a longer window than the transaction allows." };
  if (!view.simple) return { t: "refuse", title: "Not a plain transfer", why: "This phone only signs one-to-one HBAR transfers. Denied automatically. Nothing was signed." };
  const idx = sealed.findIndex((s) => s.toLowerCase() === view.simple!.to.toLowerCase());
  if (req.kind === "exit.commit") {
    if (idx < 0) return { t: "refuse", title: "Not an exit I created", why: "Denied automatically. Nothing was signed." };
    return { t: "ok", exit: (idx + 1) as 1 | 2 };
  }
  if (req.kind === "proposal") {
    if (idx >= 0) return { t: "ok", exit: (idx + 1) as 1 | 2 };
    const to = view.simple.to;
    const tail = to.slice(-4);
    return { t: "confirm", expect: tail, prompt: "This is not one of your exits." };
  }
  return { t: "refuse", title: "Wrong request type", why: "Not a transfer request." };
}
