# 한달살기

조건(예산, 날짜, 출발 공항, 헬스·PT, 해변, 도시 규모)을 넣으면 태국·필리핀·베트남·말레이시아·인도네시아·대만 18개 지역을 가성비와 가심비로 점수화해 한 곳을 추천하고, 그 지역의 항공·숙소·헬스장·입국 절차를 출처·신뢰도와 함께 보여 주는 반응형 웹앱입니다. 지역을 정하면 **예약 준비** 화면에서 항공 → 숙소 → 보험 → 입국 신고 → 통신 → 교통 → 헬스장 → 비자 순서로 조회·예약 사이트에 연결하고, 예약 상태와 실제 결제 금액을 적어 예산과 비교할 수 있습니다. 결제·로그인·개인정보 수집은 없고, 예약과 결제는 외부 사이트에서 합니다.

휴대폰에서는 브라우저 메뉴의 **홈 화면에 추가**로 앱처럼 설치할 수 있고(PWA), 배포 빌드는 한 번 연 뒤 오프라인에서도 열립니다.

## 실행

Node 18 이상이 필요합니다.

```bash
npm install
```

```bash
npm run dev
```

터미널에 나오는 주소(기본 http://localhost:5190)를 브라우저에서 엽니다. 포트가 쓰이고 있으면 Vite가 다음 번호로 띄웁니다.

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run editor` | 개발 서버를 띄우고 데이터 편집기(`/editor.html`)를 엶 |
| `npm run build` | 타입 검사 후 `dist/`에 정적 파일 생성 (아무 정적 호스팅에나 올릴 수 있음) |
| `npm run preview` | 빌드 결과 미리 보기 |
| `npm run check` | 시드 데이터 점검(지역별 항목 누락, 등록되지 않은 출처 id) |
| `npm test` | 점수 계산·신뢰도 등급·외부 링크 테스트 (`npm run test:watch`는 저장할 때마다 다시 실행) |
| `npm run verify` | 데이터 점검 → 테스트 → 빌드를 한 번에. 커밋 전과 데이터 갱신 뒤에 돌립니다 |
| `npm run data:fetch` | 기후·치안·환율 다시 받기 (`-- climate --missing`처럼 쓰면 빠진 지역만) |
| `node scripts/fetch-numbeo.mjs Da-Nang:VND` | Numbeo 물가를 읽어 JSON으로 출력(파일은 고치지 않음) |

## 폴더

```
data/        시드 데이터 (JSON). 나라별 규칙은 countries.json
docs/        PRD, 기획서, 데이터 출처와 신뢰도
scripts/     데이터 갱신·점검 스크립트, 편집기 저장 API(editor-plugin.mjs)
src/
  data.ts        JSON 읽기, 출처 달린 값(Datum) 만들기
  scoring.ts     총비용, 가심비, 가성비, 종합 점수
  confidence.ts  신뢰도 등급 규칙
  links.ts       외부 예약·검색 링크
  InputForm.tsx  조건 입력
  Result.tsx     추천 결과, 비용 차트
  Detail.tsx     지역 상세
  Regions.tsx    지역 화면(지도 + 권역별 목록)
  MapView.tsx    지도(OpenStreetMap + Leaflet)
  Method.tsx     계산식·신뢰도 설명
  Plan.tsx       예약 준비(단계별 조회·예약 링크, 상태·실제 금액 기록)
  editor/        데이터 편집기(editor.html, 개발 서버 전용)
public/      PWA 매니페스트, 아이콘, 서비스 워커
```

## 데이터 갱신

### 자동으로 갱신되는 것

```bash
npm run data:fetch
```

- `data/climate.json`: Open-Meteo에서 5년치 일별 기온·강수, 3년치 PM2.5를 받아 달별 평균으로 저장
- `data/safety.json`: Numbeo 치안 지수
- `data/fx.json`: open.er-api.com 환율

하나만 받으려면 `npm run data:fetch climate`처럼 이름(climate, safety, fx)을 붙입니다. 실패한 항목은 기존 파일을 그대로 둡니다.

주의: 환율을 갱신하면 현지 통화로 저장된 값(식비, 헬스장, PT, 비자)의 원화 환산이 바뀝니다. 에어비앤비·항공은 원화로 조회한 값이라 바뀌지 않습니다.

### 손으로 갱신하는 것

에어비앤비, 구글 항공편, 헬스장 요금은 자동 수집이 막혀 있거나 약관상 부적절해 직접 열어 보고 고칩니다.

1. **숙소** (`data/regions.json`의 `airbnb`): 앱의 지역 상세 → 숙소 → 에어비앤비 링크를 열어 첫 페이지 월 요금의 중앙값·최저·최고·건수를 적고, 후기 있는 최저가 매물 2건을 `listings`에 넣습니다. 조사 날짜 조건을 바꿨다면 `data/sources.json`의 `researchWindow`도 고칩니다.
2. **물가** (`regions.json`의 `numbeo`): Numbeo 도시 페이지에서 월세·헬스장·한 끼 값과 갱신일(`date`), 입력 건수(`n`)를 옮깁니다.
3. **항공** (`data/flights.json`): 구글 항공편 링크를 열어 최저가와 경로를 적고, 맨 위 `date`, `out`, `back`을 조회 조건에 맞춥니다.
4. **헬스장·PT** (`data/gyms.json`): 헬스장마다 `monthly`, `dayPass`, 출처(`src`)와 날짜(`date`)를 적습니다. PT는 `status`(official / guide / included / onsite / unknown), 회당 범위 `perSession`, 계산에 쓸 값 `est`를 넣습니다. 확인하지 못한 값은 `null`로 둡니다. 지어내지 않습니다.
5. **입국 규정** (`data/entry.json`): 무비자 일수, 연장 수수료, 사전 입국 신고 안내.
6. **새 출처**는 `data/sources.json`의 `sources`에 id, 이름, 유형(official / stat / listing / guide / unofficial), 주소를 먼저 등록합니다.
7. 마지막에 `data/sources.json`의 `collectedAt`을 고치고 점검합니다.

```bash
npm run check
```

### 데이터 편집기

JSON 을 직접 고치지 않고 브라우저에서 고칠 수 있습니다.

```bash
npm run editor
```

브라우저에 http://localhost:5190/editor.html 이 열립니다(포트가 쓰이고 있으면 터미널에 나온 번호). 이미 `npm run dev` 를 띄워 두었다면 그 주소 뒤에 `/editor.html` 을 붙여 열면 됩니다.

- 왼쪽에서 `data/` 의 JSON 파일을 고릅니다. 새로 생긴 파일(예: `ui.json`)도 자동으로 목록에 나옵니다.
- 탭: **양식**(regions·countries·sources 전용), **글자만**(문장만 모아 고치기, ui.json 기본), **전체 항목**(어떤 파일이든 트리로), **JSON 원문**(문법 오류가 난 줄을 빨갛게 표시).
- 숫자 칸을 비우면 `null`(미확인)로 저장됩니다. 0 을 넣지 마세요.
- **점검 후 저장**을 누르면 `npm run check` 와 같은 규칙(`scripts/check-data-lib.mjs`)으로 점검하고, 오류가 있으면 저장하지 않습니다. 고친 곳만 보고 0 으로 바꾼 값, 숫자를 바꿨는데 그대로인 조사 날짜, 비어 있는 출처 id, 사라진 `{중괄호}` 자리표시도 경고합니다.
- 저장하면 2칸 들여쓰기로 쓰고, 덮어쓰기 전 원본을 `data/.backup/파일이름.시각.json` 에 남깁니다(git 에는 올라가지 않음). 되돌리려면 백업 파일을 원래 이름으로 복사합니다.
- 저장 API(`/__editor/...`)는 `vite` 개발 서버에만 붙고, `data/` 바로 아래 `.json` 파일만 읽고 씁니다. `npm run build` 결과물에는 편집기가 들어가지 않습니다.
- 저장한 뒤에도 커밋 전에는 `npm run verify` 를 돌리세요.

### 지역 추가 (이미 있는 나라)

1. `data/regions.json`에 항목을 추가합니다. `country`는 `countries.json`에 있는 코드, `zone`은 그 나라 `zones`에 있는 권역, 그 밖에 좌표 `lat`·`lon`, Numbeo 주소 이름 `numbeoSlug`, 에어비앤비 지역 문자열 `airbnbPlace`, 도착 공항 `airport`가 필요합니다.
2. 같은 id로 `data/flights.json`의 `routes`와 `data/gyms.json`의 `regions`에 넣습니다. 별도 발권(`access: "separate"`)이면 `via`에 국제선 도착 공항과 국내선 출발 공항을 적습니다.
3. `npm run data:fetch`로 기후·치안을 받고 `npm run verify`를 돌립니다.

### 나라 추가

코드는 고치지 않습니다. 데이터 네 곳만 채우면 통화 환산, 비자 비용·점수, 입국 절차 화면, eSIM·차량 호출 링크, 계산식 화면의 나라별 규칙이 따라옵니다.

1. **`data/countries.json`**에 나라 코드(예: `VN`)로 항목을 추가합니다.
   - `nameKo`, `currency`(ISO 통화 코드), `currencyKo`(화면에 쓰는 통화 이름)
   - `zones`: 큰 권역의 id와 이름(예: `"north": "북부"`). 지역 화면의 권역 구분과 지도 필터에 쓰입니다
   - `visa.tiers`: 체류일수(입국일 포함) 구간별 단계. 각 단계에 `untilDay`(그 날까지, 마지막 단계는 `null`), `score`(비자 편의 0~100), `fee`(현지 통화, 누적 금액), `text`. 선택 항목은 `uncertain`(미확정이면 true), `warning`·`short`(미확정일 때 문구), `feeNote`, `stayHint`(조건 입력 화면 안내), `avoidTip`(상세 화면의 일정 조정 안내)
   - `returnTicketNote`, `gymSearchLocal`(지도 검색용 현지어), `links.esim`, `links.rideHail`
2. **`data/entry.json`의 `countries`**에 같은 코드로 입국 절차를 적습니다: `visa`(설명 문장, 출처 `src`, 날짜, 표본 `n`), `arrivalForm`, `steps`, `cautions`, `telecom`, `transport`, `embassyCheck`. 기존 나라 항목을 복사해 고치면 됩니다.
3. **환율**: `npm run data:fetch fx`를 돌리면 `countries.json`에 있는 통화를 모두 받아 `data/fx.json`에 씁니다.
4. **지역**: 위 '지역 추가' 순서대로 그 나라의 지역을 넣습니다. 새 출처는 `data/sources.json`에 먼저 등록합니다.
5. `npm run verify`. 데이터 점검이 빠진 항목(환율, 비자 단계 순서, 입국 절차, 경유 공항)을 알려 줍니다.

나라가 늘면 순위가 바뀌므로 `src/scoring.test.ts`의 기대값(1순위 지역, 나라 목록)이 깨집니다. 의도한 변화인지 확인하고 고칩니다.

아직 나라별로 일반화하지 않은 것: 현지 매물 사이트(지역마다 `localListing`에 직접 적음), 준비물 체크리스트의 일부 문장(태국 북부·필리핀 플러그 언급), 조사 메모(`pros`·`cons`).

## 테스트

`src/scoring.test.ts`와 `src/confidence.test.ts`가 기획서 2.5절의 시나리오(기본 조건 1순위, PT 주 3회, 해변 필수, 저가 매물, 3월 기후)와 비자 규칙, 신뢰도 등급 예시, 링크 형식을 고정해 둡니다. 계산식을 고치거나 나라를 추가할 때 점수가 의도치 않게 바뀌면 여기서 걸립니다.

시드 데이터를 갱신하면 금액 기대값(예: 치앙마이 345만원)이 깨질 수 있습니다. 바뀐 이유를 확인한 뒤 기대값을 고칩니다.

## 배포

`npm run build` 결과물(`dist/`)은 정적 파일이라 어디에나 올릴 수 있습니다. 주소 경로에 상관없이 열리도록 상대 경로(`base: "./"`)로 빌드합니다.

### 지금 쓰는 방법: Cloudflare Pages (자동 배포)

- 주소: https://handal-salgi.pages.dev/
- 저장소: 비공개 `rev3095/handal-salgi`
- `main`에 푸시하면 GitHub Actions가 점검·테스트·빌드를 통과한 뒤 자동으로 배포합니다(`.github/workflows/ci.yml`).
- 필요한 값: 저장소 비밀값 `CLOUDFLARE_API_TOKEN`(권한은 계정 · Cloudflare Pages · 편집 하나, IP 제한 없음), 저장소 변수 `CLOUDFLARE_ACCOUNT_ID`. 토큰이 없거나 만료되면 배포만 건너뛰고 CI는 통과합니다.
- 토큰을 다시 발급했으면 `gh secret set CLOUDFLARE_API_TOKEN --repo rev3095/handal-salgi`로 바꿔 넣습니다.

손으로 배포할 때(내 PC에서 바로 올리기):

```bash
npm run verify
npx wrangler@4 pages deploy dist --project-name handal-salgi --branch main
```

- 처음 한 번은 `npx wrangler@4 login`으로 Cloudflare 계정 승인이 필요합니다. 기본 브라우저에 승인 화면이 뜹니다.
- 프로젝트는 기존 Pages 방식으로 만들었습니다(`pages project create --force`, 2026-11-18). 새로 만들 때만 `--force`가 필요하고, 배포 명령에는 붙이지 않습니다.
- 데이터 편집기(`editor.html`)는 빌드에 들어가지 않아 배포 사이트에는 없습니다.

### 다른 방법: GitHub Pages (지금은 꺼 둠)

설정은 `.github/workflows/ci.yml`에 들어 있습니다. 비공개 저장소에서 Pages를 쓰려면 GitHub 유료 요금제가 필요해서 꺼 두었습니다. 푸시할 때마다 점검·테스트·빌드는 그대로 돕니다.

켜려면 두 가지를 바꿉니다.
1. 저장소 Settings → Pages → Source를 "GitHub Actions"로 바꿉니다.
2. Settings → Secrets and variables → Actions → Variables에 `PAGES_ENABLED=true`를 추가합니다.

홈 화면 설치와 오프라인 열람(서비스 워커)은 배포 빌드에서만 켜지고 HTTPS 주소가 필요합니다. 배포한 뒤 휴대폰 크롬·사파리에서 확인하세요.

## 문서

- [docs/PRD.md](docs/PRD.md): 문제, 대상 사용자, 시나리오, 범위, 스스로 정한 결정과 이유
- [docs/기획서.md](docs/기획서.md): 화면과 흐름, 점수 계산식, 데이터 모델, 외부 링크 설계
- [docs/데이터-출처와-신뢰도.md](docs/데이터-출처와-신뢰도.md): 출처, 수집일, 신뢰도 규칙, 미확인 목록, 한계

## 유의

가격은 조회 시점의 값이며 수시로 바뀝니다. 비자·입국 규정은 비공식 자료 기준인 항목이 많으니 출국 전에 대사관과 공식 사이트에서 다시 확인하세요. 입력한 조건과 체크리스트는 브라우저 저장소에만 남고 어디에도 전송되지 않습니다.
