import type { NextRequest } from "next/server";
/** Public origin for links we sign into reports (stable on Vercel, request origin in dev). */
export const originOf = (req: NextRequest) => process.env.APP_URL?.replace(/\/$/, "") || req.nextUrl.origin;
