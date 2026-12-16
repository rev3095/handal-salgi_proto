import waterJson from "../docs/research/water-2026.json";
// 비용 계산과 가성비·가심비 점수. 계산식 설명: docs/기획서.md, 화면의 '계산식' 탭.
import {
  regions, flights, gyms, entry, climate, safety, meta, toManwon, curKo, countries, fx, localRentOf, localLivingOf, krwPerEff,
  numbeoDatum, airbnbDatum, budgetListing, listingDatum, flightDatum, ptDatum, safetyDatum, factDatum,
  type Region, type Datum, type Country, type VisaTier,
} from "./data";

export type FactorKey = "climate" | "gym" | "beach" | "convenience" | "safety" | "city";
export const FACTORS: { key: FactorKey; label: string; desc: string }[] = [
  { key: "climate", label: "기후", desc: "체류 기간의 더위·추위·비·미세먼지" },
  { key: "gym", label: "헬스 인프라", desc: "가격이 확인된 헬스장 수, PT 요금 공개 여부, 고중량 기구" },
  { key: "beach", label: "해변", desc: "해변 도시 100, 근교 해변 50, 내륙 0" },
  { key: "convenience", label: "편의", desc: "한국에서 가는 길 + 숙소 구하기 쉬움" },
  { key: "safety", label: "안전·비자", desc: "치안 지수와 체류 기간에 따른 비자 절차" },
  { key: "city", label: "도시 규모 적합", desc: "원하는 도시 크기와 맞는 정도" },
];

export interface Prefs {
  budget: number; // 만원, 항공 포함 총예산
  checkin: string;
  checkout: string;
  origin: string;
  gym: boolean;
  ptPerWeek: number;
  beach: "must" | "nice" | "any";
  city: "big" | "mid" | "small" | "any";
  lodgingBasis: "median" | "budget" | "local";
  weights: Record<FactorKey, number>;
  alpha: number; // 종합 점수에서 가성비 비중(%)
}

export const DEFAULT_PREFS: Prefs = {
  budget: 400,
  checkin: "2026-12-01",
  checkout: "2027-01-28",
  origin: "ICN",
  gym: true,
  ptPerWeek: 0,
  beach: "any",
  city: "any",
  lodgingBasis: "local",
  weights: { climate: 2, gym: 4, beach: 0, convenience: 3, safety: 3, city: 0 },
  alpha: 50,
};

export const COST_KEYS = ["lodging", "food", "gym", "pt", "flight", "visa", "water"] as const;
export type CostKey = (typeof COST_KEYS)[number];
export const COST_LABEL: Record<CostKey, string> = { lodging: "숙소", food: "식비", gym: "헬스장", pt: "PT", flight: "항공·이동", visa: "비자·입국 비용", water: "수도요금" };

export interface CostItem { key: CostKey; manwon: number; formula: string; datum: Datum; missing?: string }
export interface SubScore { key: FactorKey; score: number; detail: string; datums: Datum[]; uncertain?: string }
export interface RegionResult {
  region: Region;
  nights: number;
  costs: CostItem[];
  total: number;
  subs: SubScore[];
  gasimbi: number; // 가심비 0~100
  ratio: number; // 가심비 ÷ 총비용(만원)
  gaseongbi: number; // 가성비 0~100
  overBudget: number; // 만원
  penalty: number;
  final: number;
  excluded: string | null;
  warnings: string[];
  rank: number;
}

const clamp = (x: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x));
const r1 = (x: number) => Math.round(x * 10) / 10;
const parse = (d: string) => new Date(d + "T00:00:00");
export const nightsBetween = (a: string, b: string) => Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000);

