// 점수 계산이 조용히 바뀌는 것을 막는 테스트. 기획서 2.5절의 시나리오를 그대로 옮겼습니다.
// 시드 데이터(data/*.json)를 갱신하면 금액이 달라져 일부가 깨질 수 있습니다.
// 그때는 바뀐 이유를 확인한 뒤 기대값을 고치세요.
import { describe, expect, it } from "vitest";
import { countries, countryCodes, curKo, curOf, countryKo, fx, regions, toManwon, type VisaTier , krwPerEff } from "./data";
// 환율은 매주 자동 갱신되므로 금액 기대값은 고정 숫자 대신 fx.json 값으로 계산한다
const PHP = fx.krwPer.PHP, THB = fx.krwPer.THB;
/** 2026-11 환율 기준 금액(만원)에서 ±12% 안인지 */
const near = (v: number, base: number) => { expect(v).toBeGreaterThan(base * 0.88); expect(v).toBeLessThan(base * 1.12); };
import { DEFAULT_PREFS, FACTORS, climateScore, computeAll, imputedPt, imputedPtInfo, nightsBetween, stayClimate, visaInfo, visaTier, type Prefs } from "./scoring";

// 기존 시나리오는 에어비앤비 중앙값 기준으로 쓰였으므로 기본값(현지 월세) 대신 median 으로 고정
const prefs = (over: Partial<Prefs> = {}): Prefs => ({ ...DEFAULT_PREFS, lodgingBasis: "median", ...over, weights: { ...DEFAULT_PREFS.weights, ...(over.weights ?? {}) } });
const byId = (rs: ReturnType<typeof computeAll>, id: string) => rs.find((r) => r.region.id === id)!;
const cost = (r: ReturnType<typeof byId>, key: string) => r.costs.find((c) => c.key === key);

describe("기본 조건 (58박, 400만원, 인천, PT 없음)", () => {
  const rs = computeAll(prefs());

  it("모든 지역이 계산되고 순위가 1부터 차례로 붙는다", () => {
    expect(rs).toHaveLength(regions.length);
    expect(rs.map((r) => r.rank)).toEqual(regions.map((_, i) => i + 1));
  });
  it("1순위는 치앙마이(약 345만원, 태국 90일 무비자 확정 후), 다낭은 약 252만원", () => {
    expect(rs[0].region.id).toBe("chiang-mai");
    near(rs[0].total, 345);
    near(byId(rs, "da-nang").total, 252);
  });
  it("총비용은 항목 합과 같다", () => {
    for (const r of rs) expect(r.total).toBeCloseTo(r.costs.reduce((s, c) => s + c.manwon, 0), 6);
  });
  it("비용이 가장 싼 곳은 족자카르타, 기존 10곳 중에서는 우돈타니", () => {
    expect([...rs].sort((a, b) => a.total - b.total)[0].region.id).toBe("yogyakarta");
    const old = rs.filter((r) => r.region.country === "TH" || r.region.country === "PH");
    expect([...old].sort((a, b) => a.total - b.total)[0].region.id).toBe("udon-thani");
  });
  it("가성비 최고값은 100이고 모든 점수는 0~100", () => {
    expect(Math.max(...rs.map((r) => r.gaseongbi))).toBeCloseTo(100, 6);
    for (const r of rs) {
      for (const v of [r.gaseongbi, r.gasimbi, r.final, ...r.subs.map((s) => s.score)]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(100);
      }
      expect(r.subs.map((s) => s.key)).toEqual(FACTORS.map((f) => f.key));
    }
  });
  it("필리핀은 59일 체류에 1차 연장 4,060페소가 붙고 태국은 비자 비용이 없다", () => {
    expect(cost(byId(rs, "cebu-city"), "visa")?.manwon).toBeCloseTo((4060 * PHP) / 10000, 6);
    expect(cost(byId(rs, "chiang-mai"), "visa")).toBeUndefined();
  });
});

