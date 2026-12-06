// Runs one books sync from the mirror (same code as the desk run and /api/data/books?sync=now).
import "../lib/env.ts";
import { db } from "@bunker/db";
import { syncBooks } from "@bunker/hedera/books";
console.log(await syncBooks(db()));
process.exit(0);
