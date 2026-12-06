import "../lib/env.ts";
import { db, decisionScores } from "@bunker/db";
import { eq } from "drizzle-orm";
await db().delete(decisionScores).where(eq(decisionScores.decisionId, "01M95AQBYFZ41JRXZ2E5C956ZQ"));
process.exit(0);