/** 체류 기간이 달별로 며칠씩 걸치는지 */
function monthShare(checkin: string, checkout: string): Record<number, number> {
  const out: Record<number, number> = {};
  const n = Math.max(1, nightsBetween(checkin, checkout));
  const d = parse(checkin);
  for (let i = 0; i < n; i++) {
    const m = d.getMonth() + 1;
    out[m] = (out[m] ?? 0) + 1 / n;
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export interface StayClimate { tmax: number; tmin: number; precipMm: number; rainDays: number; pm25: number | null }
export function stayClimate(regionId: string, checkin: string, checkout: string): StayClimate | null {
  const months = climate.regions[regionId];
  if (!months) return null;
  const share = monthShare(checkin, checkout);
  const acc = { tmax: 0, tmin: 0, precipMm: 0, rainDays: 0, pm25: 0 };
  let pmOk = true;
  for (const [m, w] of Object.entries(share)) {
    const row = months[Number(m) - 1];
    acc.tmax += row.tmax * w; acc.tmin += row.tmin * w; acc.precipMm += row.precipMm * w; acc.rainDays += row.rainDays * w;
    if (row.pm25 == null) pmOk = false; else acc.pm25 += row.pm25 * w;
  }
  return { tmax: r1(acc.tmax), tmin: r1(acc.tmin), precipMm: Math.round(acc.precipMm), rainDays: r1(acc.rainDays), pm25: pmOk ? r1(acc.pm25) : null };
}
/** 기후 점수 = 100 − 더위 − 추위 − 비 − 미세먼지 감점 */
export function climateScore(c: StayClimate) {
  const heat = 6 * Math.max(0, c.tmax - 28);
  const cold = 4 * Math.max(0, 16 - c.tmin);
  const rain = Math.min(30, c.precipMm / 10);
  const dust = c.pm25 == null ? 0 : 1.5 * Math.max(0, c.pm25 - 15);
  return { score: clamp(100 - heat - cold - rain - dust), heat: r1(heat), cold: r1(cold), rain: r1(rain), dust: r1(dust) };
}

const PT_POINTS = { official: 15, included: 10, guide: 10, onsite: 5, unknown: 0 } as const;
const ACCESS_POINTS = { direct: 50, "direct-bus": 35, connect: 25, separate: 10 } as const;
export const ACCESS_LABEL = { direct: "직항 있음", "direct-bus": "방콕 직항 + 육로 이동", connect: "1회 환승(연결 발권)", separate: "별도 발권 + 공항 간 이동" } as const;

/** PT 요금이 확인되지 않은 지역에 대입할 값: 같은 나라에서 확인된 회당 요금의 중앙값 */
export function imputedPt(country: Country): number | null {
  const known = regions
    .filter((r) => r.country === country)
    .map((r) => gyms.regions[r.id].pt)
    .filter((p) => p.est != null && p.status !== "included")
    .map((p) => p.est as number)
    .sort((a, b) => a - b);
  if (!known.length) return null;
  const mid = Math.floor(known.length / 2);
  return known.length % 2 ? known[mid] : (known[mid - 1] + known[mid]) / 2;
}
const median = (xs: number[]) => {
  const a = [...xs].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
};
/**
 * PT 요금 대입값과 그 범위. 같은 나라 확인값의 중앙값을 먼저 쓰고,
 * 나라 안에 확인값이 없으면 모든 나라 확인값을 원화로 바꾼 중앙값을 현지 통화로 되돌려 쓴다.
 * (요금을 모르는 지역이 PT 0원으로 싸 보여 이기는 것을 막기 위함)
 */
export function imputedPtInfo(country: Country): { value: number; scope: "country" | "all" } | null {
  const own = imputedPt(country);
  if (own != null) return { value: own, scope: "country" };
  const krw = regions
    .map((r) => ({ r, p: gyms.regions[r.id].pt }))
    .filter(({ p }) => p.est != null && p.status !== "included")
    .map(({ r, p }) => toManwon(p.est as number, r.country));
  if (!krw.length) return null;
  const perUnit = toManwon(1, country);
  return { value: Math.round(median(krw) / perUnit / 1000) * 1000, scope: "all" };
}

/** 체류일수에 해당하는 비자 단계: untilDay 이하인 첫 단계, 없으면 마지막 단계 */
export function visaTier(tiers: VisaTier[], stayDays: number): VisaTier {
  return tiers.find((t) => t.untilDay != null && stayDays <= t.untilDay) ?? tiers[tiers.length - 1];
}
export function visaInfo(country: Country, stayDays: number) {
  const t = visaTier(countries[country].visa.tiers, stayDays);
  return { score: t.score, feeLocal: t.fee, text: t.text, uncertain: !!t.uncertain, tier: t };
}

function computeOne(r: Region, p: Prefs): Omit<RegionResult, "gaseongbi" | "final" | "rank" | "penalty" | "overBudget"> {
  const nights = Math.max(1, nightsBetween(p.checkin, p.checkout));
  const stayDays = nights + 1;
  const cur = curKo(r.country);
  const g = gyms.regions[r.id];
  const warnings: string[] = [];
  const costs: CostItem[] = [];

  // 숙소
  const listing = budgetListing(r);
  let lodgeDatum = p.lodgingBasis === "median" ? airbnbDatum(r, "median") : listingDatum(listing);
  if (p.lodgingBasis === "local") {
    // 현지 직접 계약 스튜디오 월세 중앙값(data/local.json). 없으면 에어비앤비 중앙값으로 대신하고 경고
    const lr = localRentOf(r.id);
    const krw = lr ? fx.krwPer[lr.currency] : undefined;
    if (lr && lr.median != null && krw) {
      if (lr.n != null && lr.n < 5) warnings.push(`현지 월세 표본이 ${lr.n}건뿐이라 실제와 다를 수 있습니다.`);
      lodgeDatum = { v: Math.round((lr.median * krwPerEff(r.country)) / 1000) / 10, unit: "만원/월", src: lr.src, date: lr.date, n: lr.n, note: `현지 스튜디오 월세 중앙값 ${lr.median.toLocaleString()} ${lr.currency}${lr.check === "summary" ? ", 검색 요약 기준" : ""}(공과금 별도일 수 있음)` } as Datum;
    } else {
      lodgeDatum = airbnbDatum(r, "median");
      warnings.push("이 지역은 현지 월세 자료가 없어 에어비앤비 중앙값을 썼습니다.");
    }
  }
  const monthly = lodgeDatum.v as number;
  costs.push({ key: "lodging", manwon: (monthly * nights) / 30, formula: `월 ${monthly}만원 × ${nights}박 ÷ 30`, datum: lodgeDatum });
  if (p.lodgingBasis === "budget" && listing.reviews === 0) warnings.push("저가 매물에 후기가 없습니다.");

  // Numbeo 값이 없는 지역은 같은 나라 다른 지역의 중앙값으로 추정(표시: imputed)
  const nbOrImputed = (field: "meal" | "gym") => {
    const d = numbeoDatum(r, field);
    if (typeof d.v === "number" && d.v > 0) return d;
    const lv = localLivingOf(r.id)[field];
    if (lv && typeof lv.v === "number" && lv.v > 0) return lv;
    const vals = regions.filter((x) => x.country === r.country && typeof x.numbeo[field] === "number" && x.numbeo[field] > 0).map((x) => x.numbeo[field]).sort((a, b) => a - b);
    const v = vals.length ? vals[Math.floor((vals.length - 1) / 2)] : 0;
    warnings.push(`${field === "meal" ? "식비" : "헬스장 월 회비"}는 이 지역 자료가 없어 같은 나라 다른 지역 값으로 추정했습니다.`);
    return { ...d, v, flag: "imputed" as const, nNote: "같은 나라 확인값의 중앙값" };
  };

  // 식비
  const meal = nbOrImputed("meal");
  // 수도요금: 현지 월세(공과금 별도) 기준일 때만 더한다. 미확인이면 0원 + 표시
  if (p.lodgingBasis === "local") {
    const w = (waterJson.regions as Record<string, { value: number | null; currency: string; m3: number; src: string; date: string; note?: string }>)[r.id];
    const months = nights / 30;
    if (w && w.value != null) {
      costs.push({ key: "water", manwon: toManwon(w.value * months, r.country), formula: `월 ${w.value.toLocaleString()}${cur}(${w.m3}m³, 상수도만) × ${months.toFixed(1)}개월`, datum: { v: w.value, unit: cur + "/월", src: `water-${r.id}`, url: w.src, date: w.date, note: w.note } });
    } else {
      costs.push({ key: "water", manwon: 0, formula: "수도요금 미확인 — 총비용에서 빠짐", datum: { v: null, unit: cur + "/월", src: null }, missing: "수도요금 미확인" });
    }
  }
  costs.push({ key: "food", manwon: toManwon((meal.v as number) * 3 * nights, r.country), formula: `한 끼 ${meal.v}${cur} × 하루 3끼 × ${nights}일`, datum: meal });

  // 헬스장
  const months = Math.max(1, Math.round(nights / 30));
  const included = p.ptPerWeek > 0 && g.pt.status === "included";
  if (p.gym) {
    if (included) {
      const d = ptDatum(r);
      costs.push({ key: "gym", manwon: toManwon((g.pt.includedMonthly as number) * months, r.country), formula: `코칭 포함 회비 ${g.pt.includedMonthly?.toLocaleString()}${cur} × ${months}개월`, datum: { ...d, v: g.pt.includedMonthly ?? null, unit: cur + "/월" } });
    } else {
      const d = nbOrImputed("gym");
      costs.push({ key: "gym", manwon: toManwon((d.v as number) * months, r.country), formula: `월 ${(d.v as number).toLocaleString()}${cur} × ${months}개월`, datum: d });
    }
  }

  // PT
  if (p.ptPerWeek > 0) {
    const sessions = Math.round((p.ptPerWeek * nights) / 7);
    if (included) {
      costs.push({ key: "pt", manwon: 0, formula: "코칭 포함 회비로 계산(헬스장 항목에 반영)", datum: ptDatum(r) });
      warnings.push("PT는 1:1 요금이 아니라 코칭 포함 회비로 계산했습니다.");
    } else if (g.pt.est != null) {
      costs.push({ key: "pt", manwon: toManwon(g.pt.est * sessions, r.country), formula: `회당 ${g.pt.est.toLocaleString()}${cur} × ${sessions}회`, datum: ptDatum(r) });
      if (g.pt.flag === "stale") warnings.push("PT 요금은 인상이 예고된 이전 가격입니다.");
    } else {
      const info = imputedPtInfo(r.country);
      const est = info?.value ?? null;
      const scopeTxt = info?.scope === "all" ? "다른 나라 확인값의 원화 중앙값" : "같은 나라 확인값의 중앙값";
      if (est == null) {
        costs.push({ key: "pt", manwon: 0, formula: "PT 요금 미확인(같은 나라에도 확인값 없음) — 총비용에서 빠짐", datum: { v: null, unit: cur + "/회", src: null }, missing: "PT 요금 미확인" });
        warnings.push("PT 요금을 확인하지 못해 총비용에 PT가 들어 있지 않습니다.");
      } else costs.push({
        key: "pt", manwon: toManwon(est * sessions, r.country), formula: `추정 회당 ${est.toLocaleString()}${cur} × ${sessions}회`,
        datum: { v: est, unit: cur + "/회", src: "editorial", date: meta.collectedAt, n: null, flag: "imputed", nNote: scopeTxt },
        missing: `이 지역 PT 요금은 미확인이라 ${scopeTxt}을 넣었습니다.`,
      });
      warnings.push("PT 요금 미확인: 추정값으로 계산했습니다.");
    }
  }

  // 항공·이동
  const f = flights.routes[r.id];
  if (p.origin === flights.origin) {
    let ground = 0;
    let groundTxt = "";
    if (f.ground?.oneWay) {
      const avg = (f.ground.oneWay[0] + f.ground.oneWay[1]) / 2;
      ground = toManwon(avg * 2, r.country);
      groundTxt = ` + ${f.ground.label} 왕복 약 ${Math.round(avg * 2)}${cur}`;
    } else if (f.ground) {
      groundTxt = ` (${f.ground.label} 요금 미확인, 제외)`;
    }
    costs.push({ key: "flight", manwon: f.cheapest.price / 10000 + ground, formula: `왕복 ${f.cheapest.price.toLocaleString()}원${groundTxt}`, datum: flightDatum(r) });
    if (p.checkin !== flights.out || p.checkout !== flights.back) warnings.push(`항공 요금은 ${flights.out}~${flights.back} 조회값입니다. 날짜가 다르면 링크에서 다시 확인하세요.`);
  } else {
    costs.push({ key: "flight", manwon: 0, formula: "이 출발 공항의 요금은 조사하지 않아 총비용에서 빠져 있음", datum: { v: null, unit: "원", src: null }, missing: "항공 요금 미확인" });
    warnings.push("선택한 출발 공항의 항공 요금은 미확인이라 총비용에 들어 있지 않습니다.");
  }

  // 비자
  const visa = visaInfo(r.country, stayDays);
  const visaSrc = entry.countries[r.country].visa;
  const extra = r.entryFees ?? [];
  const entryTotal = visa.feeLocal + extra.reduce((s, x) => s + x.fee, 0);
  if (entryTotal > 0) {
    const parts = [...(visa.feeLocal > 0 ? [`${visa.text} ${visa.feeLocal.toLocaleString()}${cur}`] : []), ...extra.map((x) => `${x.name} ${x.fee.toLocaleString()}${cur}`)];
    costs.push({ key: "visa", manwon: toManwon(entryTotal, r.country), formula: `${parts.join(" + ")}${parts.length > 1 ? ` = ${entryTotal.toLocaleString()}${cur}` : ""}`, datum: { v: entryTotal, unit: cur, src: visa.feeLocal > 0 ? visaSrc.src : extra[0]?.src ?? visaSrc.src, date: visaSrc.date, n: visaSrc.n ?? null, nNote: visaSrc.nNote, flag: visaSrc.flag, note: visaSrc.flagNote } });
  }
  if (visa.uncertain) warnings.push(visa.tier.warning ?? `${countries[r.country].nameKo} 무비자 체류 일수가 확정되지 않았습니다. 대사관에 확인하세요.`);

  // 조사 시기와 다른 날짜
  const w = meta.researchWindow;
  const DAY = 86400000;
  if (parse(p.checkin).getTime() < parse(w.checkin).getTime() - 16 * DAY || parse(p.checkout).getTime() > parse(w.checkout).getTime() + 16 * DAY)
    warnings.push(`숙소 요금은 ${w.checkin}~${w.checkout} 조회값입니다. 다른 시기에는 참고용으로만 보세요.`);

  const total = costs.reduce((s, c) => s + c.manwon, 0);

  // ---- 가심비 하위 점수 ----
  const subs: SubScore[] = [];
  const sc = stayClimate(r.id, p.checkin, p.checkout);
  if (sc) {
    const cs = climateScore(sc);
    subs.push({
      key: "climate", score: cs.score,
      detail: `평균 최고 ${sc.tmax}°C · 최저 ${sc.tmin}°C · 강수 ${sc.precipMm}mm/월 · PM2.5 ${sc.pm25 ?? "미확인"} → 100 − 더위 ${cs.heat} − 추위 ${cs.cold} − 비 ${cs.rain} − 먼지 ${cs.dust}`,
      datums: [{ v: sc.tmax, unit: "°C", src: "open-meteo-archive", url: meta.sources["open-meteo-archive"].url, date: climate.period.split("~")[1], dateLabel: "2021~2025년 평균", n: 155, nNote: "5년치 일별 값" }],
    });
  } else subs.push({ key: "climate", score: 50, detail: "기후 자료 없음(중립 50점)", datums: [], uncertain: "미확인" });

  const nG = Math.min(g.gyms.length, 4);
  const heavy = g.gyms.some((x) => x.heavy);
  subs.push({
    key: "gym", score: clamp(30 + 10 * nG + PT_POINTS[g.pt.status] + (heavy ? 15 : 0)),
    detail: `기본 30 + 확인된 헬스장 ${g.gyms.length}곳(최대 4곳) × 10 + PT 요금 ${{ official: "공식 요금표 15", included: "코칭 포함 회비 10", guide: "가이드 기재 10", onsite: "코치 상주·요금 미게시 5", unknown: "미확인 0" }[g.pt.status]} + 고중량 기구 ${heavy ? "확인 15" : "미확인 0"}`,
    datums: [ptDatum(r)],
    uncertain: g.gyms.length === 0 ? "헬스장 개별 정보 미확인" : undefined,
  });

  subs.push({ key: "beach", score: r.beachLevel * 50, detail: ["내륙(바다 없음) → 0", "해안 도시, 해수욕 해변은 근교 이동 → 50", "걸어서 가는 해변 도시 → 100"][r.beachLevel], datums: [factDatum("editorial", meta.collectedAt)] });

  const lodgePts = 10 + (r.lodging.reviewedBudget ? 15 : 0) + (r.lodging.monthlyDirect === true ? 15 : 0) + (r.lodging.supplyHigh ? 10 : 0);
  subs.push({
    key: "convenience", score: clamp(ACCESS_POINTS[f.access] + lodgePts),
    detail: `이동 ${ACCESS_POINTS[f.access]}(${ACCESS_LABEL[f.access]}) + 숙소 ${lodgePts}(기본 10${r.lodging.reviewedBudget ? " + 후기 있는 저가 매물 15" : ""}${r.lodging.monthlyDirect === true ? " + 1개월 직접 계약 확인 15" : ""}${r.lodging.supplyHigh ? " + 매물 공급 많음 10" : ""})`,
    datums: [flightDatum(r), airbnbDatum(r, "median")],
    uncertain: p.origin !== flights.origin ? "이동 점수는 인천 출발 기준" : undefined,
  });

  const sIdx = safety.regions[r.id]?.safetyIndex;
  subs.push({
    key: "safety", score: clamp(0.5 * (sIdx ?? 50) + 0.5 * visa.score),
    detail: `치안 지수 ${sIdx ?? "미확인(50으로 계산)"} × 0.5 + 비자 편의 ${visa.score} × 0.5 (${visa.text})`,
    datums: [safetyDatum(r), factDatum(visaSrc.src, visaSrc.date, { flag: visaSrc.flag, n: visaSrc.n ?? null })],
    uncertain: visa.uncertain ? (visa.tier.short ?? "무비자 일수 미확인") : undefined,
  });

  const order = ["big", "mid", "small"];
  const dist = p.city === "any" ? 1 : Math.abs(order.indexOf(p.city) - order.indexOf(r.cityClass));
  const cityLabel = { big: "대도시", mid: "중간 규모", small: "소도시·로컬" }[r.cityClass];
  subs.push({ key: "city", score: p.city === "any" ? 50 : [100, 50, 0][dist], detail: p.city === "any" ? `${cityLabel} (선호 없음 → 중립 50)` : `${cityLabel} → 선호와 ${["일치 100", "한 단계 차이 50", "반대 0"][dist]}`, datums: [factDatum("editorial", meta.collectedAt)] });

  const wsum = subs.reduce((s, x) => s + p.weights[x.key], 0);
  const gasimbi = wsum > 0 ? subs.reduce((s, x) => s + x.score * p.weights[x.key], 0) / wsum : 50;

  let excluded: string | null = null;
  if (p.beach === "must" && r.beachLevel === 0) excluded = "해변 필수 조건: 내륙 도시";

  return { region: r, nights, costs, total, subs, gasimbi, ratio: gasimbi / total, excluded, warnings };
}

export function computeAll(p: Prefs): RegionResult[] {
  const base = regions.map((r) => computeOne(r, p));
  const pool = base.filter((b) => !b.excluded);
  const maxRatio = Math.max(...(pool.length ? pool : base).map((b) => b.ratio));
  const a = p.alpha / 100;
  const out: RegionResult[] = base.map((b) => {
    const gaseongbi = clamp((100 * b.ratio) / maxRatio);
    const overBudget = Math.max(0, b.total - p.budget);
    const penalty = p.budget > 0 ? Math.min(40, (overBudget / p.budget) * 200) : 0;
    const final = Math.max(0, a * gaseongbi + (1 - a) * b.gasimbi - penalty);
    return { ...b, gaseongbi, overBudget, penalty, final, rank: 0 };
  });
  out.sort((x, y) => Number(!!x.excluded) - Number(!!y.excluded) || y.final - x.final || x.total - y.total);
  out.forEach((o, i) => (o.rank = i + 1));
  return out;
}

/** 추천 근거 문장: 1순위가 다른 지역보다 두드러지는 점과 약한 점 */
export function reasons(top: RegionResult, all: RegionResult[], p: Prefs): { good: string[]; bad: string[] } {
  const pool = all.filter((x) => !x.excluded);
  const good: string[] = [];
  const bad: string[] = [];
  const costRank = [...pool].sort((a, b) => a.total - b.total).findIndex((x) => x.region.id === top.region.id) + 1;
  good.push(`총비용 ${Math.round(top.total)}만원으로 후보 ${pool.length}곳 중 ${costRank}번째로 쌉니다.`);
  for (const s of top.subs) {
    if (p.weights[s.key] === 0) continue;
    const label = FACTORS.find((f) => f.key === s.key)!.label;
    const rank = [...pool].sort((a, b) => b.subs.find((x) => x.key === s.key)!.score - a.subs.find((x) => x.key === s.key)!.score).findIndex((x) => x.region.id === top.region.id) + 1;
    if (rank <= 3 && s.score >= 60) good.push(`${label} ${Math.round(s.score)}점 (${rank}위): ${s.detail.split(" → ")[0]}`);
    else if (rank > pool.length - 3 || s.score < 40) bad.push(`${label} ${Math.round(s.score)}점 (${rank}위): ${s.detail.split(" → ")[0]}`);
  }
  if (top.overBudget > 0) bad.push(`예산을 ${Math.round(top.overBudget)}만원 넘습니다(감점 ${top.penalty.toFixed(1)}).`);
  return { good, bad };
}
