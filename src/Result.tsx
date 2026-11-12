import { useState } from "react";
import { countryKo } from "./data";
import { COST_KEYS, COST_LABEL, FACTORS, reasons, type Prefs, type RegionResult, type CostKey } from "./scoring";
import { Bar, Cite, ExtLink, Section, fmt, man } from "./ui";
import { flightLinks, lodgingLinks } from "./links";
import { ResultsMap } from "./Regions";

interface Props { prefs: Prefs; results: RegionResult[]; go: (hash: string) => void }

export function CostChart({ results, budget, highlight }: { results: RegionResult[]; budget: number; highlight?: string }) {
  const [tip, setTip] = useState<{ id: string; key: CostKey } | null>(null);
  const max = Math.max(budget, ...results.map((r) => r.total)) * 1.18; // 오른쪽에 합계 숫자 자리 확보
  const used = COST_KEYS.filter((k) => results.some((r) => r.costs.some((c) => c.key === k && c.manwon > 0)));
  return (
    <div className="viz">
      <div className="legend" aria-hidden="true">
        {used.map((k) => (
          <span key={k}>
            <i className={`sw c-${k}`} />
            {COST_LABEL[k]}
          </span>
        ))}
        <span>
          <i className="sw budget" />
          예산 {fmt(budget)}만원
        </span>
      </div>
      <div className="rows">
        {results.map((r) => (
          <div className={`row${r.region.id === highlight ? " hi" : ""}${r.excluded ? " dim" : ""}`} key={r.region.id}>
            <a className="row-name" href={`#/region/${r.region.id}`}>
              {r.region.nameKo}
            </a>
            <div className="track">
              <span className="budget-line" style={{ left: `${(budget / max) * 100}%` }} />
              {r.costs
                .filter((c) => c.manwon > 0)
                .map((c) => {
                  const on = tip?.id === r.region.id && tip.key === c.key;
                  return (
                    <span
                      key={c.key}
                      className={`seg-bar c-${c.key}`}
                      style={{ width: `${(c.manwon / max) * 100}%` }}
                      tabIndex={0}
                      role="img"
                      aria-label={`${r.region.nameKo} ${COST_LABEL[c.key]} ${Math.round(c.manwon)}만원`}
                      onMouseEnter={() => setTip({ id: r.region.id, key: c.key })}
                      onMouseLeave={() => setTip(null)}
                      onFocus={() => setTip({ id: r.region.id, key: c.key })}
                      onBlur={() => setTip(null)}
                    >
                      {on && (
                        <span className="tip">
                          <b>{COST_LABEL[c.key]}</b> {man(c.manwon)}
                          <br />
                          {c.formula}
                        </span>
                      )}
                    </span>
                  );
                })}
              <span className="row-total">{fmt(Math.round(r.total))}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="hint">단위: 만원. 막대에 마우스를 올리거나 탭하면 계산식이 보입니다. 세로선은 입력한 예산입니다.</p>
      <details>
        <summary>표로 보기</summary>
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>지역</th>
                {used.map((k) => (
                  <th key={k}>{COST_LABEL[k]}</th>
                ))}
                <th>합계</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.region.id}>
                  <td>{r.region.nameKo}</td>
                  {used.map((k) => {
                    const c = r.costs.find((x) => x.key === k);
                    return <td key={k}>{c ? (c.missing && c.manwon === 0 ? "미확인" : fmt(c.manwon, 1)) : "—"}</td>;
                  })}
                  <td>
                    <b>{fmt(r.total, 1)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export function CostTable({ r }: { r: RegionResult }) {
  return (
    <div className="costlist">
      {r.costs.map((c) => (
        <div className="costrow" key={c.key}>
          <span className="costname">
            <i className={`sw c-${c.key}`} />
            {COST_LABEL[c.key]}
          </span>
          <span className="costval">{c.missing && c.manwon === 0 ? "미확인" : man(c.manwon)}</span>
          <span className="costmeta">
            {c.formula}
            <br />
            <Cite d={c.datum} />
            {c.missing && <em className="warn"> {c.missing}</em>}
          </span>
        </div>
      ))}
      <div className="costrow total">
        <span className="costname">합계</span>
        <span className="costval">{man(r.total)}</span>
        <span className="costmeta">{r.nights}박 기준</span>
      </div>
    </div>
  );
}

export function ScoreBreakdown({ r, prefs }: { r: RegionResult; prefs: Prefs }) {
  return (
    <div className="subs">
      {r.subs.map((s) => {
        const f = FACTORS.find((x) => x.key === s.key)!;
        const w = prefs.weights[s.key];
        return (
          <div className={`subrow${w === 0 ? " off" : ""}`} key={s.key}>
            <Bar value={s.score} cls="f-sat" label={`${f.label} ×${w}`} />
            <p className="hint">
              {s.detail}
              {s.uncertain && <em className="warn"> · {s.uncertain}</em>}
            </p>
            <p className="hint">{s.datums.map((d, i) => <Cite key={i} d={d} compact />)}</p>
          </div>
        );
      })}
    </div>
  );
}

export function Result({ prefs, results, go }: Props) {
  const pool = results.filter((r) => !r.excluded);
  const top = pool[0];
  if (!top)
    return (
      <Section title="조건에 맞는 지역이 없습니다">
        <p>조건을 완화해 다시 시도해 주세요.</p>
        <button className="btn primary" onClick={() => go("#/")}>조건 바꾸기</button>
      </Section>
    );
  const why = reasons(top, results, prefs);
  const alts = pool.slice(1, 4);
  const cheapest = [...pool].sort((a, b) => a.total - b.total)[0];
  const excluded = results.filter((r) => r.excluded);

  return (
    <div className="stack">
      <div className="summarybar">
        <span>
          {prefs.checkin} ~ {prefs.checkout} ({top.nights}박) · 예산 {fmt(prefs.budget)}만원 · {prefs.origin} 출발 · PT 주 {prefs.ptPerWeek}회 · 숙소 {prefs.lodgingBasis === "median" ? "중앙값" : "저가 매물"} 기준
        </span>
        <button className="btn ghost sm" onClick={() => go("#/")}>조건 바꾸기</button>
      </div>

      <section className="card pick">
        <p className="eyebrow">추천 1순위 · {countryKo(top.region.country)}</p>
        <h1>
          {top.region.nameKo} <small>{top.region.nameEn} · {top.region.area}</small>
        </h1>
        <p>{top.region.summary}</p>
        <div className="stats">
          <div>
            <span className="stat-l">총비용 ({top.nights}박)</span>
            <span className="stat-v">{man(top.total)}</span>
            <span className={top.overBudget > 0 ? "stat-s warn" : "stat-s"}>{top.overBudget > 0 ? `예산보다 ${man(top.overBudget)} 많음` : `예산보다 ${man(prefs.budget - top.total)} 적음`}</span>
          </div>
          <div>
            <span className="stat-l">종합 점수</span>
            <span className="stat-v">{top.final.toFixed(1)}</span>
            <span className="stat-s">가성비 {prefs.alpha}% + 가심비 {100 - prefs.alpha}%</span>
          </div>
        </div>
        <Bar value={top.gaseongbi} cls="f-val" label="가성비" />
        <Bar value={top.gasimbi} cls="f-sat" label="가심비" />
        <div className="proscons">
          <div>
            <h3>추천 근거</h3>
            <ul>
              {why.good.map((g) => <li key={g}>{g}</li>)}
              {top.region.pros.map((g) => <li key={g}>{g}</li>)}
            </ul>
          </div>
          <div>
            <h3>감수할 점</h3>
            <ul>
              {why.bad.map((g) => <li key={g}>{g}</li>)}
              {top.region.cons.map((g) => <li key={g}>{g}</li>)}
              {top.warnings.map((g) => <li key={g} className="warn">{g}</li>)}
            </ul>
          </div>
        </div>
        <div className="linkrow">
          {flightLinks(top.region, prefs.origin, prefs.checkin, prefs.checkout).slice(0, 1).map((l) => <ExtLink key={l.url} href={l.url} hint={l.hint}>{l.label}</ExtLink>)}
          {lodgingLinks(top.region, prefs.checkin, prefs.checkout).slice(0, 1).map((l) => <ExtLink key={l.url} href={l.url} hint={l.hint}>{l.label}</ExtLink>)}
          <a className="btn primary" href={`#/plan/${top.region.id}`}>{top.region.nameKo} 예약 준비하기</a>
          <a className="btn" href={`#/region/${top.region.id}`}>상세 보기</a>
        </div>
      </section>

      <Section title={`${top.region.nameKo} 총비용 분해`} sub="각 항목의 계산식과 출처입니다. 등급 글자를 누르면 신뢰도 점수 내역이 펼쳐집니다.">
        <CostTable r={top} />
      </Section>

      <Section title={`${top.region.nameKo} 가심비 ${top.gasimbi.toFixed(1)}점 내역`} sub="항목 점수(0~100)에 가중치를 곱해 평균합니다. 가중치 0인 항목은 흐리게 표시됩니다.">
        <ScoreBreakdown r={top} prefs={prefs} />
      </Section>

      <Section title="대안" sub="종합 점수 2~4위입니다.">
        <div className="alts">
          {alts.map((a) => (
            <a className="alt" key={a.region.id} href={`#/region/${a.region.id}`}>
              <span className="alt-rank">{a.rank}위</span>
              <b>{a.region.nameKo}</b> <small>{countryKo(a.region.country)}</small>
              <span className="alt-line">
                {man(a.total)} ({a.total <= top.total ? `${man(top.total - a.total)} 쌈` : `${man(a.total - top.total)} 비쌈`}) · 종합 {a.final.toFixed(1)}
              </span>
              <Bar value={a.gaseongbi} cls="f-val" label="가성비" />
              <Bar value={a.gasimbi} cls="f-sat" label="가심비" />
              <span className="hint">{a.region.summary}</span>
            </a>
          ))}
        </div>
        {cheapest.region.id !== top.region.id && !alts.some((a) => a.region.id === cheapest.region.id) && (
          <p className="hint">
            비용만 보면 <a href={`#/region/${cheapest.region.id}`}>{cheapest.region.nameKo}</a>({man(cheapest.total)})가 가장 쌉니다.
          </p>
        )}
      </Section>

      <Section title="10개 지역 총비용 비교" sub={`${top.nights}박 기준, 종합 점수 순`}>
        <CostChart results={results} budget={prefs.budget} highlight={top.region.id} />
      </Section>

      <Section title="지도에서 보기" sub="숫자는 종합 순위입니다. 핀을 누르면 비용과 점수가 나옵니다.">
        <ResultsMap results={results} height={340} />
      </Section>

      <Section title="전체 순위" sub="가성비 = (가심비 ÷ 총비용)을 후보 중 최고값이 100이 되게 환산한 값">
        <div className="ranklist">
          {results.map((r) => (
            <a className={`rank${r.excluded ? " dim" : ""}`} key={r.region.id} href={`#/region/${r.region.id}`}>
              <span className="rank-n">{r.excluded ? "제외" : r.rank}</span>
              <span className="rank-main">
                <b>{r.region.nameKo}</b> <small>{countryKo(r.region.country)} · {man(r.total)}{r.overBudget > 0 ? ` · 예산 초과 −${r.penalty.toFixed(1)}` : ""}</small>
                {r.excluded && <small className="warn"> · {r.excluded}</small>}
                <Bar value={r.gaseongbi} cls="f-val" label="가성비" />
                <Bar value={r.gasimbi} cls="f-sat" label="가심비" />
              </span>
              <span className="rank-score">{r.excluded ? "—" : r.final.toFixed(1)}</span>
            </a>
          ))}
        </div>
        {excluded.length > 0 && <p className="hint">제외된 지역 {excluded.length}곳은 필수 조건에 맞지 않아 순위에서 뺐습니다.</p>}
        <p className="hint">
          점수 계산식 전체는 <a href="#/method">계산식·신뢰도</a>에서 볼 수 있습니다.
        </p>
      </Section>
    </div>
  );
}
