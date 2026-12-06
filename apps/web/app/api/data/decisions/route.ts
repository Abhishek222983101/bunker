// /decisions data: CFO decisions (with rejected alternatives, policy checks, HCS pointer, score) plus runtime decision rows.
import { connection } from "next/server";
import { db } from "@bunker/db";
import { cfo } from "@bunker/agents";
import { json } from "@/lib/server/http";

export async function GET(req: Request) {
  await connection();
  const id = new URL(req.url).searchParams.get("id") ?? undefined;
  return json(await cfo.decisionsData(db(), { id }), { cache: 5 });
}
