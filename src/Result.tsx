import { krCheapestByGroup } from "./KrLocal";
import { useState } from "react";
import { countryKo, localRentOf, flights, fx, curOf, krwPerEff, bestRoute, type Region } from "./data";
import { ui } from "./copy";
import { COST_KEYS, COST_LABEL, FACTORS, computeAll, reasons, type Prefs, type RegionResult, type CostKey } from "./scoring";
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

/** 원화(만원) → 환전 전 현지 통화. 항공은 원화로 내므로 제외 */
const localOf = (r: RegionResult, manwon: number) => Math.round((manwon * 10000) / krwPerEff(r.region.country));
export function CostTable({ r }: { r: RegionResult }) {
  const cur = curOf(r.region.country);
  const localSum = r.costs.filter((c) => c.key !== "flight").reduce((a, c) => a + localOf(r, c.manwon), 0);
  const b = bestRoute(r.region.country);
  return (
    <div className="costlist">
      {r.costs.map((c) => (
        <div className="costrow" key={c.key}>
          <span className="costname">
            <i className={`sw c-${c.key}`} />
            {COST_LABEL[c.key]}
          </span>
          <span className="costval">
            {c.missing && c.manwon === 0 ? "미확인" : man(c.manwon)}
            {c.key !== "flight" && c.manwon > 0 && <small className="costlocal">{fmt(localOf(r, c.manwon))} {cur}</small>}
          </span>
          <span className="costmeta">
            {c.formula}
            {c.key === "lodging" && (() => {
              const lr = localRentOf(r.region.id);
              return lr && c.datum.src === lr.src && c.datum.v != null ? <><br /><small className="hint">표본: {lr.note ?? "현지 월세"} · {lr.n ?? "?"}건의 중앙값 · {lr.date} · {lr.check === "summary" ? "검색 요약" : "페이지 확인"} · <a href={`#/guide/${r.region.country}`}>계약 가이드</a></small></> : null;
            })()}
            <br />
            <Cite d={c.datum} />
            {c.missing && <em className="warn"> {c.missing}</em>}
          </span>
        </div>
      ))}
      <div className="costrow total">
        <span className="costname">합계</span>
        <span className="costval">{man(r.total)}<small className="costlocal">현지에서 {fmt(localSum)} {cur}</small></span>
        <span className="costmeta">
          {r.nights}박 기준 · 원화는 환전 후 금액(1 {cur} = {krwPerEff(r.region.country).toFixed(2)}원
          {b ? `, ${b.label} 기준 기준환율 대비 ${b.vsMidPct}%` : ", 기준환율"} · 환율 기준일 {fx.rateDateBy?.[cur] ?? fx.rateDate}).
          현지 통화 합계는 항공을 뺀 환전 전 금액입니다.
        </span>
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

/** 도착 공항 코드(항공 노선 자료가 있으면 그 목적지, 없으면 지역의 공항) */
export const destCode = (r: Region) => flights.routes[r.id]?.dest ?? r.airport;
const md = (d: string) => d.slice(5).replace("-", ".");

/** 추천 1순위를 탑승권 모양으로 보여 줍니다. 칸의 값은 모두 계산 결과에서 옵니다. */
function BoardingPass({ r, prefs }: { r: RegionResult; prefs: Prefs }) {
  const origin = flights.origins.find((o) => o.code === prefs.origin);
  return (
    <div className="pass">
      <div className="pass-main">
        <div className="pass-head">
          <span className="pass-brand">✈ {ui.brand.name}</span>
          <span>{ui.result.passLabel}</span>
        </div>
        <div className="pass-route">
          <div className="pass-city">
            <span className="pass-code">{prefs.origin}</span>
            <span>{origin?.name ?? prefs.origin}</span>
          </div>
          <div className="pass-path" aria-hidden="true"><span>✈</span></div>
          <div className="pass-city to">
            <span className="pass-code">{destCode(r.region)}</span>
            <span>{r.region.nameKo}</span>
          </div>
        </div>
        <dl className="pass-fields">
          <div><dt>출국</dt><dd>{md(prefs.checkin)}</dd></div>
          <div><dt>귀국</dt><dd>{md(prefs.checkout)}</dd></div>
          <div><dt>체류</dt><dd>{r.nights}박</dd></div>
          <div><dt>나라</dt><dd>{countryKo(r.region.country)}</dd></div>
          <div><dt>총비용</dt><dd>{man(r.total)}</dd></div>
          <div><dt>종합</dt><dd>{r.final.toFixed(1)}</dd></div>
        </dl>
      </div>
      <div className="pass-stub">
        <span className="pass-stub-l">{ui.result.pickLabel}</span>
        <span className="pass-rank">{r.rank}</span>
        <span className="pass-stub-l">{destCode(r.region)}</span>
        <span className="barcode" aria-hidden="true" />
      </div>
    </div>
  );
}

/** 공항 출발 안내판 모양의 전체 순위 */
function DepartureBoard({ results, budget }: { results: RegionResult[]; budget: number }) {
  return (
    <div className="board" role="list">
      <div className="board-row board-headrow" aria-hidden="true">
        <span>순위</span><span>목적지</span><span>편</span><span className="num">비용</span><span className="num">종합</span><span>상태</span>
      </div>
      {results.map((r) => {
        const status = r.excluded ? ["제외", "st-off"] : r.overBudget > 0 ? ["예산 초과", "st-warn"] : r.total <= budget * 0.85 ? ["여유", "st-good"] : ["탑승 가능", "st-ok"];
        return (
          <a role="listitem" className={`board-row${r.excluded ? " dim" : ""}`} key={r.region.id} href={`#/region/${r.region.id}`}
            aria-label={`${r.excluded ? "제외" : r.rank + "위"} ${r.region.nameKo}, ${countryKo(r.region.country)}, ${man(r.total)}, 종합 ${r.excluded ? "없음" : r.final.toFixed(1)}, ${status[0]}${r.excluded ? ", " + r.excluded : ""}`}>
            <span className="b-rank">{r.excluded ? "—" : String(r.rank).padStart(2, "0")}</span>
            <span className="b-dest"><b>{r.region.nameKo}</b><small>{countryKo(r.region.country)}</small></span>
            <span className="b-code">{destCode(r.region)}</span>
            <span className="num">{fmt(Math.round(r.total))}<small>만</small></span>
            <span className="num b-score">{r.excluded ? "—" : r.final.toFixed(1)}</span>
            <span className={`b-status ${status[1]}`}>{status[0]}</span>
          </a>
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
        <button className="btn primary" onClick={() => go("#/input")}>조건 바꾸기</button>
      </Section>
    );
  const why = reasons(top, results, prefs);
  const alts = pool.slice(1, 4);
  const cheapest = [...pool].sort((a, b) => a.total - b.total)[0];
  const excluded = results.filter((r) => r.excluded);
  // 같은 지역을 다른 숙소 기준(현지 월세 ↔ 에어비앤비 중앙값)으로 계산한 총액
  const altBasis = prefs.lodgingBasis === "local" ? "median" : "local";
  const alt = computeAll({ ...prefs, lodgingBasis: altBasis }).find((r) => r.region.id === top.region.id);
  const diff = alt ? alt.total - top.total : 0;

  return (
    <div className="stack">
      <div className="summarybar">
        <span>
          {prefs.checkin} ~ {prefs.checkout} ({top.nights}박) · 예산 {fmt(prefs.budget)}만원 · {prefs.origin} 출발 · PT 주 {prefs.ptPerWeek}회 · 숙소 {prefs.lodgingBasis === "median" ? "중앙값" : prefs.lodgingBasis === "local" ? "현지 월세" : "저가 매물"} 기준
        </span>
        <button className="btn ghost sm" onClick={() => go("#/input")}>조건 바꾸기</button>
      </div>

      <section className="card pick">
        <BoardingPass r={top} prefs={prefs} />
        <h1 className="pick-title">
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
        {alt && Math.abs(diff) >= 1 && (
          <div className="basis-cmp">
            <div><span className="tile-l">{prefs.lodgingBasis === "local" ? "현지 월세로 구하면" : "지금 기준"}</span><b>{man(prefs.lodgingBasis === "local" ? top.total : top.total)}</b></div>
            <div><span className="tile-l">{altBasis === "median" ? "에어비앤비로 구하면" : "현지 월세로 구하면"}</span><b>{man(alt.total)}</b></div>
            <p className="hint">{diff > 0 ? `에어비앤비보다 ${man(diff)} 아낍니다.` : `현지 월세로 바꾸면 ${man(-diff)} 아낄 수 있습니다.`} 숙소만 다르고 나머지 비용은 같습니다.</p>
          </div>
        )}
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

      <Section title="국내에서 같은 기간 지내면" sub={`${top.nights}박 기준 · 방(단기임대 4주 중앙값을 일할)+식비(하루 2끼 외식)만 더한 값입니다. 해외는 항공·비자·헬스장 등이 들어간 총비용입니다.`}>
        <div className="table-wrap">
          <table className="fxa-t wide">
            <thead><tr><th>비교군</th><th>가장 싼 지역</th><th>{top.nights}박 방+식비</th><th>해외 1위({top.region.nameKo} {man(top.total)})와 차이</th></tr></thead>
            <tbody>
              {krCheapestByGroup(top.nights).map(({ g, best }) => {
                const t = Math.round(best.total / 10000);
                const d = t - Math.round(top.total);
                return <tr key={g.id}><td><b>{g.name}</b></td><td>{best.a.name}</td><td className="num"><b>{t}만원</b></td><td className="num">{d >= 0 ? `${d}만원 더 듦` : `${-d}만원 덜 듦`}</td></tr>;
              })}
            </tbody>
          </table>
        </div>
        <p className="hint">국내 값에는 교통·통신·헬스장이 빠져 있어 실제로는 조금 더 듭니다. 지역별 의식주·상권 비교는 <a href="#/korea">국내 한달살기</a>에 있습니다.</p>
      </Section>

      <Section title={`${results.length}개 지역 총비용 비교`} sub={`${top.nights}박 기준, 종합 점수 순`}>
        <CostChart results={results} budget={prefs.budget} highlight={top.region.id} />
      </Section>

      <Section title="지도에서 보기" sub="숫자는 종합 순위입니다. 핀을 누르면 비용과 점수가 나옵니다.">
        <ResultsMap results={results} height={340} />
      </Section>

      <Section title={ui.result.boardTitle} sub={`${ui.result.boardSub} 비용 단위는 만원, 상태의 '여유'는 예산의 85% 이하입니다.`}>
        <DepartureBoard results={results} budget={prefs.budget} />
        {excluded.length > 0 && <p className="hint">제외된 지역 {excluded.length}곳은 필수 조건에 맞지 않아 순위에서 뺐습니다.</p>}
        <p className="hint">
          점수 계산식 전체는 <a href="#/method">계산식·신뢰도</a>에서 볼 수 있습니다.
        </p>
      </Section>
    </div>
  );
}
