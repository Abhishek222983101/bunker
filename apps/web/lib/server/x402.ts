// x402 seller (ARCH §9.2, P2.3). One wrapper for every paid route:
//   validate input for free (bad input → 4xx, never a 402) → 402 with requirements → verify → work() → settle
//   (withX402 settles only when work() returns < 400) → 200 + PAYMENT-RESPONSE → after(): books row, report row,
//   HCS anchor, SLH-DSA countersign. Nothing is recorded unless money moved.
import "server-only";
import { after, connection, type NextRequest, NextResponse } from "next/server";
import { HTTPFacilitatorClient } from "@x402/core/server";
import { decodePaymentResponseHeader } from "@x402/core/http";
import { ExactHederaScheme } from "@x402/hedera/exact/server";
import { withX402, x402ResourceServer } from "@x402/next";
import { bazaarResourceServerExtension, declareDiscoveryExtension } from "@x402/extensions/bazaar";
import { db } from "@bunker/db";
import { market } from "@bunker/agents";
import { readRegistry } from "@bunker/hedera/registry";
import { BLOCKY402, USDC, X402_NETWORK } from "@bunker/hedera/constants";

let server: x402ResourceServer | null = null;
const resourceServer = () =>
  (server ??= new x402ResourceServer(new HTTPFacilitatorClient({ url: process.env.X402_FACILITATOR_URL || BLOCKY402.url }))
    .register(X402_NETWORK, new ExactHederaScheme())
    .registerExtension(bazaarResourceServerExtension));

let deskId: Promise<string> | null = null;
export const sellerAccount = () =>
  (deskId ??= readRegistry(db()).then((r) => {
    const id = r.accounts.desk?.id;
    if (!id) throw new Error("desk account missing from registry");
    return id;
  }));

export type Settlement = { tx: string; payer: string; amount: bigint; payTo: string; network: string };

export type PaidRoute<I, O> = {
  path: string;                         // e.g. "/api/x402/check"
  price: bigint;                        // USDC micro-units (the default)
  /** When set, the live price from kv `price.<id>` (adaptive pricing, PE.8) replaces `price`. */
  priceId?: "check" | "threat" | "notary" | "watch";
  description: string;
  tags: string[];
  discovery: { input?: Record<string, unknown>; inputSchema?: Record<string, unknown>; output: { example: unknown; schema?: Record<string, unknown> } };
  /** Free validation. Return a Response to stop before asking for payment. */
  prepare: (req: NextRequest) => Promise<I | Response> | I | Response;
  /** The paid work. Return { status } ≥ 400 to refuse without settling. */
  work: (input: I, req: NextRequest) => Promise<{ status?: number; body: O }>;
  /** Runs in after() once settlement succeeded. */
  record?: (ctx: { input: I; body: O; settlement: Settlement; req: NextRequest }) => Promise<void>;
};

export function paidRoute<I, O>(cfg: PaidRoute<I, O>) {
  return async function GET(req: NextRequest): Promise<Response> {
    await connection();
    const input = await cfg.prepare(req);
    if (input instanceof Response) return input;
    const payTo = await sellerAccount();
    const price = cfg.priceId ? await market.livePrice(cfg.priceId, db()) : cfg.price;
    let produced: O | undefined;
    const handler = async (r: NextRequest) => {
      const out = await cfg.work(input as I, r);
      produced = out.body;
      return NextResponse.json(out.body as object, { status: out.status ?? 200, headers: { "cache-control": "no-store" } });
    };
    const wrapped = withX402(
      handler,
      { [cfg.path]: {
        accepts: { scheme: "exact", network: X402_NETWORK, payTo, price: { asset: USDC.id, amount: price.toString() }, maxTimeoutSeconds: 120 },
        description: cfg.description,
        mimeType: "application/json",
        serviceName: "Bunker",
        tags: cfg.tags,
        extensions: declareDiscoveryExtension({ ...(cfg.discovery.input ? { input: cfg.discovery.input } : {}), ...(cfg.discovery.inputSchema ? { inputSchema: cfg.discovery.inputSchema } : {}), output: cfg.discovery.output }),
      } },
      resourceServer(),
    );
    const res = await wrapped(req);
    const header = res.headers.get("PAYMENT-RESPONSE");
    if (res.status === 200 && header && produced !== undefined && cfg.record) {
      const s = decodePaymentResponseHeader(header);
      if (s.success && s.transaction) {
        const settlement: Settlement = { tx: s.transaction, payer: s.payer ?? "unknown", amount: BigInt(s.amount ?? price), payTo, network: s.network };
        const body = produced;
        after(() => cfg.record!({ input: input as I, body, settlement, req }).catch((e) => console.error(`[x402] record ${cfg.path}`, e)));
      }
    }
    return res;
  };
}

export const badRequest = (code: string, detail: string, status = 400) => NextResponse.json({ error: { code, detail } }, { status });
