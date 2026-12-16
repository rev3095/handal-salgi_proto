# 1인 월 수도요금 (23개 지역, 2026)

- 가정: 1인 월 **5m³** 사용. 상수도 요금만(하수도 등은 note에 별도로 적음). 조사일 2026-12-16.
- check: `page` = 공식 요금표를 직접 열어 확인 / `summary` = 검색 결과 요약에서만 봄. 모르는 값은 null(미확인).
- 필리핀은 최소요금이 첫 10m³를 포함하므로 5m³ = 최소요금.

## 핵심 요약
- 확인된 값 18곳, 미확인 5곳(태국 PWA 5곳은 서비스료를 몰라 합계 null, 발리·족자카르타 null).
- 페이지를 직접 연 값: 도쿄·오사카·후쿠오카·삿포로·나하·타이베이·페낭.
- 필리핀은 대부분 검색 요약값이고, 두마게테(2022)·바콜로드(2024)는 오래된 자료다.

| 지역 | 사업자 | 월 5m³ 값 | 통화 | 자료 날짜 | check | 출처 | 메모 |
|---|---|---|---|---|---|---|---|
| cebu-city | MCWD (Metropolitan Cebu Water District) | 259.16 | PHP | 2026-04-01 | summary | https://www.sunstar.com.ph/cebu/metro-cebu-water-bills-to-rise-by-p23-starting-april-1 | 1/2인치 주택 최소요금(첫 10m³ 포함). 5m³도 최소요금 |
| dumaguete | Metro Dumaguete Water | 202 | PHP | 2022-06-01 | summary | https://mirror.pia.gov.ph/news/2022/03/23/mdw-applies-water-rate-hike-by-june | 0~10m³ 최소요금 P150→P202 인상안(2022). 2026 요금표 못 찾음 |
| davao | Davao City Water District (DCWD) | 241 | PHP | 2026-03-01 | summary | https://livedavao-a9l.pages.dev/tools/water-bill | 첫 10m³ 최소요금(비공식 계산기). 공식 최근 자료는 2022-08 P178.50(https://www.sunstar.com.ph/davao/local-news/dcwd-implements-30-water-rate-hike-starting-august) — 어긋남 |
| iloilo | Metro Pacific Iloilo Water (MPIW) | 252.02 | PHP | 2025-11-01 | summary | https://www.sunstar.com.ph/iloilo/metro-pacific-iloilo-water-to-implement-rate-adjustment-starting-november-2025 | 0~10m³ 최소요금(MPIW 발표). 다른 기사는 P282 — 어긋남. 2026-03 MPIW 인상 없음 발표 |
| bacolod | BACIWA-PrimeWater | 220 | PHP | 2024-04-01 | summary | https://bacolodcity.gov.ph/wp-content/uploads/2024/09/Reso-342.pdf | 시의회 결의에 인용된 최소요금 P220. 2026 요금표 못 찾음 |
| chiang-mai | กปภ. (Provincial Waterworks Authority) | 미확인 | THB | 2026-12-16 | summary | https://en.pwa.co.th/contents/service/table-price | 공식 표 검색 요약: 0~10m³ 10.20바트/m³(5m³ 수도료 51바트) + 계량기별 서비스료 + VAT 7%. 서비스료 미확인이라 합계 null. 공식 페이지는 '공사 중'으로 열리지 않음 |
| pattaya-jomtien | กปภ. (PWA) | 미확인 | THB | 2026-12-16 | summary | https://en.pwa.co.th/contents/service/table-price | 치앙마이와 같은 PWA 전국 요금 |
| hua-hin | กปภ. (PWA) | 미확인 | THB | 2026-12-16 | summary | https://en.pwa.co.th/contents/service/table-price | 치앙마이와 같은 PWA 전국 요금 |
| chiang-rai | กปภ. (PWA) | 미확인 | THB | 2026-12-16 | summary | https://en.pwa.co.th/contents/service/table-price | 치앙마이와 같은 PWA 전국 요금 |
| udon-thani | กปภ. (PWA) | 미확인 | THB | 2026-12-16 | summary | https://en.pwa.co.th/contents/service/table-price | 치앙마이와 같은 PWA 전국 요금 |
| tokyo | 東京都水道局(23区) | 946 | JPY | 2026-12-16 | page | https://www.waterworks.metro.tokyo.lg.jp/tetsuduki/ryokin/keisan_23 | 13mm 기본 860엔 + 1~5m³ 0엔, ×1.1(세금) = 946엔. 20mm면 1,170×1.1=1,287엔. 하수도 별도. 2개월마다 청구 |
| osaka | 大阪市水道局 | 990 | JPY | 2026-12-16 | page | https://www.city.osaka.lg.jp/suido/page/0000321790.html | 기본 850엔 + 5m³×10엔 = 900엔 ×1.1 = 990엔. 하수도 별도 |
| fukuoka | 福岡市水道局 | 1,028 | JPY | 2019-10-01 | page | https://www.city.fukuoka.lg.jp/mizu/eigyo/0018_3_2.html | 2개월 요금표: 13mm 기본 1,700엔 + 10m³×17엔 = 1,870 ×1.1 = 2,057엔 → 월 약 1,028엔. 하수도 별도 |
| sapporo | 札幌市水道局 | 1,452 | JPY | 2026-12-03 | page | https://www.city.sapporo.jp/suido/riyosya/ryokin/ryokin/calc.html | 가사용(25mm 이하) 월 기본 1,452엔(세포함), 0~10m³ 종량 0엔 → 5m³ = 1,452엔. 하수도 별도(2026-10 개정) |
| naha | 那覇市上下水道局 | 149 | JPY | 2026-04-01 | page | https://www.city.naha.okinawa.jp/_res/projects/default_project/_page_/001/006/877/13mm20mm_r0804-0812.pdf | 2026년 4~12월분은 기본요금 면제. 13·20mm 조견표의 6m³ 수도요금 149엔(4m³는 74엔, 5m³ 행 없음). 면제 전 기본요금 631엔(세포함). PDF 표가 깨져 1개월 기준인지 단정 못 함 |
| da-nang | DAWACO (Cấp nước Đà Nẵng) | 25,595 | VND | 2025-01-01 | summary | https://caselaw.vn/van-ban-phap-luat/581115-quyet-dinh-so-2967-qd-ubnd-ngay-31-12-2024-ve-gia-ban-le-nuoc-sach-sinh-hoat-tren-dia-ban-thanh-pho-da-nang | 도시 가구 10m³ 이하 5,119동/m³ × 5 (QĐ 2967/QĐ-UBND, 보도 인용). VAT·환경요금 별도 |
| nha-trang | KHAWASCO (Cấp thoát nước Khánh Hòa) | 25,200 | VND | 2019-07-01 | summary | https://caselaw.vn/van-ban-phap-luat/334757-quyet-dinh-so-1763-qd-ubnd-ngay-07-06-2019-ve-phe-duyet-phuong-an-gia-tieu-thu-nuoc-sach-tren-dia-ban-thanh-pho-nha-trang-huyen-dien-khanh-va-mot-so-vung-cua-huyen-cam-lam-tinh-khanh-hoa-do-cong-ty-co-phan-cap-thoat-nuoc-khanh-hoa-san-xuat-cung-ung | 1~10m³ 5,040동/m³ × 5 (QĐ 1763/2019, 오래됨). 2026 개정 여부 미확인 |
| bali-canggu | Perumda Tirta Mangutama (Badung) | 미확인 | IDR | 2026-12-16 | summary | https://www.detik.com/bali/berita/d-8095211/krisis-air-badung-selatan-pemkab-siapkan-desalinasi-dan-pipa-baru | 가정용 요금표 못 찾음 |
| yogyakarta | PDAM Tirtamarta Yogyakarta | 미확인 | IDR | 2026-12-16 | summary | https://peraturan.bpk.go.id/Details/325587 | 최신 개정 Perwal 32/2025 존재 확인, 금액 미확인 |
| taipei | 臺北自來水事業處 | 44.5 | TWD | 2016-03-01 | page | https://www.water.gov.taipei/News_Content.aspx?n=30E4EDA27F6D9953&sms=87415A8B9CE81B16&s=451916B5DE7ECE31 | 1~20度 5.0元 × 5 = 25 + 13mm 기본 17元 + 수원보육비 0.5元/度×5 = 2.5(검색 요약) → 44.5元. 하수도비 별도 |
| kaohsiung | 台灣自來水公司 | 54.6 | TWD | 2026-12-16 | summary | https://www.water.gov.tw/ch/Subject/Detail/1288?nodeId=813 | 1단 7.35元 × 5 = 36.75(페이지 확인) + 13mm 월 기본 17.85元(검색 요약) = 54.6元. 대행징수 비용 별도 |
| kuala-lumpur | Air Selangor | 6.5 | MYR | 2025-09-01 | summary | https://www.malaymail.com/news/malaysia/2025/08/01/selangor-water-tariffs-to-rise-from-sept-1-no-changes-for-low-use-domestic-users-new-rate-introduced-for-data-centres/186146 | 0~20m³ RM0.65/m³, 최소요금 RM6.50 → 5m³(RM3.25)는 최소요금 RM6.50 |
| penang | PBAPP | 6.5 | MYR | 2026-07-01 | page | https://pba.com.my/pdf/news/2026/04062026_Pg-Water-Rates-01072026_YB-Zairil-KJ-Appendix.pdf | 2026-07-01부터 0~20m³ RM0.65/m³, 최소요금 RM6.50 → 5m³는 RM6.50 |

