// 자주 나오는 키의 한국어 이름. 없는 키는 키 이름을 그대로 보여 줍니다.
export const LABELS: Record<string, string> = {
  id: "id(영문, 바꾸면 다른 파일 연결이 끊김)", nameKo: "이름(한국어)", nameEn: "이름(영어)", name: "이름", country: "나라 코드", zone: "권역",
  area: "추천 동네", lat: "위도", lon: "경도", numbeoSlug: "Numbeo 도시 주소 이름", airport: "공항 코드", airbnbPlace: "에어비앤비 검색 지명",
  cityClass: "도시 규모", beachLevel: "해변 수준", localListing: "현지 매물 사이트", site: "사이트", url: "주소(URL)",
  numbeo: "물가(Numbeo)", date: "조사 날짜", n: "표본 수", nNote: "표본 설명", rentCenter: "월세 1베드(도심)", rentOutside: "월세 1베드(외곽)",
  gym: "헬스장 월 이용료", gymRange: "헬스장 범위", meal: "저렴한 식당 한 끼", chickenKrw: "닭가슴살(원)",
  airbnb: "에어비앤비(만원/월)", low: "최저", median: "중앙값", high: "최고", listings: "저가 매물", price: "가격", rating: "평점", reviews: "후기 수",
  lodging: "숙소 상황", reviewedBudget: "후기 있는 저가 매물 있음", monthlyDirect: "월 단위 직거래 가능", supplyHigh: "매물 많음",
  summary: "한 줄 요약", pros: "장점", cons: "단점", localRent: "현지 월세 정보", text: "문장", src: "출처 id", src2: "출처 id 2",
  entryFees: "입국 비용", fee: "금액(현지 통화)", currency: "통화 코드", currencyKo: "통화 이름", zones: "권역(id → 이름)", visa: "비자",
  tiers: "체류일수 단계", untilDay: "며칠까지(마지막은 비움)", score: "점수(0~100)", uncertain: "불확실", short: "짧은 문구", warning: "경고 문구",
  feeNote: "금액 설명", stayHint: "체류 안내", avoidTip: "피하는 방법", returnTicketNote: "귀국 항공권 안내", gymSearchLocal: "헬스장 현지어 검색어",
  links: "링크", esim: "eSIM", rideHail: "차량 호출", label: "표시 이름", type: "유형", source: "출처 id", fetchedAt: "받은 날짜", note: "메모",
  collectedAt: "조사 날짜(에어비앤비 등)", researchWindow: "조사 조건", checkin: "체크인", checkout: "체크아웃", flightOut: "출국편", flightBack: "귀국편", origin: "출발 공항",
  sources: "출처 목록", types: "출처 유형",
  shortStay: "단기 임대 규정", minNights: "최소 박수(비우면 안내만)", advice: "권하는 대처",
  dest: "도착 공항", via: "경유 공항", access: "항공편 종류", routes: "지역별 항공 경로", origins: "출발 공항 목록",
  howToFindPt: "PT 찾는 법", checklist: "준비 목록", departure: "출국", afterArrival: "도착 후", returnHome: "귀국", military: "병역", groups: "묶음", items: "항목", title: "제목",
  brand: "브랜드", intro: "인트로", nav: "메뉴", home: "첫 화면", result: "결과 화면", footer: "바닥글", pages: "화면별 제목", kicker: "작은 제목", subtitle: "부제", cta: "버튼 문구", enabled: "켜기",
};
export const label = (k: string | number) => (typeof k === "number" ? `${k + 1}번` : LABELS[k] ? `${LABELS[k]}` : k);
