import { describe, it, expect } from "vitest";
import { grade, gradeOf, POINTS, type Finding } from "../src/grade/index.ts";
const f = (id: Finding["id"]): Finding => ({ id, title: id, detail: "", points: POINTS[id], evidence: [] });
describe("grade", () => {
  it("bands", () => {
    expect([95, 80, 60, 45, 30, 29].map(gradeOf)).toEqual(["A", "B", "C", "D", "E", "F"]);
  });
  it("a token whose one key can mint, freeze and administer is F", () => {
    const g = grade([f("token.single_key_power"), f("token.single_key_power"), f("token.single_key_power"), f("pq.no_succession")]);
    expect(g.grade).toBe("F");
    expect(g.score).toBe(0);
  });
  it("sealed funds and a threshold key improve the grade; worst findings come first", () => {
    const g = grade([f("account.sealed"), f("pq.no_succession"), f("account.threshold_cold")]);
    expect(g.grade).toBe("A");
    expect(g.findings[0]!.id).toBe("pq.no_succession");
  });
});