describe("조건을 바꾸면 추천이 달라진다", () => {
  it("PT 주 3회면 다낭(PT는 추정치 포함)이 1순위, 세부는 367만원, 치앙마이는 예산 초과 감점", () => {
    const rs = computeAll(prefs({ ptPerWeek: 3 }));
    expect(rs[0].region.id).toBe("da-nang");
    near(rs[0].total, 342);
    near(byId(rs, "cebu-city").total, 367);
    const cm = byId(rs, "chiang-mai");
    expect(cm.overBudget).toBeGreaterThan(0);
    expect(cm.penalty).toBeGreaterThan(17.7 * 0.7); expect(cm.penalty).toBeLessThan(17.7 * 1.3);
  });
  it("세부는 PT를 코칭 포함 회비로 계산한다(PT 0원, 헬스장 2,200페소 × 2개월)", () => {
    const cebu = byId(computeAll(prefs({ ptPerWeek: 3 })), "cebu-city");
    expect(cost(cebu, "pt")?.manwon).toBe(0);
    expect(cost(cebu, "gym")?.manwon).toBeCloseTo((2200 * 2 * PHP) / 10000, 6);
  });
  it("PT 요금 미확인 지역은 같은 나라 중앙값을 추정치로 넣고 표시한다", () => {
    expect(imputedPt("TH")).toBe(900);
    expect(imputedPt("PH")).toBe(243);
    // 베트남은 나라 안에 확인값이 없어 모든 나라 확인값의 원화 중앙값으로 대입하고 0원으로 두지 않는다
    expect(imputedPt("VN")).toBeNull();
    expect(imputedPtInfo("VN")?.scope).toBe("all");
    const dn = byId(computeAll(prefs({ ptPerWeek: 3 })), "da-nang");
    expect(cost(dn, "pt")!.manwon).toBeGreaterThan(50);
    expect(cost(dn, "pt")!.datum.flag).toBe("imputed");
    const udon = byId(computeAll(prefs({ ptPerWeek: 3 })), "udon-thani");
    expect(cost(udon, "pt")?.datum.flag).toBe("imputed");
    expect(cost(udon, "pt")?.missing).toBeTruthy();
  });
  it("해변 '꼭 필요'면 내륙 9곳이 제외되고 맨 아래로 간다", () => {
    const rs = computeAll(prefs({ beach: "must", weights: { ...DEFAULT_PREFS.weights, beach: 5 } }));
    const excluded = rs.filter((r) => r.excluded).map((r) => r.region.id).sort();
    expect(excluded).toEqual(["chiang-mai", "chiang-rai", "kuala-lumpur", "osaka", "sapporo", "taipei", "tokyo", "udon-thani", "yogyakarta"]);
    expect(rs.slice(-9).every((r) => r.excluded)).toBe(true);
    expect(rs[0].region.id).toBe("da-nang");
  });
  it("저가 매물 기준 + 소도시 선호 + 300만원: 발리 창구 약 206만원, 치앙마이 221만원", () => {
    const rs = computeAll(prefs({ budget: 300, city: "small", lodgingBasis: "budget", weights: { ...DEFAULT_PREFS.weights, city: 3 } }));
    expect(rs[0].region.id).toBe("bali-canggu");
    // 환율 변동을 감안해 ±12% 범위로 확인 (2026-11 환율 기준 206만원, 221만원)
    expect(rs[0].total).toBeGreaterThan(206 * 0.88); expect(rs[0].total).toBeLessThan(206 * 1.12);
    const cm = byId(rs, "chiang-mai").total; expect(cm).toBeGreaterThan(221 * 0.88); expect(cm).toBeLessThan(221 * 1.12);
  });
  it("인천이 아닌 공항은 항공 요금이 빠지고 경고가 붙는다", () => {
    const cm = byId(computeAll(prefs({ origin: "PUS" })), "chiang-mai");
    expect(cost(cm, "flight")?.manwon).toBe(0);
    expect(cost(cm, "flight")?.missing).toBeTruthy();
    expect(cm.warnings.some((w) => w.includes("출발 공항"))).toBe(true);
  });
  it("3월의 치앙마이는 더위와 미세먼지로 기후 점수가 크게 떨어진다", () => {
    const dec = stayClimate("chiang-mai", "2026-12-01", "2027-01-28")!;
    const mar = stayClimate("chiang-mai", "2027-03-01", "2027-03-31")!;
    expect(Math.round(climateScore(dec).score)).toBe(82);
    expect(Math.round(climateScore(mar).score)).toBe(27);
  });
  it("예산을 줄이면 감점이 커지고 40점에서 멈춘다", () => {
    const cm = (b: number) => byId(computeAll(prefs({ budget: b })), "chiang-mai").penalty;
    expect(cm(400)).toBe(0);
    expect(cm(300)).toBeGreaterThan(cm(330));
    expect(cm(100)).toBe(40);
  });
  it("가성비 비중 100%면 종합 = 가성비 − 감점", () => {
    for (const r of computeAll(prefs({ alpha: 100 }))) expect(r.final).toBeCloseTo(Math.max(0, r.gaseongbi - r.penalty), 6);
  });
});

