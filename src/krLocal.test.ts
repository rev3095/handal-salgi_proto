import { describe, it, expect } from "vitest";
import kr from "../docs/research/kr-local-2026.json";
import { krRows, choiceScore, foodMonth, krTransportCap, krUnder } from "./KrLocal";

describe("국내 한달살기", () => {
  it("네 비교군 모두 지역이 있다", () => {
    for (const g of kr.groups) expect(kr.areas.filter((a) => a.group === g.id).length, g.id).toBeGreaterThan(0);
  });
  it("4주 합계 = 방 중앙값 + 식비, 가성비 최고는 100", () => {
    const rows = krRows();
    const w = rows.find((r) => r.a.id === "wonju")!;
    expect(w.total).toBe(w.a.rent.median + 9000 * 2 * 28);
    expect(Math.max(...rows.filter((r) => !r.incomplete).map((r) => r.gyeongbi))).toBe(100);
  });
  it("세종 식비는 미확인, 선택지 점수는 매물 수 기준", () => {
    expect(foodMonth("세종")).toBeNull();
    expect(choiceScore(168)).toBe(5);
    expect(choiceScore(10)).toBe(1);
  });
});

import { krStayTotal, krCheapestByGroup, krAreas } from "./KrLocal";
describe("추천 화면의 국내 비교", () => {
  it("58박이면 방은 4주 값을 일할, 식비는 하루 2끼", () => {
    const w = krAreas.find((a) => a.id === "wonju")!;
    expect(krStayTotal(w, 58)).toBeCloseTo((w.rent.median * 58) / 28 + 9000 * 2 * 58);
    expect(krStayTotal(krAreas.find((a) => a.id === "sejong")!, 58)).toBeNull();
  });
  it("네 비교군마다 가장 싼 지역이 하나씩 나오고 좌표가 있다", () => {
    expect(krCheapestByGroup(58).length).toBe(4);
    for (const a of krAreas) expect(a.lat).toBeGreaterThan(33);
  });
});

it("모두의카드 상한: 수도권 6.2만, 비수도권 5.5만", () => {
  expect(krTransportCap("경기")).toBe(62000);
  expect(krTransportCap("강원")).toBe(55000);
});

it("예산 검색: 예산 이하 매물 수", () => {
  expect(krUnder({ rent: { prices: [500000, 700000, 900000] } }, 700000)).toBe(2);
  expect(krUnder({ rent: {} }, 700000)).toBe(0);
});
it("자취방 통계에는 할인·분포가 있고 p25 ≤ 중앙값 ≤ p75", () => {
  for (const a of krAreas) {
    if (a.rent.p25 == null) continue;
    expect(a.rent.p25).toBeLessThanOrEqual(a.rent.median);
    expect(a.rent.median).toBeLessThanOrEqual(a.rent.p75!);
    expect(a.rent.prices!.length).toBe(a.rent.n);
  }
});
