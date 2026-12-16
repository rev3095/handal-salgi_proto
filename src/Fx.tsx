// 환율 페이지(#/fx): 원화로 어디가 유리한지, 계산기, 세계 환율 표, 환전 요령. data/fx-world.json
import { useMemo, useState } from "react";
import fxJson from "../data/fx-world.json";
import { Section, fmt } from "./ui";
import { exchange, bestRoute, countryKo, regions } from "./data";
import { mapsSearchUrl } from "./links";
import { FxAnalysis } from "./FxAnalysis";

interface Hist { now: number; avg1y: number; min1y: number; max1y: number; avg3y: number; monthly: [string, number][] }
const fxw = fxJson as unknown as {
  fetchedAt: string;
  latest: { source: string; url: string; rateDate: string; krwPer: Record<string, number> };
  history: { source: string; url: string; from: string; to: string; byCur: Record<string, Hist> };
};

// 통화 한국어 이름(표시용 이름표, 숫자 아님)
const NAME: Record<string, string> = {
  JPY: "일본 엔", THB: "태국 바트", PHP: "필리핀 페소", VND: "베트남 동", MYR: "말레이시아 링깃", IDR: "인도네시아 루피아", TWD: "대만 달러",
  USD: "미국 달러", EUR: "유로", CNY: "중국 위안", HKD: "홍콩 달러", SGD: "싱가포르 달러", AUD: "호주 달러", GBP: "영국 파운드",
  CAD: "캐나다 달러", NZD: "뉴질랜드 달러", CHF: "스위스 프랑", INR: "인도 루피", TRY: "튀르키예 리라", MXN: "멕시코 페소", BRL: "브라질 헤알",
  CZK: "체코 코루나", HUF: "헝가리 포린트", PLN: "폴란드 즐로티", SEK: "스웨덴 크로나", NOK: "노르웨이 크로네", DKK: "덴마크 크로네",
  ISK: "아이슬란드 크로나", ZAR: "남아공 랜드", ILS: "이스라엘 셰켈", RON: "루마니아 레우", KHR: "캄보디아 리엘", LAK: "라오스 킵",
  MMK: "미얀마 짯", MNT: "몽골 투그릭", NPR: "네팔 루피", LKR: "스리랑카 루피", AED: "아랍에미리트 디르함", SAR: "사우디 리얄",
  QAR: "카타르 리얄", EGP: "이집트 파운드", MAD: "모로코 디르함", GEL: "조지아 라리", KZT: "카자흐스탄 텡게", UZS: "우즈베키스탄 숨",
  RUB: "러시아 루블", MOP: "마카오 파타카", BND: "브루나이 달러", FJD: "피지 달러", PEN: "페루 솔", CLP: "칠레 페소", ARS: "아르헨티나 페소", COP: "콜롬비아 페소",
  KRW: "대한민국 원",
};
// 한 달 살기 후보 나라 + 한국인이 많이 가는 곳
const FEATURED = ["JPY", "THB", "PHP", "VND", "MYR", "IDR", "TWD", "USD", "EUR", "CNY", "HKD", "SGD", "AUD", "GBP"];
// 은행 고시처럼 100단위로 보는 통화
const PER100 = new Set(["JPY", "VND", "IDR", "KHR", "LAK", "MMK", "MNT", "UZS", "COP", "CLP", "KZT", "HUF", "ISK"]);
const unit = (c: string) => (PER100.has(c) ? 100 : 1);
const krwPer = (c: string) => fxw.latest.krwPer[c];
const won = (v: number) => (v >= 100 ? fmt(Math.round(v)) : v >= 10 ? v.toFixed(1) : v.toFixed(2));
/** 1년 평균보다 원화로 몇 % 싸게 살 수 있나(+면 유리) */
const adv = (h?: Hist) => (h ? (h.avg1y / h.now - 1) * 100 : null);
const verdict = (a: number | null) => (a == null ? { cls: "x", t: "추이 미확인" } : a >= 5 ? { cls: "good", t: "원화 강세 · 유리" } : a <= -5 ? { cls: "bad", t: "원화 약세 · 불리" } : { cls: "mid", t: "평소 수준" });

