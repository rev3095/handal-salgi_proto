// 정적 JSON 시드 데이터를 읽어 타입을 붙이고, 화면에서 쓰는 '출처 달린 값(Datum)'으로 바꿉니다.
import regionsJson from "../data/regions.json";
import exchangeJson from "../docs/research/exchange-2026.json";
import sourcesJson from "../data/sources.json";
import fxJson from "../data/fx.json";
import flightsJson from "../data/flights.json";
import gymsJson from "../data/gyms.json";
import entryJson from "../data/entry.json";
import climateJson from "../data/climate.json";
import safetyJson from "../data/safety.json";
import countriesJson from "../data/countries.json";

/** 나라 코드. data/countries.json 의 키입니다(예: "TH"). */
export type Country = string;
/** 체류일수 구간별 비자 절차. untilDay 가 null 이면 마지막 단계 */
export interface VisaTier { untilDay: number | null; score: number; fee: number; text: string; uncertain?: boolean; short?: string; warning?: string; feeNote?: string; stayHint?: string; avoidTip?: string }
export interface CountryConfig {
  nameKo: string; currency: string; currencyKo: string;
  /** 큰 권역: id → 이름 */
  zones: Record<string, string>;
  visa: { tiers: VisaTier[] };
  returnTicketNote: string; gymSearchLocal: string;
  /** 조사한 나라만: 이 박수 미만 단기 임대의 법적 제한 */
  shortStay?: { minNights: number | null; text: string; advice: string; src: string[]; date: string };
  links: { esim: { label: string; url: string }; rideHail: { label: string; url: string } };
}
export type SourceType = "official" | "stat" | "listing" | "guide" | "unofficial";
export type Flag = "conflict" | "stale" | "imputed";

/** 출처·날짜·표본이 붙은 값 하나. v 가 null 이면 '미확인'입니다. */
export interface Datum {
  v: number | null;
  unit: string;
  src: string | null;
  url?: string | null;
  date?: string | null;
  dateLabel?: string;
  n?: number | null;
  nNote?: string;
  flag?: Flag;
  note?: string;
  /** 숫자가 아닌 사실(문장)에 등급만 붙일 때 true */
  known?: boolean;
}

export interface Listing { name: string; url: string; price: number; rating: number | null; reviews: number }
export interface Region {
  id: string; nameKo: string; nameEn: string; country: Country; /** 나라 안의 큰 권역. countries.json 의 zones 키 */ zone: string; area: string;
  lat: number; lon: number; numbeoSlug: string; airport: string; airbnbPlace: string;
  cityClass: "big" | "mid" | "small"; beachLevel: 0 | 1 | 2;
  localListing: { site: string; url: string };
  numbeo: { date: string; n: number; nNote: string; rentCenter: number; rentOutside: number; gym: number; gymRange: number[] | null; meal: number; chickenKrw: number | null };
  airbnb: { n: number | null; nNote: string; low: number | null; median: number; high: number | null; listings: Listing[] };
  lodging: { reviewedBudget: boolean; monthlyDirect: boolean | null; supplyHigh: boolean };
  summary: string; pros: string[]; cons: string[];
  localRent: { text: string; src: string; date: string | null; n?: number; url?: string }[];
  /** 그 지역에만 붙는 입국 비용(현지 통화). 예: 발리 관광세 */
  entryFees?: { name: string; fee: number; src: string; url?: string; date?: string | null }[];
}
export interface Gym {
  name: string; area: string; dayPass: number[] | null; monthly: number | null; monthlyRange?: (number | null)[];
  equip: string; heavy: boolean; src?: string; date?: string; n?: number; url?: string; flag?: Flag;
}
export interface Pt {
  /** 출처 원문 주소(출처 목록의 대표 주소와 다를 때) */
  url?: string;
  status: "official" | "guide" | "included" | "onsite" | "unknown";
  perSession: number[] | null; est: number | null; estNote?: string; includedMonthly?: number;
  packs: string; src: string | null; src2?: string; date: string | null; dateLabel?: string; n: number | null; flag?: Flag; flagNote?: string;
}
export interface GymRegion {
  listSrc?: string[]; listDate?: string; listDateLabel?: string; listN?: number; listNote?: string;
  gyms: Gym[]; pt: Pt; notes: string[];
}
export interface FlightRoute {
  dest: string; access: "direct" | "direct-bus" | "connect" | "separate";
  cheapest: { price: number; route: string };
  alts: { price: number; route: string }[];
  ground: { label: string; currency: string; oneWay: number[] | null; src: string | null; note: string } | null;
  /** 별도 발권일 때: 국제선 도착 공항과 국내선 출발 공항 */
  via?: { intl: string; domestic: string; domesticNote?: string };
  tips: string[];
}
export interface ClimateMonth { m: number; tmax: number; tmin: number; rainDays: number; precipMm: number; pm25: number | null; days: number }
export interface SafetyRow { url: string; safetyIndex: number | null; crimeIndex: number | null; safeDay: number | null; safeNight: number | null; contributors: number | null; lastUpdate: string | null }

