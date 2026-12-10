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
}
const local = localJson as unknown as { regions: Record<string, LocalRegion>; countries: Record<string, { tips: ({ text: string } & Src)[]; costs: ({ label: string; value: number | null; unit: string; date?: string; check?: string } & Src)[] }> };
export const localOf = (id: string) => local.regions[id];

const LANG: Record<string, string> = { th: "태국어", tl: "타갈로그어", ceb: "세부아노어", hil: "힐리가이논어", ja: "일본어", en: "영어" };

function SrcLink({ id }: { id?: string }) {
  const s = id ? (meta.sources as Record<string, { name: string; url: string | null }>)[id] : undefined;
  if (!s) return null;
  return s.url ? <a className="src-mini" href={s.url} target="_blank" rel="noreferrer noopener">출처: {s.name}</a> : <span className="src-mini">출처: {s.name}</span>;
}

function RentRow({ label, r, country }: { label: string; r?: Rent; country: Country }) {
  if (!r || r.median == null) return null;
  const krw = fx.krwPer[r.currency ?? curOf(country)];
  return (
    <>
      <dt>{label}</dt>
      <dd>
        중앙값 <b>{fmt(r.median)} {r.currency}</b>{krw ? ` (약 ${fmt(Math.round((r.median * krw) / 10000))}만원)` : ""}
        {r.low != null && r.high != null && ` · 범위 ${fmt(r.low)}~${fmt(r.high)}`}
        {r.n != null && ` · 매물 ${r.n}건`}
        {r.check === "summary" && " · 검색 요약 기준"}
        {r.note && <small className="hint"> — {r.note}</small>} <SrcLink id={r.src} /> {r.date && <small className="hint">({r.date})</small>}
      </dd>
    </>
  );
}

/** 지역 상세의 '로컬로 구하기' 섹션 내용 */
export function LocalPanel({ id, country }: { id: string; country: Country }) {
  const l = local.regions[id];
  if (!l) return <p className="hint">이 지역의 현지 조사 자료는 아직 없습니다.</p>;
  const ch = l.channels.filter((c) => c.kind !== "big");
  const big = l.channels.filter((c) => c.kind === "big");
  return (
    <div className="local">
      {l.vsBig && <p className="local-vs"><b>대형 업체 대비:</b> {l.vsBig.text} <SrcLink id={l.vsBig.src} /></p>}
      <dl className="kv">
        <RentRow label="로컬 월세 (스튜디오·원룸)" r={l.localRent?.studio} country={country} />
        <RentRow label="로컬 월세 (하숙·방 한 칸)" r={l.localRent?.room} country={country} />
        {l.terms?.deposit && <><dt>보증금·선불</dt><dd>{l.terms.deposit}</dd></>}
        {l.terms?.minStay && <><dt>최소 계약</dt><dd>{l.terms.minStay}</dd></>}
        {l.terms?.utilities && <><dt>별도 비용</dt><dd>{l.terms.utilities} <SrcLink id={l.terms.src} /></dd></>}
      </dl>
      {ch.length > 0 && (
        <>
          <h4>현지인이 쓰는 곳</h4>
          <ul className="local-ch">
            {ch.map((c, i) => (
              <li key={i}>
                {c.url ? <a href={c.url} target="_blank" rel="noreferrer noopener">{c.name}</a> : <b>{c.name}</b>}
                {c.lang && <span className="tag">{LANG[c.lang] ?? c.lang}</span>}
                {c.how && <span> — {c.how}</span>}
              </li>
            ))}
          </ul>
        </>
      )}
      {big.length > 0 && <p className="hint">대형 업체(비교용): {big.map((c) => c.name).join(", ")}</p>}
      {l.areas.length > 0 && (
        <>
          <h4>동네</h4>
          <ul className="local-areas">{l.areas.map((a, i) => <li key={i} className={a.good ? "good" : "bad"}><b>{a.good ? "추천" : "주의"} · {a.name}</b> {a.text}</li>)}</ul>
        </>
      )}
      {l.tips.length > 0 && (
        <>
          <h4>현지 요령</h4>
          <ul>{l.tips.map((t, i) => <li key={i}>{t.text} <SrcLink id={t.src} /></li>)}</ul>
        </>
      )}
      <CountryLocal country={country} />
      <p className="hint">현지 조사(2026-12)에서 페이지를 열어 확인한 값 위주입니다. 매물·요금은 수시로 바뀌니 계약 전에 직접 확인하세요.</p>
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
      <ul>{c.tips.map((t, i) => <li key={i}>{t.text} <SrcLink id={t.src} /></li>)}</ul>
    </details>
  );
}
