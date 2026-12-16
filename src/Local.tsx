import water from "../docs/research/water-2026.json";
// 로컬(현지인 방식) 정보: 현지 월세, 대형 업체 대비, 계약 관행, 현지 채널, 동네, 요령. data/local.json
import localJson from "../data/local.json";
import { meta, fx, curOf, type Country } from "./data";
import { fmt } from "./ui";

type Src = { src?: string };
interface Rent { low: number | null; median: number | null; high: number | null; n: number | null; currency: string; src: string; date: string; check: string; note?: string }
interface LocalRegion {
  localRent?: { studio?: Rent; room?: Rent };
  vsBig?: { text: string } & Src;
  terms?: { deposit?: string; minStay?: string; utilities?: string } & Src;
  channels: ({ kind: string; name: string; url: string | null; lang?: string; how?: string } & Src)[];
  areas: ({ name: string; text: string; good: boolean } & Src)[];
  tips: ({ text: string } & Src)[];
  budget?: { cheapest?: Plan; value?: Plan; picks?: Pick[] };
}
interface Plan { total: number | null; currency: string; items: ({ label: string; value: number | null } & Src)[]; note?: string }
interface Pick { name: string; kind: string; monthly: number | null; url: string | null; how?: string; src?: string }
const local = localJson as unknown as { regions: Record<string, LocalRegion>; countries: Record<string, { tips: ({ text: string } & Src)[]; costs: ({ label: string; value: number | null; unit: string; date?: string; check?: string } & Src)[] }> };
export const localOf = (id: string) => local.regions[id];

const LANG: Record<string, string> = { th: "태국어", tl: "타갈로그어", ceb: "세부아노어", hil: "힐리가이논어", ja: "일본어", en: "영어" };

function SrcLink({ id }: { id?: string }) {
  const s = id ? (meta.sources as Record<string, { name: string; url: string | null }>)[id] : undefined;
  if (!s) return null;
  return s.url ? <a className="src-mini" href={s.url} target="_blank" rel="noreferrer noopener">{s.name}</a> : <span className="src-mini">{s.name}</span>;
}

/** 월세 숫자 카드 */
function RentCard({ label, r, country }: { label: string; r?: Rent; country: Country }) {
  if (!r || r.median == null) return null;
  const krw = fx.krwPer[r.currency ?? curOf(country)];
  return (
    <div className="lc-stat">
      <span className="l">{label}</span>
      <span className="v">{fmt(r.median)}<small>{r.currency}/월</small></span>
      <span className="s">
        {krw ? `약 ${fmt(Math.round((r.median * krw) / 10000))}만원` : ""}
        {r.low != null && r.high != null && r.low !== r.high && ` · ${fmt(r.low)}~${fmt(r.high)}`}
        {r.n != null && ` · 매물 ${r.n}건`}
        {r.check === "summary" && " · 검색 요약"}
      </span>
      <SrcLink id={r.src} />
    </div>
  );
}

/** 한 달 총액: 최저가형 / 가성비형 */
function PlanCard({ title, p, tone }: { title: string; p?: Plan; tone: string }) {
  if (!p) return null;
  const known = p.items.filter((x) => x.value != null);
  const sum = p.total ?? known.reduce((a, x) => a + (x.value ?? 0), 0);
  const missing = p.items.filter((x) => x.value == null).map((x) => x.label);
  const krw = fx.krwPer[p.currency];
  return (
    <div className={`lc-plan ${tone}`}>
      <span className="l">{title}</span>
      <span className="v">{fmt(sum)}<small>{p.currency}/월{p.total == null && " (확인된 항목만)"}</small></span>
      {krw && <span className="s">약 {fmt(Math.round((sum * krw) / 10000))}만원</span>}
      <ul>
        {p.items.map((x, i) => (
          <li key={i}><span>{x.label}</span><b>{x.value == null ? "미확인" : fmt(x.value)}</b></li>
        ))}
      </ul>
      {missing.length > 0 && <span className="s">빠진 항목: {missing.join(", ")}</span>}
      {p.note && <details><summary>메모</summary><p className="hint">{p.note}</p></details>}
    </div>
  );
}

