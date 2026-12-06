// PostgresSaver on Neon (one saver per process). Tests swap in MemorySaver through setCheckpointer().
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import type { BaseCheckpointSaver } from "@langchain/langgraph";

let saver: Promise<BaseCheckpointSaver> | null = null;

export function setCheckpointer(s: BaseCheckpointSaver | null) { saver = s ? Promise.resolve(s) : null; }

export function getCheckpointer(): Promise<BaseCheckpointSaver> {
  return (saver ??= (async () => {
    // Direct connection locally; the pooled DATABASE_URL on Railway (PostgresSaver uses plain, unnamed statements).
    const url = process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    const s = PostgresSaver.fromConnString(url);
    await s.setup();
    return s;
  })().catch((e) => { saver = null; throw e; }));
}
