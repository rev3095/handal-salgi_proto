import { describe, expect, it } from "vitest";
import { countries, regions } from "./data";
import { FLIGHT_COMPARE_GROUP, flightLinks, lodgingLinks } from "./links";

describe("예약 연결 링크 (A단계)", () => {
  it("모든 지역에 같은 조건의 항공 비교 링크 4곳이 붙는다", () => {
    for (const r of regions) {
      const cmp = flightLinks(r, "ICN", "2026-12-01", "2027-01-28").filter((l) => l.group === FLIGHT_COMPARE_GROUP);
      expect(cmp.map((l) => l.label.split(" ")[0])).toEqual(["구글", "스카이스캐너", "카약", "트립닷컴"]);
      for (const l of cmp) {
        expect(l.url).toMatch(/^https:\/\//);
        expect(l.url).toMatch(/2026|261201/);
      }
    }
  });
  it("숙소 링크는 예약 사이트와 현지 월세로 나뉘고, 날짜가 들어간다", () => {
    const r = regions.find((x) => x.id === "da-nang")!;
    const ls = lodgingLinks(r, "2026-12-01", "2027-01-28", 100);
    expect(new Set(ls.map((l) => l.group)).size).toBe(2);
    const booking = ls.find((l) => l.url.includes("booking.com"))!;
    expect(booking.url).toContain("checkin=2026-12-01");
    expect(booking.url).toContain("checkout=2027-01-28");
    expect(booking.url).not.toContain("%20");
  });
  it("단기 임대 규정은 7개국 모두 있고 출처가 붙어 있다", () => {
    expect(Object.entries(countries).filter(([, c]) => c.shortStay).map(([k]) => k).sort()).toEqual(["ID", "JP", "MY", "PH", "TH", "TW", "VN"]);
    for (const c of Object.values(countries)) if (c.shortStay) expect(c.shortStay.src.length).toBeGreaterThan(0);
  });
});