export const regions = regionsJson as unknown as Region[];
export const meta = sourcesJson as unknown as {
  collectedAt: string;
  researchWindow: { checkin: string; checkout: string; flightOut: string; flightBack: string; origin: string };
  types: Record<SourceType, string>;
  sources: Record<string, { name: string; type: SourceType; url: string | null }>;
};
export const fx = fxJson as { source: string; fetchedAt: string; rateDate: string; rateDateBy?: Record<string, string>; usd: Record<string, number>; krwPer: Record<string, number> };

import localJson from "../data/local.json";
type LocalRent = { median: number | null; currency: string; src: string; date: string; n: number | null; check: string; note?: string };
type LocalMeal = { low: number | null; currency: string; items: { value: number; src: string; date?: string }[]; note?: string };
type LocalGym = { name: string; monthly: number | null; currency: string; src: string | null };
/** Numbeo 값이 없을 때 쓰는 현지 조사값(한 끼 하한, 헬스장 월 회비 중앙값). data/local.json */
export const localLivingOf = (id: string): { meal?: Datum; gym?: Datum } => {
  const r = (localJson as unknown as { regions: Record<string, { mealCheap?: LocalMeal; gyms?: LocalGym[] }> }).regions[id];
  const out: { meal?: Datum; gym?: Datum } = {};
  if (r?.mealCheap?.low != null) {
    const it = r.mealCheap.items.find((x) => x.value === r.mealCheap!.low);
    out.meal = { v: r.mealCheap.low, unit: r.mealCheap.currency, src: it?.src ?? null, date: it?.date ?? null, n: r.mealCheap.items.length, nNote: "현지 조사 한 끼 가격 하한", note: r.mealCheap.note };
  }
  const gs = (r?.gyms ?? []).filter((g) => g.monthly != null).sort((a, b) => a.monthly! - b.monthly!);
  if (gs.length) {
    const g = gs[Math.floor((gs.length - 1) / 2)];
    out.gym = { v: g.monthly, unit: g.currency + "/월", src: g.src, n: gs.length, nNote: `현지 헬스장 ${gs.length}곳 월 회비 중앙값(${g.name})` };
  }
  return out;
};
/** 현지 직접 계약 스튜디오(없으면 방 한 칸) 월세. data/local.json */
export const localRentOf = (id: string): LocalRent | undefined => {
  const reg = (localJson as unknown as { regions: Record<string, { localRent?: { studio?: LocalRent; room?: LocalRent }; listings?: { type: string; monthly: number | null; currency: string; src?: string; date?: string; check?: string; stale?: boolean }[] }> }).regions[id];
  const lr = reg?.localRent;
  if (lr?.studio?.median != null) return lr.studio;
  if (lr?.room?.median != null) return lr.room;
  // 조사 요약에 중앙값이 없으면 현지 매물 목록(오래된 글 제외)의 중앙값을 쓴다. 스튜디오류 5건 이상이면 그것, 아니면 전체
  const ls = (reg?.listings ?? []).filter((x) => x.monthly != null && !x.stale);
  const studio = ls.filter((x) => x.type !== "room");
  const use = studio.length >= 5 ? studio : ls;
  if (use.length < 5) return undefined;
  const v = use.map((x) => x.monthly!).sort((p, q) => p - q);
  const m = v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
  const first = use.find((x) => x.src) ?? use[0];
  return { median: m, currency: use[0].currency, src: first.src ?? "", date: first.date ?? "", n: use.length, note: "현지 매물 목록 중앙값(오래된 글 제외)", check: use.some((x) => x.check === "summary") ? "summary" : "page" };
};
export const flights = flightsJson as unknown as {
  source: string; date: string; origin: string; out: string; back: string; note: string;
  origins: { code: string; name: string; hasData: boolean }[];
  routes: Record<string, FlightRoute>;
};
export const gyms = gymsJson as unknown as { note: string; regions: Record<string, GymRegion>; howToFindPt: string[] };
export const entry = entryJson as unknown as {
  countries: Record<Country, any>;
  military: { src: string; items: string[] };
  checklist: { src: string; note: string; groups: { title: string; items: string[] }[] };
  departure: { src: string; note: string; steps: { t: string; d: string }[] };
  afterArrival: { src: string; note: string; groups: { title: string; items: string[] }[] };
  returnHome: { src: string; steps: { t: string; d: string }[] };
};
export const climate = climateJson as unknown as { source: string; airSource: string; fetchedAt: string; period: string; airPeriod: string; regions: Record<string, ClimateMonth[]> };
export const safety = safetyJson as unknown as { source: string; fetchedAt: string; regions: Record<string, SafetyRow> };

