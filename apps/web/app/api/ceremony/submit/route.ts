// P6.5: the laptop posts the phone's response frame; the server verifies three signature families and submits.
import { connection } from "next/server";
import { z } from "zod";
import { bearer } from "@/lib/server/auth";
import { json, problem } from "@/lib/server/http";
import { submitResponse } from "@/lib/ceremony/submit";

const Body = z.object({ id: z.string().min(10).max(40), frame_b64: z.string().min(40).max(40_000) });

export async function POST(req: Request) {
  await connection();
  if (!bearer(req, "OPERATOR_TOKEN")) return problem(401, "unauthorized", "operator token required");
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return problem(422, "invalid", "id and frame_b64 required");
  const frame = new Uint8Array(Buffer.from(parsed.data.frame_b64, "base64"));
  const r = await submitResponse(parsed.data.id, frame);
  return json(r, { status: r.ok ? 200 : r.status === "failed" ? 502 : 422 });
}
