// 신뢰도 등급 규칙과 외부 링크 형식 테스트. 문서(docs/데이터-출처와-신뢰도.md)의 예시 표와 맞춰 둡니다.
import { describe, expect, it } from "vitest";
import { confidence, recencyPoints, samplePoints } from "./confidence";
import { airbnbDatum, flightDatum, numbeoDatum, ptDatum, regionById, type Datum } from "./data";
import { airbnbUrl, flightLinks, googleFlightsUrl, lodgingLinks, mapsSearchUrl, skyscannerUrl } from "./links";

const TODAY = new Date("2026-11-12T12:00:00");
const grade = (d: Datum) => confidence(d, TODAY);
const region = (id: string) => regionById(id)!;

describe("신뢰도 점수 구성", () => {
  it("표본 점수 구간", () => {
    expect([150, 50, 20, 5].map((n) => samplePoints(n, "stat"))).toEqual([35, 26, 14, 10]);
    expect(samplePoints(1, "official")).toBe(30);
    expect(samplePoints(1, "guide")).toBe(8);
    expect(samplePoints(null, "stat")).toBe(8);
  });
  it("최신성 점수 구간", () => {
    expect(["2026-11-01", "2026-09-01", "2026-06-01", "2026-01-01", "2024-06-01", "2022-12-31"].map((d) => recencyPoints(d, TODAY))).toEqual([25, 20, 15, 10, 4, 0]);
    expect(recencyPoints(null, TODAY)).toBe(0);
  });
});

describe("문서의 등급 예시와 일치", () => {
  it("치앙마이 식당 한 끼 (Numbeo 909건): 92점 A", () => {
    expect(grade(numbeoDatum(region("chiang-mai"), "meal"))).toMatchObject({ score: 92, grade: "A" });
  });
  it("후아힌 Bodyfit88 PT (공식 요금표): 95점 A", () => {
    expect(grade(ptDatum(region("hua-hin")))).toMatchObject({ score: 95, grade: "A" });
  });
  it("에어비앤비 중앙값 (첫 페이지 18건): 67점 C", () => {
    expect(grade(airbnbDatum(region("chiang-mai"), "median"))).toMatchObject({ score: 67, grade: "C" });
  });
  it("우돈타니 헬스장 회비 (입력자 7명): 67점 C", () => {
    expect(grade(numbeoDatum(region("udon-thani"), "gym"))).toMatchObject({ score: 67, grade: "C" });
  });
  it("항공 최저가 (조회 1회): 61점 C", () => {
    expect(grade(flightDatum(region("cebu-city")))).toMatchObject({ score: 61, grade: "C" });
  });
  it("다바오 PT (2022년 가이드): 34점 D", () => {
    expect(grade(ptDatum(region("davao")))).toMatchObject({ score: 34, grade: "D" });
  });
  it("바콜로드 PT는 공식 요금표지만 인상 예고로 한 단계 낮춘다 (A → B)", () => {
    expect(grade(ptDatum(region("bacolod")))).toMatchObject({ score: 95, grade: "B" });
  });
  it("값이 없으면 미확인, 대입 추정은 항상 D", () => {
    expect(grade(ptDatum(region("iloilo"))).grade).toBe("미확인");
    expect(grade({ v: 900, unit: "바트/회", src: "editorial", date: "2026-11-12", flag: "imputed" }).grade).toBe("D");
    expect(grade({ v: 1, unit: "", src: "없는-출처" }).grade).toBe("미확인");
  });
  it("같은 값도 시간이 지나면 등급이 내려간다", () => {
    const d = numbeoDatum(region("chiang-mai"), "meal");
    expect(confidence(d, new Date("2028-01-01T00:00:00")).score).toBeLessThan(grade(d).score);
  });
});

describe("외부 링크", () => {
  it("구글 항공편: 출발·도착·날짜가 들어간다", () => {
    expect(googleFlightsUrl("ICN", "CEB", "2026-12-01", "2027-01-28")).toBe(
      "https://www.google.com/travel/flights?q=Flights%20from%20ICN%20to%20CEB%20on%202026-12-01%20through%202027-01-28&curr=KRW&hl=ko",
    );
  });
  it("스카이스캐너: 소문자 공항 코드와 yymmdd 날짜", () => {
    expect(skyscannerUrl("ICN", "CEB", "2026-12-01", "2027-01-28")).toBe("https://www.skyscanner.co.kr/transport/flights/icn/ceb/261201/270128/?adultsv2=1&cabinclass=economy&rtn=1");
  });
  it("에어비앤비: 지역·날짜·집 전체, 상한은 원 단위", () => {
    const u = airbnbUrl(region("cebu-city"), "2026-12-01", "2027-01-28", 90);
    expect(u).toBe("https://www.airbnb.co.kr/s/Cebu-City--Philippines/homes?checkin=2026-12-01&checkout=2027-01-28&adults=1&room_types%5B%5D=Entire%20home%2Fapt&price_max=900000");
    expect(airbnbUrl(region("cebu-city"), "2026-12-01", "2027-01-28")).not.toContain("price_max");
  });
  it("출발 공항을 바꾸면 링크 출발지가 바뀐다", () => {
    expect(flightLinks(region("chiang-mai"), "PUS", "2026-12-01", "2027-01-28")[0].url).toContain("from%20PUS%20to%20CNX");
  });
  it("별도 발권 지역은 구간 링크 3개가 더 붙고, 파타야는 방콕 도착", () => {
    expect(flightLinks(region("udon-thani"), "ICN", "2026-12-01", "2027-01-28")).toHaveLength(7); // 비교 4곳 + 별도 발권 3구간
    expect(flightLinks(region("cebu-city"), "ICN", "2026-12-01", "2027-01-28")).toHaveLength(4);
    expect(flightLinks(region("pattaya-jomtien"), "ICN", "2026-12-01", "2027-01-28")[0].url).toContain("to%20BKK");
  });
  it("숙소 링크: 현지 사이트가 먼저, 해외 예약 사이트는 맨 뒤", () => {
    for (const id of ["chiang-mai", "davao", "tokyo"]) {
      const ls = lodgingLinks(region(id), "2026-12-01", "2027-01-28", 90);
      expect(ls[0].url).not.toMatch(/airbnb|booking\.com/);
      expect(ls.slice(-1)[0].url).toContain("booking.com");
    }
  });
  it("지도 검색어는 인코딩된다", () => {
    expect(mapsSearchUrl("gym in Cebu City")).toBe("https://www.google.com/maps/search/?api=1&query=gym%20in%20Cebu%20City");
  });
});
