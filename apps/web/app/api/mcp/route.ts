// MCP (streamable HTTP) for agents: four free tools. Paid work stays on the x402 routes (the tools point there).
import { createMcpHandler } from "mcp-handler";
import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { db, reports, threatLevels } from "@bunker/db";
import { runCheck } from "@bunker/agents/check";
import { verifyEnvelope, fromB64, type Envelope } from "@bunker/core";
import { pqPublic } from "@bunker/hedera/keys";
import { PAYMENT, SERVICES, priceLabel, refreshLivePrices } from "@/lib/catalog";

const text = (v: unknown) => ({ content: [{ type: "text" as const, text: typeof v === "string" ? v : JSON.stringify(v, (_k, x) => (typeof x === "bigint" ? x.toString() : x), 2) }] });
const LABELS = ["calm", "watch", "prepare", "move now"];

const handler = createMcpHandler((server) => {
  server.registerTool("bunker_threat", {
    title: "Current post-quantum threat level",
    description: "Free: the current threat level (0 calm, 1 watch, 2 prepare, 3 move now) and when it was set. Reasons and the signed envelope are in the paid Threat feed.",
    inputSchema: {},
  }, async () => {
    const [r] = await db().select().from(threatLevels).orderBy(desc(threatLevels.createdAt)).limit(1);
    return text(r ? { level: r.level, label: LABELS[r.level], as_of: r.createdAt, bootstrap: (r.terms as { bootstrap?: boolean })?.bootstrap ?? false, full_feed: "/api/x402/threat ($0.001 USDC)" } : { level: null });
  });
  server.registerTool("bunker_check_preview", {
    title: "Check preview (grade only)",
    description: "Free: grade A–F and the headline risk for a Hedera account/token (0.0.N), EVM address or ENS name. The full report with evidence, fixes and a PQ signature is the paid Check.",
    inputSchema: { target: z.string().min(3).max(255).describe("0.0.N, 0x… or name.eth") },
  }, async ({ target }) => {
    try {
      const r = await runCheck(target);
      return text({ target: r.target, kind: r.kind, grade: r.grade, score: r.score, headline: r.headline, full_report: `/api/x402/check?target=${encodeURIComponent(r.target)} ($0.01 USDC)` });
    } catch (e) { return { ...text(`error: ${(e as Error).message}`), isError: true }; }
  });
  server.registerTool("bunker_pricing", {
    title: "Services and prices",
    description: "Free: what Bunker sells, the price of each call and how to pay (x402 on Hedera testnet).",
    inputSchema: {},
  }, async () => (await refreshLivePrices().catch(() => {}), text({ payment: PAYMENT, services: SERVICES.map((s) => ({ id: s.id, endpoint: s.path, price: priceLabel(s), summary: s.summary, params: s.params.map((p) => p.name) })) })));
  server.registerTool("bunker_verify", {
    title: "Verify a Bunker report",
    description: "Free: checks a report's ML-DSA-65 and SLH-DSA signatures against the signer's published post-quantum keys, and returns its HCS anchor.",
    inputSchema: { report_id: z.string().regex(/^[0-9A-HJKMNP-TV-Z]{26}$/).describe("ULID from a paid report") },
  }, async ({ report_id }) => {
    const [r] = await db().select().from(reports).where(eq(reports.id, report_id)).limit(1);
    if (!r) return { ...text("no such report"), isError: true };
    const env = r.envelope as Envelope;
    const key = (await pqPublic(db(), env.signer)).find((k) => k.key_id === env.key_id);
    const v = key ? verifyEnvelope(env, r.body, { mldsa: fromB64(key.ml_dsa_65), slh: fromB64(key.slh_dsa_sha2_128s) }) : null;
    return text({ report_id, kind: r.kind, target: r.target, grade: r.grade, verification: v, hcs: env.anchors?.hcs ?? null });
  });
}, { serverInfo: { name: "bunker", version: "1.0.0" } });

export { handler as GET, handler as POST, handler as DELETE };