function Spark({ h }: { h: Hist }) {
  const pts = h.monthly.map(([, v]) => v);
  const lo = Math.min(...pts), hi = Math.max(...pts), W = 160, H = 44;
  const y = (v: number) => H - 4 - ((v - lo) / (hi - lo || 1)) * (H - 8);
  const d = pts.map((v, i) => `${(i / (pts.length - 1)) * W},${y(v).toFixed(1)}`).join(" ");
  return (
    <svg className="fx-spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`3년 추이, 최저 ${won(lo)}원 최고 ${won(hi)}원`}>
      <line x1="0" x2={W} y1={y(h.avg1y)} y2={y(h.avg1y)} className="fx-avg" />
      <polyline points={d} fill="none" />
      <circle cx={W} cy={y(pts[pts.length - 1])} r="3" />
    </svg>
  );
}

function FxCard({ c }: { c: string }) {
  const h = fxw.history.byCur[c];
  const k = krwPer(c);
  if (!k) return null;
  const a = adv(h), v = verdict(a), u = unit(c);
  const pos = h ? Math.min(100, Math.max(0, ((h.now - h.min1y) / (h.max1y - h.min1y || 1)) * 100)) : null;
  return (
    <div className={`fx-card ${v.cls}`}>
      <div className="fx-head">
        <span className="fx-code">{c}</span>
        <span className="fx-name">{NAME[c] ?? c}</span>
        <span className={`fx-badge ${v.cls}`}>{v.t}</span>
      </div>
      <div className="fx-rate"><small>{fmt(u)} {c} =</small> {won(k * u)}<small>원</small></div>
      {a != null && <p className="fx-adv">1년 평균보다 <b>{Math.abs(a).toFixed(1)}% {a >= 0 ? "싸게" : "비싸게"}</b> 삽니다</p>}
      {h && (
        <>
          <Spark h={h} />
          <div className="fx-range" aria-label="최근 1년 범위에서 지금 위치">
            <span>1년 최저 {won(h.min1y * u)}</span>
            <i><b style={{ left: `${pos}%` }} /></i>
            <span>최고 {won(h.max1y * u)}</span>
          </div>
        </>
      )}
      {!h && <p className="hint">유럽중앙은행 고시 통화가 아니어서 추이는 미확인입니다.</p>}
    </div>
  );
}

function Calc() {
  const all = Object.keys(fxw.latest.krwPer).filter((c) => c !== "KRW").sort((a, b) => (NAME[a] ? 0 : 1) - (NAME[b] ? 0 : 1) || a.localeCompare(b));
  const [cur, setCur] = useState("JPY");
  const [krw, setKrw] = useState(1000000);
  const k = krwPer(cur);
  const h = fxw.history.byCur[cur];
  const local = krw / k;
  const gain = h ? krw / h.now - krw / h.avg1y : null;
  return (
    <div className="fx-calc">
      <label>원화<input type="number" min={0} step={10000} value={krw} onChange={(e) => setKrw(Math.max(0, Number(e.target.value)))} /></label>
      <span className="fx-arrow" aria-hidden="true">→</span>
      <label>통화
        <select value={cur} onChange={(e) => setCur(e.target.value)}>
          {all.map((c) => <option key={c} value={c}>{c} {NAME[c] ?? ""}</option>)}
        </select>
      </label>
      <div className="fx-out">
        <span className="tile-l">기준환율로 바꾸면</span>
        <b>{fmt(Math.round(local))} {cur}</b>
        {gain != null && <span className="hint">1년 평균 환율이었다면 {fmt(Math.round(krw / h!.avg1y))} {cur} · 차이 {gain >= 0 ? "+" : ""}{fmt(Math.round(gain))} {cur}</span>}
        <span className="hint">실제 환전은 수수료·환전 스프레드만큼 덜 받습니다.</span>
      </div>
    </div>
  );
}

