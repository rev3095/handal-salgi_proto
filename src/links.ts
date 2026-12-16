import localLinksJson from "../data/local.json";
// 외부 예약·검색 사이트로 가는 딥링크. 결제는 전부 외부에서 일어납니다.
import { airbnbSearchUrl, countries, flights, type Region } from "./data";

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
export function kayakUrl(from: string, to: string, out: string, back: string) {
  return `https://www.kayak.co.kr/flights/${from}-${to}/${out}/${back}`;
}
export function tripFlightUrl(from: string, to: string, out: string, back: string) {
  return `https://kr.trip.com/flights/showfarefirst?dcity=${from.toLowerCase()}&acity=${to.toLowerCase()}&ddate=${out}&rdate=${back}&triptype=rt&class=y&quantity=1&locale=ko-KR&curr=KRW`;
}
export function bookingUrl(place: string, checkin: string, checkout: string) {
  return `https://www.booking.com/searchresults.ko.html?ss=${encodeURIComponent(place).replace(/%20/g, "+")}&checkin=${checkin}&checkout=${checkout}&group_adults=1&no_rooms=1&group_children=0`;
}
export function airbnbUrl(r: Region, checkin: string, checkout: string, monthlyCapManwon?: number | null) {
  return airbnbSearchUrl(r.airbnbPlace, checkin, checkout, monthlyCapManwon ? monthlyCapManwon * 10000 : null);
}
export function mapsSearchUrl(query: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export interface LinkItem { label: string; url: string; hint?: string; group?: string }

// 2026-11-13 확인: 아래 비교 사이트 주소는 실제로 열어 같은 노선·날짜 검색 결과가 나오는 것을 봤습니다.
// (네이버 항공권·모몬도는 자동 확인이 막혀 넣지 않았습니다.)
export const FLIGHT_COMPARE_GROUP = "같은 조건으로 여러 곳 비교";

export function flightLinks(r: Region, origin: string, out: string, back: string): LinkItem[] {
  const f = flights.routes[r.id];
  const g = FLIGHT_COMPARE_GROUP;
  const items: LinkItem[] = [
    { label: `구글 항공편 ${origin}→${f.dest}`, url: googleFlightsUrl(origin, f.dest, out, back), hint: "항공사 운임 위주 · 날짜별 가격 그래프", group: g },
    { label: `스카이스캐너 ${origin}→${f.dest}`, url: skyscannerUrl(origin, f.dest, out, back), hint: "여행사 운임까지 함께 비교", group: g },
    { label: `카약 ${origin}→${f.dest}`, url: kayakUrl(origin, f.dest, out, back), hint: "여러 예약 사이트 운임을 한 화면에", group: g },
    { label: `트립닷컴 ${origin}→${f.dest}`, url: tripFlightUrl(origin, f.dest, out, back), hint: "앞뒤 날짜 운임을 표로 비교", group: g },
  ];
  if (f.access === "separate" && f.via) {
    const { intl, domestic, domesticNote } = f.via;
    items.push(
      { label: `별도 발권 ① ${origin}→${intl} 왕복`, url: googleFlightsUrl(origin, intl, out, back), hint: "국제선 구간", group: "별도 발권" },
      { label: `별도 발권 ② ${domestic}→${f.dest} 편도(가는 날)`, url: googleFlightsOneWayUrl(domestic, f.dest, out), hint: `국내선${domesticNote ? `, ${domesticNote}` : ""}`, group: "별도 발권" },
      { label: `별도 발권 ③ ${f.dest}→${domestic} 편도(오는 날)`, url: googleFlightsOneWayUrl(f.dest, domestic, back), hint: "국내선, 귀국 전", group: "별도 발권" }
    );
  }
  return items;
}

// 생활 인프라 예약·조회 사이트. 2026-11-12에 응답(200)을 확인한 주소만 넣었습니다. 제휴·추적 매개변수 없음.
// 나라별 eSIM·차량 호출 주소는 data/countries.json 의 links 에 있습니다.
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
    { ...countries[r.country].links.esim, hint: "기간·데이터량별 요금 조회" },
    { label: `${r.nameKo} 유심 판매처 지도`, url: mapsSearchUrl(`SIM card shop ${r.nameEn}`), hint: "도착 후 현지 유심을 살 경우" },
  ];
}
export function transportLinks(r: Region): LinkItem[] {
  return [
    { ...countries[r.country].links.rideHail, hint: "앱 설치 후 카드 등록은 출국 전에" },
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
  // 현지 사이트·커뮤니티를 먼저, 해외 예약 사이트는 비교용으로 맨 뒤에
  const local = "현지 월세 (직접 계약, 싼 순서로 먼저 보기)";
  const book = "참고: 해외 예약 사이트 (보통 더 비쌈)";
  const ch = ((localLinksJson as unknown as { regions: Record<string, { channels?: { kind: string; name: string; url: string; how?: string }[] }> }).regions[r.id]?.channels ?? [])
    .filter((c) => c.kind !== "big" && !!c.url)
    .slice(0, 5)
    .map((c) => ({ label: c.name, url: c.url, hint: c.how ?? "현지 사이트", group: local }));
  const own = { label: `${r.localListing.site} 임대 목록`, url: r.localListing.url, hint: "지역만 적용 · 계약 조건은 아래 확인 목록 참고", group: local };
  return [
    ...(ch.length ? ch : [own]),
    ...(ch.some((c) => c.url === own.url) || !ch.length ? [] : [own]),
    { label: "에어비앤비 (집 전체, 날짜 적용)", url: airbnbUrl(r, checkin, checkout, null), hint: `${checkin} ~ ${checkout} · 성인 1명`, group: book },
    ...(monthlyCapManwon
      ? [{ label: `에어비앤비 (월 ${monthlyCapManwon}만원 이하)`, url: airbnbUrl(r, checkin, checkout, monthlyCapManwon), hint: "가격 상한 적용", group: book }]
      : []),
    { label: "부킹닷컴 (아파트·호텔)", url: bookingUrl(r.nameEn, checkin, checkout), hint: "필터에서 '아파트'를 고르면 주방 있는 숙소만", group: book },
  ];
}
