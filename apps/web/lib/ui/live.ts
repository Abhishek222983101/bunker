"use client";
import useSWR from "swr";

const fetcher = async (url: string) => {
  const r = await fetch(url, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
};

/** Polls a read route; keeps the last good value on error (so a pages shows "stale", never zero) and pauses in hidden tabs. */
export function useLive<T = unknown>(url: string | null, every = 15000) {
  const { data, error, isLoading, mutate } = useSWR<T>(url, fetcher, {
    refreshInterval: every,
    refreshWhenHidden: false,
    revalidateOnFocus: true,
    dedupingInterval: 4000,
    keepPreviousData: true,
  });
  return { data, error: error as Error | undefined, loading: isLoading && !data, stale: !!error && !!data, refresh: mutate };
}

import { LEVELS } from "./levels";
export { LEVELS };

export type ThreatData = {
  current: {
    level: number; label: string; score: number; terms: Record<string, number>; reasons: string[];
    sources: { url: string; title: string; source: string; severity: number }[];
    market?: { url: string; slug: string; probability: number };
    drill: boolean; hcs_seq: number | null; as_of: string;
  };
  history: { level: number; score: number; drill: boolean; seq: number | null; at: string }[];
  items: { source: string; title: string; url: string; severity: number; family?: string; why?: string; published?: string; paid?: string }[];
};

export const ago = (iso?: string | number | null) => {
  if (!iso) return "";
  const t = typeof iso === "number" ? iso * 1000 : new Date(iso).getTime();
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 90) return `${s} s ago`;
  if (s < 5400) return `${Math.round(s / 60)} min ago`;
  if (s < 172800) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
};
/** Hedera consensus timestamps look like "1796548062.883336561". */
export const hts = (ts: string) => new Date(Number(ts.split(".")[0]) * 1000).toISOString();
export const shortHash = (h: string, a = 6, b = 4) => (h.length > a + b + 3 ? `${h.slice(0, a)}…${h.slice(-b)}` : h);
export const usd = (n: number, max = 6) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: Math.abs(n) < 0.01 && n !== 0 ? max : 2 })}`;
