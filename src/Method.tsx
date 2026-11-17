import { meta, fx, countries, countryCodes, type SourceType } from "./data";
import { TYPE_POINTS, GRADE_CUTS, GRADE_DESC, type Grade } from "./confidence";
import { FACTORS, type Prefs } from "./scoring";
import { Section } from "./ui";
import { ui } from "./copy";

export function Method({ prefs }: { prefs: Prefs }) {
  const types = Object.keys(TYPE_POINTS) as SourceType[];
  // 나라별 규칙은 data/countries.json 에서 읽어 그대로 보여 줍니다.
  const cs = countryCodes.map((code) => ({ code, ...countries[code] }));
  const range = (tiers: { untilDay: number | null }[], i: number) => {
    const from = i === 0 ? 1 : (tiers[i - 1].untilDay as number) + 1;
    return tiers[i].untilDay == null ? `${from}일 이상` : `${from}~${tiers[i].untilDay}일`;
  };
  const visaLines = cs
    .flatMap((c) => c.visa.tiers.map((t, i) => ({ c, t, i })).filter(({ t }) => t.fee > 0 || t.uncertain).map(({ c, t, i }) => `${c.nameKo} ${range(c.visa.tiers, i)}: ${t.uncertain ? "미확정이라 0원으로 두고 경고 표시" : `${t.fee.toLocaleString()}${c.currencyKo}${t.feeNote ? ` (${t.feeNote})` : ""}`}`))
    .join("\n           ");
  const fxLine = cs.map((c) => `1${c.currencyKo} ${fx.krwPer[c.currency]}원`).join(", ");
  const uncertainVisa = cs.filter((c) => c.visa.tiers.some((t) => t.uncertain)).map((c) => `${c.nameKo} 무비자 일수`);
  return (
    <div className="stack">
      <div className="hero">
        <p className="kicker">{ui.pages.method.kicker}</p>
        <h1>{ui.pages.method.title}</h1>
        <p>추천은 아래 식 그대로 계산합니다. 숨은 보정값은 없습니다.</p>
      </div>

      <Section title="1. 총비용">
        <pre className="formula">{`총비용 = 숙소 + 식비 + 헬스장 + PT + 항공·이동 + 비자·입국 비용

숙소     = 월 요금(에어비앤비 중앙값 또는 후기 있는 최저가 매물) × 숙박일수 ÷ 30
식비     = 저렴한 식당 한 끼(Numbeo) × 하루 3끼 × 숙박일수
헬스장   = 월 회비(Numbeo 평균) × 개월 수(숙박일수 ÷ 30 반올림, 최소 1)
PT       = 회당 요금 × (주 횟수 × 숙박일수 ÷ 7, 반올림)
           요금 미확인 지역은 같은 나라 확인값의 중앙값(없으면 모든 나라 확인값의 원화 중앙값)을 넣고 '추정(D)'으로 표시
           1:1 요금 대신 코칭 포함 회비만 확인된 지역(현재 세부)은 그 회비로 계산
항공·이동 = 인천 출발 왕복 최저가 + 확인된 공항버스 왕복
비자·입국 = 체류 일수에 해당하는 비자 단계의 비용 + 지역별 입국세(예: 발리 관광세, 지역 상세에 출처 표시)
           ${visaLines}
환율     = ${fxLine} (${fx.rateDate})`}</pre>
        <p className="hint">식비는 세 끼를 모두 저렴한 식당에서 먹는다고 본 지수입니다. 직접 요리하면 외식비가 비싼 지역일수록 더 많이 내려갑니다.</p>
      </Section>

      <Section title="2. 가심비 (만족도, 0~100)">
        <pre className="formula">{`가심비 = Σ(가중치 × 항목 점수) ÷ Σ가중치      ← 가중치는 사용자가 0~5로 조절`}</pre>
        <div className="tablewrap">
          <table>
            <thead>
              <tr><th>항목</th><th>현재 가중치</th><th>점수 계산</th></tr>
            </thead>
            <tbody>
              <tr><td>기후</td><td>{prefs.weights.climate}</td><td>100 − 6×max(0, 평균 최고기온−28) − 4×max(0, 16−평균 최저기온) − min(30, 월 강수량÷10) − 1.5×max(0, PM2.5−15). 체류 기간에 걸친 달을 일수 비율로 평균</td></tr>
              <tr><td>헬스 인프라</td><td>{prefs.weights.gym}</td><td>30 + 10×(가격 확인된 헬스장 수, 최대 4) + PT 요금(공식 요금표 15 / 코칭 포함·가이드 10 / 코치 상주 5 / 미확인 0) + 고중량 기구 확인 15</td></tr>
              <tr><td>해변</td><td>{prefs.weights.beach}</td><td>걸어서 가는 해변 도시 100 / 해안 도시지만 해수욕은 근교 50 / 내륙 0. '꼭 필요'를 고르면 내륙은 후보에서 제외</td></tr>
              <tr><td>편의</td><td>{prefs.weights.convenience}</td><td>이동(직항 50 / 방콕 직항+육로 35 / 1회 환승 25 / 별도 발권 10) + 숙소(기본 10 + 후기 있는 저가 매물 15 + 1개월 직접 계약 확인 15 + 매물 공급 많음 10)</td></tr>
              <tr><td>안전·비자</td><td>{prefs.weights.safety}</td><td>0.5×Numbeo 치안 지수 + 0.5×비자 편의({cs.map((c) => `${c.nameKo}: ${c.visa.tiers.map((t, i) => `${range(c.visa.tiers, i)} ${t.score}${t.uncertain ? "(미확정)" : ""}`).join(" / ")}`).join(" · ")})</td></tr>
              <tr><td>도시 규모 적합</td><td>{prefs.weights.city}</td><td>선호와 일치 100 / 한 단계 차이 50 / 반대 0 / 선호 없음 50</td></tr>
            </tbody>
          </table>
        </div>
        <p className="hint">항목: {FACTORS.map((f) => f.label).join(", ")}. 해변·도시 규모는 편집자가 분류한 값(신뢰도 D)입니다.</p>
      </Section>

      <Section title="3. 가성비와 종합 점수">
        <pre className="formula">{`가성비   = 100 × (가심비 ÷ 총비용) ÷ 후보 중 (가심비 ÷ 총비용)의 최댓값
종합     = 가성비 × α + 가심비 × (1 − α) − 예산 초과 감점        ← 현재 α = ${prefs.alpha}%
예산 초과 감점 = min(40, (총비용 − 예산) ÷ 예산 × 200)            ← 예산 이내면 0, 10% 넘으면 −20
동점이면 총비용이 싼 지역이 위`}</pre>
        <p className="hint">가성비는 '1만원당 만족도'를 후보끼리 견준 상대값이라, 조건이나 가중치를 바꾸면 모든 지역의 값이 함께 바뀝니다.</p>
      </Section>

      <Section title="4. 신뢰도 등급">
        <pre className="formula">{`신뢰도 점수(100점) = 출처 유형(최대 40) + 표본(최대 35) + 최신성(최대 25)
등급: A ≥ ${GRADE_CUTS.A} · B ≥ ${GRADE_CUTS.B} · C ≥ ${GRADE_CUTS.C} · D < ${GRADE_CUTS.C} · 값이 없으면 '미확인'`}</pre>
        <div className="tablewrap">
          <table>
            <thead><tr><th>출처 유형</th><th>점수</th><th>예</th></tr></thead>
            <tbody>
              {types.map((t) => (
                <tr key={t}>
                  <td>{meta.types[t]}</td>
                  <td>{TYPE_POINTS[t]}</td>
                  <td>{{ official: "정부 포털, 헬스장 공식 요금표", stat: "Numbeo, 환율 API, 기후 재분석", listing: "에어비앤비·구글 항공편 검색값, 매물 사이트 호가", guide: "지역지, 임대·헬스장 가이드 글", unofficial: "제3자 안내 사이트, 검색 요약, 편집자 분류" }[t]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="tablewrap">
          <table>
            <thead><tr><th>표본 수</th><th>점수</th><th>데이터 날짜(오늘 기준)</th><th>점수</th></tr></thead>
            <tbody>
              <tr><td>100 이상</td><td>35</td><td>30일 이내</td><td>25</td></tr>
              <tr><td>30~99</td><td>26</td><td>90일 이내</td><td>20</td></tr>
              <tr><td>10~29</td><td>14</td><td>180일 이내</td><td>15</td></tr>
              <tr><td>2~9</td><td>10</td><td>1년 이내</td><td>10</td></tr>
              <tr><td>1 (공식 요금표·규정은 30)</td><td>8</td><td>3년 이내</td><td>4</td></tr>
              <tr><td>알 수 없음</td><td>8</td><td>그보다 오래됨·날짜 미상</td><td>0</td></tr>
            </tbody>
          </table>
        </div>
        <ul className="notes">
          <li>출처끼리 값이 엇갈리거나 가격 인상이 예고된 값은 한 단계 낮춥니다.</li>
          <li>다른 지역 값으로 대입한 추정치는 항상 D입니다.</li>
          <li>최신성은 오늘 날짜로 다시 계산하므로, 데이터를 갱신하지 않으면 등급이 저절로 내려갑니다.</li>
        </ul>
        <div className="gradelegend">
          {(["A", "B", "C", "D", "미확인"] as Grade[]).map((g) => (
            <span key={g}><span className={`grade g-${g === "미확인" ? "X" : g}`}>{g}</span> {GRADE_DESC[g]}</span>
          ))}
        </div>
      </Section>

      <Section title="5. 알려진 한계">
        <ul className="notes">
          <li>조사일은 {meta.collectedAt}, 숙소·항공은 {meta.researchWindow.checkin}~{meta.researchWindow.checkout} 조건으로 조회한 값입니다. 다른 시기에는 참고용입니다.</li>
          <li>에어비앤비 수치는 추천순 첫 페이지 18~24건의 표본이라 시장 평균이 아닙니다.</li>
          <li>항공 요금은 인천 출발만 조사했습니다. 다른 공항은 '미확인'으로 두고 총비용에서 뺍니다.</li>
          <li>헬스 인프라 점수는 '확인된 정보의 양'을 반영합니다. 정보가 없는 도시에 좋은 헬스장이 없다는 뜻은 아닙니다.</li>
          <li>{[...uncertainVisa, "외교부 여행경보", "통신·현지 교통 요금"].join(", ")}은 확인하지 못했습니다.</li>
        </ul>
      </Section>

      <Section title="출처 목록">
        <ul className="sources">
          {Object.entries(meta.sources).map(([id, s]) => (
            <li key={id}>
              <span className="tag">{meta.types[s.type]}</span> {s.url ? <a href={s.url} target="_blank" rel="noreferrer noopener">{s.name} ↗</a> : s.name}
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}
