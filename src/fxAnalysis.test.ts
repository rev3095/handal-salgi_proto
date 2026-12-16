import { describe, it, expect } from "vitest";
import { routesFor, localFor1M, fxPoints } from "./FxAnalysis";
import { countryCodes } from "./data";

describe("환전 경로 분석", () => {
  it("모든 나라에 국내 은행 경로가 있고 기준환율보다 덜 받는다", () => {
    for (const cc of countryCodes) {
      const bank = routesFor(cc).find((r) => r.id === "bank");
      expect(bank, cc).toBeTruthy();
      expect(bank!.vs!).toBeLessThan(0);
    }
  });
  it("일본은 트래블 카드 0%, 태국은 현지 원화 환전이 은행보다 유리", () => {
    expect(routesFor("JP").find((r) => r.id === "card")!.vs).toBe(0);
    const th = routesFor("TH");
    expect(th.find((r) => r.id === "local")!.vs!).toBeGreaterThan(th.find((r) => r.id === "bank")!.vs!);
  });
  it("확인 안 된 경로는 null(미확인)", () => {
    expect(routesFor("PH").find((r) => r.id === "local")!.vs).toBeNull();
    expect(routesFor("MY").find((r) => r.id === "card")!.vs!).toBeCloseTo(-2.44, 1); // 공식 범위 중 불리한 쪽 2.5%
  });
  it("100만원 환산과 환율 추이 값이 있다", () => {
    expect(localFor1M("TH", 0)!).toBeGreaterThan(20000);
    for (const c of ["JPY", "THB", "PHP", "MYR", "IDR", "TWD", "VND"]) expect(fxPoints(c)?.y1, c).toBeTruthy();
  });
});