export const countries = Object.fromEntries(Object.entries(countriesJson).filter(([k]) => !k.startsWith("_"))) as unknown as Record<Country, CountryConfig>;
/** 지역 데이터에 실제로 쓰인 나라 코드(등장 순) */
export const countryCodes: Country[] = [...new Set(regions.map((r) => r.country))];
export const countryNames = () => countryCodes.map((c) => countries[c].nameKo).join("·");

export const regionById = (id: string) => regions.find((r) => r.id === id);
export const curOf = (c: Country) => countries[c].currency;
export const curKo = (c: Country) => countries[c].currencyKo;
export const countryKo = (c: Country) => countries[c].nameKo;
export const zoneKo = (r: Region) => countries[r.country].zones[r.zone] ?? r.zone;
/** 현지 통화 금액 → 만원 */
/** 현지에서 실제로 환전할 때의 원화 환산(가장 유리한 경로의 기준환율 대비 차이 반영). docs/research/exchange-2026.json */
type ExRoute = { id: string; label: string; rate: number | null; vsMidPct: number | null; fixedFee?: string | number | null; where?: string; src?: string; date?: string; check?: string; note?: string };
export const exchange = exchangeJson as unknown as { date: string | null; countries: Record<string, { midKrwPer1000?: number; best?: string; routes: ExRoute[]; regionsWhere?: Record<string, string> }> };
export const bestRoute = (country: string): ExRoute | undefined => {
  const c = exchange.countries[country];
  if (!c) return undefined;
  return c.routes.find((r) => r.id === c.best && r.vsMidPct != null) ?? c.routes.filter((r) => r.vsMidPct != null).sort((a, b) => b.vsMidPct! - a.vsMidPct!)[0];
};
/** 현지 통화 1단위를 실제로 얻는 데 드는 원화. 덜 받는 만큼(vsMidPct<0) 비싸진다 */
export const krwPerEff = (country: string): number => {
  const mid = fx.krwPer[curOf(country as Country)];
  const b = bestRoute(country);
  return b && b.vsMidPct != null ? mid / (1 + b.vsMidPct / 100) : mid;
};
export const toManwon = (amount: number, country: Country) => (amount * krwPerEff(country)) / 10000;

// ---- Datum 생성기 ----
const numbeoUrl = (r: Region) => `https://www.numbeo.com/cost-of-living/in/${r.numbeoSlug}?displayCurrency=${curOf(r.country)}`;

