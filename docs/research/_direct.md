# 직거래 매물 조사 안내 (direct-*.json)

목표: 해외 영미권 예약 사이트(에어비앤비·Booking·Agoda)가 아니라, **현지인이 쓰는 매물 사이트·커뮤니티 공개 글**에서 한두 달 살 수 있는 싼 방을 모읍니다.

- 지역마다 실제 매물 **8~15건**을 모읍니다. 대상은 방, 스튜디오, 1BR, 게스트하우스나 펜션의 월 단위 요금입니다.
- 매물 페이지를 직접 열어 확인한 것만 넣습니다. 숫자는 지어내지 않습니다. 열지 못하면 넣지 않습니다.
- 출처는 현지어 사이트를 우선합니다. 예: TH RentHub·DDproperty·Livinginsider, VN muaban·phongtro123, ID Mamikos·Rukita·OLX, TW 591, MY iBilik·Mudah, JP ジモティー·マンスリー 업체.
- 파일: `docs/research/direct-<국가코드>.json`. 형식은 아래와 같습니다(data/direct.json과 같음).
  ```json
  { "source": {"name":"...","url":"...","checked":"YYYY-MM-DD"},
    "regions": { "<regionId>": { "searchUrl": "현지 사이트 검색 결과 URL",
      "listings": [ {"name":"한국어 요약","area":"동네","type":"room|studio|1br|house","price":숫자(현지통화, 월),"terms":"보증금·최소기간·공과금 포함 여부 또는 null","date":"게시일","url":"매물 URL"} ] } } }
  ```
- 하위 에이전트를 쓰지 않습니다. data/·src/는 수정하지 않습니다. 커밋하지 않습니다.
- 끝나면 지역별 건수와 중앙값만 짧게 보고합니다.
