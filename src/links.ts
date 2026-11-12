// 외부 예약·검색 사이트로 가는 딥링크. 결제는 전부 외부에서 일어납니다.
import { airbnbSearchUrl, flights, type Country, type Region } from "./data";

const yymmdd = (d: string) => d.slice(2, 4) + d.slice(5, 7) + d.slice(8, 10);

export function googleFlightsUrl(from: string, to: string, out: string, back: string) {
  const q = `Flights from ${from} to ${to} on ${out} through ${back}`;
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(q)}&curr=KRW&hl=ko`;
}
export function googleFlightsOneWayUrl(from: string, to: string, date: string) {
  const q = `One way flights from ${from} to ${to} on ${date}`;
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(q)}&curr=KRW&hl=ko`;
}
export function skyscannerUrl(from: string, to: string, out: string, back: string) {
  return `https://www.skyscanner.co.kr/transport/flights/${from.toLowerCase()}/${to.toLowerCase()}/${yymmdd(out)}/${yymmdd(back)}/?adultsv2=1&cabinclass=economy&rtn=1`;
}
export function airbnbUrl(r: Region, checkin: string, checkout: string, monthlyCapManwon?: number | null) {
  return airbnbSearchUrl(r.airbnbPlace, checkin, checkout, monthlyCapManwon ? monthlyCapManwon * 10000 : null);
}
export function mapsSearchUrl(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export interface LinkItem { label: string; url: string; hint?: string }

export function flightLinks(r: Region, origin: string, out: string, back: string): LinkItem[] {
  const f = flights.routes[r.id];
  const items: LinkItem[] = [
    { label: `구글 항공편 ${origin}→${f.dest}`, url: googleFlightsUrl(origin, f.dest, out, back), hint: `${out} 출국 · ${back} 귀국` },
    { label: `스카이스캐너 ${origin}→${f.dest}`, url: skyscannerUrl(origin, f.dest, out, back), hint: `${out} ~ ${back}` },
  ];
  if (f.access === "separate") {
    items.push(
      { label: `별도 발권 ① ${origin}→BKK 왕복`, url: googleFlightsUrl(origin, "BKK", out, back), hint: "국제선 구간" },
      { label: `별도 발권 ② DMK→${f.dest} 편도(가는 날)`, url: googleFlightsOneWayUrl("DMK", f.dest, out), hint: "국내선, 돈므앙 출발" },
      { label: `별도 발권 ③ ${f.dest}→DMK 편도(오는 날)`, url: googleFlightsOneWayUrl(f.dest, "DMK", back), hint: "국내선, 귀국 전" }
    );
  }
  return items;
}

// 생활 인프라 예약·조회 사이트. 2026-11-12에 응답(200)을 확인한 주소만 넣었습니다. 제휴·추적 매개변수 없음.
const ESIM_URL: Record<Country, string> = { TH: "https://www.airalo.com/thailand-esim", PH: "https://www.airalo.com/philippines-esim" };
const GRAB_URL: Record<Country, string> = { TH: "https://www.grab.com/th/en/", PH: "https://www.grab.com/ph/" };
const INSURANCE_COMPARE_URL = "https://www.e-insmarket.or.kr/";
const SAFETY_URL = "https://www.0404.go.kr/";

export function insuranceLinks(): LinkItem[] {
  return [
    { label: "보험다모아 (여행자보험 비교)", url: INSURANCE_COMPARE_URL, hint: "보험협회 공동 운영 온라인 보험슈퍼마켓" },
    { label: "해외안전여행 (외교부)", url: SAFETY_URL, hint: "여행경보 단계, 해외안전여행 신고" },
  ];
}
export function esimLinks(r: Region): LinkItem[] {
  return [
    { label: `Airalo ${r.country === "TH" ? "태국" : "필리핀"} eSIM`, url: ESIM_URL[r.country], hint: "기간·데이터량별 요금 조회" },
    { label: `${r.nameKo} 유심 판매처 지도`, url: mapsSearchUrl(`SIM card shop ${r.nameEn}`), hint: "도착 후 현지 유심을 살 경우" },
  ];
}
export function transportLinks(r: Region): LinkItem[] {
  return [
    { label: "Grab (차량 호출)", url: GRAB_URL[r.country], hint: "앱 설치 후 카드 등록은 출국 전에" },
    { label: `${r.airport} 공항 → 숙소 경로`, url: `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(`${r.airport} airport`)}&destination=${encodeURIComponent(r.nameEn)}`, hint: "구글 지도 길찾기" },
  ];
}
export function gymLinks(r: Region, officialGyms: { name: string; url: string }[]): LinkItem[] {
  return [
    ...officialGyms.map((g) => ({ label: `${g.name} 요금표`, url: g.url, hint: "헬스장 공식 페이지" })),
    { label: `${r.nameKo} 헬스장 지도`, url: mapsSearchUrl(`gym in ${r.nameEn}`), hint: "후기·사진으로 고르고 일일권으로 먼저 체험" },
    { label: `${r.nameKo} 코워킹 스페이스 지도`, url: mapsSearchUrl(`coworking space ${r.nameEn}`), hint: "원격 근무를 할 경우" },
  ];
}

export function lodgingLinks(r: Region, checkin: string, checkout: string, monthlyCapManwon?: number | null): LinkItem[] {
  return [
    { label: "에어비앤비 (집 전체, 날짜 적용)", url: airbnbUrl(r, checkin, checkout, null), hint: `${checkin} ~ ${checkout} · 성인 1명` },
    ...(monthlyCapManwon
      ? [{ label: `에어비앤비 (월 ${monthlyCapManwon}만원 이하)`, url: airbnbUrl(r, checkin, checkout, monthlyCapManwon), hint: "가격 상한 적용" }]
      : []),
    { label: `${r.localListing.site} 콘도 임대 목록`, url: r.localListing.url, hint: "지역만 적용 (이 사이트는 날짜 조건을 주소로 받지 않음)" },
  ];
}
