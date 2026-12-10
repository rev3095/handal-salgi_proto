# 조사 결과를 앱 데이터로 옮기는 형식 (조사 세션용)

자기 조사 파일(`docs/research/<이름>.md`)에서 **확인된 값만** 골라 `docs/research/<이름>.json` 하나로 저장한다.
- 새로 검색하지 않는다(파일에 있는 내용만 옮김). 하위 에이전트 금지.
- "검색 결과 요약에서만 봄"인 값은 `"check": "summary"`, 페이지를 열어 확인한 값은 `"check": "page"`.
- 모르는 숫자는 `null`. 지어내지 않는다. 금액은 현지 통화 숫자.
- `date`는 자료 날짜(모르면 조사일 2026-12-10), YYYY-MM-DD.
- 지역 id: cebu-city, dumaguete, davao, iloilo, bacolod, chiang-mai, pattaya-jomtien, hua-hin, chiang-rai, udon-thani (일본은 fukuoka, osaka, sapporo, naha, tokyo).
- 로컬(현지어·현지인 대상)을 먼저, 대형 업체는 비교용으로만.

```json
{
  "sources": {
    "<새 출처 id, 영문 소문자-하이픈>": { "name": "한국어 이름", "type": "listing|official|stat|guide|unofficial", "url": "https://..." }
  },
  "regions": {
    "<지역 id>": {
      "localRent": {
        "studio": { "low": 0, "median": 0, "high": 0, "n": 0, "currency": "PHP", "src": "<출처 id>", "date": "", "check": "page", "note": "어떤 매물(유형·동네)" },
        "room":   { "low": 0, "median": 0, "high": 0, "n": 0, "currency": "PHP", "src": "", "date": "", "check": "page", "note": "하숙·원룸·bedspace 등" }
      },
      "vsBig": { "text": "같은 조건 대형 업체(에어비앤비 등) 대비 로컬이 몇 % 싼지 한 문장", "src": "", "check": "page" },
      "terms": { "deposit": "보증금·선불 관행 한 줄", "minStay": "최소 계약 기간과 단기 가능 여부 한 줄", "utilities": "전기 단가 등 별도 비용 한 줄", "src": "" },
      "channels": [
        { "kind": "local", "name": "사이트·커뮤니티·업체 이름", "url": "https://... 또는 null", "lang": "th|tl|ceb|hil|ja|en", "how": "어떻게 쓰는지·외국인 이용 가능 여부 한 줄", "src": "" }
      ],
      "areas": [ { "name": "동네 이름", "text": "살기 좋은 이유 또는 피할 이유 한 줄", "good": true, "src": "" } ],
      "tips": [ { "text": "현지인 요령 한 줄(교통·시장·생활)", "src": "" } ]
    }
  },
  "country": {
    "<나라 코드 PH|TH|JP>": {
      "tips": [ { "text": "나라 공통 요령·규칙 한 줄", "src": "" } ],
      "costs": [ { "label": "항목(예: 전기 단가, 지프니 기본요금)", "value": 0, "unit": "PHP/kWh", "src": "", "date": "", "check": "page" } ]
    }
  }
}
```
없는 칸은 빼도 된다. channels는 지역당 최대 8개, areas 최대 5개, tips 최대 6개, country.tips 최대 10개, costs 최대 15개.