function Budget({ b }: { b: NonNullable<LocalRegion["budget"]> }) {
  const picks = b.picks ?? [];
  return (
    <>
      <h4>한 달 얼마면 되나 <small>현지 방식 기준</small></h4>
      <div className="lc-plans">
        <PlanCard title="최저가형" p={b.cheapest} tone="cheap" />
        <PlanCard title="가성비형" p={b.value} tone="value" />
      </div>
      {picks.length > 0 && (
        <>
          <h4>추천 매물 <small>{picks.length}곳</small></h4>
          <ul className="lc-ch">
            {picks.map((x, i) => (
              <li key={i}>
                <span className={`lc-lang ${x.kind === "cheapest" ? "cheap" : ""}`}>{x.kind === "cheapest" ? "최저가" : "가성비"}{x.monthly != null && ` · 월 ${fmt(x.monthly)}`}</span>
                {x.url ? <a href={x.url} target="_blank" rel="noreferrer noopener">{x.name} ↗</a> : <b>{x.name}</b>}
                {x.how && <span className="how">{x.how}</span>}
                <SrcLink id={x.src} />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

/** 긴 문장에서 '약 57~60% 싸다' 같은 핵심만 뽑기(없으면 null) */
const pct = (t: string) => t.match(/(약\s*)?\d+(\s*[~–-]\s*\d+)?\s*%\s*(싸|저렴|낮)/)?.[0] ?? null;

/** 지역 상세의 '로컬로 구하기' 섹션 내용 */
export function LocalPanel({ id, country }: { id: string; country: Country }) {
  const l = local.regions[id];
  if (!l) return <p className="hint">이 지역의 현지 조사 자료는 아직 없습니다.</p>;
  const ch = l.channels.filter((c) => c.kind !== "big");
  const big = l.channels.filter((c) => c.kind === "big");
  const save = l.vsBig ? pct(l.vsBig.text) : null;
  const w = (water.regions as Record<string, { value: number | null; currency: string; m3: number; src: string; date: string; check: string; note?: string }>)[id];
  const terms = [["보증금·선불", l.terms?.deposit], ["최소 계약", l.terms?.minStay], ["별도 비용", l.terms?.utilities]].filter(([, v]) => v) as [string, string][];
  return (
    <div className="local">
      <div className="lc-stats">
        <RentCard label="스튜디오·원룸" r={l.localRent?.studio} country={country} />
        <RentCard label="하숙·방 한 칸" r={l.localRent?.room} country={country} />
        {w && (
          <div className="lc-stat">
            <span className="l">수도요금 (월 {w.m3}m³)</span>
            <span className="v">{w.value != null ? `${w.value.toLocaleString()} ${w.currency}` : "미확인"}</span>
            {w.value != null && <a className="hint" href={w.src} target="_blank" rel="noreferrer noopener">{w.check === "page" ? "공식 요금표" : "검색 요약"} · {w.date}</a>}
          </div>
        )}
        {save && (
          <div className="lc-stat save">
            <span className="l">대형 예약 사이트 대비</span>
            <span className="v">{save.replace(/(싸|저렴|낮)$/, "")} 저렴</span>
            <SrcLink id={l.vsBig?.src} />
          </div>
        )}
      </div>
      {l.vsBig && <details><summary>비교 근거 보기</summary><p className="hint">{l.vsBig.text}</p></details>}

      {l.budget && <Budget b={l.budget} />}

      {terms.length > 0 && (
        <>
          <h4>계약 관행</h4>
          <dl className="lc-terms">{terms.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </>
      )}

      {ch.length > 0 && (
        <>
          <h4>현지인이 쓰는 곳 <small>{ch.length}곳</small></h4>
          <ul className="lc-ch">
            {ch.map((c, i) => (
              <li key={i}>
                {c.lang && <span className="lc-lang">{LANG[c.lang] ?? c.lang}</span>}
                {c.url ? <a href={c.url} target="_blank" rel="noreferrer noopener">{c.name} ↗</a> : <b>{c.name}</b>}
                {c.how && <span className="how">{c.how}</span>}
              </li>
            ))}
          </ul>
          {big.length > 0 && <p className="hint">비교용 대형 업체: {big.map((c) => c.name).join(", ")}</p>}
        </>
      )}

      {l.areas.length > 0 && (
        <>
          <h4>동네</h4>
          <ul className="lc-areas">
            {l.areas.map((a, i) => (
              <li key={i}><span className={`lc-badge ${a.good ? "good" : "bad"}`}>{a.good ? "추천" : "주의"}</span><span><b>{a.name}</b> · {a.text}</span></li>
            ))}
          </ul>
        </>
      )}

      {l.tips.length > 0 && (
        <details open>
          <summary>현지 요령 {l.tips.length}개</summary>
          <ul className="lc-tips">{l.tips.map((t, i) => <li key={i}>{t.text} <SrcLink id={t.src} /></li>)}</ul>
        </details>
      )}
      <CountryLocal country={country} />
      <p className="hint">2026년 12월 현지어 조사 기준. 매물·요금은 자주 바뀌니 계약 전에 직접 확인하세요.</p>
    </div>
  );
}

function CountryLocal({ country }: { country: Country }) {
  const c = local.countries[country];
  if (!c) return null;
  return (
    <details className="local-country">
      <summary>나라 공통 생활비·요령 ({c.costs.length + c.tips.length}개)</summary>
      {c.costs.length > 0 && (
        <table className="local-costs"><tbody>
          {c.costs.map((x, i) => <tr key={i}><td>{x.label}</td><td>{x.value == null ? "미확인" : `${fmt(x.value, 2)} ${x.unit}`}{x.check === "summary" ? " (검색 요약)" : ""}</td><td><SrcLink id={x.src} /></td></tr>)}
        </tbody></table>
      )}
      <ul className="lc-tips">{c.tips.map((t, i) => <li key={i}>{t.text} <SrcLink id={t.src} /></li>)}</ul>
    </details>
  );
}
