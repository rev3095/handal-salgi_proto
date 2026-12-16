// 환율 페이지의 '환전·환율 분석' 절: 한국 출발 환전 경로 비교(100만원이면 현지 돈 얼마)와 1년·3년 환율 흐름에 따른 두 달 비용 차이.
// 자료: docs/research/fx-analysis-2026.json(하나은행 고시·트래블월렛 공식), exchange-2026.json(현지 원화 직환전), data/fx-world.json(ECB 추이)
import { useMemo } from "react";
import fa from "../docs/research/fx-analysis-2026.json";
import fxJson from "../data/fx-world.json";
import { exchange, countryKo, curOf, countryCodes, type Country } from "./data";
import { computeAll, DEFAULT_PREFS } from "./scoring";
import { fmt } from "./ui";

interface BankCur { unit: number; mid: number; cashBuy: number; spreadPct: number }
const bank = fa.bank as typeof fa.bank & { byCur: Record<string, BankCur> };
const localUsd = fa.localUsd as Record<string, { vsMidPct: number; src: string; check: string; note: string }>;
const extra = fa.extraHist.byCur as unknown as Record<string, { unit: number; points: [string, number][] }>;
const hist = (fxJson as unknown as { history: { byCur: Record<string, { now: number; monthly: [string, number][] }> } }).history.byCur;

export interface ExRouteRow { id: string; label: string; vs: number | null; how: string; src?: string | null; summary?: boolean }

/** 한국 출발 기준 환전 경로별 기준환율 대비 %(−면 그만큼 덜 받음). 모르면 null */
export function routesFor(cc: string): ExRouteRow[] {
  const cur = curOf(cc as Country);
  const b = bank.byCur[cur];
  const usd = bank.byCur.USD;
  const out: ExRouteRow[] = [];
  if (b) out.push({ id: "bank", label: "국내 은행 현찰 환전(우대 없음)", vs: (b.mid / b.cashBuy - 1) * 100, how: `현찰 스프레드 ${b.spreadPct}%. 은행 앱 우대를 받으면 그만큼 줄어듦(우대율 미확인)`, src: bank.src });
  const lu = localUsd[cc];
  const exB = exchange.countries[cc]?.routes.find((r) => r.id === "b" && r.vsMidPct != null);
  out.push(lu ? {
    id: "usd",
    label: "달러로 바꿔 가서 현지에서 환전(이중환전)",
    vs: ((usd.mid / usd.cashBuy) * (1 + lu.vsMidPct / 100) - 1) * 100,
    how: `국내 달러 현찰 ${usd.spreadPct}%(우대 없음) + 현지 달러 매입 ${lu.vsMidPct}%`,
    src: lu.src,
  } : {
    id: "usd",
    label: "달러로 바꿔 가서 현지에서 환전(이중환전)",
    vs: exB?.vsMidPct ?? null,
    how: exB ? `국내 달러 환전 우대 90% 가정 · ${exB.where ?? ""}` : "현지 환전소 달러 매입 시세 미확인",
    src: exB?.src,
    summary: exB?.check === "summary",
  });
  const zero = fa.travelCard.zeroFeeCur.includes(cur);
  const [feeLo, feeHi] = fa.travelCard.otherFeePct;
  out.push(zero
    ? { id: "card", label: "트래블 카드 충전 후 현지 ATM·결제", vs: 0, how: "충전 수수료 0%(공식). 현지 ATM이 따로 받는 수수료는 미확인", src: fa.travelCard.src }
    : { id: "card", label: "트래블 카드 충전 후 현지 ATM·결제", vs: (1 / (1 + feeHi / 100) - 1) * 100, how: `충전 수수료 ${feeLo}~${feeHi}%(공식 도움말, 통화별 값은 앱 고시) → 불리한 쪽 ${feeHi}%로 계산. 현지 ATM 수수료 미확인`, src: fa.travelCard.helpSrc });
  const a = exchange.countries[cc]?.routes.filter((r) => /^a/.test(r.id) && r.vsMidPct != null).sort((x, y) => y.vsMidPct! - x.vsMidPct!)[0];
  out.push({ id: "local", label: "원화 현금 들고 가서 현지 환전", vs: a?.vsMidPct ?? null, how: a?.vsMidPct != null ? (a.where ?? "") : "현지 원화 매입 시세 공개 자료 없음", src: a?.src, summary: a?.check === "summary" });
  return out;
}

/** 100만원을 바꾸면 손에 쥐는 현지 돈(하나은행 매매기준율 기준) */
export function localFor1M(cc: string, vs: number): number | null {
  const b = bank.byCur[curOf(cc as Country)];
  return b ? (1_000_000 / (b.mid / b.unit)) * (1 + vs / 100) : null;
}

