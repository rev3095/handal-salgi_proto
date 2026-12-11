import { useState } from "react";
import cmpJson from "../data/compare-net-transport.json";
import { Section, fmt } from "./ui";
import { LocalPanel } from "./Local";

// 일본 5개 도시 현지 조사(숙소·한 달 총액)를 비교 화면에서도 바로 볼 수 있게 한다. 전체 정보는 지역 상세.
const JP_CITIES = [["tokyo", "도쿄"], ["osaka", "오사카"], ["fukuoka", "후쿠오카"], ["sapporo", "삿포로"], ["naha", "나하(오키나와)"]] as const;

interface NetPlan {
  country: string; kind: "big" | "local"; brand: string; name: string; krw: number; days: number;
  data: string; after: string; src: string; check: "page" | "summary"; perDay?: boolean; note?: string;
}
interface Ride { country: string; city: string; big: string; local: string; src: string }
const cmp = cmpJson as unknown as { researchedAt: string; net: NetPlan[]; transport: Ride[] };

type Country = "일본" | "태국";
// 30일 원화 환산. 하루 요금제는 30일 내내 쓴 값.
const k30 = (p: NetPlan) => Math.round(((p.perDay ? p.krw * 30 : (p.krw * 30) / p.days)) / 100) * 100;

export function Compare() {
  const [country, setCountry] = useState<Country>("일본");
  const [jp, setJp] = useState<string>("fukuoka");
  const rows = cmp.net.filter((p) => p.country === country || p.country === "공통").map((p) => ({ p, v: k30(p) })).sort((a, b) => a.v - b.v);
  const max = Math.max(...rows.map((r) => r.v));
  const unl = rows.filter((r) => r.p.days >= 30 && !r.p.perDay && /무제한/.test(r.p.name + r.p.data));
  const cheapUnl = unl[0];
  const rides = cmp.transport.filter((r) => r.country === country);

  return (
    <div className="stack">
      <div className="hero">
        <p className="kicker">COMPARE · 통신·교통</p>
        <h1>{country} 한 달: 인터넷·교통 비교</h1>
        <p>한국 통신사 로밍, 한국 eSIM, 현지 SIM을 30일 원화로 같은 조건에 놓았습니다. 하루 요금제는 30일 내내 썼을 때 값입니다.</p>
      </div>

      <div className="seg" role="radiogroup" aria-label="나라">
        {(["일본", "태국"] as Country[]).map((c) => (
          <label key={c} className={country === c ? "on" : ""}>
            <input type="radio" name="cmpc" checked={country === c} onChange={() => setCountry(c)} style={{ position: "absolute", opacity: 0 }} />
            {c}
          </label>
        ))}
      </div>

      <div className="net-summary">
        <div className="card net-tile">
          <p className="eyebrow">한국 통신사 30일 최저</p>
          <p className="net-big">29,000원</p>
          <p className="sub">SKT baro 3GB · LG U+ 로밍패스 4GB (소진 후 400kbps)</p>
        </div>
        <div className="card net-tile">
          <p className="eyebrow">통신사 '하루 무제한' 30일</p>
          <p className="net-big">39.6만 원~</p>
          <p className="sub">LG U+ 제로 프리미엄 13,200원 × 30일</p>
        </div>
        {cheapUnl && (
          <div className="card net-tile local">
            <p className="eyebrow">30일 무제한 최저</p>
            <p className="net-big">{fmt(cheapUnl.v)}원</p>
            <p className="sub">{cheapUnl.p.brand} · {cheapUnl.p.name}</p>
          </div>
        )}
      </div>

      <Section title="30일 원화 순위" sub="짧을수록 쌉니다. 15일 상품은 30일로 늘려 환산.">
        <ol className="net-bars">
          {rows.map(({ p, v }) => (
            <li key={p.brand + p.name}>
              <span className="net-label"><span className={`net-tag ${p.kind}`}>{p.kind === "local" ? "로컬" : "대형"}</span>{p.brand} · {p.name}</span>
              <span className="net-track"><span className={`net-fill ${p.kind}`} style={{ width: `${Math.max(3, (v / max) * 100)}%` }} /></span>
              <span className="net-num">{fmt(v)}원</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="상세 표" sub="가격·데이터·소진 후 속도·출처">
        <div className="tablewrap">
          <table>
            <thead><tr><th>브랜드·상품</th><th>판매가</th><th>30일 원화</th><th>데이터</th><th>출처</th></tr></thead>
            <tbody>
              {rows.map(({ p, v }) => (
                <tr key={p.brand + p.name}>
                  <td><strong>{p.brand}</strong><br />{p.name}{p.note && <><br /><span className="hint">{p.note}</span></>}</td>
                  <td>{fmt(p.krw)}원{p.perDay ? " /일" : ` / ${p.days}일`}</td>
                  <td>{fmt(v)}원</td>
                  <td>{p.data}<br /><span className="hint">{p.after}</span></td>
                  <td><a href={p.src} target="_blank" rel="noopener noreferrer">열기</a><br /><span className={`hint ${p.check === "summary" ? "warn" : ""}`}>{p.check === "page" ? "페이지 확인" : "검색 요약만"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title={`${country} 교통비: 대형 vs 로컬`} sub="공항 이동과 시내 이동 기준">
        <div className="tablewrap">
          <table>
            <thead><tr><th>도시</th><th>대형·빠른 편</th><th>로컬·싼 편</th></tr></thead>
            <tbody>
              {rides.map((r) => (
                <tr key={r.city}><td><strong>{r.city}</strong></td><td>{r.big}</td><td>{r.local}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="hint">출처: 조사 노트 {rides[0]?.src}. 원문 링크는 노트 안에 있습니다.</p>
      </Section>

      {country === "일본" && (
        <Section title="일본 5개 도시: 현지 방식으로 한 달" sub="셰어하우스·먼슬리 맨션 기준. 원화 환산은 엔화 환율 자료가 없어 넣지 않았습니다.">
          <div className="chips">
            {JP_CITIES.map(([id, ko]) => (
              <button key={id} type="button" className={jp === id ? "on" : ""} onClick={() => setJp(id)}>{ko}</button>
            ))}
          </div>
          <p className="linkrow"><a className="btn sm" href={`#/region/${jp}`}>{JP_CITIES.find(([id]) => id === jp)?.[1]} 상세·항공·비자 보기 →</a></p>
          <LocalPanel key={jp} id={jp} country="JP" />
        </Section>
      )}

      <p className="hint">조사일 {cmp.researchedAt}. "검색 요약만"은 페이지를 직접 열어 확인하지 못한 값입니다. KT 30일 상품과 LG U+ 제로 프리미엄 가격은 공식 페이지를 열지 못해 요약 기준입니다.</p>
    </div>
  );
}