function WorldTable() {
  const [q, setQ] = useState("");
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return Object.keys(fxw.latest.krwPer).filter((c) => c !== "KRW")
      .filter((c) => !s || c.toLowerCase().includes(s) || (NAME[c] ?? "").includes(q.trim()))
      .map((c) => ({ c, a: adv(fxw.history.byCur[c]) }))
      .sort((x, y) => (y.a ?? -999) - (x.a ?? -999) || x.c.localeCompare(y.c));
  }, [q]);
  return (
    <>
      <input className="fx-search" type="search" placeholder="통화 코드나 이름 (예: 엔, EUR)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="통화 검색" />
      <div className="tablewrap fx-table">
        <table>
          <thead><tr><th>통화</th><th>원화 값</th><th>1년 평균 대비</th></tr></thead>
          <tbody>
            {rows.map(({ c, a }) => (
              <tr key={c}>
                <td><b>{c}</b> <small>{NAME[c] ?? ""}</small></td>
                <td>{fmt(unit(c))} {c} = {won(krwPer(c) * unit(c))}원</td>
                <td className={a == null ? "" : a >= 5 ? "fx-up" : a <= -5 ? "fx-down" : ""}>{a == null ? "미확인" : `${a >= 0 ? "+" : ""}${a.toFixed(1)}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">{rows.length}개 통화. +는 1년 평균보다 원화로 싸게 산다는 뜻입니다.</p>
    </>
  );
}

export function Fx() {
  const ranked = FEATURED.filter((c) => krwPer(c)).sort((a, b) => (adv(fxw.history.byCur[b]) ?? -999) - (adv(fxw.history.byCur[a]) ?? -999));
  const withHist = ranked.filter((c) => fxw.history.byCur[c]);
  const strong = withHist.filter((c) => (adv(fxw.history.byCur[c]) ?? 0) >= 5).length;
  const top = withHist.slice(0, 3);
  return (
    <div className="stack">
      <div className="hero">
        <p className="kicker">EXCHANGE · 환율</p>
        <h1>지금 원화로 어디가 유리할까</h1>
        <p>최근 1년 평균 환율과 비교해, 같은 원화로 현지 돈을 얼마나 더(덜) 받는지 보여 드립니다.</p>
      </div>

      <section className="card fx-hero">
        <p className="eyebrow">한눈에 보기 · {fxw.latest.rateDate} 기준</p>
        <p className="fx-lead">
          비교한 {withHist.length}개 통화 중 <b>{strong}개</b>가 1년 평균보다 싸졌습니다.
          {top.length > 0 && <> 가장 유리한 곳: {top.map((c, i) => <span key={c}>{i > 0 && ", "}<b>{NAME[c]}</b>(+{adv(fxw.history.byCur[c])!.toFixed(1)}%)</span>)}</>}
        </p>
        <p className="hint">환율만 본 값입니다. 현지 물가 상승(특히 튀르키예처럼 물가가 빨리 오르는 나라)은 따로 봐야 합니다.</p>
      </section>

      <Section title="여행지 통화 순위" sub="한 달 살기 후보 나라와 자주 가는 곳. 1년 평균 대비 원화 가치가 높은 순입니다.">
        <div className="fx-grid">{ranked.map((c) => <FxCard key={c} c={c} />)}</div>
        <p className="hint">선: 최근 3년 월말 환율 · 점선: 1년 평균 · 점: 지금. 추이 출처 <a href={fxw.history.url} target="_blank" rel="noreferrer noopener">{fxw.history.source}</a> ({fxw.history.from} ~ {fxw.history.to}).</p>
      </Section>

      <Section title="환전 계산기" sub="기준환율(매매기준율에 가까운 값)로 계산합니다.">
        <Calc />
      </Section>

      <Section title="나라별 실제 환전: 어디서 바꾸나" sub={`현지 환전소·은행이 공개한 원화 시세 기준(조사일 ${exchange.date ?? "—"}). 앱의 원화 금액은 아래 '앱 계산 기준' 경로로 환산합니다.`}>
        <div className="fx-ex">
          {Object.entries(exchange.countries).map(([cc, c]) => {
            const b = bestRoute(cc);
            return (
              <article key={cc} className="fx-ex-card">
                <h3>{countryKo(cc as never)}</h3>
                <p className="fx-ex-best">{b ? <>앱 계산 기준: <b>{b.label}</b> · 기준환율 대비 <b>{b.vsMidPct}%</b></> : <>실제 환전 시세 미확인 → 기준환율로 계산</>}</p>
                <ul>
                  {c.routes.map((r) => (
                    <li key={r.id}>
                      <span>{r.label}</span>
                      <b>{r.vsMidPct != null ? `${r.vsMidPct}%` : "미확인"}</b>
                      {r.src && <a href={r.src} target="_blank" rel="noreferrer noopener">출처{r.check === "summary" ? "(검색 요약)" : ""} ↗</a>}
                    </li>
                  ))}
                </ul>
                {c.regionsWhere && (
                  <details>
                    <summary>도시별로 바꿀 곳 (장소는 출처 확인 전, 가기 전에 지도에서 확인)</summary>
                    <ul>
                      {Object.entries(c.regionsWhere).map(([rid, w]) => {
                        const rg = regions.find((x) => x.id === rid);
                        return <li key={rid}><b>{rg?.nameKo ?? rid}</b> {w} <a href={mapsSearchUrl(`${w.split(/[·,(]/)[0]} ${rg?.nameEn ?? ""}`)} target="_blank" rel="noreferrer noopener">📍 지도</a></li>;
                      })}
                    </ul>
                  </details>
                )}
              </article>
            );
          })}
        </div>
      </Section>

      <Section title="환전·환율 분석: 어떤 방법이 이득인가" sub="한국에서 출발할 때 환전 경로별로 실제 손에 쥐는 현지 돈과, 1년·장기 환율 흐름이 두 달 비용에 주는 차이입니다.">
        <FxAnalysis />
      </Section>

      <Section title="환전으로 손해 덜 보는 법" sub="일반적인 요령입니다. 환율 전망이나 투자 조언이 아닙니다.">
        <ol className="fx-tips">
          <li><b>현지 통화로 결제하기.</b> 해외에서 카드 결제나 ATM 출금 때 "원화로 결제할까요?"(DCC)가 나오면 거절하고 현지 통화를 고르세요. 원화 결제는 가맹점 쪽 환율이 붙어 보통 더 비쌉니다.</li>
          <li><b>트래블 카드·환전 수수료 우대 확인.</b> 외화 충전식 체크카드나 은행 앱의 환전 우대를 쓰면 창구보다 수수료가 낮은 경우가 많습니다. 우대율·ATM 수수료는 카드사마다 다르니 쓰기 전에 확인하세요.</li>
          <li><b>한 번에 말고 나눠서.</b> 한 달 치 큰 돈은 출발 전 몇 주에 걸쳐 나눠 바꾸면, 하루 환율이 출렁여도 평균에 가깝게 맞출 수 있습니다.</li>
          <li><b>원화 강세일 때 고정비 먼저.</b> 위 순위에서 '유리'로 나온 통화라면 숙소 보증금·월세처럼 금액이 정해진 비용을 그 통화로 미리 준비해 두는 방법이 있습니다. 앞으로 환율이 어느 쪽으로 갈지는 아무도 모릅니다.</li>
          <li><b>현금은 조금만.</b> 공항 환전소는 보통 환율이 나쁩니다. 도착 직후 필요한 교통비 정도만 바꾸고 나머지는 시내 환전소나 ATM을 쓰세요.</li>
        </ol>
      </Section>

      <Section title="세계 환율" sub={`${Object.keys(fxw.latest.krwPer).length - 1}개 통화 · ${fxw.latest.rateDate} 기준`}>
        <WorldTable />
        <p className="hint">최신값 출처 <a href={fxw.latest.url} target="_blank" rel="noreferrer noopener">{fxw.latest.source}</a> · 받은 날 {fxw.fetchedAt} · 갱신: <code>npm run fx:world</code></p>
      </Section>
    </div>
  );
}