/** 원화 1단위 기준 지금·1년 전·3년(또는 2년) 전 환율(원/현지 1단위) */
export function fxPoints(cur: string): { now: number; y1: number | null; old: number | null; oldLabel: string; official: boolean } | null {
  const h = hist[cur];
  if (h && h.monthly.length >= 13) return { now: h.now, y1: h.monthly[h.monthly.length - 13][1], old: h.monthly[0][1], oldLabel: h.monthly[0][0], official: true };
  const e = extra[cur];
  if (e) { const p = e.points, u = e.unit; return { now: p[p.length - 1][1] / u, y1: p[p.length - 2][1] / u, old: p[0][1] / u, oldLabel: p[0][0], official: false }; }
  return null;
}

const pct = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}%`;
const big = (v: number) => (v >= 100000 ? `${fmt(Math.round(v / 1000) * 1000)}` : fmt(Math.round(v)));

export function FxAnalysis() {
  const rows = useMemo(() => {
    const all = computeAll(DEFAULT_PREFS);
    return countryCodes.map((cc) => {
      const cur = curOf(cc);
      const mine = all.filter((r) => r.region.country === cc).sort((a, b) => a.total - b.total);
      const cheap = mine[0];
      const flight = cheap ? cheap.costs.filter((c) => c.key === "flight").reduce((s, c) => s + c.manwon, 0) : 0;
      const localSpend = cheap ? cheap.total - flight : 0;
      const p = fxPoints(cur);
      const g1 = p?.y1 ? p.y1 / p.now - 1 : null; // 1년 전보다 같은 원화로 더 받는 비율
      const gOld = p?.old ? p.old / p.now - 1 : null;
      return { cc, cur, cheap, localSpend, p, g1, gOld, save1: g1 != null ? localSpend * g1 : null, days: g1 != null && cheap ? cheap.nights * g1 : null };
    }).sort((a, b) => (a.cheap?.total ?? 1e9) - (b.cheap?.total ?? 1e9));
  }, []);
  const jp = rows.find((r) => r.cc === "JP");
  const sea = rows.filter((r) => r.cc !== "JP" && r.cc !== "TW" && r.cheap);
  const seaAvg = sea.filter((r) => r.g1 != null).reduce((s, r, _, a) => s + r.g1! / a.length, 0);
  const seaCheap = sea[0];

  return (
    <div className="fxa">
      <h3>① 100만원을 바꾸면 현지 돈 얼마? (한국 출발 기준)</h3>
      <p className="hint">기준: {bank.name} 매매기준율. 경로마다 기준환율 대비 덜 받는 비율을 넣어 계산했습니다. 초록색이 확인된 경로 중 가장 유리한 곳입니다.</p>
      <div className="fxa-grid">
        {countryCodes.map((cc) => {
          const rs = routesFor(cc);
          const known = rs.filter((r) => r.vs != null);
          const best = known.length ? known.reduce((m, r) => (r.vs! > m.vs! ? r : m)) : null;
          const cur = curOf(cc);
          return (
            <article key={cc} className="fxa-card">
              <h4>{countryKo(cc)} <small>{cur}</small></h4>
              <table className="fxa-t">
                <tbody>
                  {rs.map((r) => {
                    const amt = r.vs != null ? localFor1M(cc, r.vs) : null;
                    return (
                      <tr key={r.id} className={best && r.id === best.id ? "best" : r.vs == null ? "unk" : ""}>
                        <td>{r.label}<span className="fxa-how">{r.how}{r.src && <> · <a href={r.src} target="_blank" rel="noreferrer noopener">출처{r.summary ? "(검색 요약)" : ""}</a></>}</span></td>
                        <td className="num">{amt != null ? <><b>{big(amt)}</b> {cur}<span className="fxa-how">{pct(r.vs!)}</span></> : "미확인"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {best && known.length > 1 && (() => {
                const worst = known.reduce((m, r) => (r.vs! < m.vs! ? r : m));
                const diffKrw = ((best.vs! - worst.vs!) / 100) * 1_000_000;
                return diffKrw >= 1000 ? <p className="fxa-gap">가장 유리한 경로와 가장 불리한 경로 차이: 100만원당 약 <b>{fmt(Math.round(diffKrw / 1000) * 1000)}원</b></p> : null;
              })()}
            </article>
          );
        })}
      </div>

      <h3>② 환율 흐름: 1년 전보다 얼마나 싸졌나</h3>
      <p className="hint">앱 기본 조건(2026-12-01~2027-01-28, 58박, 현지 월세 기준)에서 나라별로 가장 싼 지역의 두 달 총액입니다. '1년 전 환율이면'은 항공을 뺀 현지 지출만 1년 전 월말 환율로 다시 계산한 값입니다. 현지 물가 상승은 넣지 않았습니다.</p>
      <div className="table-wrap">
        <table className="fxa-t wide">
          <thead><tr><th>나라</th><th>가장 싼 지역 · 두 달 총액</th><th>100만원 → 현지 돈<br />지금 / 1년 전</th><th>1년 새 변화</th><th>1년 전 환율이었다면</th><th>같은 예산으로 더 머무는 날</th><th>{"장기(약 2~3년)"}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.cc}>
                <td><b>{countryKo(r.cc)}</b>{r.p && !r.p.official && <span className="fxa-how">추이 비공식 집계</span>}</td>
                <td>{r.cheap ? <>{r.cheap.region.nameKo} <b>{fmt(Math.round(r.cheap.total))}만원</b></> : "—"}</td>
                <td className="num">{r.p ? <>{big(1_000_000 / r.p.now)} / {r.p.y1 ? big(1_000_000 / r.p.y1) : "—"} <small>{r.cur}</small></> : "미확인"}</td>
                <td className={`num ${r.g1 != null && r.g1 > 0 ? "up" : "down"}`}>{r.g1 != null ? pct(r.g1 * 100) : "미확인"}</td>
                <td className="num">{r.save1 != null ? (r.save1 >= 0 ? <>{fmt(Math.round(r.save1))}만원 더 들었음</> : <>{fmt(Math.round(-r.save1))}만원 덜 들었음</>) : "—"}</td>
                <td className="num">{r.days != null ? (r.days >= 0 ? `약 ${r.days.toFixed(0)}일` : `약 ${(-r.days).toFixed(0)}일 짧아짐`) : "—"}</td>
                <td className="num">{r.gOld != null ? <>{pct(r.gOld * 100)} <small>({r.p!.oldLabel} 대비)</small></> : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>③ 그래서 지금 가면 이득인가 (사실 정리, 예측 아님)</h3>
      <ul className="fxa-facts">
        <li><b>엔화만 싸진 게 아니라 원화가 전반적으로 강해졌습니다.</b> 같은 기간 미국 달러도 1년 전 월말보다 원화로 {pct((hist.USD.monthly[hist.USD.monthly.length - 13][1] / hist.USD.now - 1) * 100)} 싸졌습니다. 그래서 일본만 유리해진 것이 아니라 표의 거의 모든 나라가 1년 전보다 싸졌습니다.</li>
        {jp?.g1 != null && <li><b>일본:</b> 같은 원화로 1년 전보다 엔을 {pct(jp.g1 * 100)} 더 받습니다. 동남아(대만 제외) 평균은 {pct(seaAvg * 100)}입니다. 엔이 싸진 폭은 동남아 통화와 비슷하거나 작습니다.</li>}
        {jp?.cheap && seaCheap?.cheap && <li><b>절대 금액:</b> 두 달 총액은 일본에서 가장 싼 {jp.cheap.region.nameKo} {fmt(Math.round(jp.cheap.total))}만원, 동남아에서 가장 싼 {seaCheap.cheap.region.nameKo} {fmt(Math.round(seaCheap.cheap.total))}만원입니다. 환율이 유리해졌어도 일본은 동남아보다 <b>{fmt(Math.round(jp.cheap.total - seaCheap.cheap.total))}만원</b> 더 듭니다.</li>}
        {jp?.save1 != null && <li><b>일본에서 얻는 이득:</b> 1년 전 환율이었다면 {jp.cheap?.region.nameKo} 두 달 현지 지출이 약 {fmt(Math.round(jp.save1))}만원 더 들었습니다. 같은 예산이면 약 {jp.days!.toFixed(0)}일 더 머물 수 있는 셈입니다.</li>}
        <li><b>환전 방법이 환율 흐름만큼 중요합니다.</b> 대만 달러·베트남 동·필리핀 페소는 국내 은행 현찰 스프레드가 10~13%입니다. 1년 새 환율 변화와 맞먹는 수준이라, 어떤 경로로 바꾸는지가 결과를 크게 바꿉니다.</li>
        <li>환율은 앞으로 어느 쪽으로든 움직일 수 있습니다. 이 표는 지난 값과 지금 값을 비교한 사실이고, 전망이나 투자 조언이 아닙니다.</li>
      </ul>
      <p className="hint">
        아직 못 찾은 값: {fa.unresolved.join(" / ")}.<br />
        추이 출처: 유럽중앙은행 기준환율(Frankfurter, 월말값). 대만 달러·베트남 동은 <a href={fa.extraHist.url} target="_blank" rel="noreferrer noopener">{fa.extraHist.source}</a>.
      </p>
    </div>
  );
}
