import { describe, it, expect } from "vitest";
import { score, levelFor, type ScoredItem } from "../src/threat/score.ts";
const now = new Date("2026-12-06T06:00:00Z");
const item = (o: Partial<ScoredItem>): ScoredItem => ({ source: "iacr", title: "t", url: "u", severity: 1, relevance: 1, publishedAt: now, official: false, ...o });
describe("threat score", () => {
  it("is calm with nothing", () => expect(levelFor(score([], null, now).score, null)).toBe(0));
  it("an official severity-3 item plus a 16% market reaches L3 'move now' only with both", () => {
    const s = score([item({ source: "cisa", severity: 3, official: true })], { slug: "x", question: "q", probability: 0.3, url: "u", asOf: now }, now);
    expect(s.score).toBe(1);
    expect(levelFor(s.score, null)).toBe(3);
  });
  it("old news decays (half-life 7 d)", () => {
    const fresh = score([item({ severity: 3 })], null, now).terms.news;
    const old = score([item({ severity: 3, publishedAt: new Date(now.getTime() - 7 * 864e5) })], null, now).terms.news;
    expect(old).toBeCloseTo(fresh / 2, 2);
  });
  it("hysteresis: rises at once, falls only below the band", () => {
    expect(levelFor(0.52, 1)).toBe(2);
    expect(levelFor(0.46, 2)).toBe(2);
    expect(levelFor(0.41, 2)).toBe(1);
  });
});
