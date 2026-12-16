import { describe, expect, it } from "vitest";
import { GUIDE, GUIDE_COUNTRIES, priceUnit } from "./Guide";
import sources from "../data/sources.json";

describe("계약 가이드", () => {
  it("7개 나라 모두 항목이 있고 출처 키가 sources.json에 있다", () => {
    expect(GUIDE_COUNTRIES).toEqual(["JP", "TH", "PH", "VN", "ID", "MY", "TW"]);
    const s = (sources as { sources: Record<string, unknown> }).sources;
    for (const c of GUIDE_COUNTRIES) {
      const g = GUIDE[c];
      for (const k of ["basis", "steps", "pay", "prep", "warn"] as const) {
        expect(g[k].length, `${c}.${k}`).toBeGreaterThan(0);
        for (const l of g[k]) if (l.src) expect(s[l.src], `${c} ${l.src}`).toBeTruthy();
      }
    }
  });
  it("매물 가격 단위를 30일 총액과 월세로 구분한다", () => {
    expect(priceUnit({ terms: "30일 총액=賃料1900円/日" })).toBe("30일 총액");
    expect(priceUnit({})).toMatch(/월세/);
  });
});
