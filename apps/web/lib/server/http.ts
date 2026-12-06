// Shared helpers for route handlers.
export const json = (body: unknown, init: ResponseInit & { cache?: number } = {}) => {
  const { cache, ...rest } = init;
  const headers = new Headers(rest.headers);
  headers.set("content-type", "application/json; charset=utf-8");
  if (cache !== undefined) headers.set("cache-control", `public, s-maxage=${cache}, stale-while-revalidate=${cache * 4}`);
  return new Response(JSON.stringify(body, (_k, v) => (typeof v === "bigint" ? v.toString() : v)), { ...rest, headers });
};

export const problem = (status: number, code: string, detail: string) => json({ error: { code, detail } }, { status });