export function numbeoDatum(r: Region, field: "rentCenter" | "rentOutside" | "gym" | "meal"): Datum {
  return { v: r.numbeo[field], unit: curKo(r.country), src: "numbeo-col", url: numbeoUrl(r), date: r.numbeo.date, n: r.numbeo.n, nNote: r.numbeo.nNote };
}
export function chickenDatum(r: Region): Datum {
  return { v: r.numbeo.chickenKrw, unit: "원", src: "numbeo-col", url: numbeoUrl(r), date: r.numbeo.date, n: r.numbeo.n, nNote: r.numbeo.nNote };
}
export function airbnbSearchUrl(place: string, checkin: string, checkout: string, priceMax?: number | null) {
  const p = new URLSearchParams({ checkin, checkout, adults: "1" });
  let u = `https://www.airbnb.co.kr/s/${place}/homes?${p.toString()}&room_types%5B%5D=Entire%20home%2Fapt`;
  if (priceMax && priceMax > 0) u += `&price_max=${Math.round(priceMax)}`;
  return u;
}
export function airbnbDatum(r: Region, field: "median" | "low" | "high"): Datum {
  const w = meta.researchWindow;
  return { v: r.airbnb[field], unit: "만원/월", src: "airbnb-search", url: airbnbSearchUrl(r.airbnbPlace, w.checkin, w.checkout), date: meta.collectedAt, n: r.airbnb.n, nNote: r.airbnb.nNote };
}
/** 후기 있는 최저가 매물(없으면 후기 없는 최저가) */
export function budgetListing(r: Region): Listing {
  return r.airbnb.listings.find((l) => l.reviews > 0) ?? r.airbnb.listings[0];
}
export function listingDatum(l: Listing): Datum {
  return { v: l.price, unit: "만원/월", src: "airbnb-search", url: l.url, date: meta.collectedAt, n: 1, nNote: l.reviews > 0 ? `매물 1건 · 평점 ${l.rating} (후기 ${l.reviews})` : "매물 1건 · 후기 없음" };
}
export function flightDatum(r: Region): Datum {
  const f = flights.routes[r.id];
  return { v: f.cheapest.price, unit: "원", src: "google-flights", url: `https://www.google.com/travel/flights?q=${encodeURIComponent(`Flights from ${flights.origin} to ${f.dest} on ${flights.out} through ${flights.back}`)}&curr=KRW&hl=ko`, date: flights.date, n: 1, nNote: `조회 1회 · ${flights.out}~${flights.back}` };
}
export function gymListDatum(r: Region, g: Gym, v: number | null, unitSuffix = ""): Datum {
  const gr = gyms.regions[r.id];
  const src = g.src ?? gr.listSrc?.[0] ?? null;
  return { v, unit: curKo(r.country) + unitSuffix, src, url: g.url ?? (src ? meta.sources[src]?.url : null), date: g.date ?? gr.listDate ?? null, dateLabel: g.date ? undefined : gr.listDateLabel, n: g.n ?? gr.listN ?? null, nNote: g.src ? "요금표 1건" : `가이드 ${gr.listN ?? "?"}곳`, flag: g.flag };
}
export function ptDatum(r: Region): Datum {
  const pt = gyms.regions[r.id].pt;
  return { v: pt.est, unit: curKo(r.country) + "/회", src: pt.src, url: pt.url ?? (pt.src ? meta.sources[pt.src]?.url : null), date: pt.date, dateLabel: pt.dateLabel, n: pt.n, nNote: pt.status === "official" ? "요금표 1건" : pt.n ? `자료 ${pt.n}건` : undefined, flag: pt.flag, note: pt.flagNote };
}
export function safetyDatum(r: Region): Datum {
  const s = safety.regions[r.id];
  return { v: s?.safetyIndex ?? null, unit: "점", src: "numbeo-crime", url: s?.url, date: safety.fetchedAt, n: s?.contributors ?? null, nNote: s?.contributors ? `입력자 ${s.contributors}명` : "입력자 수 미수집" };
}
export function climateDatum(v: number | null, unit: string, air = false, days = 155): Datum {
  return { v, unit, src: air ? "open-meteo-air" : "open-meteo-archive", url: meta.sources[air ? "open-meteo-air" : "open-meteo-archive"].url, date: (air ? climate.airPeriod : climate.period).split("~")[1], dateLabel: (air ? climate.airPeriod : climate.period).replace(/-\d\d-\d\d/g, "").replace("~", "~") + "년 평균", n: air ? Math.round((days * 3) / 5) : days, nNote: air ? "3년치 시간별 값" : "5년치 일별 값" };
}
export function fxDatum(cur: string): Datum {
  return { v: fx.krwPer[cur], unit: "원", src: "er-api", url: meta.sources["er-api"].url, date: fx.rateDateBy?.[cur] ?? fx.rateDate, n: 1, nNote: "환율 고시값" };
}
/** 문장으로 된 사실에 출처 등급을 붙일 때 */
export function factDatum(src: string | null, date: string | null = null, extra: Partial<Datum> = {}): Datum {
  return { v: null, known: !!src, unit: "", src, url: src ? meta.sources[src]?.url : null, date, ...extra };
}