## 못 찾은 것 / 한계
- 태국 PWA: 공식 영문 요금 페이지가 '공사 중'으로 열리지 않았다. 태국어 PDF는 인증서 문제로 받지 못했다. 0~10m³ 10.20바트/m³는 검색 요약값이고, 계량기 서비스료를 몰라 합계를 null로 뒀다.
- 발리(Badung)·족자카르타 PDAM 가정용 요금표를 못 찾았다.
- 두마게테·바콜로드·다바오의 2026년 공식 요금표를 못 찾았다(오래되거나 비공식인 값).
- 나하: 5m³ 행이 없어 6m³ 값(149엔)을 넣었다. 2026년 4~12월은 기본요금 면제가 적용된다.
- 베트남 두 곳은 VAT·환경보호료 별도이고, 냐짱 값은 2019년 결정 기준이다.

## 쓴 검색어
- กปภ. อัตราค่าน้ำประปา บ้านอยู่อาศัย 1-10 ลบ.ม. / PWA Thailand water tariff residential
- MCWD water rates minimum charge / MPIW / BACIWA / Metro Dumaguete Water / DCWD
- 東京都水道局 料金表 / 大阪市水道局 水道料金表 / 福岡市水道局 / 札幌市水道局 / 那覇市上下水道局
- giá nước sinh hoạt Đà Nẵng / Khánh Hòa Nha Trang
- tarif PDAM Tirtamarta / Tirta Mangutama Badung
- 臺北自來水事業處 水價 / 台灣自來水公司 水價
- Air Selangor tarif domestik / PBAPP Penang tariff 2026
