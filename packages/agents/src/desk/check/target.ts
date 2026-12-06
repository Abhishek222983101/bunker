// Target parsing. `0.0.N` is ambiguous (account or token) until the mirror answers, so parse returns the shape only.
export type Target =
  | { kind: "hedera"; id: string }          // resolved to account | token by the collector
  | { kind: "evm"; address: `0x${string}` }
  | { kind: "ens"; name: string };

export class TargetError extends Error {}

export function parseTarget(raw: string): Target {
  const s = raw.trim();
  if (/^0\.0\.\d{1,12}$/.test(s)) return { kind: "hedera", id: s };
  if (/^0x[0-9a-fA-F]{40}$/.test(s)) return { kind: "evm", address: s.toLowerCase() as `0x${string}` };
  if (/^([a-z0-9-]+\.)+eth$/i.test(s) && s.length <= 255) return { kind: "ens", name: s.toLowerCase() };
  throw new TargetError("target must be a Hedera id (0.0.N), an EVM address (0x…40 hex) or an ENS name (*.eth)");
}