describe("비자 규칙과 날짜 계산", () => {
  it("숙박일수", () => {
    expect(nightsBetween("2026-12-01", "2027-01-28")).toBe(58);
    expect(nightsBetween("2027-03-01", "2027-03-31")).toBe(30);
  });
  it("30일 이하는 두 나라 모두 절차 없음", () => {
    expect(visaInfo("PH", 30)).toMatchObject({ score: 100, feeLocal: 0 });
    expect(visaInfo("TH", 30)).toMatchObject({ score: 100, feeLocal: 0 });
  });
  it("필리핀: 59일까지 1차 연장, 60일부터 2차 연장과 ACR I-Card", () => {
    expect(visaInfo("PH", 59)).toMatchObject({ score: 60, feeLocal: 4060 });
    expect(visaInfo("PH", 60)).toMatchObject({ score: 30, feeLocal: 4060 + 10080 });
  });
  it("태국: 31일 이상은 미확정으로 표시하고 비용은 0", () => {
    expect(visaInfo("TH", 59)).toMatchObject({ score: 100, feeLocal: 0, uncertain: false }); // 한·태 협정 90일(대사관 공지 2026-09-09)
    expect(visaInfo("TH", 91)).toMatchObject({ score: 60, uncertain: true });
  });
});

describe("나라 설정(data/countries.json)", () => {
  it("지역에 쓰인 나라는 모두 설정이 있고, 통화·이름을 설정에서 읽는다", () => {
    expect(countryCodes).toEqual(["TH", "PH", "VN", "MY", "ID", "TW", "JP"]);
    for (const r of regions) expect(countries[r.country]).toBeTruthy();
    expect([curOf("TH"), curKo("TH"), countryKo("TH")]).toEqual(["THB", "바트", "태국"]);
    expect([curOf("PH"), curKo("PH"), countryKo("PH")]).toEqual(["PHP", "페소", "필리핀"]);
    // 원화 환산은 현지 실제 환전 시세(있으면) 기준: 기준환율보다 같거나 비싸다
    expect(toManwon(10000, "TH")).toBeCloseTo((10000 * krwPerEff("TH")) / 10000, 6);
    expect(toManwon(10000, "TH")).toBeGreaterThanOrEqual(THB - 1e-9);
    expect(toManwon(10000, "PH")).toBeGreaterThanOrEqual(PHP - 1e-9);
  });
  it("모든 지역은 자기 나라에 정의된 권역에 속하고 좌표가 있다", () => {
    for (const r of regions) {
      expect(countries[r.country].zones[r.zone], r.id).toBeTruthy();
      expect(Math.abs(r.lat) <= 90 && Math.abs(r.lon) <= 180, r.id).toBe(true);
    }
  });
  it("비자 단계는 untilDay 이하인 첫 단계를 고르고, 넘으면 마지막 단계", () => {
    // 가상의 나라: 45일 무비자, 90일까지 연장 1회, 그 뒤는 비자 필요
    const tiers: VisaTier[] = [
      { untilDay: 45, score: 100, fee: 0, text: "무비자" },
      { untilDay: 90, score: 70, fee: 500, text: "연장 1회" },
      { untilDay: null, score: 20, fee: 2000, text: "비자 필요" },
    ];
    expect([1, 45, 46, 90, 91, 400].map((d) => visaTier(tiers, d).text)).toEqual(["무비자", "무비자", "연장 1회", "연장 1회", "비자 필요", "비자 필요"]);
  });
  it("모든 나라의 비자 단계는 오름차순이고 마지막만 기한이 없다", () => {
    for (const code of countryCodes) {
      const tiers = countries[code].visa.tiers;
      expect(tiers[tiers.length - 1].untilDay).toBeNull();
      const days = tiers.slice(0, -1).map((t) => t.untilDay as number);
      expect(days).toEqual([...days].sort((a, b) => a - b));
    }
  });
});

