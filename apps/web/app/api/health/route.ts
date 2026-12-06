import { connection } from "next/server";

export async function GET() {
  await connection();
  return Response.json({
    ok: true,
    service: "bunker-web",
    commit: process.env.VERCEL_GIT_COMMIT_SHA ?? "local",
    time: new Date().toISOString(),
  });
}
