// Rhizo inference (OpenAI chat-completions format, paid per request with x402 USDC on Hedera testnet).
// Every call pays through paidFetch (policy-checked, written to payments_out as an "inference" cost).
import { paidFetch, RHIZO, type AgentName } from "@bunker/hedera";

export const MODELS = { fast: "nvidia/nemotron-3.5-bolt", json: "poolside/laguna-xs-2.1", reason: "nvidia/nemotron-3-super-120b" } as const;
export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
export type ChatResult = { content: string; model: string; payment?: { tx: string; amount: bigint } ; ms: number };

const payers = new Map<AgentName, ReturnType<typeof paidFetch>>();

export async function chat(agent: AgentName, messages: ChatMessage[], opts: { model?: string; maxTokens?: number; timeoutMs?: number } = {}): Promise<ChatResult> {
  if (process.env.BUNKER_OFFLINE === "1") throw new Error("offline mode: no paid inference");
  let pay = payers.get(agent);
  if (!pay) payers.set(agent, (pay = paidFetch(agent, "inference", { maxPerPayment: 5_000n, dailyCap: 300_000n, perPayeeDailyCap: 250_000n, allowedPayees: [RHIZO.payee] })));
  const t0 = Date.now();
  const { res, payment } = await pay(`${RHIZO.url}/v1/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model: opts.model ?? MODELS.fast, messages, max_tokens: opts.maxTokens ?? 300, temperature: 0.2 }),
    signal: AbortSignal.timeout(opts.timeoutMs ?? 45_000),
  });
  if (!res.ok) throw new Error(`rhizo ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const j = (await res.json()) as { model?: string; choices?: { message?: { content?: string | null; reasoning_content?: string | null; reasoning?: string | null } }[] };
  const msg = j.choices?.[0]?.message;
  // A saturated model may be swapped for a reasoning model whose answer can land in the reasoning field.
  const content = (msg?.content || msg?.reasoning_content || msg?.reasoning || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  return { content, model: res.headers.get("x-rhizo-served-model") ?? j.model ?? opts.model ?? MODELS.fast, payment: payment ? { tx: payment.tx, amount: payment.amount } : undefined, ms: Date.now() - t0 };
}