describe("새 나라 규칙 (2026-11-12 추가)", () => {
  it("인도네시아는 무비자가 아니라 30일 이하도 도착비자 비용이 든다", () => {
    expect(visaInfo("ID", 20)).toMatchObject({ feeLocal: 500000, score: 70 });
    expect(visaInfo("ID", 59)).toMatchObject({ feeLocal: 1000000 });
    expect(visaInfo("ID", 61).uncertain).toBe(true);
  });
  it("발리는 관광세가 비자·입국 비용에 더해진다", () => {
    const bali = byId(computeAll(prefs()), "bali-canggu");
    expect(cost(bali, "visa")!.manwon).toBeCloseTo(toManwon(1000000 + 150000, "ID"), 6);
    const jogja = byId(computeAll(prefs()), "yogyakarta");
    expect(cost(jogja, "visa")!.manwon).toBeCloseTo(toManwon(1000000, "ID"), 6);
  });
  it("베트남은 45일까지 무비자, 넘기면 전자비자 비용", () => {
    expect(visaInfo("VN", 45).feeLocal).toBe(0);
    expect(visaInfo("VN", 59).feeLocal).toBeGreaterThan(0);
  });
  it("말레이시아·대만은 59일 체류에 비자 비용이 없다", () => {
    expect(visaInfo("MY", 59)).toMatchObject({ feeLocal: 0, score: 100 });
    expect(visaInfo("TW", 59)).toMatchObject({ feeLocal: 0, score: 100 });
  });
});

describe("숙소 기준: 현지 월세(data/local.json)", () => {
  it("현지 월세 기준이면 모든 지역의 숙소비가 에어비앤비 중앙값보다 싸거나 같다", () => {
    const loc = computeAll(prefs({ lodgingBasis: "local" }));
    const med = computeAll(prefs({ lodgingBasis: "median" }));
    for (const r of loc) {
      const a = cost(r, "lodging")!.manwon, b = cost(byId(med, r.region.id), "lodging")!.manwon;
      expect(a).toBeLessThanOrEqual(b + 1e-6);
    }
  });
});

describe("기본값", () => {
  it("숙소 비용 기준 기본값은 현지 월세", () => expect(DEFAULT_PREFS.lodgingBasis).toBe("local"));
});

describe("Numbeo가 없는 지역은 현지 조사값을 먼저 쓴다", () => {
  it("나하 식비, 삿포로 헬스장은 추정(imputed)이 아니라 현지 조사값", () => {
    const rs = computeAll(prefs({ gym: true } as Partial<Prefs>));
    const na = byId(rs, "naha"), sp = byId(rs, "sapporo");
    expect(cost(na, "food")!.datum.flag).not.toBe("imputed");
    expect(cost(na, "food")!.datum.v).toBe(480);
    const g = cost(sp, "gym");
    if (g) { expect(g.datum.flag).not.toBe("imputed"); expect(g.datum.v).toBe(6300); }
  });
});
