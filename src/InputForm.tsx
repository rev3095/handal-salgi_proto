import { flights, regions, countries, countryCodes, countryNames } from "./data";
import { FACTORS, DEFAULT_PREFS, nightsBetween, visaTier, type Prefs, type FactorKey } from "./scoring";
import { Section } from "./ui";

interface Props { prefs: Prefs; onChange: (p: Prefs) => void; onSubmit: () => void }

export function InputForm({ prefs, onChange, onSubmit }: Props) {
  const set = <K extends keyof Prefs>(k: K, v: Prefs[K]) => onChange({ ...prefs, [k]: v });
  const setW = (k: FactorKey, v: number) => onChange({ ...prefs, weights: { ...prefs.weights, [k]: v } });
  const nights = nightsBetween(prefs.checkin, prefs.checkout);
  const valid = nights >= 7 && nights <= 180 && prefs.budget > 0;
  const originInfo = flights.origins.find((o) => o.code === prefs.origin);

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onSubmit();
      }}
    >
      <div className="hero">
        <h1>어디서 한 달 살까요?</h1>
        <p>조건을 넣으면 {countryNames()} {regions.length}개 지역을 비용과 만족도로 점수화해 한 곳을 추천합니다. 모든 수치에 출처와 신뢰도가 붙어 있습니다.</p>
      </div>

      <Section title="1. 기간과 예산">
        <div className="grid2">
          <label>
            출국일
            <input type="date" value={prefs.checkin} onChange={(e) => set("checkin", e.target.value)} required />
          </label>
          <label>
            귀국일
            <input type="date" value={prefs.checkout} min={prefs.checkin} onChange={(e) => set("checkout", e.target.value)} required />
          </label>
        </div>
        <p className={nights >= 7 && nights <= 180 ? "hint" : "hint err"}>
          {nights > 0 ? `${nights}박 ${nights + 1}일` : "귀국일이 출국일보다 뒤여야 합니다."}
          {nights > 0 && (nights < 7 || nights > 180) && " · 7박~180박 사이로 넣어 주세요."}
          {nights > 0 && countryCodes.map((c) => visaTier(countries[c].visa.tiers, nights + 1).stayHint).filter(Boolean).map((h) => ` · ${h}`)}
        </p>
        <div className="grid2">
          <label>
            총예산 (만원, 항공 포함)
            <input type="number" inputMode="numeric" min={50} max={3000} step={10} value={prefs.budget} onChange={(e) => set("budget", Number(e.target.value))} />
          </label>
          <label>
            출발 공항
            <select value={prefs.origin} onChange={(e) => set("origin", e.target.value)}>
              {flights.origins.map((o) => (
                <option key={o.code} value={o.code}>
                  {o.name} ({o.code}){o.hasData ? "" : " · 요금 미확인"}
                </option>
              ))}
            </select>
          </label>
        </div>
        {originInfo && !originInfo.hasData && <p className="hint warn">이 공항의 항공 요금은 조사하지 않았습니다. 총비용에서 항공이 빠지고, 예약 링크만 이 공항으로 만들어집니다.</p>}
        <fieldset>
          <legend>숙소 비용 기준</legend>
          <div className="seg">
            {([["median", "에어비앤비 중앙값"], ["budget", "후기 있는 최저가 매물"]] as const).map(([v, l]) => (
              <label key={v} className={prefs.lodgingBasis === v ? "on" : ""}>
                <input type="radio" name="basis" checked={prefs.lodgingBasis === v} onChange={() => set("lodgingBasis", v)} />
                {l}
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section title="2. 목적과 취향">
        <label className="check">
          <input type="checkbox" checked={prefs.gym} onChange={(e) => onChange({ ...prefs, gym: e.target.checked, ptPerWeek: e.target.checked ? prefs.ptPerWeek : 0, weights: { ...prefs.weights, gym: e.target.checked ? Math.max(prefs.weights.gym, 4) : 0 } })} />
          헬스장을 다닙니다 (웨이트)
        </label>
        <label>
          PT 횟수: 주 {prefs.ptPerWeek}회{prefs.ptPerWeek === 0 ? " (안 받음)" : ""}
          <input type="range" min={0} max={5} step={1} value={prefs.ptPerWeek} disabled={!prefs.gym} onChange={(e) => set("ptPerWeek", Number(e.target.value))} />
        </label>
        <fieldset>
          <legend>해변</legend>
          <div className="seg">
            {([["any", "상관없음", 0], ["nice", "있으면 좋음", 2], ["must", "꼭 필요", 5]] as const).map(([v, l, w]) => (
              <label key={v} className={prefs.beach === v ? "on" : ""}>
                <input type="radio" name="beach" checked={prefs.beach === v} onChange={() => onChange({ ...prefs, beach: v, weights: { ...prefs.weights, beach: w } })} />
                {l}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>도시 규모</legend>
          <div className="seg">
            {([["any", "상관없음"], ["big", "대도시"], ["mid", "중간"], ["small", "소도시·로컬"]] as const).map(([v, l]) => (
              <label key={v} className={prefs.city === v ? "on" : ""}>
                <input type="radio" name="city" checked={prefs.city === v} onChange={() => onChange({ ...prefs, city: v, weights: { ...prefs.weights, city: v === "any" ? 0 : 3 } })} />
                {l}
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section title="3. 만족도(가심비) 가중치" sub="0은 반영 안 함, 5는 가장 중요. 가심비 = Σ(가중치 × 항목 점수) ÷ Σ가중치">
        {FACTORS.map((f) => (
          <label key={f.key} className="wrow">
            <span>
              <b>{f.label}</b> <small>{f.desc}</small>
            </span>
            <span className="wctl">
              <input type="range" min={0} max={5} step={1} value={prefs.weights[f.key]} onChange={(e) => setW(f.key, Number(e.target.value))} aria-label={`${f.label} 가중치`} />
              <output>{prefs.weights[f.key]}</output>
            </span>
          </label>
        ))}
        <label className="wrow">
          <span>
            <b>가성비 ↔ 가심비</b> <small>종합 점수 = 가성비 × {prefs.alpha}% + 가심비 × {100 - prefs.alpha}% − 예산 초과 감점</small>
          </span>
          <span className="wctl">
            <input type="range" min={0} max={100} step={10} value={prefs.alpha} onChange={(e) => set("alpha", Number(e.target.value))} aria-label="가성비 비중" />
            <output>{prefs.alpha}%</output>
          </span>
        </label>
      </Section>

      <div className="actions">
        <button type="button" className="btn ghost" onClick={() => onChange(DEFAULT_PREFS)}>
          기본값으로
        </button>
        <button type="submit" className="btn primary" disabled={!valid}>
          추천 받기
        </button>
      </div>
      <p className="hint center">입력한 조건은 이 브라우저 안에서만 계산에 쓰이고 어디에도 전송되지 않습니다. 로그인·결제 기능은 없습니다.</p>
    </form>
  );
}
