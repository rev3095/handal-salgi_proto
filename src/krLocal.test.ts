import { describe, it, expect } from "vitest";
import kr from "../docs/research/kr-local-2026.json";
import { krRows, choiceScore, foodMonth } from "./KrLocal";

describe("국내 한달살기", () => {
  it("네 비교군 모두 지역이 있다", () => {
    for (const g of kr.groups) expect(kr.areas.filter((a) => a.group === g.id).length, g.id).toBeGreaterThan(0);
  });
  it("4주 합계 = 방 중앙값 + 식비 + 헬스(모르면 0), 가성비 최고는 100", () => {
    const rows = krRows();
    const w = rows.find((r) => r.a.id === "wonju")!;
    expect(w.total).toBe(680000 + 9000 * 2 * 28 + 35000);
    expect(Math.max(...rows.filter((r) => !r.incomplete).map((r) => r.gyeongbi))).toBe(100);
  });
  it("세종 식비는 미확인, 선택지 점수는 매물 수 기준", () => {
    expect(foodMonth("세종")).toBeNull();
    expect(choiceScore(168)).toBe(5);
    expect(choiceScore(10)).toBe(1);
  });
});
